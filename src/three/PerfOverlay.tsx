'use client';

import React, { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { DeviceTier } from '@/hooks/useDeviceTier';

export interface PerfStats {
  fps: number;
  calls: number;
  triangles: number;
}

export function PerfProbe({
  enabled,
  onStats,
}: {
  enabled: boolean;
  onStats: (stats: PerfStats) => void;
}) {
  const { gl } = useThree();
  const framesRef = useRef(0);
  const lastSampleRef = useRef(0);

  useFrame(() => {
    if (!enabled) return;

    const now = performance.now();
    if (lastSampleRef.current === 0) {
      lastSampleRef.current = now;
      return;
    }

    framesRef.current += 1;
    const elapsed = now - lastSampleRef.current;

    if (elapsed >= 400) {
      const fps = Math.round((framesRef.current * 1000) / elapsed);
      onStats({
        fps,
        calls: gl.info.render.calls,
        triangles: gl.info.render.triangles,
      });
      framesRef.current = 0;
      lastSampleRef.current = now;
    }
  });

  return null;
}

export function PerfOverlay({
  enabled,
  stats,
  tier,
}: {
  enabled: boolean;
  stats: PerfStats;
  tier: DeviceTier;
}) {
  if (!enabled) return null;

  return (
    <div
      className="fixed bottom-4 left-4 z-50 pointer-events-none select-none rounded-md border border-[#3DDC84]/25 bg-[#07090A]/85 px-3 py-2 font-mono text-[11px] leading-relaxed text-[#EDEFEA]/85 backdrop-blur-sm"
      aria-hidden="true"
    >
      <div className="flex items-center gap-3">
        <span>
          FPS <strong className="text-[#3DDC84]">{stats.fps}</strong>
        </span>
        <span>
          CALLS <strong className="text-[#E0A46A]">{stats.calls}</strong>
        </span>
        <span>
          TRIS <strong>{stats.triangles.toLocaleString()}</strong>
        </span>
        <span>
          TIER <strong className="uppercase text-[#3DDC84]">{tier}</strong>
        </span>
      </div>
    </div>
  );
}
