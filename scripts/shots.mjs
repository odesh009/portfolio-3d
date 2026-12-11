import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';

const PORT = 3007;
const DEFAULT_URL = `http://localhost:${PORT}`;
const FALLBACK_DEV_URL = 'http://localhost:3005';
const SHOTS_DIR = path.resolve(process.cwd(), '.shots');

function checkServerReady(url) {
  return new Promise((resolve) => {
    const req = http.get(url, (res) => {
      let body = '';
      res.on('data', (chunk) => {
        if (body.length < 32_768) body += chunk.toString();
      });
      res.on('end', () => {
        resolve(res.statusCode >= 200 && res.statusCode < 500 && body.includes('Om Deshmukh'));
      });
    });
    req.on('error', () => resolve(false));
    req.setTimeout(10_000, () => {
      req.destroy();
      resolve(false);
    });
  });
}

async function ensureDevServer() {
  if (process.env.SHOTS_URL && (await checkServerReady(process.env.SHOTS_URL))) {
    console.log(`[shots] Reusing SHOTS_URL server at ${process.env.SHOTS_URL}`);
    return { url: process.env.SHOTS_URL, proc: null };
  }
  if (await checkServerReady(DEFAULT_URL)) {
    console.log(`[shots] Reusing running server at ${DEFAULT_URL}`);
    return { url: DEFAULT_URL, proc: null };
  }
  if (await checkServerReady(FALLBACK_DEV_URL)) {
    console.log(`[shots] Reusing active portfolio-3d dev server at ${FALLBACK_DEV_URL}`);
    return { url: FALLBACK_DEV_URL, proc: null };
  }

  console.log(`[shots] Starting Next.js dev server on port ${PORT}...`);
  const child = spawn('npx', ['next', 'dev', '-p', String(PORT)], {
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env },
  });

  child.stdout?.on('data', (chunk) => {
    const text = chunk.toString();
    if (text.includes('Ready') || text.includes('Error')) {
      process.stdout.write(`[next] ${text}`);
    }
  });
  child.stderr?.on('data', (chunk) => {
    process.stderr.write(`[next:err] ${chunk.toString()}`);
  });

  const deadline = Date.now() + 90_000;
  while (Date.now() < deadline) {
    if (await checkServerReady(DEFAULT_URL)) {
      console.log(`[shots] Dev server ready at ${DEFAULT_URL}`);
      return { url: DEFAULT_URL, proc: child };
    }
    await new Promise((r) => setTimeout(r, 500));
  }

  child.kill('SIGTERM');
  throw new Error('Timed out waiting for Next.js dev server');
}

async function waitForHeroDesk(page) {
  await page.waitForSelector('h1', { state: 'visible', timeout: 30_000 });
  await page
    .waitForFunction(
      () => {
        const el = document.querySelector('[data-hero-calls]');
        return el && Number(el.getAttribute('data-hero-calls') || '0') > 0;
      },
      { timeout: 25_000 }
    )
    .catch(() => {
      console.warn('[shots] Hero 3D desk did not report non-zero draw calls within 25s');
    });
  await page.waitForTimeout(900);
}

async function scrollToSection(page, id, offset = 72) {
  await page.evaluate(
    ({ targetId, topOffset }) => {
      const el = document.getElementById(targetId);
      if (el) {
        const y = el.getBoundingClientRect().top + window.scrollY - topOffset;
        window.scrollTo({ top: Math.max(0, y), behavior: 'instant' });
      }
    },
    { targetId: id, topOffset: offset }
  );
  await page.waitForTimeout(350);
}

async function waitForJourneyScene(page) {
  await page.waitForSelector('[data-journey-calls]', { state: 'attached', timeout: 30_000 });
  await page
    .waitForFunction(
      () => {
        const el = document.querySelector('[data-journey-calls]');
        return el && Number(el.getAttribute('data-journey-calls') || '0') > 0;
      },
      { timeout: 25_000 }
    )
    .catch(() => {
      console.warn('[shots] Journey 3D scene did not report non-zero draw calls within 25s');
    });
  await page.waitForTimeout(1100);
}

async function scrollJourneyToFraction(page, fraction) {
  await page.evaluate((frac) => {
    const stage = document.querySelector('[data-journey-calls]');
    if (!stage) return;
    const sticky = stage.firstElementChild;
    const headerHeight = 64;
    const stageTopDoc = stage.getBoundingClientRect().top + window.scrollY - headerHeight;
    const scrollable = Math.max(1, stage.clientHeight - (sticky ? sticky.clientHeight : window.innerHeight - headerHeight));
    window.scrollTo({
      top: Math.max(0, Math.round(stageTopDoc + frac * scrollable)),
      behavior: 'instant',
    });
  }, fraction);
  // Allow damped camera easing to settle smoothly onto the target node
  await page.waitForTimeout(1300);
}

