'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { InteractiveStage } from '@/components/three/InteractiveStage';

export type WritingTopic = 'agents' | 'tooling' | 'agritech';

interface MonographSpec {
  id: WritingTopic;
  x: number;
  coverColor: string;
  accentColor: string;
  label: string;
}

const MONOGRAPHS: MonographSpec[] = [
  {
    id: 'agents',
    x: -0.78,
    coverColor: '#1E222B',
    accentColor: '#C97A46',
    label: 'VOL. 01 · AGENT MEMORY',
  },
  {
    id: 'tooling',
    x: 0.0,
    coverColor: '#1A202C',
    accentColor: '#6B8CFF',
    label: 'VOL. 02 · MCP TOOLING',
  },
  {
    id: 'agritech',
    x: 0.78,
    coverColor: '#192420',
    accentColor: '#43D98B',
    label: 'VOL. 03 · FIELD NOTES',
  },
];

/**
 * A single grounded hardcover monograph sitting on the drafting desk.
 * When active, it physically slides slightly forward and hinges open its front cover
 * to reveal cream manuscript pages with copper/accent ink bars.
 */
function HingedMonograph({
  spec,
  isActive,
  onSelect,
}: {
  spec: MonographSpec;
  isActive: boolean;
  onSelect: (id: WritingTopic) => void;
}) {
  const rootRef = useRef<THREE.Group>(null);
  const coverHingeRef = useRef<THREE.Group>(null);
  const leafHingeRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (rootRef.current) {
      rootRef.current.position.z = THREE.MathUtils.damp(
        rootRef.current.position.z,
        isActive ? 0.14 : 0.0,
        7,
        dt
      );
    }
    if (coverHingeRef.current) {
      coverHingeRef.current.rotation.z = THREE.MathUtils.damp(
        coverHingeRef.current.rotation.z,
        isActive ? 2.15 : 0.0,
        6.5,
        dt
      );
    }
    if (leafHingeRef.current) {
      leafHingeRef.current.rotation.z = THREE.MathUtils.damp(
        leafHingeRef.current.rotation.z,
        isActive ? 1.85 : 0.0,
        5.2,
        dt
      );
    }
  });

  const bookW = 0.52;
  const bookD = 0.68;
  const pageH = 0.068;

  return (
    <group
      ref={rootRef}
      position={[spec.x, 0.045, 0]}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = 'pointer';
        onSelect(spec.id);
      }}
      onPointerOut={(e) => {
        e.stopPropagation();
        document.body.style.cursor = 'auto';
      }}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(spec.id);
      }}
    >
      {/* Back hardcover board resting flat on the desk */}
      <mesh position={[0, 0.008, 0]}>
        <boxGeometry args={[bookW, 0.016, bookD]} />
        <meshStandardMaterial color={spec.coverColor} roughness={0.62} metalness={0.14} />
      </mesh>

      {/* Cream text-block pages */}
      <mesh position={[0.01, 0.016 + pageH * 0.5, 0]}>
        <boxGeometry args={[bookW - 0.035, pageH, bookD - 0.04]} />
        <meshStandardMaterial color="#EFEAE0" roughness={0.85} metalness={0.02} />
      </mesh>

      {/* Printed ink lines visible on right-hand page when opened */}
      {[-0.2, -0.1, 0.0, 0.1, 0.2].map((zOff, idx) => (
        <mesh key={zOff} position={[0.02, 0.016 + pageH + 0.002, zOff]}>
          <boxGeometry args={[idx === 0 ? 0.24 : 0.34, 0.002, 0.018]} />
          <meshBasicMaterial color={idx === 0 ? spec.accentColor : '#3E434B'} />
        </mesh>
      ))}

      {/* Vertical bound spine on left edge */}
      <mesh position={[-bookW * 0.5, 0.016 + pageH * 0.5, 0]}>
        <boxGeometry args={[0.02, pageH + 0.032, bookD]} />
        <meshStandardMaterial color={spec.coverColor} roughness={0.55} metalness={0.2} />
      </mesh>

      {/* Foil accent band on spine */}
      <mesh position={[-bookW * 0.5 - 0.011, 0.016 + pageH * 0.5, -0.16]}>
        <boxGeometry args={[0.004, pageH + 0.02, 0.1]} />
        <meshStandardMaterial color={spec.accentColor} roughness={0.3} metalness={0.75} />
      </mesh>

      {/* Hinged single lifting cream paper leaf */}
      <group ref={leafHingeRef} position={[-bookW * 0.5 + 0.012, 0.016 + pageH, 0]}>
        <mesh position={[(bookW - 0.04) * 0.5, 0.003, 0]}>
          <boxGeometry args={[bookW - 0.04, 0.004, bookD - 0.045]} />
          <meshStandardMaterial color="#F7F3EA" roughness={0.85} metalness={0.02} />
        </mesh>
      </group>

      {/* Hinged front hardcover board */}
      <group ref={coverHingeRef} position={[-bookW * 0.5, 0.016 + pageH + 0.008, 0]}>
        <mesh position={[bookW * 0.5, 0, 0]}>
          <boxGeometry args={[bookW, 0.016, bookD]} />
          <meshStandardMaterial color={spec.coverColor} roughness={0.58} metalness={0.18} />
        </mesh>
        {/* Engraved foil rectangle on front cover */}
        <mesh position={[bookW * 0.5, 0.009, -0.12]}>
          <boxGeometry args={[0.28, 0.003, 0.09]} />
          <meshStandardMaterial
            color={spec.accentColor}
            emissive={spec.accentColor}
            emissiveIntensity={isActive ? 0.35 : 0.05}
            roughness={0.32}
            metalness={0.72}
          />
        </mesh>
      </group>
    </group>
  );
}

