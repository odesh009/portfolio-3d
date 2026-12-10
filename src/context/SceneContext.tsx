'use client';

import React, { createContext, useContext, useEffect, useMemo, useRef } from 'react';
import { DeviceTier, useDeviceTier } from '@/hooks/useDeviceTier';
import { useSmoothScroll } from '@/hooks/useSmoothScroll';
import {
  getScrollMetrics,
  KeyframeSectionId,
  refreshScrollLayout,
  retainScrollStore,
  SceneScrollMetrics,
} from '@/lib/scrollStore';

export type { KeyframeSectionId, SceneScrollMetrics };

export interface SceneContextValue {
  tier: DeviceTier;
  metricsRef: React.RefObject<SceneScrollMetrics>;
}

const SceneContext = createContext<SceneContextValue>({
  tier: 'none',
  metricsRef: { current: getScrollMetrics() },
});

export function SceneProvider({ children }: { children: React.ReactNode }) {
  const tier = useDeviceTier();
  useSmoothScroll({ enabled: true });

  // Points directly at the module-level scroll store metrics; updated via rAF with zero React state
  const metricsRef = useRef<SceneScrollMetrics>(getScrollMetrics());

  useEffect(() => {
    const release = retainScrollStore();
    // Refresh once after initial children layout settles
    const id = window.requestAnimationFrame(() => {
      refreshScrollLayout();
    });
    return () => {
      window.cancelAnimationFrame(id);
      release();
    };
  }, []);

  const value = useMemo<SceneContextValue>(
    () => ({
      tier,
      metricsRef,
    }),
    [tier]
  );

  return <SceneContext.Provider value={value}>{children}</SceneContext.Provider>;
}

export function useScene(): SceneContextValue {
  return useContext(SceneContext);
}
