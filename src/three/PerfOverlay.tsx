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

  // Default priority 0 so R3F's built-in render loop stays active; reads stats from previous frame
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
  });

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
      style={{ right: 16, bottom: 16, fontSize: 10 }}
      className="fixed z-50 pointer-events-none select-none whitespace-nowrap rounded border border-[#d8d2c7] bg-[#F2EFE9]/92 px-2.5 py-1 font-mono text-[10px] leading-none text-[#101214] backdrop-blur-sm"
      aria-hidden="true"
    >
      <div className="flex items-center gap-1.5">
        <span>
          FPS <strong data-perf="fps" className="text-[#101214]">0</strong>
        </span>
        <span aria-hidden="true">·</span>
        <span>
          CALLS <strong data-perf="calls" className="text-[#B87333]">0</strong>
        </span>
        <span aria-hidden="true">·</span>
        <span>
          TRI <strong data-perf="tris">0</strong>
        </span>
        <span aria-hidden="true">·</span>
        <span>
          TIER <strong className="uppercase text-[#2F5BFF]">{tier}</strong>
        </span>
      </div>
    </div>
  );
}
