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

export type KeyframeSectionId = 'hero' | 'signal' | 'systems' | 'cloud' | 'ground';

export interface SceneScrollMetrics {
  progress: number;
  heroProgress: number;
  section: string;
  sectionProgress: Record<KeyframeSectionId, number>;
  transitions: {
    heroToSignal: number;
    signalToSystems: number;
    systemsToCloud: number;
    cloudToGround: number;
  };
}

export interface SceneContextValue {
  progress: number;
  heroProgress: number;
  section: string;
  tier: DeviceTier;
  metricsRef: React.RefObject<SceneScrollMetrics>;
}

const DEFAULT_SECTION_PROGRESS: Record<KeyframeSectionId, number> = {
  hero: 0,
  signal: 0,
  systems: 0,
  cloud: 0,
  ground: 0,
};

const initialMetrics: SceneScrollMetrics = {
  progress: 0,
  heroProgress: 0,
  section: 'hero',
  sectionProgress: { ...DEFAULT_SECTION_PROGRESS },
  transitions: {
    heroToSignal: 0,
    signalToSystems: 0,
    systemsToCloud: 0,
    cloudToGround: 0,
  },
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

function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge1 <= edge0) return x >= edge1 ? 1 : 0;
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function measureSectionTop(id: string, fallback: number): number {
  const el = document.getElementById(id);
  if (!el) return fallback;
  return el.getBoundingClientRect().top + window.scrollY;
}

function measureSectionHeight(id: string, fallback: number): number {
  const el = document.getElementById(id);
  if (!el) return fallback;
  return Math.max(el.offsetHeight, fallback);
}

function measureScroll(target: SceneScrollMetrics): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return;
  }

  const scrollY = window.scrollY;
  const vh = Math.max(window.innerHeight, 1);
  const docHeight = document.documentElement.scrollHeight - vh;
  target.progress = docHeight > 0 ? clamp01(scrollY / docHeight) : 0;

  const heroHeight = measureSectionHeight('hero', vh);
  target.heroProgress = clamp01(scrollY / heroHeight);

  const signalTop = measureSectionTop('signal', heroHeight);
  const systemsTop = measureSectionTop('systems', signalTop + vh);
  const cloudTop = measureSectionTop('cloud', systemsTop + vh);
  const groundTop = measureSectionTop('ground', cloudTop + vh);
  const groundHeight = measureSectionHeight('ground', vh);

  // Transition gates centered around when each section arrives in the upper-mid viewport
  const s1Start = signalTop - vh * 0.42;
  const s2Start = systemsTop - vh * 0.42;
  const s3Start = cloudTop - vh * 0.42;
  const s4Start = groundTop - vh * 0.42;
  const s4End = groundTop + groundHeight * 0.65;

  const blendHalf = vh * 0.24;
  target.transitions.heroToSignal = smoothstep(s1Start - blendHalf, s1Start + blendHalf, scrollY);
  target.transitions.signalToSystems = smoothstep(s2Start - blendHalf, s2Start + blendHalf, scrollY);
  target.transitions.systemsToCloud = smoothstep(s3Start - blendHalf, s3Start + blendHalf, scrollY);
  target.transitions.cloudToGround = smoothstep(s4Start - blendHalf, s4Start + blendHalf, scrollY);

  target.sectionProgress.hero = target.heroProgress;
  target.sectionProgress.signal = clamp01((scrollY - s1Start) / Math.max(s2Start - s1Start, 1));
  target.sectionProgress.systems = clamp01((scrollY - s2Start) / Math.max(s3Start - s2Start, 1));
  target.sectionProgress.cloud = clamp01((scrollY - s3Start) / Math.max(s4Start - s3Start, 1));
  target.sectionProgress.ground = clamp01((scrollY - s4Start) / Math.max(s4End - s4Start, 1));

  const sections = document.querySelectorAll<HTMLElement>('[data-nav-section]');
  const triggerY = vh * 0.45;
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

  target.section = activeSection;
}

export function SceneProvider({ children }: { children: React.ReactNode }) {
  const tier = useDeviceTier();
  useSmoothScroll({ enabled: true });

  const metricsRef = useRef<SceneScrollMetrics>({
    progress: 0,
    heroProgress: 0,
    section: 'hero',
    sectionProgress: { ...DEFAULT_SECTION_PROGRESS },
    transitions: {
      heroToSignal: 0,
      signalToSystems: 0,
      systemsToCloud: 0,
      cloudToGround: 0,
    },
  });
  const [state, setState] = useState<{
    progress: number;
    heroProgress: number;
    section: string;
  }>({
    progress: 0,
    heroProgress: 0,
    section: 'hero',
  });

  useEffect(() => {
    let rafId = 0;

    const syncMetrics = () => {
      rafId = 0;
      const m = metricsRef.current;
      measureScroll(m);

      setState((prev) => {
        if (
          Math.abs(prev.progress - m.progress) < 0.004 &&
          Math.abs(prev.heroProgress - m.heroProgress) < 0.004 &&
          prev.section === m.section
        ) {
          return prev;
        }
        return {
          progress: m.progress,
          heroProgress: m.heroProgress,
          section: m.section,
        };
      });
    };

    const scheduleSync = () => {
      measureScroll(metricsRef.current);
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
