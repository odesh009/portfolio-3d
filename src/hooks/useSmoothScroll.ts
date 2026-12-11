'use client';

import { useEffect } from 'react';
import Lenis from 'lenis';

interface UseSmoothScrollOptions {
  enabled?: boolean;
}

const expoOut = (t: number): number => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t));

export function useSmoothScroll({ enabled = true }: UseSmoothScrollOptions = {}): void {
  useEffect(() => {
    if (!enabled || typeof window === 'undefined') {
      return;
    }

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      return;
    }

    // Prevent CSS scroll-behavior: smooth on <html> from fighting Lenis interpolation
    const html = document.documentElement;
    const prevScrollBehavior = html.style.scrollBehavior;
    html.style.scrollBehavior = 'auto';

    // Lenis v1.3 uses syncTouch (default false) instead of legacy smoothTouch: false
    const lenis = new Lenis({
      smoothWheel: true,
      syncTouch: false,
      duration: 1.25,
      easing: expoOut,
      wheelMultiplier: 0.9,
      anchors: true,
      autoRaf: false,
    });

    let rafId = 0;

    const tick = (time: number) => {
      if (!document.hidden) {
        lenis.raf(time);
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else if (!rafId) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    if (!document.hidden) {
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
      lenis.destroy();
      html.style.scrollBehavior = prevScrollBehavior;
    };
  }, [enabled]);
}
