'use client';

import { useEffect, useSyncExternalStore } from 'react';

export type DeviceTier = 'high' | 'low' | 'still' | 'none';
export type DeviceTierReason =
  | 'webgl2'
  | 'reduced-motion'
  | 'save-data'
  | 'low-cores'
  | 'mobile'
  | 'ok'
  | 'override';

export interface SceneDebugInfo {
  tier: DeviceTier;
  reason: DeviceTierReason;
  webgl2: boolean;
  dpr: number;
  reducedMotion: boolean;
}

declare global {
  interface Window {
    __scene?: SceneDebugInfo;
  }
}

interface NavigatorWithDeviceInfo extends Navigator {
  deviceMemory?: number;
  connection?: {
    saveData?: boolean;
  };
}

let cachedWebGL2Support: boolean | null = null;
let hasLoggedSceneMount = false;

function hasWebGL2(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }
  if (cachedWebGL2Support !== null) {
    return cachedWebGL2Support;
  }
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    cachedWebGL2Support = Boolean(gl);
    if (gl) {
      const loseContext = gl.getExtension('WEBGL_lose_context');
      loseContext?.loseContext();
    }
  } catch {
    cachedWebGL2Support = false;
  }
  return cachedWebGL2Support;
}

function parseTierOverride(): DeviceTier | null {
  if (typeof window === 'undefined') return null;
  const param = new URLSearchParams(window.location.search).get('tier');
  if (param === 'high' || param === 'low' || param === 'still' || param === 'none') {
    return param;
  }
  return null;
}

export function computeDeviceTierInfo(): SceneDebugInfo {
  if (typeof window === 'undefined') {
    return {
      tier: 'none',
      reason: 'webgl2',
      webgl2: false,
      dpr: 1,
      reducedMotion: false,
    };
  }

  const webgl2 = hasWebGL2();
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const nav = navigator as NavigatorWithDeviceInfo;
  const saveData = nav.connection?.saveData === true;

  let tier: DeviceTier;
  let reason: DeviceTierReason;

  const override = parseTierOverride();
  if (override !== null) {
    tier = override;
    reason = 'override';
  } else if (!webgl2) {
    tier = 'none';
    reason = 'webgl2';
  } else if (reducedMotion) {
    tier = 'still';
    reason = 'reduced-motion';
  } else if (saveData) {
    tier = 'still';
    reason = 'save-data';
  } else {
    const lowMemory = nav.deviceMemory !== undefined && nav.deviceMemory <= 4;
    const lowCores =
      typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency <= 4;
    const mobileViewport =
      window.innerWidth < 768 ||
      (window.matchMedia('(pointer: coarse)').matches && window.innerWidth < 1024);

    if (lowMemory || lowCores) {
      tier = 'low';
      reason = 'low-cores';
    } else if (mobileViewport) {
      tier = 'low';
      reason = 'mobile';
    } else {
      tier = 'high';
      reason = 'ok';
    }
  }

  const rawDpr = window.devicePixelRatio || 1;
  const dpr = tier === 'none' ? 1 : Math.min(rawDpr, tier === 'high' ? 2 : 1.5);

  return {
    tier,
    reason,
    webgl2,
    dpr,
    reducedMotion,
  };
}

function computeDeviceTier(): DeviceTier {
  return computeDeviceTierInfo().tier;
}

function subscribe(callback: () => void): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }

  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const pointerQuery = window.matchMedia('(pointer: coarse)');

  window.addEventListener('resize', callback, { passive: true });
  motionQuery.addEventListener('change', callback);
  pointerQuery.addEventListener('change', callback);

  return () => {
    window.removeEventListener('resize', callback);
    motionQuery.removeEventListener('change', callback);
    pointerQuery.removeEventListener('change', callback);
  };
}

function getServerSnapshot(): DeviceTier {
  return 'none';
}

export function useDeviceTier(): DeviceTier {
  const tier = useSyncExternalStore(subscribe, computeDeviceTier, getServerSnapshot);

  useEffect(() => {
    const info = computeDeviceTierInfo();
    window.__scene = info;
    if (!hasLoggedSceneMount) {
      hasLoggedSceneMount = true;
      console.info(`[scene] tier=${info.tier} reason=${info.reason}`);
    }
  }, [tier]);

  return tier;
}