/**
 * Grounded articulated desk lamp whose shade & warm pool light track the active book / cursor.
 */
function CursorTrackingLamp({
  activeX,
}: {
  activeX: number;
}) {
  const headRef = useRef<THREE.Group>(null);
  const lightRef = useRef<THREE.PointLight>(null);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const targetX = activeX + state.pointer.x * 0.45;
    if (headRef.current) {
      const yaw = Math.atan2(targetX - -1.2, 0.65);
      headRef.current.rotation.y = THREE.MathUtils.damp(
        headRef.current.rotation.y,
        yaw * 0.45,
        6,
        dt
      );
    }
    if (lightRef.current) {
      lightRef.current.position.x = THREE.MathUtils.damp(
        lightRef.current.position.x,
        targetX,
        6,
        dt
      );
    }
  });

  return (
    <group>
      {/* Lamp weighted base bolted at rear-left of drafting table */}
      <group position={[-1.22, 0.045, -0.45]}>
        <mesh position={[0, 0.02, 0]}>
          <cylinderGeometry args={[0.13, 0.15, 0.04, 20]} />
          <meshStandardMaterial color="#232833" roughness={0.45} metalness={0.45} />
        </mesh>
        <mesh position={[0.04, 0.34, 0.02]} rotation={[0.12, 0, -0.18]}>
          <boxGeometry args={[0.028, 0.66, 0.028]} />
          <meshStandardMaterial color="#333A47" roughness={0.4} metalness={0.55} />
        </mesh>
        <group ref={headRef} position={[0.12, 0.66, 0.08]}>
          <mesh rotation={[0.25, 0, -0.35]}>
            <boxGeometry args={[0.26, 0.1, 0.16]} />
            <meshStandardMaterial color="#1A1E26" roughness={0.45} metalness={0.35} />
          </mesh>
          <mesh position={[0, -0.048, 0]} rotation={[0.25, 0, -0.35]}>
            <boxGeometry args={[0.268, 0.016, 0.168]} />
            <meshStandardMaterial color="#C97A46" roughness={0.3} metalness={0.78} />
          </mesh>
          <mesh position={[0, -0.052, 0]}>
            <sphereGeometry args={[0.032, 12, 12]} />
            <meshBasicMaterial color="#FFF0D6" toneMapped={false} />
          </mesh>
        </group>
      </group>

      {/* Warm spotlight tracking across the manuscripts */}
      <pointLight
        ref={lightRef}
        position={[activeX, 0.95, 0.1]}
        intensity={2.4}
        distance={3.8}
        decay={1.8}
        color="#FFD8A8"
      />
    </group>
  );
}

