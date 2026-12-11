'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { useScene } from '@/context/SceneContext';

const SceneRoot = dynamic(() => import('@/three/SceneRoot'), {
  ssr: false,
});

/**
 * Designed static light poster fallback rendered over the z-0 giant typography
 * when WebGL2 is unavailable, reduced motion / data-saver is active, or WebGL errors.
 */
function StaticFallbackPoster() {
  return (
    <div
      className="relative h-full w-full overflow-hidden pointer-events-none"
      aria-hidden="true"
    >
      {/* Subtle studio desk & rack architectural vector silhouette overlapping the giant type */}
      <svg
        className="absolute left-1/2 bottom-[8%] w-[min(92vw,920px)] -translate-x-1/2 opacity-95"
        viewBox="0 0 920 420"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Floor oval shadow */}
        <ellipse cx="460" cy="378" rx="370" ry="28" fill="#DED8CC" fillOpacity="0.65" />

        {/* Low back wall */}
        <rect x="130" y="76" width="620" height="236" rx="10" fill="#E6E1D7" stroke="#D8D2C7" strokeWidth="1.5" />

        {/* Wall portrait frame */}
        <rect x="350" y="102" width="132" height="104" rx="4" fill="#DCD5C7" />
        <rect x="386" y="114" width="60" height="60" rx="3" fill="#B87333" />
        <rect x="392" y="120" width="48" height="48" fill="#2A2D32" />

        {/* Low shelf left */}
        <rect x="150" y="218" width="142" height="92" rx="6" fill="#272A30" />
        <rect x="146" y="212" width="150" height="10" rx="4" fill="#EAE5DB" />
        <rect x="236" y="196" width="42" height="16" rx="3" fill="#2C3036" />
        <circle cx="250" cy="192" r="5" fill="#3DDC84" />
        <circle cx="264" cy="190" r="5" fill="#2E8B57" />

        {/* Desk pedestals & slab */}
        <rect x="322" y="228" width="46" height="98" rx="4" fill="#26292E" />
        <rect x="528" y="228" width="46" height="98" rx="4" fill="#26292E" />
        <rect x="304" y="218" width="288" height="12" rx="5" fill="#EDE9E0" stroke="#D8D2C7" strokeWidth="1" />

        {/* Monitors */}
        <rect x="366" y="152" width="84" height="52" rx="4" fill="#1C1F24" />
        <rect x="371" y="157" width="74" height="42" fill="#0D1014" />
        <line x1="380" y1="170" x2="432" y2="170" stroke="#3DDC84" strokeWidth="2" />
        <line x1="380" y1="180" x2="424" y2="180" stroke="#E0A46A" strokeWidth="2" />

        <rect x="462" y="152" width="84" height="52" rx="4" fill="#1C1F24" />
        <rect x="467" y="157" width="74" height="42" fill="#0D1014" />
        <circle cx="486" cy="178" r="7" stroke="#2F5BFF" strokeWidth="2" />
        <circle cx="522" cy="178" r="7" stroke="#3DDC84" strokeWidth="2" />
        <line x1="493" y1="178" x2="515" y2="178" stroke="#3DDC84" strokeWidth="2" />

        {/* Copper chair */}
        <rect x="412" y="246" width="52" height="54" rx="10" fill="#C66B35" />
        <rect x="404" y="286" width="68" height="14" rx="6" fill="#C66B35" />
        <rect x="434" y="300" width="8" height="28" fill="#22252A" />

        {/* Server rack right */}
        <rect x="658" y="108" width="94" height="218" rx="6" fill="#17191D" />
        <rect x="668" y="124" width="74" height="16" rx="2" fill="#242830" />
        <rect x="668" y="148" width="74" height="16" rx="2" fill="#242830" />
        <rect x="668" y="172" width="74" height="16" rx="2" fill="#242830" />
        <circle cx="678" cy="132" r="2.5" fill="#3DDC84" />
        <circle cx="688" cy="132" r="2.5" fill="#E0A46A" />
        <circle cx="678" cy="156" r="2.5" fill="#3DDC84" />
        <circle cx="688" cy="156" r="2.5" fill="#2F5BFF" />
        <circle cx="678" cy="180" r="2.5" fill="#3DDC84" />
      </svg>
    </div>
  );
}

export function SceneHost() {
  const { tier } = useScene();
  const [shouldMountCanvas, setShouldMountCanvas] = useState(false);
  const [isCanvasMounted, setIsCanvasMounted] = useState(false);
  const [hasFirstFrame, setHasFirstFrame] = useState(false);
  const [hasError, setHasError] = useState(false);
  const fadeLoggedRef = useRef(false);
  const firstFrameLoggedRef = useRef(false);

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

  // Fade canvas to opacity 1 on mount, with a 1.5s first-frame fallback
  useEffect(() => {
    if (!shouldMountCanvas || tier === 'none' || hasError) {
      return;
    }

    const rafId = window.requestAnimationFrame(() => {
      setIsCanvasMounted(true);
    });

    const fallbackId = window.setTimeout(() => {
      setHasFirstFrame(true);
    }, 1500);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(fallbackId);
    };
  }, [shouldMountCanvas, tier, hasError]);

  const handleFirstFrame = useCallback(() => {
    if (!firstFrameLoggedRef.current) {
      firstFrameLoggedRef.current = true;
      console.info('[scene] firstFrame');
    }
    setHasFirstFrame(true);
  }, []);

  const handleError = useCallback(() => {
    setHasError(true);
  }, []);

  const show3D = tier !== 'none' && !hasError;
  const isCanvasVisible = show3D && (isCanvasMounted || hasFirstFrame);

  useEffect(() => {
    if (isCanvasVisible && !fadeLoggedRef.current) {
      fadeLoggedRef.current = true;
      console.info('[scene] fade-in');
    }
  }, [isCanvasVisible]);

  return (
    <div className="fixed inset-0 z-[1] pointer-events-none overflow-hidden">
      {/* Static light poster remains visible until WebGL fades in, and permanently when tier === 'none' */}
      <div
        className={`absolute inset-0 transition-opacity duration-500 ease-out ${
          isCanvasVisible ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <StaticFallbackPoster />
      </div>

      {show3D && shouldMountCanvas && (
        <div
          className={`absolute inset-0 transition-opacity duration-500 ease-out ${
            isCanvasVisible ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <SceneRoot onFirstFrame={handleFirstFrame} onError={handleError} />
        </div>
      )}
    </div>
  );
}
