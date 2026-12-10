'use client';

import { useSyncExternalStore } from 'react';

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

export interface NavScrollSnapshot {
  isScrolled: boolean;
  activeSection: string;
}

interface CachedLayout {
  vh: number;
  docHeight: number;
  heroHeight: number;
  signalTop: number;
  systemsTop: number;
  cloudTop: number;
  groundTop: number;
  groundHeight: number;
  navSections: Array<{ id: string; top: number }>;
}

const DEFAULT_SECTION_PROGRESS: Record<KeyframeSectionId, number> = {
  hero: 0,
  signal: 0,
  systems: 0,
  cloud: 0,
  ground: 0,
};

const metrics: SceneScrollMetrics = {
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

const cachedLayout: CachedLayout = {
  vh: 900,
  docHeight: 1,
  heroHeight: 900,
  signalTop: 900,
  systemsTop: 1800,
  cloudTop: 2700,
  groundTop: 3600,
  groundHeight: 900,
  navSections: [],
};

let navSnapshot: NavScrollSnapshot = {
  isScrolled: false,
  activeSection: 'hero',
};

const SERVER_NAV_SNAPSHOT: NavScrollSnapshot = {
  isScrolled: false,
  activeSection: 'hero',
};

const listeners = new Set<() => void>();
let refCount = 0;
let rafId = 0;
let resizeObserver: ResizeObserver | null = null;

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

export function refreshScrollLayout(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return;
  }

  const vh = Math.max(window.innerHeight, 1);
  cachedLayout.vh = vh;
  cachedLayout.docHeight = Math.max(document.documentElement.scrollHeight - vh, 1);
  cachedLayout.heroHeight = measureSectionHeight('hero', vh);
  cachedLayout.signalTop = measureSectionTop('signal', cachedLayout.heroHeight);
  cachedLayout.systemsTop = measureSectionTop('systems', cachedLayout.signalTop + vh);
  cachedLayout.cloudTop = measureSectionTop('cloud', cachedLayout.systemsTop + vh);
  cachedLayout.groundTop = measureSectionTop('ground', cachedLayout.cloudTop + vh);
  cachedLayout.groundHeight = measureSectionHeight('ground', vh);

  const sections = document.querySelectorAll<HTMLElement>('[data-nav-section]');
  const list: Array<{ id: string; top: number }> = [];
  sections.forEach((el) => {
    const id = el.getAttribute('data-nav-section');
    if (id) {
      list.push({
        id,
        top: el.getBoundingClientRect().top + window.scrollY,
      });
    }
  });
  cachedLayout.navSections = list;
}

function updateMetricsFromScroll(): void {
  if (typeof window === 'undefined') {
    return;
  }

  // If DOM section list wasn't populated yet (e.g. initial mount order), refresh once
  if (cachedLayout.navSections.length === 0) {
    refreshScrollLayout();
  }

  const scrollY = window.scrollY;
  const {
    vh,
    docHeight,
    heroHeight,
    signalTop,
    systemsTop,
    cloudTop,
    groundTop,
    groundHeight,
    navSections,
  } = cachedLayout;

  metrics.progress = clamp01(scrollY / docHeight);
  metrics.heroProgress = clamp01(scrollY / heroHeight);

  // Transition gates centered around when each section arrives in the viewport
  const s1Start = signalTop - vh * 0.35;
  const s2Start = systemsTop - vh * 0.35;
  const s3Start = cloudTop - vh * 0.35;
  const s4Start = groundTop - vh * 0.35;
  const s4End = groundTop + groundHeight * 0.65;

  const blendHalf = vh * 0.28;
  metrics.transitions.heroToSignal = smoothstep(s1Start - blendHalf, s1Start + blendHalf, scrollY);
  metrics.transitions.signalToSystems = smoothstep(s2Start - blendHalf, s2Start + blendHalf, scrollY);
  metrics.transitions.systemsToCloud = smoothstep(s3Start - blendHalf, s3Start + blendHalf, scrollY);
  metrics.transitions.cloudToGround = smoothstep(s4Start - blendHalf, s4Start + blendHalf, scrollY);

  metrics.sectionProgress.hero = metrics.heroProgress;
  metrics.sectionProgress.signal = clamp01((scrollY - s1Start) / Math.max(s2Start - s1Start, 1));
  metrics.sectionProgress.systems = clamp01((scrollY - s2Start) / Math.max(s3Start - s2Start, 1));
  metrics.sectionProgress.cloud = clamp01((scrollY - s3Start) / Math.max(s4Start - s3Start, 1));
  metrics.sectionProgress.ground = clamp01((scrollY - s4Start) / Math.max(s4End - s4Start, 1));

  const triggerY = scrollY + vh * 0.45;
  let activeSection = 'hero';
  for (let i = 0; i < navSections.length; i++) {
    if (navSections[i].top <= triggerY) {
      activeSection = navSections[i].id;
    }
  }
  metrics.section = activeSection;

  const isScrolled = scrollY > 50;
  if (navSnapshot.isScrolled !== isScrolled || navSnapshot.activeSection !== activeSection) {
    navSnapshot = { isScrolled, activeSection };
    listeners.forEach((listener) => listener());
  }
}

function flushScrollFrame(): void {
  rafId = 0;
  updateMetricsFromScroll();
}

function scheduleScrollUpdate(): void {
  if (rafId === 0 && typeof window !== 'undefined') {
    rafId = window.requestAnimationFrame(flushScrollFrame);
  }
}

function handleResize(): void {
  refreshScrollLayout();
  scheduleScrollUpdate();
}

function attachListeners(): void {
  if (typeof window === 'undefined') return;
  refreshScrollLayout();
  updateMetricsFromScroll();

  window.addEventListener('scroll', scheduleScrollUpdate, { passive: true });
  window.addEventListener('resize', handleResize, { passive: true });

  if (typeof ResizeObserver !== 'undefined' && document.body) {
    resizeObserver = new ResizeObserver(() => {
      refreshScrollLayout();
      scheduleScrollUpdate();
    });
    resizeObserver.observe(document.body);
  }
}

function detachListeners(): void {
  if (typeof window === 'undefined') return;
  window.removeEventListener('scroll', scheduleScrollUpdate);
  window.removeEventListener('resize', handleResize);
  if (resizeObserver) {
    resizeObserver.disconnect();
    resizeObserver = null;
  }
  if (rafId !== 0) {
    window.cancelAnimationFrame(rafId);
    rafId = 0;
  }
}

export function retainScrollStore(): () => void {
  if (refCount === 0) {
    attachListeners();
  }
  refCount += 1;

  return () => {
    refCount = Math.max(0, refCount - 1);
    if (refCount === 0) {
      detachListeners();
    }
  };
}

export function getScrollMetrics(): SceneScrollMetrics {
  return metrics;
}

function subscribeNav(listener: () => void): () => void {
  listeners.add(listener);
  const release = retainScrollStore();
  return () => {
    listeners.delete(listener);
    release();
  };
}

function getNavSnapshot(): NavScrollSnapshot {
  return navSnapshot;
}

function getServerNavSnapshot(): NavScrollSnapshot {
  return SERVER_NAV_SNAPSHOT;
}

export function useNavScrollSnapshot(): NavScrollSnapshot {
  return useSyncExternalStore(subscribeNav, getNavSnapshot, getServerNavSnapshot);
}
