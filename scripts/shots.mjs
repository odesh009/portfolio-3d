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
        if (body.length < 16_384) body += chunk.toString();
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

async function waitForCanvasFrame(page) {
  await page.waitForSelector('canvas', { state: 'attached', timeout: 35_000 });
  await page.waitForFunction(
    () => {
      const callsEl = document.querySelector('[data-perf="calls"]');
      return callsEl && Number(callsEl.textContent || '0') > 0;
    },
    { timeout: 35_000 }
  ).catch(() => {
    console.warn('[shots] PerfOverlay did not populate non-zero CALLS within 35s');
  });
  await page.waitForTimeout(2500);
}

async function readPerf(page) {
  return page.evaluate(() => ({
    fps: document.querySelector('[data-perf="fps"]')?.textContent ?? 'n/a',
    calls: document.querySelector('[data-perf="calls"]')?.textContent ?? 'n/a',
    tris: document.querySelector('[data-perf="tris"]')?.textContent ?? 'n/a',
    tier: document.querySelector('[data-perf="tris"]')?.parentElement?.parentElement?.textContent ?? '',
  }));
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
    await context.addInitScript(() => {
      sessionStorage.setItem('hasLoadedBefore', 'true');
    });

    const page = await context.newPage();
    page.on('console', (msg) => {
      const text = msg.text();
      if (text.includes('[SeedFraming]') || msg.type() === 'error') {
        console.log(`[browser:${msg.type()}] ${text}`);
      }
    });
    page.on('pageerror', (err) => {
      console.error('[browser:pageerror]', err.message);
    });

    console.log(`[shots] Navigating to hero (${targetUrl}, 1440x900)...`);
    await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 60_000 });
    await waitForCanvasFrame(page);

    const heroLayout = await page.evaluate(() => {
      const h1 = document.querySelector('#hero h1');
      const strip = document.querySelector('#hero')?.innerText ?? '';
      const rect = h1?.getBoundingClientRect();
      const cs = h1 ? getComputedStyle(h1) : null;
      const lineHeight = cs ? parseFloat(cs.lineHeight) : 0;
      const lines = rect && lineHeight ? Math.round(rect.height / lineHeight) : 0;
      return {
        h1Lines: lines,
        h1Width: rect ? Math.round(rect.width) : 0,
        hasReadouts: strip.includes('BASE') && strip.includes('STACK'),
      };
    });
    console.log('[shots] Hero layout:', heroLayout);
    console.log('[shots] Hero perf:', await readPerf(page));
    await page.screenshot({ path: path.join(SHOTS_DIR, 'hero.png'), animations: 'disabled', timeout: 60_000 });

    // Check 1280x800 hero framing & headline clearance
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.waitForTimeout(1500);
    await page.screenshot({ path: path.join(SHOTS_DIR, 'hero-1280.png'), animations: 'disabled', timeout: 60_000 });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.waitForTimeout(1000);

    // Scroll to signal centered
    await page.evaluate(() => {
      const el = document.getElementById('signal');
      if (el) {
        const y = el.getBoundingClientRect().top + window.scrollY - (window.innerHeight - el.offsetHeight) / 2;
        window.scrollTo({ top: Math.max(0, y), behavior: 'instant' });
      }
    });
    await page.waitForTimeout(3500);
    const signalLayout = await page.evaluate(() => {
      const card = document.querySelector('#signal > div > div');
      const nav = document.querySelector('nav');
      const cardRect = card?.getBoundingClientRect();
      const navRect = nav?.getBoundingClientRect();
      return {
        cardTop: cardRect ? Math.round(cardRect.top) : 0,
        navBottom: navRect ? Math.round(navRect.bottom) : 0,
        clearsNav: cardRect && navRect ? cardRect.top >= navRect.bottom : false,
      };
    });
    console.log('[shots] Signal layout:', signalLayout);
    console.log('[shots] Signal perf:', await readPerf(page));
    await page.screenshot({ path: path.join(SHOTS_DIR, 'signal.png'), animations: 'disabled', timeout: 60_000 });

    // Scroll to systems centered
    await page.evaluate(() => {
      const el = document.getElementById('systems');
      if (el) {
        const y = el.getBoundingClientRect().top + window.scrollY - (window.innerHeight - el.offsetHeight) / 2;
        window.scrollTo({ top: Math.max(0, y), behavior: 'instant' });
      }
    });
    await page.waitForTimeout(3500);
    console.log('[shots] Systems perf:', await readPerf(page));
    await page.screenshot({ path: path.join(SHOTS_DIR, 'systems.png'), animations: 'disabled', timeout: 60_000 });

    // Scroll stress check (20 consecutive scroll dispatches in-page to avoid IPC contention)
    const scrollStats = await page.evaluate(async () => {
      window.scrollTo({ top: 0, behavior: 'instant' });
      const t0 = performance.now();
      for (let i = 1; i <= 20; i++) {
        window.scrollTo({ top: i * 120, behavior: 'instant' });
        await new Promise((r) => setTimeout(r, 16));
      }
      return { elapsedMs: Math.round(performance.now() - t0) };
    });
    console.log('[shots] 20x scroll loop:', scrollStats, 'perf:', await readPerf(page));
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { value: true, configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await Promise.race([context.close(), new Promise((r) => setTimeout(r, 1500))]);

    // Mobile hero 390x844
    const mobileCtx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 1,
    });
    await mobileCtx.addInitScript(() => {
      sessionStorage.setItem('hasLoadedBefore', 'true');
    });
    const mobilePage = await mobileCtx.newPage();
    console.log(`[shots] Navigating to mobile hero (${targetUrl}, 390x844)...`);
    await mobilePage.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 60_000 });
    await waitForCanvasFrame(mobilePage);
    console.log('[shots] Mobile hero perf:', await readPerf(mobilePage));
    await mobilePage.screenshot({ path: path.join(SHOTS_DIR, 'mobile-hero.png'), animations: 'disabled', timeout: 60_000 });

    await mobilePage.evaluate(() => {
      Object.defineProperty(document, 'hidden', { value: true, configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await Promise.race([mobileCtx.close(), new Promise((r) => setTimeout(r, 2000))]);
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
