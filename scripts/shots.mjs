import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';

const PORT = 3006;
const DEFAULT_URL = `http://localhost:${PORT}`;
const FALLBACK_DEV_URL = process.env.FALLBACK_DEV_URL || 'http://localhost:3005';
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
    req.setTimeout(30_000, () => {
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
  const nextBin = path.resolve(process.cwd(), 'node_modules/.bin/next');
  const child = spawn(nextBin, ['dev', '-p', String(PORT), '--webpack'], {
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

async function measureNow(page) {
  return page.evaluate(() => {
    const sec = document.querySelector('#now');
    const grid = sec?.querySelector('.grid');
    const fig = grid?.querySelector('figure');
    const img = fig?.querySelector('img');
    const copy = grid?.querySelector(':scope > div');
    const cap = fig?.querySelector('figcaption');
    const box = (el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return {
        x: Math.round(r.x),
        y: Math.round(r.y),
        w: Math.round(r.width),
        h: Math.round(r.height),
        bottom: Math.round(r.bottom),
        right: Math.round(r.right),
      };
    };
    const figBox = box(fig);
    const wrapperBox = box(fig?.querySelector(':scope > div'));
    const imgBox = box(img);
    const copyBox = box(copy);
    const capBox = box(cap);
    return {
      viewport: { w: window.innerWidth, h: window.innerHeight },
      fig: figBox,
      wrapper: wrapperBox,
      img: imgBox,
      natural: img ? { w: img.naturalWidth, h: img.naturalHeight } : null,
      copy: copyBox,
      caption: capBox,
      textStartX: copyBox ? Math.round(copyBox.x + 40) : null,
      textStartPctOfPhoto:
        copyBox && imgBox
          ? Math.round(((copyBox.x + 40 - imgBox.x) / imgBox.w) * 100)
          : null,
      copyOverlapsCaption: Boolean(
        copyBox &&
          capBox &&
          copyBox.y < capBox.bottom &&
          copyBox.bottom > capBox.y &&
          copyBox.x < capBox.right &&
          copyBox.right > capBox.x
      ),
    };
  });
}

async function waitForJourneyScene(page) {
  await page.waitForSelector('[data-journey-calls]', { state: 'attached', timeout: 30_000 });
  await page
    .waitForFunction(
      () => {
        const el = document.querySelector('[data-journey-calls]');
        const calls = el && Number(el.getAttribute('data-journey-calls') || '0');
        const f = window.__journeyFraming;
        return calls > 0 && Boolean(f?.guideLoaded);
      },
      { timeout: 30_000 }
    )
    .catch(() => {
      console.warn('[shots] Journey 3D scene / guide did not finish loading within 30s');
    });
  await page.waitForTimeout(1100);
}

async function scrollJourneyToFraction(page, fraction, expectedIdx = null) {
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

  // Let scroll RAF propagate scrollProgressRef before checking settled state
  await page.waitForTimeout(150);

  // Wait for damped camera easing under SwiftShader to settle onto the target pose
  await page
    .waitForFunction(
      ({ idx }) => {
        const f = window.__journeyFraming;
        if (!f || !f.settled) return false;
        if (idx !== null && f.activeIndex !== idx) return false;
        return true;
      },
      { idx: expectedIdx },
      { timeout: 20_000 }
    )
    .catch(() => {
      console.warn(`[shots] Camera did not fully settle for fraction=${fraction}`);
    });
  await page.waitForTimeout(450);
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
      const navLinks = Array.from(document.querySelectorAll('header nav a[aria-current], header nav div a')).map((a) => ({
        text: a.textContent?.trim(),
        active: a.getAttribute('aria-current') === 'page',
      }));
      const figSpec = Array.from(document.querySelectorAll('#hero p')).find((p) =>
        p.textContent?.includes('mech keyboard')
      );
      const specVisible = figSpec ? getComputedStyle(figSpec).display !== 'none' : false;
      return {
        drawCalls: Number(calls),
        overflowX: document.documentElement.scrollWidth > window.innerWidth,
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        h1Top: h1Rect ? Math.round(h1Rect.top) : 0,
        headerBottom: headerRect ? Math.round(headerRect.bottom) : 0,
        h1ClearsHeader: headerRect && h1Rect ? h1Rect.top >= headerRect.bottom : false,
        navLinks,
        specVisible,
      };
    });
    console.log('[shots] Desktop metrics:', desktopMetrics);
    if (desktopMetrics.drawCalls > 28) {
      throw new Error(`Hero draw calls exceeded 28: ${desktopMetrics.drawCalls}`);
    }
    if (!desktopMetrics.specVisible) {
      throw new Error('Hero spec line should be visible on desktop (>=1024px)');
    }

    // 1. Hero
    await page.screenshot({
      path: path.join(SHOTS_DIR, 'home-hero.png'),
      animations: 'disabled',
      timeout: 60_000,
    });

    // 2. Selected work
    await scrollToSection(page, 'work');
    const workCheck = await page.evaluate(() => {
      const covers = Array.from(document.querySelectorAll('#work a svg')).map((svg) => {
        const r = svg.parentElement.getBoundingClientRect();
        return { w: Math.round(r.width), h: Math.round(r.height), top: Math.round(r.top) };
      });
      return {
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        covers,
      };
    });
    console.log('[shots] home-work metrics:', JSON.stringify(workCheck));
    await page.screenshot({
      path: path.join(SHOTS_DIR, 'home-work.png'),
      animations: 'disabled',
      timeout: 60_000,
    });

    // 3. Numbers + Process + Credentials / Record
    await scrollToSection(page, 'numbers', -120);
    await page.screenshot({
      path: path.join(SHOTS_DIR, 'home-numbers-process.png'),
      animations: 'disabled',
      timeout: 60_000,
    });

    await scrollToSection(page, 'credentials');
    const recordCheck = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    console.log('[shots] home-record metrics:', JSON.stringify(recordCheck));
    await page.screenshot({
      path: path.join(SHOTS_DIR, 'home-credentials.png'),
      animations: 'disabled',
      timeout: 60_000,
    });
    await page.screenshot({
      path: path.join(SHOTS_DIR, 'home-record.png'),
      animations: 'disabled',
      timeout: 60_000,
    });
    // Test credentials drawer open + Esc close
    await page.locator('#credentials button').first().click();
    await page.waitForSelector('[role="dialog"][aria-modal="true"]', { state: 'visible', timeout: 5_000 });
    await page.screenshot({
      path: path.join(SHOTS_DIR, 'home-credentials-drawer.png'),
      animations: 'disabled',
      timeout: 60_000,
    });
    await page.keyboard.press('Escape');
    await page.waitForSelector('[role="dialog"]', { state: 'detached', timeout: 5_000 });

    // 4. Stack + Writing
    await scrollToSection(page, 'stack', 16);
    await page.screenshot({
      path: path.join(SHOTS_DIR, 'home-stack-writing.png'),
      animations: 'disabled',
      timeout: 60_000,
    });

    // 5. Off the clock (hobbies)
    await scrollToSection(page, 'off-clock');
    const hobbiesCheck = await page.evaluate(() => {
      const sec = document.querySelector('#off-clock');
      const placeholders = sec ? sec.querySelectorAll('[data-placeholder]').length : -1;
      const imgs = sec ? Array.from(sec.querySelectorAll('img')).map((img) => {
        const box = img.closest('div');
        const r = box ? box.getBoundingClientRect() : img.getBoundingClientRect();
        return {
          src: img.getAttribute('src'),
          complete: img.complete,
          naturalWidth: img.naturalWidth,
          w: Math.round(r.width),
          h: Math.round(r.height),
          top: Math.round(r.top),
        };
      }) : [];
      const captions = sec ? Array.from(sec.querySelectorAll('figcaption')).map((c) => {
        const r = c.getBoundingClientRect();
        return { text: c.textContent?.trim(), top: Math.round(r.top), h: Math.round(r.height) };
      }) : [];
      return {
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        placeholders,
        imgs,
        captions,
      };
    });
    console.log('[shots] home-hobbies metrics:', JSON.stringify(hobbiesCheck));
    await page.screenshot({
      path: path.join(SHOTS_DIR, 'home-hobbies.png'),
      animations: 'disabled',
      timeout: 60_000,
    });

    // 5b. Now — portrait merging into the copy
    await scrollToSection(page, 'now');
    const nowMetrics = await measureNow(page);
    console.log('[shots] home-now metrics:', JSON.stringify(nowMetrics));
    await page.screenshot({
      path: path.join(SHOTS_DIR, 'home-now.png'),
      animations: 'disabled',
      timeout: 60_000,
    });

    // 5c. Laptop & desktop viewports (1280x800, 1288x800, 1366x768, 1920x1080)
    for (const vp of [
      { width: 1280, height: 800, tag: '1280', shotWork: false, shotHeroHobbies: true, shotNow: false },
      { width: 1288, height: 800, tag: '1288', shotWork: true, shotHeroHobbies: false, shotNow: true },
      { width: 1366, height: 768, tag: '1366', shotWork: false, shotHeroHobbies: true, shotNow: false },
      { width: 1920, height: 1080, tag: '1920', shotWork: false, shotHeroHobbies: false, shotNow: true },
    ]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
      await page.waitForTimeout(300);
      const vpMetrics = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        overflowX: document.documentElement.scrollWidth > window.innerWidth,
      }));
      console.log(`[shots] Home ${vp.width}x${vp.height}:`, JSON.stringify(vpMetrics));
      if (vpMetrics.overflowX) {
        throw new Error(`Home has horizontal overflow at ${vp.width}x${vp.height}: ${vpMetrics.scrollWidth} > ${vpMetrics.innerWidth}`);
      }
      if (vp.shotHeroHobbies) {
        await page.screenshot({
          path: path.join(SHOTS_DIR, `home-hero-${vp.tag}.png`),
          animations: 'disabled',
          timeout: 60_000,
        });
        await scrollToSection(page, 'off-clock');
        await page.screenshot({
          path: path.join(SHOTS_DIR, `home-hobbies-${vp.tag}.png`),
          animations: 'disabled',
          timeout: 60_000,
        });
      }
      if (vp.shotWork) {
        await scrollToSection(page, 'work');
        const workVpMetrics = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
        }));
        console.log(`[shots] home-work-${vp.tag} metrics:`, JSON.stringify(workVpMetrics));
        await page.screenshot({
          path: path.join(SHOTS_DIR, `home-work-${vp.tag}.png`),
          animations: 'disabled',
          timeout: 60_000,
        });
      }
      if (vp.shotNow) {
        await scrollToSection(page, 'now');
        const nowVpMetrics = await measureNow(page);
        console.log(`[shots] home-now-${vp.tag} metrics:`, JSON.stringify(nowVpMetrics));
        await page.screenshot({
          path: path.join(SHOTS_DIR, `home-now-${vp.tag}.png`),
          animations: 'disabled',
          timeout: 60_000,
        });
      }
    }
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.waitForTimeout(200);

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

    const mobileMetrics = await mobilePage.evaluate(() => {
      const figSpec = Array.from(document.querySelectorAll('#hero p')).find((p) =>
        p.textContent?.includes('mech keyboard')
      );
      return {
        overflowX: document.documentElement.scrollWidth > window.innerWidth,
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        totalHeight: document.documentElement.scrollHeight,
        specHidden: figSpec ? getComputedStyle(figSpec).display === 'none' : true,
      };
    });
    console.log('[shots] Mobile metrics:', mobileMetrics);
    if (!mobileMetrics.specHidden) {
      throw new Error('Hero spec line should be hidden on mobile (<1024px)');
    }

    await mobilePage.screenshot({
      path: path.join(SHOTS_DIR, 'home-mobile.png'),
      fullPage: true,
      animations: 'disabled',
      timeout: 60_000,
    });

    await Promise.race([mobileCtx.close(), new Promise((r) => setTimeout(r, 1500))]);

    // 7b. Journey daylight gallery wall (1440x900)
    const galleryCtx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 1,
    });
    const galleryPage = await galleryCtx.newPage();
    galleryPage.on('console', (msg) => {
      if (msg.type() === 'error') {
        console.log(`[gallery:error] ${msg.text()}`);
      }
    });
    galleryPage.on('pageerror', (err) => {
      console.error('[gallery:pageerror]', err.message);
    });

    const galleryUrl = `${targetUrl}/journey`;
    console.log(`[shots] Navigating to daylight gallery (${galleryUrl}, 1440x900)...`);
    await galleryPage.goto(galleryUrl, { waitUntil: 'domcontentloaded', timeout: 60_000 });
    await galleryPage.waitForSelector('[data-journey-calls]', { state: 'attached', timeout: 30_000 });
    await galleryPage
      .waitForFunction(
        () => Number(document.querySelector('[data-journey-calls]')?.getAttribute('data-journey-calls') || '0') > 0,
        { timeout: 30_000 }
      )
      .catch(() => console.warn('[shots] Gallery scene did not report draw calls within 30s'));
    await galleryPage.waitForTimeout(1200);

    const galleryMetrics = await galleryPage.evaluate(() => {
      const section = document.querySelector('[data-journey-calls]');
      const title = section?.querySelector('h2[aria-live="polite"]');
      const hint = Array.from(section?.querySelectorAll('p') ?? []).find((p) =>
        p.textContent?.includes('SWIPE TO WALK ROUND')
      );
      const buttons = Array.from(section?.querySelectorAll('button') ?? []).filter(
        (b) => b.getAttribute('aria-label') === 'Previous chapter' || b.getAttribute('aria-label') === 'Next chapter'
      );
      const card = section?.querySelector('aside[aria-label]');
      const canvas = section?.querySelector('canvas');
      const titleStyle = title ? getComputedStyle(title) : null;
      const sectionStyle = section ? getComputedStyle(section) : null;
      const framing = window.__galleryFraming;
      return {
        drawCalls: Number(section?.getAttribute('data-journey-calls') || '0'),
        title: title?.textContent?.trim() ?? '',
        titleFontSize: titleStyle?.fontSize ?? '',
        titleColor: titleStyle?.color ?? '',
        hint: hint?.textContent?.trim() ?? '',
        stepButtons: buttons.length,
        cardVisible: Boolean(card),
        canvasVisible: Boolean(canvas),
        sectionBg: sectionStyle?.backgroundColor ?? '',
        printsInFrame: framing?.prints.filter((p) => p.visible).length ?? 0,
        printCentres: framing?.prints?.map((p) => `${p.index}:${p.x},${p.y}`).join(' ') ?? '',
        overflowX: document.documentElement.scrollWidth > window.innerWidth,
      };
    });
    console.log('[shots] Gallery metrics:', galleryMetrics);
    if (galleryMetrics.drawCalls <= 0) throw new Error('Gallery reported zero draw calls');
    if (galleryMetrics.title !== 'The first desk') {
      throw new Error(`Gallery overlay title wrong: "${galleryMetrics.title}"`);
    }
    const galleryTitleSize = Number.parseFloat(galleryMetrics.titleFontSize);
    if (!(galleryTitleSize >= 34 && galleryTitleSize <= 48)) {
      throw new Error(`Gallery overlay title size ${galleryMetrics.titleFontSize} outside 34-48px`);
    }
    if (!galleryMetrics.hint.startsWith('SWIPE TO WALK ROUND')) {
      throw new Error(`Gallery hint missing: "${galleryMetrics.hint}"`);
    }
    if (galleryMetrics.stepButtons !== 2) {
      throw new Error(`Gallery expected 2 step buttons, got ${galleryMetrics.stepButtons}`);
    }
    if (galleryMetrics.printsInFrame < 3) {
      throw new Error(
        `Gallery shows only ${galleryMetrics.printsInFrame} prints in frame: ${galleryMetrics.printCentres}`
      );
    }
    if (galleryMetrics.cardVisible) {
      throw new Error('Gallery card must not be visible before a print click');
    }
    if (galleryMetrics.overflowX) {
      throw new Error('Gallery causes horizontal overflow at 1440x900');
    }

    await galleryPage.screenshot({
      path: path.join(SHOTS_DIR, 'journey-gallery.png'),
      animations: 'disabled',
      timeout: 60_000,
    });

    // Open a print via the accessible print action, then capture the paper card.
    await galleryPage.evaluate(() => {
      const button = document.querySelector('[data-gallery-open="2"]');
      if (button instanceof HTMLElement) button.click();
    });
    await galleryPage.waitForSelector('aside[aria-label]', { state: 'visible', timeout: 10_000 });
    await galleryPage.waitForTimeout(1600);
    const galleryCardMetrics = await galleryPage.evaluate(() => {
      const section = document.querySelector('[data-journey-calls]');
      const title = section?.querySelector('h2[aria-live="polite"]');
      const card = section?.querySelector('aside[aria-label]');
      const cardStyle = card ? getComputedStyle(card) : null;
      const rect = card?.getBoundingClientRect();
      return {
        title: title?.textContent?.trim() ?? '',
        cardVisible: Boolean(card),
        cardBg: cardStyle?.backgroundColor ?? '',
        cardRadius: cardStyle?.borderTopLeftRadius ?? '',
        cardWidth: rect ? Math.round(rect.width) : 0,
        cardRightGap: rect ? Math.round(window.innerWidth - rect.right) : null,
        cardBottomGap: rect ? Math.round(window.innerHeight - rect.bottom) : null,
        cardTitle: card?.querySelector('h2')?.textContent?.trim() ?? '',
      };
    });
    console.log('[shots] Gallery card metrics:', galleryCardMetrics);
    if (!galleryCardMetrics.cardVisible) throw new Error('Gallery card did not open after print click');
    if (galleryCardMetrics.title !== 'The server room') {
      throw new Error(`Gallery overlay did not advance to clicked print: "${galleryCardMetrics.title}"`);
    }
    if (galleryCardMetrics.cardRightGap === null || galleryCardMetrics.cardRightGap < 16) {
      throw new Error(`Gallery card not anchored bottom-right: gap=${galleryCardMetrics.cardRightGap}`);
    }
    await galleryPage.screenshot({
      path: path.join(SHOTS_DIR, 'journey-gallery-card.png'),
      animations: 'disabled',
      timeout: 60_000,
    });

    // Gallery mobile width check, card closed back to the default overlay.
    await galleryPage.getByRole('button', { name: 'Close chapter card' }).click();
    await galleryPage.waitForSelector('aside[aria-label]', { state: 'detached', timeout: 5_000 });
    await galleryPage.setViewportSize({ width: 390, height: 844 });
    await galleryPage.waitForTimeout(700);
    const galleryMobileMetrics = await galleryPage.evaluate(() => ({
      overflowX: document.documentElement.scrollWidth > window.innerWidth,
      title: document.querySelector('[data-journey-calls] h2[aria-live="polite"]')?.textContent?.trim() ?? '',
      cardVisible: Boolean(document.querySelector('[data-journey-calls] aside[aria-label]')),
    }));
    console.log('[shots] Gallery mobile metrics:', galleryMobileMetrics);
    if (galleryMobileMetrics.overflowX) {
      throw new Error('Gallery causes horizontal overflow at 390x844');
    }
    await galleryPage.screenshot({
      path: path.join(SHOTS_DIR, 'journey-gallery-mobile.png'),
      animations: 'disabled',
      timeout: 60_000,
    });
    await Promise.race([galleryCtx.close(), new Promise((r) => setTimeout(r, 1500))]);

    // 8. Journey Desktop Corridor (1440x900)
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

    const corridorUrl = `${targetUrl}/journey/v2`;
    console.log(`[shots] Navigating to corridor (${corridorUrl}, 1440x900)...`);
    await journeyPage.goto(corridorUrl, { waitUntil: 'domcontentloaded', timeout: 60_000 });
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
    console.log('[shots] Journey desktop initial metrics:', journeyMetrics);

    // Step through all 7 rooms + mid-corridor photo wall + 100% end card
    const roomFractions = [0.055, 0.2, 0.345, 0.49, 0.635, 0.78, 0.925];
    const roomShotNames = new Map([
      [0, 'journey-room-01.png'],
      [2, 'journey-room-03.png'],
      [4, 'journey-room-05.png'],
      [6, 'journey-room-07.png'],
    ]);

    for (let r = 0; r < roomFractions.length; r++) {
      await scrollJourneyToFraction(journeyPage, roomFractions[r], r);
      const data = await journeyPage.evaluate(() => {
        const f = window.__journeyFraming;
        const card = document.querySelector('[data-journey-card]');
        const guideLine = document.querySelector('[data-journey-guide-line]');
        const endCard = document.querySelector('[data-journey-end-card]');
        const counter = document.querySelector('[data-journey-counter]')?.textContent ?? '';
        const cardRect = card?.getBoundingClientRect();
        return {
          framing: f,
          counter,
          guideLineText: guideLine?.textContent ?? '',
          guideLineOpacity: guideLine ? Number(getComputedStyle(guideLine).opacity) : null,
          cardOpacity: card ? Number(getComputedStyle(card).opacity) : null,
          endCardOpacity: endCard ? Number(getComputedStyle(endCard).opacity) : null,
          cardRect: cardRect
            ? {
                left: Math.round(cardRect.left),
                top: Math.round(cardRect.top),
                right: Math.round(cardRect.right),
                bottom: Math.round(cardRect.bottom),
              }
            : null,
        };
      });
      const f = data.framing;
      console.log(
        `[shots] Room 0${r + 1}: cam=(${f.cameraX}, ${f.cameraY}, ${f.cameraZ}) yaw=${f.cameraYawDeg}deg calls=${f.drawCalls} mounted=[${f.mountedBays.join(',')}] roomRect=${JSON.stringify(f.roomRect)} guideRect=${JSON.stringify(f.guideRect)} largestPropRect=${JSON.stringify(f.largestPropRect)} corridorBehind=${f.corridorBehindPct}% counter="${data.counter}" guideLine="${data.guideLineText.slice(0, 42)}..."`
      );
      if (f.roomRect.widthPct < 40 || f.roomRect.widthPct > 55) {
        throw new Error(
          `Room 0${r + 1} widthPct (${f.roomRect.widthPct}%) outside required [40%, 55%]`
        );
      }
      if (!data.guideLineText.startsWith('IN THIS ROOM — "') || (data.guideLineOpacity ?? 0) < 0.95) {
        throw new Error(
          `Room 0${r + 1} guide line missing or faded: text="${data.guideLineText}", opacity=${data.guideLineOpacity}`
        );
      }
      if (f.largestPropRect.centerXPct < 33.3 || f.largestPropRect.centerXPct > 66.7) {
        throw new Error(
          `Room 0${r + 1} largest prop centerX (${f.largestPropRect.centerXPct}%) outside middle third [33.3%, 66.7%]`
        );
      }
      if (f.corridorBehindPct > 33.4) {
        throw new Error(
          `Room 0${r + 1} corridor behind (${f.corridorBehindPct}%) exceeds 33.3% of frame`
        );
      }
      if (r === 0 || r === 6) {
        console.log(
          `[shots] Room 0${r + 1} (1440x900) plates: num=${JSON.stringify(f.numberPlateRect)} title=${JSON.stringify(f.titlePlateRect)}`
        );
      }
      if (f.drawCalls > 55) {
        throw new Error(`Room 0${r + 1} exceeded 55 draw call budget on high: ${f.drawCalls}`);
      }
      if (data.endCardOpacity > 0.05) {
        throw new Error(`Room 0${r + 1} end card visible early: endOp=${data.endCardOpacity}`);
      }
      const shotFile = roomShotNames.get(r);
      if (shotFile) {
        await journeyPage.screenshot({
          path: path.join(SHOTS_DIR, shotFile),
          animations: 'disabled',
          timeout: 60_000,
        });
      }
      if (r === 0) {
        // Corridor between Room 01 and Room 02 (z=2.5, yaw=0) showing framed photo walls
        await scrollJourneyToFraction(journeyPage, 0.1275, null);
        await journeyPage
          .waitForFunction(
            () => {
              const f = window.__journeyFraming;
              return f && f.settled && Math.abs(f.cameraYawDeg) < 2.5;
            },
            { timeout: 30_000 }
          )
          .catch(() => {
            console.warn('[shots] Corridor mid camera did not fully center');
          });
        await journeyPage.waitForTimeout(450);
        const corridorFraming = await journeyPage.evaluate(() => window.__journeyFraming);
        console.log('[shots] Corridor mid framing:', corridorFraming);
        await journeyPage.screenshot({
          path: path.join(SHOTS_DIR, 'journey-corridor.png'),
          animations: 'disabled',
          timeout: 60_000,
        });
      }
    }

    // Verify plate safe margins (>= 60px) and laptop/desktop layout across 1280x800, 1366x768, 1920x1080 (+ 1024x768 <1100px check)
    for (const vp of [
      { width: 1024, height: 768, tag: '1024', checkPlates: false },
      { width: 1280, height: 800, tag: '1280', checkPlates: true },
      { width: 1366, height: 768, tag: '1366', checkPlates: true },
      { width: 1920, height: 1080, tag: '1920', checkPlates: false },
    ]) {
      await journeyPage.setViewportSize({ width: vp.width, height: vp.height });
      await journeyPage.waitForTimeout(250);
      for (const [roomIdx, frac] of [
        [0, 0.055],
        [2, 0.345],
        [6, 0.925],
      ]) {
        if (!vp.checkPlates && roomIdx === 0) continue;
        await scrollJourneyToFraction(journeyPage, frac, roomIdx);
        const pf = await journeyPage.evaluate(() => {
          const f = window.__journeyFraming;
          const header = document.querySelector('[data-journey-header]');
          const counter = document.querySelector('[data-journey-counter]');
          const nav = document.querySelector('nav[aria-label="Journey rooms"]');
          const card = document.querySelector('[data-journey-card]');
          const cardInner = card?.firstElementChild;
          const hRect = header?.getBoundingClientRect();
          const nRect = nav && getComputedStyle(nav).display !== 'none' ? nav.getBoundingClientRect() : null;
          const cRect = card?.getBoundingClientRect();
          return {
            framing: f,
            counterVisible: counter ? getComputedStyle(counter).display !== 'none' : false,
            cardBg: cardInner ? getComputedStyle(cardInner).backgroundColor : '',
            headerBottom: hRect ? Math.round(hRect.bottom) : 0,
            railBottom: nRect ? Math.round(nRect.bottom) : 0,
            cardTop: cRect ? Math.round(cRect.top) : 0,
            cardWidth: cRect ? Math.round(cRect.width) : 0,
          };
        });
        const f = pf.framing;
        console.log(
          `[shots] Room 0${roomIdx + 1} (${vp.width}x${vp.height}) card=${pf.cardWidth}px top=${pf.cardTop} headerBot=${pf.headerBottom} railBot=${pf.railBottom} counter=${pf.counterVisible} propX=${f.largestPropRect.centerXPct}% calls=${f.drawCalls} plates: num=${JSON.stringify(f.numberPlateRect)} title=${JSON.stringify(f.titlePlateRect)}`
        );
        const expectedCardWidth = vp.width >= 1400 ? 460 : 380;
        if (pf.cardWidth !== expectedCardWidth) {
          throw new Error(
            `Room 0${roomIdx + 1} (${vp.width}x${vp.height}) expected card=${expectedCardWidth}px, got ${pf.cardWidth}px`
          );
        }
        if (pf.cardTop <= Math.max(pf.headerBottom, pf.railBottom) + 8) {
          throw new Error(
            `Room 0${roomIdx + 1} (${vp.width}x${vp.height}) card overlaps header/rail: cardTop=${pf.cardTop}, headerBot=${pf.headerBottom}, railBot=${pf.railBottom}`
          );
        }
        if (vp.checkPlates && (roomIdx === 0 || roomIdx === 6)) {
          const maxRight = Math.max(f.numberPlateRect.right, f.titlePlateRect.right);
          const minLeft = Math.min(f.numberPlateRect.left, f.titlePlateRect.left);
          if (minLeft < 60 || maxRight > vp.width - 60) {
            throw new Error(
              `Room 0${roomIdx + 1} plate violates 60px margin at ${vp.width}x${vp.height}: left=${minLeft}, right=${maxRight}`
            );
          }
        }
        if ((roomIdx === 2 && vp.tag !== '1024') || roomIdx === 6) {
          await journeyPage.screenshot({
            path: path.join(SHOTS_DIR, `journey-room-0${roomIdx + 1}-${vp.tag}.png`),
            animations: 'disabled',
            timeout: 60_000,
          });
        }
      }
    }
    await journeyPage.setViewportSize({ width: 1440, height: 900 });
    await journeyPage.waitForTimeout(200);

    // End card at 100% and verify page ends with Next card + footer (no off-the-ribbon)
    await scrollJourneyToFraction(journeyPage, 1.0, 6);
    await journeyPage
      .waitForFunction(
        () => {
          const endCard = document.querySelector('[data-journey-end-card]');
          return endCard && Number(getComputedStyle(endCard).opacity) >= 0.95;
        },
        { timeout: 10_000 }
      )
      .catch(() => {});
    const endCheck = await journeyPage.evaluate(() => {
      const card = document.querySelector('[data-journey-card]');
      const endCard = document.querySelector('[data-journey-end-card]');
      const hasTrails = Boolean(document.querySelector('#off-the-ribbon'));
      const footer = document.querySelector('footer');
      return {
        cardOpacity: card ? Number(getComputedStyle(card).opacity) : null,
        endCardOpacity: endCard ? Number(getComputedStyle(endCard).opacity) : null,
        hasTrails,
        hasFooter: Boolean(footer),
      };
    });
    console.log('[shots] End card check at 100%:', endCheck);
    if (endCheck.cardOpacity > 0.05 || endCheck.endCardOpacity < 0.95 || endCheck.hasTrails || !endCheck.hasFooter) {
      throw new Error(`End card / page termination error at 100%: ${JSON.stringify(endCheck)}`);
    }

    await journeyPage.evaluate(() => {
      Object.defineProperty(document, 'hidden', { value: true, configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await Promise.race([journeyCtx.close(), new Promise((r) => setTimeout(r, 1500))]);

    // 9. Journey Mobile (390x844 and 360x800)
    for (const vp of [
      { width: 390, height: 844, saveShot: true },
      { width: 360, height: 800, saveShot: false },
    ]) {
      const journeyMobileCtx = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        deviceScaleFactor: 1,
      });
      const journeyMobilePage = await journeyMobileCtx.newPage();
      journeyMobilePage.on('console', (msg) => {
        if (msg.type() === 'error') {
          console.log(`[journey-mobile:${vp.width}x${vp.height}:error] ${msg.text()}`);
        }
      });

      console.log(`[shots] Navigating to corridor mobile (${corridorUrl}, ${vp.width}x${vp.height})...`);
      await journeyMobilePage.goto(corridorUrl, { waitUntil: 'domcontentloaded', timeout: 60_000 });
      await waitForJourneyScene(journeyMobilePage);
      await scrollJourneyToFraction(journeyMobilePage, 0.345, 2);

      const journeyMobileMetrics = await journeyMobilePage.evaluate(() => {
        const header = document.querySelector('[data-journey-header]');
        const card = document.querySelector('[data-journey-card]');
        const body = document.querySelector('[data-journey-card-body]');
        const headerRect = header?.getBoundingClientRect();
        const cardRect = card?.getBoundingClientRect();
        const bodyRect = body?.getBoundingClientRect();
        const cardInner = card?.firstElementChild;
        const padBottom = cardInner ? parseFloat(getComputedStyle(cardInner).paddingBottom) : 0;
        const framing = window.__journeyFraming;
        return {
          overflowX: document.documentElement.scrollWidth > window.innerWidth,
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
          headerBottom: headerRect ? Math.round(headerRect.bottom) : 0,
          cardTop: cardRect ? Math.round(cardRect.top) : 0,
          cardBottom: cardRect ? Math.round(cardRect.bottom) : 0,
          bodyBottom: bodyRect ? Math.round(bodyRect.bottom) : 0,
          padBottom: Math.round(padBottom),
          bodyClipped: body ? body.scrollHeight > body.clientHeight + 1 : false,
          drawCalls: framing?.drawCalls ?? 0,
          framing,
        };
      });
      console.log(`[shots] Journey mobile ${vp.width}x${vp.height} metrics:`, journeyMobileMetrics);

      if (journeyMobileMetrics.drawCalls > 35) {
        throw new Error(
          `Mobile ${vp.width}x${vp.height} exceeded 35 draw calls on low tier: ${journeyMobileMetrics.drawCalls}`
        );
      }
      if (journeyMobileMetrics.cardTop <= journeyMobileMetrics.headerBottom + 16) {
        throw new Error(
          `Mobile ${vp.width}x${vp.height} card overlaps header: cardTop=${journeyMobileMetrics.cardTop}, headerBottom=${journeyMobileMetrics.headerBottom}`
        );
      }
      if (journeyMobileMetrics.bodyClipped) {
        throw new Error(`Mobile ${vp.width}x${vp.height} card body text is clipped`);
      }
      if (journeyMobileMetrics.padBottom < 20) {
        throw new Error(`Mobile ${vp.width}x${vp.height} padBottom < 20: ${journeyMobileMetrics.padBottom}`);
      }

      if (vp.saveShot) {
        await journeyMobilePage.screenshot({
          path: path.join(SHOTS_DIR, 'journey-mobile.png'),
          animations: 'disabled',
          timeout: 60_000,
        });
        // Also verify Room 07 fits cleanly on 390x844 without clipped lines or header overlap
        await scrollJourneyToFraction(journeyMobilePage, 0.925, 6);
        const r7m = await journeyMobilePage.evaluate(() => {
          const header = document.querySelector('[data-journey-header]');
          const card = document.querySelector('[data-journey-card]');
          const body = document.querySelector('[data-journey-card-body]');
          const hRect = header?.getBoundingClientRect();
          const cRect = card?.getBoundingClientRect();
          return {
            headerBottom: hRect ? Math.round(hRect.bottom) : 0,
            cardTop: cRect ? Math.round(cRect.top) : 0,
            bodyClipped: body ? body.scrollHeight > body.clientHeight + 1 : false,
            drawCalls: window.__journeyFraming?.drawCalls ?? 0,
          };
        });
        console.log('[shots] Journey mobile 390x844 Room 07 metrics:', r7m);
        if (r7m.cardTop <= r7m.headerBottom + 16) {
          throw new Error(`Mobile 390x844 Room 07 card overlaps header: cardTop=${r7m.cardTop}, headerBottom=${r7m.headerBottom}`);
        }
        if (r7m.bodyClipped) {
          throw new Error('Mobile 390x844 Room 07 card body text is clipped');
        }
        await journeyMobilePage.screenshot({
          path: path.join(SHOTS_DIR, 'journey-mobile-07.png'),
          animations: 'disabled',
          timeout: 60_000,
        });
      }

      await Promise.race([journeyMobileCtx.close(), new Promise((r) => setTimeout(r, 1500))]);
    }

    // 9b. Reduced motion keeps the still daylight wall, no camera ride.
    const rmCtx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 1,
      reducedMotion: 'reduce',
    });
    const rmPage = await rmCtx.newPage();
    await rmPage.goto(galleryUrl, { waitUntil: 'domcontentloaded', timeout: 60_000 });
    await rmPage.waitForSelector('[data-journey-calls] h2[aria-live="polite"]', {
      state: 'visible',
      timeout: 30_000,
    });
    await rmPage.waitForTimeout(900);
    const rmMetrics = await rmPage.evaluate(() => {
      const section = document.querySelector('[data-journey-calls]');
      return {
        hasStage: Boolean(section),
        drawCalls: Number(section?.getAttribute('data-journey-calls') || '0'),
        hasCanvas: Boolean(section?.querySelector('canvas')),
        title: section?.querySelector('h2[aria-live="polite"]')?.textContent?.trim() ?? '',
        cardVisible: Boolean(section?.querySelector('aside[aria-label]')),
      };
    });
    console.log('[shots] Reduced-motion gallery metrics:', rmMetrics);
    if (!rmMetrics.hasStage || !rmMetrics.hasCanvas) {
      throw new Error('Reduced-motion gallery lost its still wall stage');
    }
    if (rmMetrics.title !== 'The first desk' || rmMetrics.cardVisible) {
      throw new Error(`Reduced-motion gallery overlay/card state wrong: ${JSON.stringify(rmMetrics)}`);
    }
    await rmPage.screenshot({
      path: path.join(SHOTS_DIR, 'journey-reduced-motion.png'),
      animations: 'disabled',
      timeout: 60_000,
    });
    await Promise.race([rmCtx.close(), new Promise((r) => setTimeout(r, 1500))]);

    // 10. Journey No-WebGL fallback: still static prints, overlay and card work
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
    console.log(`[shots] Navigating to journey no-WebGL (${galleryUrl}, 1440x900)...`);
    await noWebglPage.goto(galleryUrl, { waitUntil: 'domcontentloaded', timeout: 60_000 });
    await noWebglPage.waitForSelector('[data-journey-calls] h2[aria-live="polite"]', {
      state: 'visible',
      timeout: 30_000,
    });
    await noWebglPage.waitForTimeout(500);
    const noWebglMetrics = await noWebglPage.evaluate(() => {
      const section = document.querySelector('[data-journey-calls]');
      return {
        hasCanvas: Boolean(section?.querySelector('canvas')),
        staticPrints: section?.querySelectorAll('[data-gallery-open]').length ?? 0,
        title: section?.querySelector('h2[aria-live="polite"]')?.textContent?.trim() ?? '',
        cardVisible: Boolean(section?.querySelector('aside[aria-label]')),
        hasCopy: Boolean(section?.querySelector('article h3')),
      };
    });
    console.log('[shots] No-WebGL gallery metrics:', noWebglMetrics);
    if (noWebglMetrics.hasCanvas || noWebglMetrics.staticPrints !== 7) {
      throw new Error(`No-WebGL gallery fallback missing the static hang: ${JSON.stringify(noWebglMetrics)}`);
    }
    if (noWebglMetrics.cardVisible) {
      throw new Error('No-WebGL gallery card showed before a print click');
    }
    if (!noWebglMetrics.hasCopy) {
      throw new Error('No-WebGL gallery lost its DOM chapter copy');
    }

    await noWebglPage.screenshot({
      path: path.join(SHOTS_DIR, 'journey-no-webgl.png'),
      fullPage: true,
      animations: 'disabled',
      timeout: 60_000,
    });

    await Promise.race([noWebglCtx.close(), new Promise((r) => setTimeout(r, 1500))]);

    // 11. Four restyled routes (1440x900 + 390x844)
    const routesCtx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 1,
    });
    const routesPage = await routesCtx.newPage();
    routesPage.on('console', (msg) => {
      if (msg.type() === 'error') {
        console.log(`[routes:error] ${msg.text()}`);
      }
    });
    routesPage.on('pageerror', (err) => {
      console.error('[routes:pageerror]', err.message);
    });

    const assertPageMetrics = async (pageObj, label) => {
      const m = await pageObj.evaluate(() => {
        const header = document.querySelector('header');
        const h1 = document.querySelector('h1');
        const headerRect = header?.getBoundingClientRect();
        const h1Rect = h1?.getBoundingClientRect();
        return {
          overflowX: document.documentElement.scrollWidth > window.innerWidth,
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
          headerBottom: headerRect ? Math.round(headerRect.bottom) : 0,
          h1Top: h1Rect ? Math.round(h1Rect.top) : 0,
          h1ClearsHeader: headerRect && h1Rect ? h1Rect.top >= headerRect.bottom + 16 : false,
        };
      });
      console.log(`[shots] ${label} metrics:`, m);
      if (m.overflowX) {
        throw new Error(`${label} has horizontal overflow: ${m.scrollWidth} > ${m.innerWidth}`);
      }
      if (!m.h1ClearsHeader) {
        throw new Error(`${label} h1 overlaps header: h1Top=${m.h1Top}, headerBottom=${m.headerBottom}`);
      }
    };

    // 11a. /projects
    console.log(`[shots] Navigating to /projects (1440x900)...`);
    await routesPage.goto(`${targetUrl}/projects`, { waitUntil: 'domcontentloaded', timeout: 60_000 });
    await routesPage.waitForSelector('h1', { state: 'visible', timeout: 30_000 });
    await routesPage.waitForTimeout(400);
    await assertPageMetrics(routesPage, 'projects-desktop');
    const allCount = await routesPage.locator('article').count();
    console.log(`[shots] /projects all count: ${allCount}`);
    await routesPage.screenshot({
      path: path.join(SHOTS_DIR, 'page-projects.png'),
      animations: 'disabled',
      timeout: 60_000,
    });

    // 11b. /projects filtered (?f=ai)
    await routesPage.getByRole('button', { name: 'AI', exact: true }).click();
    await routesPage.waitForTimeout(250);
    const filteredCount = await routesPage.locator('article').count();
    const filteredUrl = routesPage.url();
    console.log(`[shots] /projects filtered (AI): count=${filteredCount}, url=${filteredUrl}`);
    if (!filteredUrl.includes('?f=ai') || filteredCount >= allCount) {
      throw new Error(`/projects filter failed: url=${filteredUrl}, count=${filteredCount}/${allCount}`);
    }
    await routesPage.screenshot({
      path: path.join(SHOTS_DIR, 'page-projects-filtered.png'),
      animations: 'disabled',
      timeout: 60_000,
    });

    // 11c. /blog
    console.log(`[shots] Navigating to /blog (1440x900)...`);
    await routesPage.goto(`${targetUrl}/blog`, { waitUntil: 'domcontentloaded', timeout: 60_000 });
    await routesPage.waitForSelector('h1', { state: 'visible', timeout: 30_000 });
    await routesPage.waitForTimeout(400);
    await assertPageMetrics(routesPage, 'blog-desktop');
    await routesPage.screenshot({
      path: path.join(SHOTS_DIR, 'page-blog.png'),
      animations: 'disabled',
      timeout: 60_000,
    });

    // 11d. /blog/personal-ai-agent-stack (and verify code block + progress bar on scroll)
    console.log(`[shots] Navigating to /blog/personal-ai-agent-stack (1440x900)...`);
    await routesPage.goto(`${targetUrl}/blog/personal-ai-agent-stack`, { waitUntil: 'domcontentloaded', timeout: 60_000 });
    await routesPage.waitForSelector('h1', { state: 'visible', timeout: 30_000 });
    await routesPage.waitForTimeout(400);
    await assertPageMetrics(routesPage, 'post-desktop');
    const postLayout = await routesPage.evaluate(() => {
      const prose = document.querySelector('.prose');
      const proseWidth = prose ? prose.getBoundingClientRect().width : 0;
      const bodyStyle = prose ? getComputedStyle(prose) : null;
      return {
        proseWidth: Math.round(proseWidth),
        fontSize: bodyStyle?.fontSize,
        lineHeight: bodyStyle?.lineHeight,
      };
    });
    console.log('[shots] post-desktop prose:', postLayout);
    await routesPage.screenshot({
      path: path.join(SHOTS_DIR, 'page-post.png'),
      animations: 'disabled',
      timeout: 60_000,
    });

    // Quick verify of code highlighting palette (no purple) on bitbucket-mcp-server
    await routesPage.goto(`${targetUrl}/blog/bitbucket-mcp-server`, { waitUntil: 'domcontentloaded', timeout: 60_000 });
    await routesPage.waitForSelector('pre', { state: 'visible', timeout: 30_000 });
    const codeCheck = await routesPage.evaluate(() => {
      const spans = Array.from(document.querySelectorAll('pre span'));
      const hasPurple = spans.some((s) => getComputedStyle(s).color === 'rgb(198, 120, 221)');
      return { spanCount: spans.length, hasPurple };
    });
    console.log('[shots] bitbucket-mcp-server code check:', codeCheck);
    if (codeCheck.hasPurple) {
      throw new Error('Detected forbidden purple syntax color in CodeBlock');
    }

    // 11e. /photography
    console.log(`[shots] Navigating to /photography (1440x900)...`);
    await routesPage.goto(`${targetUrl}/photography`, { waitUntil: 'domcontentloaded', timeout: 60_000 });
    await routesPage.waitForSelector('h1', { state: 'visible', timeout: 30_000 });
    await routesPage.waitForTimeout(400);
    await assertPageMetrics(routesPage, 'photography-desktop');
    await routesPage.screenshot({
      path: path.join(SHOTS_DIR, 'page-photography.png'),
      animations: 'disabled',
      timeout: 60_000,
    });

    // 11f. /contact
    console.log(`[shots] Navigating to /contact (1440x900)...`);
    await routesPage.goto(`${targetUrl}/contact`, { waitUntil: 'domcontentloaded', timeout: 60_000 });
    await routesPage.waitForSelector('h1', { state: 'visible', timeout: 30_000 });
    await routesPage.waitForTimeout(400);
    await assertPageMetrics(routesPage, 'contact-desktop');
    await routesPage.screenshot({
      path: path.join(SHOTS_DIR, 'page-contact.png'),
      animations: 'disabled',
      timeout: 60_000,
    });

    await Promise.race([routesCtx.close(), new Promise((r) => setTimeout(r, 1500))]);

    // 11g. Mobile (390x844) for /projects and /blog/personal-ai-agent-stack
    const routesMobileCtx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 1,
    });
    const routesMobilePage = await routesMobileCtx.newPage();
    routesMobilePage.on('console', (msg) => {
      if (msg.type() === 'error') {
        console.log(`[routes-mobile:error] ${msg.text()}`);
      }
    });

    console.log(`[shots] Navigating to /projects mobile (390x844)...`);
    await routesMobilePage.goto(`${targetUrl}/projects`, { waitUntil: 'domcontentloaded', timeout: 60_000 });
    await routesMobilePage.waitForSelector('h1', { state: 'visible', timeout: 30_000 });
    await routesMobilePage.waitForTimeout(400);
    await assertPageMetrics(routesMobilePage, 'projects-mobile');
    await routesMobilePage.screenshot({
      path: path.join(SHOTS_DIR, 'page-projects-mobile.png'),
      animations: 'disabled',
      timeout: 60_000,
    });

    console.log(`[shots] Navigating to /blog/personal-ai-agent-stack mobile (390x844)...`);
    await routesMobilePage.goto(`${targetUrl}/blog/personal-ai-agent-stack`, { waitUntil: 'domcontentloaded', timeout: 60_000 });
    await routesMobilePage.waitForSelector('h1', { state: 'visible', timeout: 30_000 });
    await routesMobilePage.waitForTimeout(400);
    await assertPageMetrics(routesMobilePage, 'post-mobile');
    await routesMobilePage.screenshot({
      path: path.join(SHOTS_DIR, 'page-post-mobile.png'),
      animations: 'disabled',
      timeout: 60_000,
    });

    await Promise.race([routesMobileCtx.close(), new Promise((r) => setTimeout(r, 1500))]);
    console.log('[shots] Saved all screenshots to .shots/');
  } finally {
    if (browser) await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 2000))]);
    if (serverProc) serverProc.kill('SIGTERM');
  }
}

main()
  .then(() => {
    process.exit(0);
  })
  .catch((err) => {
    console.error('[shots] Fatal error:', err);
    process.exit(1);
  });
