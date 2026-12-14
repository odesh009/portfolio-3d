'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { InteractiveStage } from '@/components/three/InteractiveStage';
import {
  DualMonitors,
  Rack,
  SeedlingTray,
  SoilProbe,
  Terminal,
} from '@/three/props';
import { AnimatedWeatherMast } from '@/components/three/AnimatedRealObjects';

export type ProjectSceneMode = 'all' | 'ai' | 'enterprise' | 'cloud' | 'agritech';

/**
 * Physical bus trace on the grounded architecture board carrying live data packets.
 */
function DataBus({
  start,
  end,
  color,
  burst,
  count = 4,
}: {
  start: [number, number, number];
  end: [number, number, number];
  color: string;
  burst: boolean;
  count?: number;
}) {
  const dotsRef = useRef<Array<THREE.Mesh | null>>([]);
  const { curve, tubeGeo } = useMemo(() => {
    const p0 = new THREE.Vector3(...start);
    const p2 = new THREE.Vector3(...end);
    const mid = p0.clone().lerp(p2, 0.5);
    mid.y += 0.025;
    const c = new THREE.CatmullRomCurve3([p0, mid, p2]);
    return { curve: c, tubeGeo: new THREE.TubeGeometry(c, 24, 0.012, 8, false) };
  }, [start, end]);

  useEffect(() => () => tubeGeo.dispose(), [tubeGeo]);
  const scratch = useMemo(() => new THREE.Vector3(), []);

  useFrame((state) => {
    const speed = burst ? 0.95 : 0.36;
    const t = state.clock.elapsedTime * speed;
    dotsRef.current.forEach((m, i) => {
      if (!m) return;
      curve.getPointAt((t + i / count) % 1, scratch);
      m.position.copy(scratch);
    });
  });

  return (
    <group>
      <mesh geometry={tubeGeo}>
        <meshStandardMaterial
          color="#232832"
          emissive={color}
          emissiveIntensity={burst ? 0.65 : 0.22}
          roughness={0.35}
          metalness={0.5}
        />
      </mesh>
      {Array.from({ length: count }).map((_, i) => (
        <mesh
          key={i}
          ref={(el) => {
            dotsRef.current[i] = el;
          }}
        >
          <sphereGeometry args={[burst ? 0.032 : 0.022, 10, 10]} />
          <meshBasicMaterial color={color} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * AI Pipeline: Grounded Input Terminal -> Mechanical MCP Boundary Gate -> Rotating 3-Tier Memory Platter Stack
 */
function AgenticPipelineRig({ burst }: { burst: boolean }) {
  const gateLeftRef = useRef<THREE.Mesh>(null);
  const gateRightRef = useRef<THREE.Mesh>(null);
  const platterRefs = useRef<Array<THREE.Mesh | null>>([]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const dt = Math.min(delta, 0.05);
    const gap = burst ? 0.14 : 0.08 + Math.sin(t * 2.2) * 0.035;
    if (gateLeftRef.current) {
      gateLeftRef.current.position.z = THREE.MathUtils.damp(
        gateLeftRef.current.position.z,
        -gap,
        8,
        dt
      );
    }
    if (gateRightRef.current) {
      gateRightRef.current.position.z = THREE.MathUtils.damp(
        gateRightRef.current.position.z,
        gap,
        8,
        dt
      );
    }
    platterRefs.current.forEach((p, idx) => {
      if (!p) return;
      p.rotation.y += dt * (burst ? 3.4 : 1.1) * (idx % 2 === 0 ? 1 : -1);
    });
  });

  return (
    <group>
      {/* Stage 1: Grounded Agent Terminal */}
      <Terminal
        variant="agent"
        position={[-1.08, 0.04, 0.02]}
        rotation={[0, 0.42, 0]}
        scale={1.18}
      />

      {/* Stage 2: Mechanical MCP Boundary Gate bolted to deck */}
      <group position={[0, 0.04, 0]}>
        <mesh position={[0, 0.03, 0]}>
          <boxGeometry args={[0.32, 0.06, 0.62]} />
          <meshStandardMaterial color="#232833" roughness={0.48} metalness={0.45} />
        </mesh>
        {/* Twin sliding copper guard doors */}
        <mesh ref={gateLeftRef} position={[0, 0.25, -0.09]}>
          <boxGeometry args={[0.04, 0.36, 0.16]} />
          <meshStandardMaterial color="#C97A46" roughness={0.3} metalness={0.72} />
        </mesh>
        <mesh ref={gateRightRef} position={[0, 0.25, 0.09]}>
          <boxGeometry args={[0.04, 0.36, 0.16]} />
          <meshStandardMaterial color="#C97A46" roughness={0.3} metalness={0.72} />
        </mesh>
        {/* Top arch sensor bar */}
        <mesh position={[0, 0.46, 0]}>
          <boxGeometry args={[0.1, 0.05, 0.62]} />
          <meshStandardMaterial color="#303642" roughness={0.4} metalness={0.5} />
        </mesh>
        <mesh position={[0.055, 0.46, 0]}>
          <boxGeometry args={[0.012, 0.018, 0.42]} />
          <meshBasicMaterial color={burst ? '#43D98B' : '#C97A46'} toneMapped={false} />
        </mesh>
      </group>

      {/* Stage 3: Grounded 3-Tier Hindsight Memory Platter Stack */}
      <group position={[1.05, 0.04, 0]}>
        <mesh position={[0, 0.03, 0]}>
          <cylinderGeometry args={[0.34, 0.38, 0.06, 24]} />
          <meshStandardMaterial color="#1D222B" roughness={0.5} metalness={0.4} />
        </mesh>
        {/* Central steel spindle */}
        <mesh position={[0, 0.32, 0]}>
          <cylinderGeometry args={[0.035, 0.035, 0.56, 16]} />
          <meshStandardMaterial color="#8A92A0" roughness={0.28} metalness={0.8} />
        </mesh>
        {[0.16, 0.32, 0.48].map((y, idx) => (
          <mesh
            key={y}
            ref={(el) => {
              platterRefs.current[idx] = el;
            }}
            position={[0, y, 0]}
          >
            <cylinderGeometry args={[0.28 - idx * 0.025, 0.28 - idx * 0.025, 0.032, 24]} />
            <meshStandardMaterial
              color={idx === 1 ? '#2A3342' : '#222833'}
              emissive={idx === 0 ? '#43D98B' : idx === 1 ? '#C97A46' : '#6B8CFF'}
              emissiveIntensity={burst ? 0.55 : 0.22}
              roughness={0.32}
              metalness={0.62}
            />
          </mesh>
        ))}
      </group>

      <DataBus start={[-0.86, 0.06, 0.02]} end={[-0.14, 0.06, 0.0]} color="#C97A46" burst={burst} />
      <DataBus start={[0.14, 0.06, 0.0]} end={[0.74, 0.06, 0.0]} color="#43D98B" burst={burst} />
    </group>
  );
}

/**
 * Enterprise Pipeline: Dual Monitors -> OAuth2 Bridge -> Twin Salesforce Cloud Racks
 */
function EnterprisePipelineRig({ burst }: { burst: boolean }) {
  return (
    <group>
      <DualMonitors position={[-0.95, 0.04, 0.06]} rotation={[0, 0.42, 0]} />

      {/* Grounded OAuth2 Security Switch */}
      <group position={[0.04, 0.04, 0.02]}>
        <mesh position={[0, 0.09, 0]}>
          <boxGeometry args={[0.42, 0.18, 0.34]} />
          <meshStandardMaterial color="#202632" roughness={0.45} metalness={0.42} />
        </mesh>
        <mesh position={[0, 0.185, 0]}>
          <boxGeometry args={[0.38, 0.015, 0.3]} />
          <meshStandardMaterial color="#6B8CFF" roughness={0.3} metalness={0.6} />
        </mesh>
      </group>

      <Rack
        variant="server"
        height={0.96}
        position={[0.96, 0.04, -0.04]}
        rotation={[0, -0.35, 0]}
      />

      <DataBus start={[-0.62, 0.06, 0.04]} end={[-0.16, 0.06, 0.02]} color="#6B8CFF" burst={burst} />
      <DataBus start={[0.24, 0.06, 0.02]} end={[0.64, 0.06, -0.02]} color="#43D98B" burst={burst} />
    </group>
  );
}

/**
 * Cloud Migration Pipeline: Legacy Rack -> Twin High-Speed Conduits -> 3 Multi-AZ Cooling-Fan Blades
 */
function CloudMigrationRig({ burst }: { burst: boolean }) {
  const fanRefs = useRef<Array<THREE.Group | null>>([]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    fanRefs.current.forEach((f, idx) => {
      if (!f) return;
      f.rotation.y += dt * (burst ? 16 : 7.5) * (idx % 2 === 0 ? 1 : -1);
    });
  });

  return (
    <group>
      {/* Legacy on-prem rack (left) */}
      <Rack
        variant="mcp"
        height={0.78}
        position={[-1.08, 0.04, 0]}
        rotation={[0, 0.32, 0]}
      />

      {/* Modern Multi-AZ AWS Blade Towers bolted solidly to deck (right) */}
      {[
        { x: 0.68, z: -0.22, h: 0.68 },
        { x: 1.04, z: 0.04, h: 0.84 },
        { x: 0.76, z: 0.28, h: 0.62 },
      ].map((b, idx) => (
        <group key={idx} position={[b.x, 0.04, b.z]}>
          <mesh position={[0, b.h * 0.5, 0]}>
            <boxGeometry args={[0.26, b.h, 0.26]} />
            <meshStandardMaterial color="#1F2735" roughness={0.42} metalness={0.5} />
          </mesh>
          <mesh position={[0, b.h * 0.72, 0.132]}>
            <boxGeometry args={[0.18, 0.022, 0.008]} />
            <meshBasicMaterial color={idx === 1 ? '#43D98B' : '#6B8CFF'} toneMapped={false} />
          </mesh>
          {/* Spinning top cooling fan */}
          <group
            ref={(el) => {
              fanRefs.current[idx] = el;
            }}
            position={[0, b.h + 0.015, 0]}
          >
            <mesh>
              <boxGeometry args={[0.18, 0.01, 0.026]} />
              <meshStandardMaterial color="#C97A46" roughness={0.35} metalness={0.7} />
            </mesh>
            <mesh rotation={[0, Math.PI / 2, 0]}>
              <boxGeometry args={[0.18, 0.01, 0.026]} />
              <meshStandardMaterial color="#C97A46" roughness={0.35} metalness={0.7} />
            </mesh>
          </group>
        </group>
      ))}

      <DataBus start={[-0.78, 0.06, -0.08]} end={[0.56, 0.06, -0.14]} color="#6B8CFF" burst={burst} count={5} />
      <DataBus start={[-0.78, 0.06, 0.08]} end={[0.62, 0.06, 0.18]} color="#43D98B" burst={burst} count={5} />
    </group>
  );
}

/**
 * AgriTech Pipeline: Grounded Greenhouse Soil Bed + Sliding Mechanical Sensor Gantry + Weather Mast
 */
function AgriTechGantryRig({ burst }: { burst: boolean }) {
  const gantryRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (gantryRef.current) {
      gantryRef.current.position.x = -0.35 + Math.sin(t * (burst ? 2.4 : 0.9)) * 0.42;
    }
  });

  return (
    <group>
      {/* Twin grounded seedling trays on raised bed */}
      <SeedlingTray position={[-0.58, 0.04, 0.0]} />
      <SeedlingTray position={[-0.08, 0.04, 0.0]} />
      <SoilProbe position={[-0.32, 0.08, 0.06]} />

      {/* Grounded steel gantry rails spanning the crop bed */}
      {[-0.24, 0.24].map((z) => (
        <group key={z}>
          <mesh position={[-0.33, 0.34, z]}>
            <boxGeometry args={[1.18, 0.024, 0.024]} />
            <meshStandardMaterial color="#6E7685" roughness={0.35} metalness={0.7} />
          </mesh>
          {[-0.9, 0.24].map((x) => (
            <mesh key={x} position={[x, 0.19, z]}>
              <boxGeometry args={[0.026, 0.32, 0.026]} />
              <meshStandardMaterial color="#303642" roughness={0.45} metalness={0.55} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Sliding mechanical copper sensor carriage with downward laser scan bar */}
      <group ref={gantryRef} position={[-0.35, 0.36, 0]}>
        <mesh>
          <boxGeometry args={[0.09, 0.06, 0.54]} />
          <meshStandardMaterial color="#C97A46" roughness={0.3} metalness={0.75} />
        </mesh>
        <mesh position={[0, -0.14, 0]}>
          <planeGeometry args={[0.015, 0.24]} />
          <meshBasicMaterial
            color="#43D98B"
            transparent
            opacity={0.45}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* Bolted Weather Telemetry Mast on right */}
      <AnimatedWeatherMast
        position={[0.98, 0.04, -0.04]}
        scale={0.52}
        pulseBoost={burst ? 1 : 0}
        showSignalWaves
      />

      <DataBus start={[0.24, 0.06, 0.0]} end={[0.88, 0.06, -0.02]} color="#43D98B" burst={burst} />
    </group>
  );
}

function ArchitectureBoardStage({
  mode,
  burst,
  onTriggerBurst,
}: {
  mode: ProjectSceneMode;
  burst: boolean;
  onTriggerBurst: () => void;
}) {
  const deckGeo = useMemo(() => new RoundedBoxGeometry(3.0, 0.08, 1.35, 2, 0.016), []);
  useEffect(() => () => deckGeo.dispose(), [deckGeo]);

  return (
    <group
      position={[0, -0.44, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onTriggerBurst();
      }}
      onPointerOver={() => {
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Grounded matte architectural equipment plinth */}
      <mesh geometry={deckGeo} position={[0, 0.0, 0]}>
        <meshStandardMaterial color="#15181F" roughness={0.68} metalness={0.22} />
      </mesh>
      {/* Copper hairline deck perimeter */}
      <mesh position={[0, -0.03, 0]}>
        <boxGeometry args={[3.04, 0.014, 1.39]} />
        <meshStandardMaterial color="#C97A46" roughness={0.32} metalness={0.72} />
      </mesh>
      {/* Subtle floor grid beneath the plinth */}
      <gridHelper args={[8, 16, '#232730', '#13161C']} position={[0, -0.045, 0]} />

      {(mode === 'all' || mode === 'ai') && <AgenticPipelineRig burst={burst} />}
      {mode === 'enterprise' && <EnterprisePipelineRig burst={burst} />}
      {mode === 'cloud' && <CloudMigrationRig burst={burst} />}
      {mode === 'agritech' && <AgriTechGantryRig burst={burst} />}
    </group>
  );
}

const MODE_META: Record<
  ProjectSceneMode,
  { glow: string; light: string; caption: string }
> = {
  all: {
    glow: 'rgba(201, 122, 70, 0.14)',
    light: '#C97A46',
    caption: 'PIPELINE · TERMINAL → MCP GATE → MEMORY PLATTERS',
  },
  ai: {
    glow: 'rgba(201, 122, 70, 0.16)',
    light: '#C97A46',
    caption: 'PIPELINE · AGENT TERMINAL → MCP BOUNDARY → HINDSIGHT',
  },
  enterprise: {
    glow: 'rgba(107, 140, 255, 0.16)',
    light: '#6B8CFF',
    caption: 'PIPELINE · CLIENT DESK → OAUTH2 SWITCH → SALESFORCE RACK',
  },
  cloud: {
    glow: 'rgba(107, 140, 255, 0.16)',
    light: '#6B8CFF',
    caption: 'PIPELINE · LEGACY RACK → MIGRATION BUS → MULTI-AZ BLADES',
  },
  agritech: {
    glow: 'rgba(67, 217, 139, 0.16)',
    light: '#43D98B',
    caption: 'PIPELINE · SOIL PROBES → GANTRY SCANNER → WEATHER MAST',
  },
};

export default function ProjectsHero3D({
  mode,
  hoveredTitle,
}: {
  mode: ProjectSceneMode;
  hoveredTitle: string | null;
}) {
  const [manualBurst, setManualBurst] = useState(false);
  const meta = MODE_META[mode] ?? MODE_META.all;
  const isBursting = manualBurst || Boolean(hoveredTitle);

  const triggerBurst = () => {
    setManualBurst(true);
    window.setTimeout(() => setManualBurst(false), 1200);
  };

  return (
    <div className="relative w-full h-[270px] sm:h-[310px] lg:h-[330px] border border-[var(--line)] bg-[var(--surface)]/55 overflow-hidden">
      <InteractiveStage
        cameraPosition={[0.15, 1.45, 3.6]}
        fov={34}
        target={[0, -0.05, 0]}
        shadowY={-0.48}
        glowColor={meta.glow}
        accentLightColor={meta.light}
        hint="Click rig to pulse · Drag to orbit"
        ariaLabel={`Interactive grounded 3D architecture pipeline: ${meta.caption}`}
      >
        <ArchitectureBoardStage
          mode={mode}
          burst={isBursting}
          onTriggerBurst={triggerBurst}
        />
      </InteractiveStage>

      <div className="pointer-events-none absolute top-3 left-3 px-2.5 py-1 bg-[#0B0C0E]/85 backdrop-blur-sm border border-[var(--line)] font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--ink-70)] max-w-[92%] truncate">
        <span className="text-[var(--copper)] mr-1.5">●</span>
        {hoveredTitle ? `TRACE ACTIVE · ${hoveredTitle}` : meta.caption}
      </div>
    </div>
  );
}
