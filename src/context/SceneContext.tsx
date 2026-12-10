'use client';

import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { DeviceTier, useDeviceTier } from '@/hooks/useDeviceTier';
import { useSmoothScroll } from '@/hooks/useSmoothScroll';

export interface SceneScrollMetrics {
  progress: number;
  heroProgress: number;
  section: string;
}

export interface SceneContextValue {
  progress: number;
  heroProgress: number;
  section: string;
  tier: DeviceTier;
  metricsRef: React.RefObject<SceneScrollMetrics>;
}

const initialMetrics: SceneScrollMetrics = {
  progress: 0,
  heroProgress: 0,
  section: 'hero',
};

const SceneContext = createContext<SceneContextValue>({
  progress: 0,
  heroProgress: 0,
  section: 'hero',
  tier: 'none',
  metricsRef: { current: initialMetrics },
});

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function measureScroll(): SceneScrollMetrics {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return initialMetrics;
  }

  const scrollY = window.scrollY;
  const docHeight = document.documentElement.scrollHeight - window.innerHeight;
  const progress = docHeight > 0 ? clamp01(scrollY / docHeight) : 0;

  const heroEl = document.getElementById('hero');
  const heroHeight = heroEl ? Math.max(heroEl.offsetHeight, window.innerHeight) : window.innerHeight;
  const heroProgress = clamp01(scrollY / heroHeight);

  const sections = document.querySelectorAll<HTMLElement>('[data-nav-section]');
  const triggerY = window.innerHeight * 0.45;
  let activeSection = 'hero';

  sections.forEach((el) => {
    const rect = el.getBoundingClientRect();
    if (rect.top <= triggerY) {
      const id = el.getAttribute('data-nav-section');
      if (id) {
        activeSection = id;
      }
    }
  });

  return { progress, heroProgress, section: activeSection };
}

export function SceneProvider({ children }: { children: React.ReactNode }) {
  const tier = useDeviceTier();
  useSmoothScroll({ enabled: true });

  const metricsRef = useRef<SceneScrollMetrics>({ ...initialMetrics });
  const [state, setState] = useState<SceneScrollMetrics>(initialMetrics);

  useEffect(() => {
    let rafId = 0;

    const syncMetrics = () => {
      rafId = 0;
      const next = measureScroll();
      metricsRef.current = next;

      setState((prev) => {
        if (
          Math.abs(prev.progress - next.progress) < 0.001 &&
          Math.abs(prev.heroProgress - next.heroProgress) < 0.001 &&
          prev.section === next.section
        ) {
          return prev;
        }
        return next;
      });
    };

    const scheduleSync = () => {
      const next = measureScroll();
      metricsRef.current = next;
      if (!rafId) {
        rafId = window.requestAnimationFrame(syncMetrics);
      }
    };

    syncMetrics();
    window.addEventListener('scroll', scheduleSync, { passive: true });
    window.addEventListener('resize', scheduleSync, { passive: true });

    return () => {
      window.removeEventListener('scroll', scheduleSync);
      window.removeEventListener('resize', scheduleSync);
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, []);

  const value = useMemo<SceneContextValue>(
    () => ({
      progress: state.progress,
      heroProgress: state.heroProgress,
      section: state.section,
      tier,
      metricsRef,
    }),
    [state.progress, state.heroProgress, state.section, tier]
  );

  return <SceneContext.Provider value={value}>{children}</SceneContext.Provider>;
}

export function useScene(): SceneContextValue {
  return useContext(SceneContext);
}
