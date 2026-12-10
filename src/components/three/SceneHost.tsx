'use client';

import React, { useCallback, useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { useScene } from '@/context/SceneContext';

const SceneRoot = dynamic(() => import('@/three/SceneRoot'), {
  ssr: false,
});

/**
 * Designed static poster fallback rendered when WebGL2 is unavailable,
 * reduced motion / data-saver is active, or the 3D canvas encounters an error.
 */
function StaticFallbackPoster() {
  return (
    <div
      className="relative h-full w-full overflow-hidden bg-[#07090A]"
      aria-hidden="true"
    >
      {/* Upper-left volumetric studio key wash */}
      <div
        className="absolute -left-[15%] -top-[20%] h-[85vh] w-[85vw] rounded-full opacity-35 blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(237,239,234,0.12) 0%, rgba(15,26,22,0.28) 45%, transparent 72%)',
        }}
      />

      {/* Deep living green ambient core glow */}
      <div
        className="absolute right-[8%] top-1/2 h-[540px] w-[540px] -translate-y-1/2 rounded-full blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(61,220,132,0.16) 0%, rgba(15,26,22,0.45) 45%, transparent 72%)',
        }}
      />

      {/* Subtle warm copper rim glow */}
      <div
        className="absolute bottom-[12%] right-[14%] h-[300px] w-[300px] rounded-full blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(224,164,106,0.12) 0%, transparent 70%)',
        }}
      />

      {/* Precision SVG Seed prism silhouette */}
      <svg
        className="absolute right-[6%] top-1/2 hidden h-[420px] w-[320px] -translate-y-1/2 opacity-90 lg:block xl:right-[12%]"
        viewBox="0 0 320 420"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="seedBody" x1="60" y1="40" x2="260" y2="380" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#162822" stopOpacity="0.92" />
            <stop offset="50%" stopColor="#0F1A16" stopOpacity="0.96" />
            <stop offset="100%" stopColor="#07090A" stopOpacity="0.98" />
          </linearGradient>
          <linearGradient id="copperRim" x1="70" y1="60" x2="250" y2="60" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#B87333" stopOpacity="0.35" />
            <stop offset="50%" stopColor="#E0A46A" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#B87333" stopOpacity="0.35" />
          </linearGradient>
          <radialGradient id="coreGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#3DDC84" stopOpacity="0.65" />
            <stop offset="65%" stopColor="#3DDC84" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#3DDC84" stopOpacity="0" />
          </radialGradient>
        </defs>

        <g transform="rotate(-8 160 210)">
          {/* Prism body */}
          <path
            d="M90 66 L160 44 L230 66 L246 92 L246 328 L230 354 L160 376 L90 354 L74 328 L74 92 Z"
            fill="url(#seedBody)"
            stroke="#22362E"
            strokeWidth="1.2"
          />
          {/* Inner facet verticals */}
          <line x1="126" y1="56" x2="126" y2="364" stroke="#1E3129" strokeWidth="1" />
          <line x1="194" y1="56" x2="194" y2="364" stroke="#1E3129" strokeWidth="1" />

          {/* Top & bottom copper rims */}
          <path d="M84 82 L160 60 L236 82" stroke="url(#copperRim)" strokeWidth="2" strokeLinecap="round" />
          <path d="M84 338 L160 360 L236 338" stroke="url(#copperRim)" strokeWidth="2" strokeLinecap="round" />

          {/* Living green core */}
          <ellipse cx="160" cy="210" rx="46" ry="74" fill="url(#coreGlow)" />
          <path
            d="M160 156 L184 210 L160 264 L136 210 Z"
            fill="#0F1A16"
            stroke="#3DDC84"
            strokeOpacity="0.55"
            strokeWidth="1.2"
          />

          {/* Etched copper & living-green PCB hairlines */}
          <path d="M104 120 V172 L118 186 V248" stroke="#E0A46A" strokeOpacity="0.45" strokeWidth="1.2" />
          <path d="M148 110 V168 L160 180 V242" stroke="#3DDC84" strokeOpacity="0.6" strokeWidth="1.3" />
          <path d="M214 134 V204 L200 218 V292" stroke="#E0A46A" strokeOpacity="0.4" strokeWidth="1.2" />
          <circle cx="104" cy="120" r="2.5" fill="#E0A46A" fillOpacity="0.6" />
          <circle cx="148" cy="110" r="2.5" fill="#3DDC84" fillOpacity="0.75" />
          <circle cx="200" cy="292" r="2.5" fill="#E0A46A" fillOpacity="0.55" />
        </g>

        {/* Ground reflection hairline */}
        <ellipse cx="160" cy="396" rx="95" ry="6" fill="#0F1A16" fillOpacity="0.8" />
      </svg>
    </div>
  );
}

export function SceneHost() {
  const { tier } = useScene();
  const [shouldMountCanvas, setShouldMountCanvas] = useState(false);
  const [hasFirstFrame, setHasFirstFrame] = useState(false);
  const [hasError, setHasError] = useState(false);

  // Defer mounting the Three.js chunk until after initial paint
  useEffect(() => {
    if (tier === 'none' || hasError) {
      return;
    }

    type WindowWithIdle = Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    const win = window as WindowWithIdle;
    let idleId: number | undefined;
    let timeoutId: ReturnType<typeof setTimeout> | undefined;

    if (typeof win.requestIdleCallback === 'function') {
      idleId = win.requestIdleCallback(
        () => {
          setShouldMountCanvas(true);
        },
        { timeout: 350 }
      );
    } else {
      timeoutId = setTimeout(() => {
        setShouldMountCanvas(true);
      }, 80);
    }

    return () => {
      if (idleId !== undefined && typeof win.cancelIdleCallback === 'function') {
        win.cancelIdleCallback(idleId);
      }
      if (timeoutId !== undefined) {
        clearTimeout(timeoutId);
      }
    };
  }, [tier, hasError]);

  const handleFirstFrame = useCallback(() => {
    setHasFirstFrame(true);
  }, []);

  const handleError = useCallback(() => {
    setHasError(true);
  }, []);

  const show3D = tier !== 'none' && !hasError;

  return (
    <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-[#07090A]">
      {/* Poster remains visible underneath until WebGL fades in, and permanently when tier === 'none' */}
      <div
        className={`absolute inset-0 transition-opacity duration-700 ease-out ${
          show3D && hasFirstFrame ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <StaticFallbackPoster />
      </div>

      {show3D && shouldMountCanvas && (
        <div
          className={`absolute inset-0 transition-opacity duration-700 ease-out ${
            hasFirstFrame ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <SceneRoot onFirstFrame={handleFirstFrame} onError={handleError} />
        </div>
      )}
    </div>
  );
}