function EditorialDeskStage({
  topic,
  onSelectTopic,
}: {
  topic: WritingTopic;
  onSelectTopic: (t: WritingTopic) => void;
}) {
  const deskGeo = useMemo(() => new RoundedBoxGeometry(3.1, 0.09, 1.45, 2, 0.016), []);
  useEffect(() => () => deskGeo.dispose(), [deskGeo]);

  const activeSpec = MONOGRAPHS.find((m) => m.id === topic) ?? MONOGRAPHS[0];

  return (
    <group position={[0, -0.32, 0]}>
      {/* Grounded dark drafting table */}
      <mesh geometry={deskGeo} position={[0, 0, 0]}>
        <meshStandardMaterial color="#161920" roughness={0.7} metalness={0.18} />
      </mesh>
      {/* Recessed charcoal desk mat */}
      <mesh position={[0.05, 0.047, 0.04]}>
        <boxGeometry args={[2.35, 0.006, 0.98]} />
        <meshStandardMaterial color="#0D0F13" roughness={0.9} metalness={0.04} />
      </mesh>
      {/* Copper ruler / pen tray along front edge */}
      <mesh position={[0.05, 0.054, 0.56]}>
        <boxGeometry args={[1.4, 0.012, 0.036]} />
        <meshStandardMaterial color="#C97A46" roughness={0.3} metalness={0.78} />
      </mesh>

      <CursorTrackingLamp activeX={activeSpec.x} />

      {MONOGRAPHS.map((spec) => (
        <HingedMonograph
          key={spec.id}
          spec={spec}
          isActive={topic === spec.id}
          onSelect={onSelectTopic}
        />
      ))}
    </group>
  );
}

export default function WritingHero3D({
  topic,
  activeTitle,
}: {
  topic: WritingTopic;
  activeTitle: string | null;
}) {
  const [pickedTopic, setPickedTopic] = useState<WritingTopic | null>(null);
  const effectiveTopic = activeTitle ? topic : pickedTopic ?? topic;
  const spec = MONOGRAPHS.find((m) => m.id === effectiveTopic) ?? MONOGRAPHS[0];

  return (
    <div className="relative w-full h-[230px] sm:h-[255px] border border-[var(--line)] bg-[var(--surface)]/55 overflow-hidden">
      <InteractiveStage
        cameraPosition={[0.1, 1.55, 2.75]}
        fov={34}
        target={[0, -0.1, 0.05]}
        shadowY={-0.38}
        glowColor="rgba(201, 122, 70, 0.15)"
        accentLightColor={spec.accentColor}
        hint="Hover a volume to open · Drag to orbit"
        ariaLabel="Interactive grounded 3D drafting desk with cursor-tracking lamp and hinged monographs"
      >
        <EditorialDeskStage topic={effectiveTopic} onSelectTopic={setPickedTopic} />
      </InteractiveStage>

      <div className="pointer-events-none absolute top-3 left-3 px-2.5 py-1 bg-[#0B0C0E]/85 backdrop-blur-sm border border-[var(--line)] font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--ink-70)] max-w-[90%] truncate">
        <span className="text-[var(--copper)] mr-1.5">●</span>
        {activeTitle ? activeTitle : spec.label}
      </div>
    </div>
  );
}
