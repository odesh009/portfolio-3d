'use client';

import { useSyncExternalStore } from 'react';

export type DeviceTier = 'high' | 'low' | 'none';

interface NavigatorWithDeviceInfo extends Navigator {
  deviceMemory?: number;
  connection?: {
    saveData?: boolean;
  };
}

let cachedWebGL2Support: boolean | null = null;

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

function computeDeviceTier(): DeviceTier {
  if (typeof window === 'undefined') {
    return 'none';
  }

  if (!hasWebGL2()) {
    return 'none';
  }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reducedMotion) {
    return 'none';
  }

  const nav = navigator as NavigatorWithDeviceInfo;
  if (nav.connection?.saveData === true) {
    return 'none';
  }

  const lowMemory = nav.deviceMemory !== undefined && nav.deviceMemory <= 4;
  const lowCores =
    typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency <= 4;
  const mobileViewport =
    window.innerWidth < 768 ||
    (window.matchMedia('(pointer: coarse)').matches && window.innerWidth < 1024);

  if (lowMemory || lowCores || mobileViewport) {
    return 'low';
  }

  return 'high';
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
  return useSyncExternalStore(subscribe, computeDeviceTier, getServerSnapshot);
}
