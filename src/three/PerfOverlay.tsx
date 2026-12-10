'use client';

import React, { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { DeviceTier } from '@/hooks/useDeviceTier';

export interface PerfSample {
  fps: number;
  calls: number;
  triangles: number;
}

export interface RenderStats {
  calls: number;
  triangles: number;
}

export function PerfProbe({
  enabled,
  statsRef,
  onSample,
}: {
  enabled: boolean;
  statsRef: React.RefObject<RenderStats>;
  onSample: (sample: PerfSample) => void;
}) {
  const { gl } = useThree();
  const framesRef = useRef(0);
  const lastSampleRef = useRef(0);

  // Priority 2 runs after EffectComposer (priority 1) completes all passes
  useFrame(() => {
    if (!enabled) return;

    if (gl.info.render.calls > 0) {
      statsRef.current.calls = gl.info.render.calls;
      statsRef.current.triangles = gl.info.render.triangles;
    }
    gl.info.reset();

    const now = performance.now();
    if (lastSampleRef.current === 0) {
      lastSampleRef.current = now;
      return;
    }

    framesRef.current += 1;
    const elapsed = now - lastSampleRef.current;

    if (elapsed >= 250) {
      const fps = Math.round((framesRef.current * 1000) / elapsed);
      onSample({
        fps,
        calls: statsRef.current.calls,
        triangles: statsRef.current.triangles,
      });
      framesRef.current = 0;
      lastSampleRef.current = now;
    }
  }, 2);

  return null;
}

export function PerfOverlay({
  enabled,
  overlayRef,
  tier,
}: {
  enabled: boolean;
  overlayRef: React.RefObject<HTMLDivElement | null>;
  tier: DeviceTier;
}) {
  if (!enabled) return null;

  return (
    <div
      ref={overlayRef}
      className="fixed bottom-4 right-4 z-50 pointer-events-none select-none rounded-md border border-[#3DDC84]/25 bg-[#07090A]/85 px-3 py-2 font-mono text-[11px] leading-relaxed text-[#EDEFEA]/85 backdrop-blur-sm"
      aria-hidden="true"
    >
      <div className="flex items-center gap-3">
        <span>
          FPS <strong data-perf="fps" className="text-[#3DDC84]">0</strong>
        </span>
        <span>
          CALLS <strong data-perf="calls" className="text-[#E0A46A]">0</strong>
        </span>
        <span>
          TRIS <strong data-perf="tris">0</strong>
        </span>
        <span>
          TIER <strong className="uppercase text-[#3DDC84]">{tier}</strong>
        </span>
      </div>
    </div>
  );
}
