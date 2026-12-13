'use client';

import { useEffect, useRef } from 'react';

const SAMPLE_COUNT = 28;
const WIDTH_NEWEST = 1.6;
const WIDTH_OLDEST = 0.4;
const ALPHA_NEWEST = 0.55;
const FADE_MS = 700;
const DAMPING = 18;
const FRAME_MS = 16;
const COPPER = '#C97A46';

interface TraceSample {
  x: number;
  y: number;
  t: number;
}

const EXCLUDED_SELECTOR = [
  'input',
  'textarea',
  'select',
  '[contenteditable]:not([contenteditable="false"])',
  '[role="dialog"]',
  '[aria-modal="true"]',
  '[data-cursor-trace="off"]',
].join(', ');

function isPointerOnModalOrInput(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return target.closest(EXCLUDED_SELECTOR) !== null;
}

/**
 * Hand-drawn ink trail for the home dossier. A fixed, click-through canvas
 * sits above the page content but beneath the sticky nav. Samples live in a
 * preallocated ring buffer so the rAF loop allocates nothing per frame.
 */
export function CursorTrace() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const coarsePointer = window.matchMedia('(pointer: coarse)');

    // Ring buffer: 28 preallocated samples, written in place forever.
    const samples: TraceSample[] = [];
    for (let i = 0; i < SAMPLE_COUNT; i += 1) {
      samples.push({ x: 0, y: 0, t: 0 });
    }

    let head = -1;
    let sampleCount = 0;
    let rafId = 0;
    let lastDrawAt = 0;
    let lastFrameAt = 0;
    let drawnX = 0;
    let drawnY = 0;
    let viewportWidth = 0;
    let viewportHeight = 0;

    const isEnabled = () =>
      !reducedMotion.matches && !coarsePointer.matches && !document.hidden;

    const clearCanvas = () => {
      ctx.clearRect(0, 0, viewportWidth, viewportHeight);
    };

    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      viewportWidth = window.innerWidth;
      viewportHeight = window.innerHeight;
      canvas.width = Math.max(1, Math.round(viewportWidth * dpr));
      canvas.height = Math.max(1, Math.round(viewportHeight * dpr));
      canvas.style.width = `${viewportWidth}px`;
      canvas.style.height = `${viewportHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      clearCanvas();
    };

    const drawFrame = (now: number): boolean => {
      clearCanvas();
      if (sampleCount === 0) return false;

      const newest = samples[head];
      const idle = now - newest.t;
      const fade = idle <= 0 ? 1 : Math.max(0, 1 - idle / FADE_MS);

      if (fade <= 0) {
        sampleCount = 0;
        return false;
      }

      const frameDelta =
        lastFrameAt === 0 ? 0 : Math.max(0, (now - lastFrameAt) / 1000);
      lastFrameAt = now;
      const ease = 1 - Math.exp(-DAMPING * frameDelta);
      drawnX += (newest.x - drawnX) * ease;
      drawnY += (newest.y - drawnY) * ease;

      const oldest = (head - sampleCount + 1 + SAMPLE_COUNT) % SAMPLE_COUNT;
      const segments = sampleCount - 1;

      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = COPPER;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      let prevX = 0;
      let prevY = 0;

      for (let k = 0; k < sampleCount; k += 1) {
        const sample = samples[(oldest + k) % SAMPLE_COUNT];
        // The newest point is the damped head, not the raw sample.
        const x = k === sampleCount - 1 ? drawnX : sample.x;
        const y = k === sampleCount - 1 ? drawnY : sample.y;

        if (k > 0) {
          const t = segments === 1 ? 1 : (k - 1) / (segments - 1);
          ctx.globalAlpha = ALPHA_NEWEST * t * fade;
          ctx.lineWidth = WIDTH_OLDEST + (WIDTH_NEWEST - WIDTH_OLDEST) * t;
          ctx.beginPath();
          ctx.moveTo(prevX, prevY);
          ctx.lineTo(x, y);
          ctx.stroke();
        }

        prevX = x;
        prevY = y;
      }

      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      return true;
    };

    const tick = (now: number) => {
      rafId = 0;

      if (!isEnabled()) {
        sampleCount = 0;
        clearCanvas();
        return;
      }

      // Cap the loop at 60 fps; rAF may fire faster on high-refresh screens.
      if (now - lastDrawAt < FRAME_MS) {
        rafId = requestAnimationFrame(tick);
        return;
      }

      lastDrawAt = now;
      if (drawFrame(now)) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const ensureFrame = () => {
      if (rafId === 0 && isEnabled()) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      // Mouse and pen only — touch must never leave ink.
      if (event.pointerType !== 'mouse' && event.pointerType !== 'pen') return;
      if (!isEnabled()) return;

      if (isPointerOnModalOrInput(event.target)) {
        // Drop the trail before it can paint over a field or the story drawer.
        sampleCount = 0;
        clearCanvas();
        return;
      }

      const now = performance.now();

      // If the previous stroke has fully faded, start a fresh one rather than
      // connecting from a stale position.
      if (sampleCount > 0 && now - samples[head].t > FADE_MS) {
        sampleCount = 0;
      }

      head = (head + 1) % SAMPLE_COUNT;
      const sample = samples[head];
      sample.x = event.clientX;
      sample.y = event.clientY;
      sample.t = now;

      if (sampleCount === 0) {
        drawnX = event.clientX;
        drawnY = event.clientY;
        lastFrameAt = now;
      }
      if (sampleCount < SAMPLE_COUNT) sampleCount += 1;

      ensureFrame();
    };

    const syncEnabled = () => {
      if (isEnabled()) return;
      sampleCount = 0;
      clearCanvas();
      if (rafId !== 0) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('visibilitychange', syncEnabled);
    reducedMotion.addEventListener('change', syncEnabled);
    coarsePointer.addEventListener('change', syncEnabled);

    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('visibilitychange', syncEnabled);
      reducedMotion.removeEventListener('change', syncEnabled);
      coarsePointer.removeEventListener('change', syncEnabled);
      if (rafId !== 0) cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30 h-full w-full"
    />
  );
}
