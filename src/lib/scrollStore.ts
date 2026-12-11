'use client';

import { useSyncExternalStore } from 'react';

export type KeyframeSectionId =
  | 'hero'
  | 'desk'
  | 'rack'
  | 'bench'
  | 'wall'
  | 'library'
  | 'door';

export interface SceneScrollMetrics {
  progress: number;
  heroProgress: number;
  section: string;
  sectionProgress: Record<KeyframeSectionId, number>;
  transitions: {
    heroToDesk: number;
    deskToRack: number;
    rackToBench: number;
    benchToWall: number;
    wallToLibrary: number;
    libraryToDoor: number;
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
  deskTop: number;
  rackTop: number;
  benchTop: number;
  wallTop: number;
  libraryTop: number;
  doorTop: number;
  doorHeight: number;
  navSections: Array<{ id: string; top: number }>;
}

const DEFAULT_SECTION_PROGRESS: Record<KeyframeSectionId, number> = {
  hero: 0,
  desk: 0,
  rack: 0,
  bench: 0,
  wall: 0,
  library: 0,
  door: 0,
};

const metrics: SceneScrollMetrics = {
  progress: 0,
  heroProgress: 0,
  section: 'hero',
  sectionProgress: { ...DEFAULT_SECTION_PROGRESS },
  transitions: {
    heroToDesk: 0,
    deskToRack: 0,
    rackToBench: 0,
    benchToWall: 0,
    wallToLibrary: 0,
    libraryToDoor: 0,
  },
};

const cachedLayout: CachedLayout = {
  vh: 900,
  docHeight: 1,
  heroHeight: 900,
  deskTop: 900,
  rackTop: 1800,
  benchTop: 2700,
  wallTop: 3600,
  libraryTop: 4500,
  doorTop: 5400,
  doorHeight: 900,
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
  cachedLayout.deskTop = measureSectionTop('desk', cachedLayout.heroHeight);
  cachedLayout.rackTop = measureSectionTop('rack', cachedLayout.deskTop + vh);
  cachedLayout.benchTop = measureSectionTop('bench', cachedLayout.rackTop + vh);
  cachedLayout.wallTop = measureSectionTop('wall', cachedLayout.benchTop + vh);
  cachedLayout.libraryTop = measureSectionTop('library', cachedLayout.wallTop + vh);
  cachedLayout.doorTop = measureSectionTop('contact', cachedLayout.libraryTop + vh);
  cachedLayout.doorHeight = measureSectionHeight('contact', vh);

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

  if (cachedLayout.navSections.length === 0) {
    refreshScrollLayout();
  }

  const scrollY = window.scrollY;
  const {
    vh,
    docHeight,
    heroHeight,
    deskTop,
    rackTop,
    benchTop,
    wallTop,
    libraryTop,
    doorTop,
    doorHeight,
    navSections,
  } = cachedLayout;

  metrics.progress = clamp01(scrollY / docHeight);
  metrics.heroProgress = clamp01(scrollY / heroHeight);

  const sDeskStart = deskTop - vh * 0.35;
  const sRackStart = rackTop - vh * 0.35;
  const sBenchStart = benchTop - vh * 0.35;
  const sWallStart = wallTop - vh * 0.35;
  const sLibraryStart = libraryTop - vh * 0.35;
  const sDoorStart = doorTop - vh * 0.35;
  const sDoorEnd = doorTop + doorHeight * 0.65;

  const blendHalf = vh * 0.28;
  metrics.transitions.heroToDesk = smoothstep(sDeskStart - blendHalf, sDeskStart + blendHalf, scrollY);
  metrics.transitions.deskToRack = smoothstep(sRackStart - blendHalf, sRackStart + blendHalf, scrollY);
  metrics.transitions.rackToBench = smoothstep(sBenchStart - blendHalf, sBenchStart + blendHalf, scrollY);
  metrics.transitions.benchToWall = smoothstep(sWallStart - blendHalf, sWallStart + blendHalf, scrollY);
  metrics.transitions.wallToLibrary = smoothstep(sLibraryStart - blendHalf, sLibraryStart + blendHalf, scrollY);
  metrics.transitions.libraryToDoor = smoothstep(sDoorStart - blendHalf, sDoorStart + blendHalf, scrollY);

  metrics.sectionProgress.hero = metrics.heroProgress;
  metrics.sectionProgress.desk = clamp01((scrollY - sDeskStart) / Math.max(sRackStart - sDeskStart, 1));
  metrics.sectionProgress.rack = clamp01((scrollY - sRackStart) / Math.max(sBenchStart - sRackStart, 1));
  metrics.sectionProgress.bench = clamp01((scrollY - sBenchStart) / Math.max(sWallStart - sBenchStart, 1));
  metrics.sectionProgress.wall = clamp01((scrollY - sWallStart) / Math.max(sLibraryStart - sWallStart, 1));
  metrics.sectionProgress.library = clamp01((scrollY - sLibraryStart) / Math.max(sDoorStart - sLibraryStart, 1));
  metrics.sectionProgress.door = clamp01((scrollY - sDoorStart) / Math.max(sDoorEnd - sDoorStart, 1));

  const triggerY = scrollY + vh * 0.45;
  let activeSection = 'hero';
  for (let i = 0; i < navSections.length; i++) {
    if (navSections[i].top <= triggerY) {
      activeSection = navSections[i].id;
    }
  }
  metrics.section = activeSection;

  const isScrolled = scrollY > 40;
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
