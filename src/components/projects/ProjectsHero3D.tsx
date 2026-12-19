'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { InteractiveStage } from '@/components/three/InteractiveStage';
import type {
  ContributionDay,
  GitHubContributionData,
} from '@/lib/githubContributions';

export type ProjectSceneMode = 'all' | 'ai' | 'enterprise' | 'cloud' | 'agritech';
export type CommitTheme = 'github' | 'copper';

const GITHUB_PALETTE = ['#102033', '#0E4429', '#006D32', '#26A641', '#39D353'];
const COPPER_PALETTE = ['#0D1D33', '#0B3B5E', '#0284C7', '#22D3EE', '#7DD3FC'];

function CommitSkylineBoard({
  days,
  theme,
  pulseMode,
  waveToken,
  hoveredIdx,
  selectedIdx,
  onHoverIdx,
  onSelectIdx,
}: {
  days: ContributionDay[];
  theme: CommitTheme;
  pulseMode: ProjectSceneMode;
  waveToken: number;
  hoveredIdx: number | null;
  selectedIdx: number | null;
  onHoverIdx: (idx: number | null) => void;
  onSelectIdx: (idx: number) => void;
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const reticleRef = useRef<THREE.Mesh>(null);
  const sweepLineRef = useRef<THREE.Mesh>(null);

  const count = days.length;
  const maxCol = useMemo(
    () => Math.max(52, ...days.map((d) => d.col)),
    [days]
  );

  // Dimensions sized cleanly so all 53 weeks fit comfortably with margin inside 4:3 frame
  const cellPitch = 0.056;
  const barSize = 0.044;
  const boardW = (maxCol + 1) * cellPitch + 0.2;
  const boardD = 7 * cellPitch + 0.2;

  const basePlinthGeo = useMemo(
    () => new RoundedBoxGeometry(boardW + 0.14, 0.12, boardD + 0.14, 2, 0.025),
    [boardW, boardD]
  );
  const deckGeo = useMemo(
    () => new RoundedBoxGeometry(boardW, 0.05, boardD, 2, 0.015),
    [boardW, boardD]
  );

  useEffect(() => {
    return () => {
      basePlinthGeo.dispose();
      deckGeo.dispose();
    };
  }, [basePlinthGeo, deckGeo]);

  const barCoords = useMemo(() => {
    return days.map((d) => {
      const x = (d.col - maxCol / 2) * cellPitch;
      const z = (d.row - 3) * cellPitch;
      // Smooth height curve: 0 -> 0.024 flush tile; active 1..38 -> 0.12..0.92 tower
      const baseHeight =
        d.count <= 0
          ? 0.024
          : Math.min(0.92, 0.11 + Math.sqrt(d.count) * 0.132);
      return { x, z, baseHeight, day: d };
    });
  }, [days, maxCol]);

  // Animated wave & ripple state
  const waveStartRef = useRef<number>(0);
  const rippleOriginRef = useRef<{ x: number; z: number; time: number } | null>(
    null
  );

  useEffect(() => {
    waveStartRef.current = performance.now();
  }, [waveToken]);

  const paletteColors = useMemo(() => {
    const src = theme === 'copper' ? COPPER_PALETTE : GITHUB_PALETTE;
    return src.map((hex) => new THREE.Color(hex));
  }, [theme]);

  const modeAccent = useMemo(() => {
    if (pulseMode === 'enterprise' || pulseMode === 'cloud') {
      return new THREE.Color('#6B8CFF');
    }
    if (pulseMode === 'agritech') return new THREE.Color('#43D98B');
    return new THREE.Color(theme === 'copper' ? '#22D3EE' : '#56E370');
  }, [pulseMode, theme]);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const tempColor = useMemo(() => new THREE.Color(), []);

  // Pre-seed instance matrices and colors on mount so Three.js compiles USE_INSTANCING_COLOR on frame 0
  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh || count === 0) return;
    for (let i = 0; i < count; i++) {
      const { x, z, baseHeight, day } = barCoords[i];
      dummy.position.set(x, 0.09 + baseHeight / 2, z);
      dummy.scale.set(1, Math.max(0.02, baseHeight), 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      const lvl = THREE.MathUtils.clamp(day.level, 0, 4);
      mesh.setColorAt(i, paletteColors[lvl]);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    // Update bounding volume so raycasting picks all outer Week 1 & Week 52 columns accurately
    mesh.computeBoundingBox();
    mesh.computeBoundingSphere();
  }, [barCoords, count, dummy, paletteColors]);

  useFrame((state) => {
    const mesh = meshRef.current;
    if (!mesh || count === 0) return;

    const t = state.clock.elapsedTime;
    const elapsedWave = (performance.now() - waveStartRef.current) / 1000;
    const ripple = rippleOriginRef.current;
    const rippleAge = ripple ? (performance.now() - ripple.time) / 1000 : 99;

    // Continuous slow chronological sweep line across all 53 weeks
    const sweepCol = ((t * 5.2) % (maxCol + 14)) - 7;
    if (sweepLineRef.current) {
      const sweepX = (sweepCol - maxCol / 2) * cellPitch;
      sweepLineRef.current.position.x = sweepX;
      sweepLineRef.current.visible = sweepCol >= -1 && sweepCol <= maxCol + 1;
    }

    const activeIdx = hoveredIdx ?? selectedIdx;

    for (let i = 0; i < count; i++) {
      const { x, z, baseHeight, day } = barCoords[i];

      // Intro / replay rise wave left -> right across weeks
      const colDelay = day.col * 0.018 + day.row * 0.012;
      const riseProgress = THREE.MathUtils.clamp((elapsedWave - colDelay) / 0.42, 0, 1);
      // Cubic ease-out
      const easedRise = 1 - Math.pow(1 - riseProgress, 3);

      // Ambient scanner bump on active commit days
      const distToSweep = Math.abs(day.col - sweepCol);
      const sweepGlow =
        day.count > 0 && distToSweep < 2.8
          ? (1 - distToSweep / 2.8) * 0.16
          : 0;

      // Radial click ripple wave
      let rippleLift = 0;
      let rippleTint = 0;
      if (ripple && rippleAge < 1.8) {
        const dist = Math.hypot(x - ripple.x, z - ripple.z);
        const front = rippleAge * 1.9;
        const delta = Math.abs(dist - front);
        if (delta < 0.28) {
          const factor = (1 - delta / 0.28) * Math.max(0, 1 - rippleAge / 1.8);
          rippleLift = factor * (day.count > 0 ? 0.22 : 0.07);
          rippleTint = factor * 0.75;
        }
      }

      const isFocus = activeIdx === i;
      const h =
        (0.022 + (baseHeight - 0.022) * easedRise) *
          (1 + sweepGlow + (isFocus ? 0.22 : 0)) +
        rippleLift;

      dummy.position.set(x, 0.09 + h / 2, z);
      dummy.scale.set(
        isFocus ? 1.16 : 1,
        Math.max(0.02, h),
        isFocus ? 1.16 : 1
      );
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);

      // Per-bar color with hover/ripple/scanner illumination
      const lvl = THREE.MathUtils.clamp(day.level, 0, 4);
      tempColor.copy(paletteColors[lvl]);
      if (isFocus) {
        tempColor.lerp(new THREE.Color('#FFFFFF'), 0.35);
      } else if (rippleTint > 0.01 || sweepGlow > 0.02) {
        tempColor.lerp(modeAccent, Math.min(0.85, rippleTint + sweepGlow * 2.2));
      }
      mesh.setColorAt(i, tempColor);
    }

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

    // Position selection reticle cleanly around hovered or selected bar
    if (reticleRef.current) {
      if (activeIdx !== null && barCoords[activeIdx]) {
        const target = barCoords[activeIdx];
        reticleRef.current.visible = true;
        reticleRef.current.position.x = THREE.MathUtils.lerp(
          reticleRef.current.position.x,
          target.x,
          0.35
        );
        reticleRef.current.position.z = THREE.MathUtils.lerp(
          reticleRef.current.position.z,
          target.z,
          0.35
        );
      } else {
        reticleRef.current.visible = false;
      }
    }
  });

  const barGeo = useMemo(
    () => new RoundedBoxGeometry(barSize, 1, barSize, 1, 0.006),
    [barSize]
  );

  useEffect(() => {
    return () => {
      barGeo.dispose();
    };
  }, [barGeo]);

  return (
    <group position={[0, -0.18, 0]}>
      {/* Grounded matte obsidian plinth with holo-cyan rim */}
      <mesh geometry={basePlinthGeo} position={[0, 0.0, 0]} receiveShadow>
        <meshStandardMaterial color="#060D1D" roughness={0.55} metalness={0.45} />
      </mesh>
      <mesh position={[0, 0.062, 0]}>
        <boxGeometry args={[boardW + 0.08, 0.01, boardD + 0.08]} />
        <meshStandardMaterial color="#22D3EE" emissive="#0891B2" emissiveIntensity={0.65} roughness={0.28} metalness={0.82} />
      </mesh>
      <mesh geometry={deckGeo} position={[0, 0.08, 0]} receiveShadow>
        <meshStandardMaterial color="#0A162C" roughness={0.45} metalness={0.4} />
      </mesh>

      {/* Corner holographic emitter pins */}
      {[
        [-boardW / 2 + 0.06, -boardD / 2 + 0.06],
        [boardW / 2 - 0.06, -boardD / 2 + 0.06],
        [-boardW / 2 + 0.06, boardD / 2 - 0.06],
        [boardW / 2 - 0.06, boardD / 2 - 0.06],
      ].map(([cx, cz], i) => (
        <mesh key={i} position={[cx, 0.11, cz]}>
          <cylinderGeometry args={[0.018, 0.018, 0.018, 12]} />
          <meshStandardMaterial color="#22D3EE" emissive="#22D3EE" emissiveIntensity={0.5} roughness={0.25} metalness={0.85} />
        </mesh>
      ))}

      {/* Subtle glowing sweep scanner line across weeks */}
      <mesh ref={sweepLineRef} position={[0, 0.112, 0]}>
        <boxGeometry args={[0.012, 0.006, 7 * cellPitch + 0.04]} />
        <meshBasicMaterial
          color={theme === 'copper' ? '#22D3EE' : '#39D353'}
          transparent
          opacity={0.55}
          toneMapped={false}
        />
      </mesh>

      {/* Selection reticle */}
      <mesh ref={reticleRef} position={[0, 0.115, 0]} visible={false}>
        <boxGeometry args={[barSize + 0.022, 0.012, barSize + 0.022]} />
        <meshBasicMaterial color="#F3F2EE" wireframe toneMapped={false} />
      </mesh>

      {/* 366 Instanced Commit Bars */}
      <instancedMesh
        ref={meshRef}
        args={[barGeo, undefined, count]}
        castShadow
        receiveShadow
        onPointerMove={(e) => {
          e.stopPropagation();
          if (typeof e.instanceId === 'number') {
            onHoverIdx(e.instanceId);
            document.body.style.cursor = 'pointer';
          }
        }}
        onPointerOut={() => {
          onHoverIdx(null);
          document.body.style.cursor = '';
        }}
        onClick={(e) => {
          e.stopPropagation();
          if (typeof e.instanceId === 'number' && barCoords[e.instanceId]) {
            const target = barCoords[e.instanceId];
            rippleOriginRef.current = {
              x: target.x,
              z: target.z,
              time: performance.now(),
            };
            onSelectIdx(e.instanceId);
          }
        }}
      >
        <meshStandardMaterial
          roughness={0.34}
          metalness={0.18}
          envMapIntensity={0.85}
        />
      </instancedMesh>
    </group>
  );
}

