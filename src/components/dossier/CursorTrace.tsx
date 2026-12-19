'use client';

import { useEffect, useRef } from 'react';

interface PathSample {
  x: number;
  y: number;
  t: number;
}

interface Particle {
  life: number;
}

interface TrailStyle {
  path: { life: number };
  spawn: { life: number };
}

interface TrailOptions {
  size: number;
  amount: number;
}

type StopTrail = () => void;

// Holographic cyan & sapphire gradient stops along the streak ribbon.
const TRAIL_COLORS = ['#22D3EE', '#38BDF8', '#60A5FA'] as const;
const PATH_LIFE_MS = 520;
const MAX_DPR = 2;

/**
 * Pointer ribbon ported from Prakash Collective's trail script. The canvas is
 * fixed above the page, the path is one smoothed quadratic polyline, and the
 * particle spawner is deliberately inert: no dots, no pointerdown burst.
 */
export function CursorTrace() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const style: TrailStyle = {
      path: { life: PATH_LIFE_MS },
      // Dots are off: a particle would be born with p.life = 0.
      spawn: { life: 0 },
    };

    const path: PathSample[] = [];
    const parts: Particle[] = [];

    const pcTrail = (trailStyle: TrailStyle, options: TrailOptions): StopTrail => {
      const { size } = options;
      let width = 0;
      let height = 0;
      let rafId = 0;

      const clear = () => ctx.clearRect(0, 0, width, height);

      const resize = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
        width = window.innerWidth;
        height = window.innerHeight;
        canvas.width = Math.max(1, Math.round(width * dpr));
        canvas.height = Math.max(1, Math.round(height * dpr));
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        clear();
      };

      const midpoint = (a: PathSample, b: PathSample) => ({
        x: (a.x + b.x) / 2,
        y: (a.y + b.y) / 2,
      });

      const drawPath = (now: number): boolean => {
        if (path.length < 2) return false;

        const segments = path.length - 1;
        let drew = false;

        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.shadowColor = 'rgba(34, 211, 238, 0.55)';
        ctx.shadowBlur = 10;

        for (let i = 0; i < segments; i += 1) {
          const sample = path[i];
          const next = path[i + 1];
          const age = now - sample.t;
          const alpha = 1 - age / trailStyle.path.life;
          if (alpha <= 0) continue;

          // No sine wobble: the actual sample is the control point and the
          // endpoints are the midpoints of consecutive samples.
          const start = i === 0 ? sample : midpoint(path[i - 1], sample);
          const end = i === segments - 1 ? next : midpoint(sample, next);
          const k = (i + 1) / segments;
          const color = TRAIL_COLORS[Math.min(TRAIL_COLORS.length - 1, Math.floor((1 - k) * TRAIL_COLORS.length))];

          ctx.globalAlpha = Math.min(1, alpha * 0.92);
          ctx.strokeStyle = color;
          ctx.lineWidth = 10 * size * k + 1.25;
          ctx.beginPath();
          ctx.moveTo(start.x, start.y);
          ctx.quadraticCurveTo(sample.x, sample.y, end.x, end.y);
          ctx.stroke();
          drew = true;
        }

        ctx.shadowBlur = 0;
        ctx.globalAlpha = 1;
        return drew;
      };

      const drawSpawn = () => {
        // `add()` is never called (spawn life is 0), so `parts` stays empty;
        // this loop is only the structural no-op that keeps dots deleted.
        for (let i = parts.length - 1; i >= 0; i -= 1) {
          const p = parts[i];
          p.life = 0;
          if (p.life <= 0) parts.splice(i, 1);
        }
      };

      const frame = (now: number) => {
        rafId = 0;

        while (path.length > 0 && now - path[0].t >= trailStyle.path.life) {
          path.shift();
        }

        drawSpawn();
        clear();
        const drewPath = drawPath(now);

        // Nothing alive means no reason to keep the rAF loop running.
        if (!drewPath && parts.length === 0) return;

        rafId = requestAnimationFrame(frame);
      };

      const ensureFrame = () => {
        if (rafId === 0 && path.length > 1) {
          rafId = requestAnimationFrame(frame);
        }
      };

      const onPointerMove = (event: PointerEvent) => {
        const now = performance.now();
        // Avoid straight-line jumps between separate touch taps on Windows touchscreens.
        if (
          event.pointerType === 'touch' &&
          path.length > 0 &&
          now - path[path.length - 1].t > 120
        ) {
          path.length = 0;
        }
        path.push({ x: event.clientX, y: event.clientY, t: now });
        ensureFrame();
      };

      const stop: StopTrail = () => {
        if (rafId !== 0) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
        window.removeEventListener('resize', resize);
        window.removeEventListener('pointermove', onPointerMove);
        clear();
      };

      resize();
      window.addEventListener('resize', resize);
      window.addEventListener('pointermove', onPointerMove, { passive: true });

      return stop;
    };

    return pcTrail(style, { size: 0.35, amount: 0.4 });
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 9999,
      }}
    />
  );
}