async function main() {
  fs.mkdirSync(SHOTS_DIR, { recursive: true });
  const { url: targetUrl, proc: serverProc } = await ensureDevServer();
  let browser;

  try {
    browser = await chromium.launch({
      headless: true,
      args: [
        '--use-gl=angle',
        '--enable-unsafe-swiftshader',
        '--ignore-gpu-blocklist',
      ],
    });

    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 1,
    });

    const page = await context.newPage();
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        console.log(`[browser:error] ${msg.text()}`);
      }
    });
    page.on('pageerror', (err) => {
      console.error('[browser:pageerror]', err.message);
    });

    console.log(`[shots] Navigating to dossier home (${targetUrl}, 1440x900)...`);
    await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 60_000 });
    await waitForHeroDesk(page);

    const desktopMetrics = await page.evaluate(() => {
      const header = document.querySelector('header');
      const h1 = document.querySelector('h1');
      const calls = document.querySelector('[data-hero-calls]')?.getAttribute('data-hero-calls') ?? '0';
      const headerRect = header?.getBoundingClientRect();
      const h1Rect = h1?.getBoundingClientRect();
      return {
        drawCalls: Number(calls),
        overflowX: document.documentElement.scrollWidth > window.innerWidth,
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        h1Top: h1Rect ? Math.round(h1Rect.top) : 0,
        headerBottom: headerRect ? Math.round(headerRect.bottom) : 0,
        h1ClearsHeader: headerRect && h1Rect ? h1Rect.top >= headerRect.bottom : false,
      };
    });
    console.log('[shots] Desktop metrics:', desktopMetrics);

    // 1. Hero
    await page.screenshot({
      path: path.join(SHOTS_DIR, 'home-hero.png'),
      animations: 'disabled',
      timeout: 60_000,
    });

    // 2. Selected work
    await scrollToSection(page, 'work');
    await page.screenshot({
      path: path.join(SHOTS_DIR, 'home-work.png'),
      animations: 'disabled',
      timeout: 60_000,
    });

    // 3. Numbers + Process
    await scrollToSection(page, 'numbers', -120);
    await page.screenshot({
      path: path.join(SHOTS_DIR, 'home-numbers-process.png'),
      animations: 'disabled',
      timeout: 60_000,
    });

    // 4. Stack + Writing
    await scrollToSection(page, 'stack', 16);
    await page.screenshot({
      path: path.join(SHOTS_DIR, 'home-stack-writing.png'),
      animations: 'disabled',
      timeout: 60_000,
    });

    // 5. Off the clock (hobbies)
    await scrollToSection(page, 'off-clock');
    await page.screenshot({
      path: path.join(SHOTS_DIR, 'home-hobbies.png'),
      animations: 'disabled',
      timeout: 60_000,
    });

    // 6. Recommendations + Contact + Footer
    await page.evaluate(() => {
      window.scrollTo({
        top: Math.max(0, document.documentElement.scrollHeight - window.innerHeight),
        behavior: 'instant',
      });
    });
    await page.waitForTimeout(350);
    await page.screenshot({
      path: path.join(SHOTS_DIR, 'home-contact.png'),
      animations: 'disabled',
      timeout: 60_000,
    });

    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { value: true, configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await Promise.race([context.close(), new Promise((r) => setTimeout(r, 1500))]);

    // 7. Mobile full page (390x844)
    const mobileCtx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 1,
    });
    const mobilePage = await mobileCtx.newPage();
    mobilePage.on('console', (msg) => {
      if (msg.type() === 'error') {
        console.log(`[mobile:error] ${msg.text()}`);
      }
    });

    console.log(`[shots] Navigating to mobile home (${targetUrl}, 390x844)...`);
    await mobilePage.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 60_000 });
    await waitForHeroDesk(mobilePage);

    const mobileMetrics = await mobilePage.evaluate(() => ({
      overflowX: document.documentElement.scrollWidth > window.innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      totalHeight: document.documentElement.scrollHeight,
    }));
    console.log('[shots] Mobile metrics:', mobileMetrics);

    await mobilePage.screenshot({
      path: path.join(SHOTS_DIR, 'home-mobile.png'),
      fullPage: true,
      animations: 'disabled',
      timeout: 60_000,
    });

    await Promise.race([mobileCtx.close(), new Promise((r) => setTimeout(r, 1500))]);

    // 8. Journey Desktop (1440x900)
    const journeyCtx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 1,
    });
    const journeyPage = await journeyCtx.newPage();
    journeyPage.on('console', (msg) => {
      if (msg.type() === 'error') {
        console.log(`[journey:error] ${msg.text()}`);
      }
    });
    journeyPage.on('pageerror', (err) => {
      console.error('[journey:pageerror]', err.message);
    });

    const journeyUrl = `${targetUrl}/journey`;
    console.log(`[shots] Navigating to journey (${journeyUrl}, 1440x900)...`);
    await journeyPage.goto(journeyUrl, { waitUntil: 'domcontentloaded', timeout: 60_000 });
    await waitForJourneyScene(journeyPage);

    const journeyMetrics = await journeyPage.evaluate(() => {
      const calls = document.querySelector('[data-journey-calls]')?.getAttribute('data-journey-calls') ?? '0';
      return {
        drawCalls: Number(calls),
        overflowX: document.documentElement.scrollWidth > window.innerWidth,
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      };
    });
    console.log('[shots] Journey desktop metrics:', journeyMetrics);

    await journeyPage.screenshot({
      path: path.join(SHOTS_DIR, 'journey-start.png'),
      animations: 'disabled',
      timeout: 60_000,
    });

    await scrollJourneyToFraction(journeyPage, 0.5);
    await journeyPage.screenshot({
      path: path.join(SHOTS_DIR, 'journey-mid.png'),
      animations: 'disabled',
      timeout: 60_000,
    });

    await scrollJourneyToFraction(journeyPage, 1.0);
    await journeyPage.screenshot({
      path: path.join(SHOTS_DIR, 'journey-farming.png'),
      animations: 'disabled',
      timeout: 60_000,
    });

    await scrollToSection(journeyPage, 'off-the-ribbon', 64);
    await journeyPage.screenshot({
      path: path.join(SHOTS_DIR, 'journey-trails.png'),
      animations: 'disabled',
      timeout: 60_000,
    });

    await journeyPage.evaluate(() => {
      Object.defineProperty(document, 'hidden', { value: true, configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await Promise.race([journeyCtx.close(), new Promise((r) => setTimeout(r, 1500))]);

    // 9. Journey Mobile (390x844)
    const journeyMobileCtx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 1,
    });
    const journeyMobilePage = await journeyMobileCtx.newPage();
    journeyMobilePage.on('console', (msg) => {
      if (msg.type() === 'error') {
        console.log(`[journey-mobile:error] ${msg.text()}`);
      }
    });

    console.log(`[shots] Navigating to journey mobile (${journeyUrl}, 390x844)...`);
    await journeyMobilePage.goto(journeyUrl, { waitUntil: 'domcontentloaded', timeout: 60_000 });
    await waitForJourneyScene(journeyMobilePage);
    await scrollJourneyToFraction(journeyMobilePage, 0.833);

    const journeyMobileMetrics = await journeyMobilePage.evaluate(() => ({
      overflowX: document.documentElement.scrollWidth > window.innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    console.log('[shots] Journey mobile metrics:', journeyMobileMetrics);

    await journeyMobilePage.screenshot({
      path: path.join(SHOTS_DIR, 'journey-mobile.png'),
      animations: 'disabled',
      timeout: 60_000,
    });

    await Promise.race([journeyMobileCtx.close(), new Promise((r) => setTimeout(r, 1500))]);

    // 10. Journey No-WebGL fallback timeline (1440x900)
    const noWebglCtx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 1,
    });
    await noWebglCtx.addInitScript(() => {
      const origGetContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...args) {
        if (type === 'webgl' || type === 'webgl2' || type === 'experimental-webgl') {
          return null;
        }
        return origGetContext.call(this, type, ...args);
      };
    });
    const noWebglPage = await noWebglCtx.newPage();
    console.log(`[shots] Navigating to journey no-WebGL (${journeyUrl}, 1440x900)...`);
    await noWebglPage.goto(journeyUrl, { waitUntil: 'domcontentloaded', timeout: 60_000 });
    await noWebglPage.waitForSelector('h1', { state: 'visible', timeout: 30_000 });
    await noWebglPage.waitForTimeout(500);

    await noWebglPage.screenshot({
      path: path.join(SHOTS_DIR, 'journey-no-webgl.png'),
      fullPage: true,
      animations: 'disabled',
      timeout: 60_000,
    });

    await Promise.race([noWebglCtx.close(), new Promise((r) => setTimeout(r, 1500))]);
    console.log('[shots] Saved all screenshots to .shots/');
  } finally {
    if (browser) await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 2000))]);
    if (serverProc) serverProc.kill('SIGTERM');
  }
}

main().catch((err) => {
  console.error('[shots] Fatal error:', err);
  process.exit(1);
});