export default function ProjectsHero3D({
  mode,
  githubStats,
}: {
  mode: ProjectSceneMode;
  hoveredTitle?: string | null;
  githubStats: GitHubContributionData;
}) {
  const [theme, setTheme] = useState<CommitTheme>('copper');
  const [waveToken, setWaveToken] = useState<number>(1);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(() => {
    const peakIdx = githubStats.days.findIndex(
      (d) => d.date === githubStats.peakDay.date
    );
    return peakIdx >= 0 ? peakIdx : null;
  });

  // Trigger a fresh shimmer wave whenever filter or project hover changes
  useEffect(() => {
    setWaveToken((t) => t + 1);
  }, [mode]);

  const inspectIdx = hoveredIdx ?? selectedIdx;
  const inspectedDay =
    inspectIdx !== null && githubStats.days[inspectIdx]
      ? githubStats.days[inspectIdx]
      : githubStats.peakDay;

  return (
    <div className="relative h-[260px] sm:h-[300px] w-full overflow-hidden border border-[var(--line)] bg-[#050C1B]">
      <InteractiveStage
        cameraPosition={[2.28, 1.54, 2.38]}
        fov={35}
        target={[0.06, 0.14, 0]}
        shadowY={-0.25}
        minPolarAngle={Math.PI * 0.14}
        maxPolarAngle={Math.PI * 0.47}
        ariaLabel="Interactive 3D GitHub contribution skyline for odesh009"
      >
        <CommitSkylineBoard
          days={githubStats.days}
          theme={theme}
          pulseMode={mode}
          waveToken={waveToken}
          hoveredIdx={hoveredIdx}
          selectedIdx={selectedIdx}
          onHoverIdx={setHoveredIdx}
          onSelectIdx={setSelectedIdx}
        />
      </InteractiveStage>

      {/* Top-Left Live Inspected Commit / Summary Readout */}
      <div className="pointer-events-none absolute left-3 top-3 max-w-[70%] border border-[var(--line)] bg-[#030712]/88 px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.13em] text-[var(--ink-70)] backdrop-blur-sm">
        <div className="flex items-center gap-1.5 text-[var(--ink)]">
          <span
            className={`inline-block h-1.5 w-1.5 rounded-full ${
              theme === 'copper' ? 'bg-[#22D3EE]' : 'bg-[#39D353]'
            }`}
          />
          <span>
            {hoveredIdx !== null
              ? `${inspectedDay.date} · ${inspectedDay.count} ${
                  inspectedDay.count === 1 ? 'CONTRIBUTION' : 'CONTRIBUTIONS'
                }`
              : `@${githubStats.username} · ${githubStats.totalContributions} COMMITS / YR`}
          </span>
        </div>
        <div className="mt-0.5 text-[9px] tracking-[0.12em] text-[var(--ink-50)]">
          {hoveredIdx !== null
            ? `WEEK ${inspectedDay.col + 1} · LEVEL ${inspectedDay.level}/4 · CLICK TO RIPPLE`
            : `PEAK ${githubStats.peakDay.count} (${githubStats.peakDay.date}) · ${githubStats.bestStreak}D STREAK`}
        </div>
      </div>

      {/* Top-Right Theme & Wave Replay Controls */}
      <div className="absolute right-3 top-3 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() =>
            setTheme((t) => (t === 'github' ? 'copper' : 'github'))
          }
          className="border border-[var(--line)] bg-[#030712]/88 px-2 py-1 font-mono text-[9.5px] uppercase tracking-[0.12em] text-[var(--ink-70)] hover:border-[var(--copper)] hover:text-[var(--ink)] transition-colors cursor-pointer backdrop-blur-sm"
          title="Switch commit graph palette"
        >
          {theme === 'github' ? 'GitHub' : 'Holo'}
        </button>
        <button
          type="button"
          onClick={() => setWaveToken((t) => t + 1)}
          className="border border-[var(--line)] bg-[#030712]/88 px-2 py-1 font-mono text-[9.5px] uppercase tracking-[0.12em] text-[var(--ink-70)] hover:border-[var(--copper)] hover:text-[var(--ink)] transition-colors cursor-pointer backdrop-blur-sm"
          title="Replay contribution wave"
        >
          Wave
        </button>
      </div>

      {/* Bottom Interactive Legend & Profile Link */}
      <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
        <a
          href={`https://github.com/${githubStats.username}`}
          target="_blank"
          rel="noopener noreferrer"
          className="pointer-events-auto border border-[var(--line)] bg-[#030712]/88 px-2.5 py-1 font-mono text-[9.5px] uppercase tracking-[0.13em] text-[var(--ink-70)] hover:border-[var(--copper)] hover:text-[var(--copper)] transition-colors backdrop-blur-sm"
        >
          github.com/{githubStats.username} ↗
        </a>
        <div className="border border-[var(--line)] bg-[#030712]/88 px-2.5 py-1 font-mono text-[9.5px] uppercase tracking-[0.13em] text-[var(--ink-50)] backdrop-blur-sm">
          Hover bar · Click to ripple · Drag
        </div>
      </div>
    </div>
  );
}
