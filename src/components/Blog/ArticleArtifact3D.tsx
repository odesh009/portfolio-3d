'use client';

import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { InteractiveStage } from '@/components/three/InteractiveStage';

const LEAF_COUNT = 5;

/**
 * Grounded open monograph resting on an angled dark-slate reading lectern.
 * As the reader scrolls down the essay (0 -> 1), its 5 physical paper leaves turn smoothly from right to left.
 */
function ScrollTurningBook({
  category,
  scrollProgressRef,
}: {
  category: 'tech' | 'farming';
  scrollProgressRef: React.MutableRefObject<number>;
}) {
  const leafRefs = useRef<Array<THREE.Group | null>>([]);
  const accent = category === 'farming' ? '#43D98B' : '#C97A46';

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const p = Math.min(1, Math.max(0, scrollProgressRef.current));

    for (let i = 0; i < LEAF_COUNT; i++) {
      const leaf = leafRefs.current[i];
      if (!leaf) continue;
      const start = i / LEAF_COUNT;
      const end = (i + 1) / LEAF_COUNT;
      const local = Math.min(1, Math.max(0, (p - start) / (end - start)));
      // Turn from 0.06 rad (right stack) to Math.PI - 0.06 rad (left stack)
      const targetRot = 0.06 + local * (Math.PI - 0.12);
      leaf.rotation.z = THREE.MathUtils.damp(leaf.rotation.z, targetRot, 7, dt);
    }
  });

  return (
    <group position={[0, -0.28, 0]} rotation={[0.38, -0.18, 0]}>
      {/* Grounded dark reading lectern stand */}
      <mesh position={[0, -0.06, 0]}>
        <boxGeometry args={[1.38, 0.05, 0.92]} />
        <meshStandardMaterial color="#161920" roughness={0.65} metalness={0.25} />
      </mesh>
      <mesh position={[0, -0.025, 0.44]}>
        <boxGeometry args={[1.38, 0.04, 0.035]} />
        <meshStandardMaterial color={accent} roughness={0.32} metalness={0.75} />
      </mesh>

      {/* Open book left & right hardcover boards */}
      <mesh position={[-0.31, 0.0, 0]} rotation={[0, 0, -0.04]}>
        <boxGeometry args={[0.6, 0.02, 0.76]} />
        <meshStandardMaterial color="#202530" roughness={0.55} metalness={0.2} />
      </mesh>
      <mesh position={[0.31, 0.0, 0]} rotation={[0, 0, 0.04]}>
        <boxGeometry args={[0.6, 0.02, 0.76]} />
        <meshStandardMaterial color="#202530" roughness={0.55} metalness={0.2} />
      </mesh>

      {/* Center spine running along Z */}
      <mesh position={[0, -0.005, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.028, 0.028, 0.76, 12]} />
        <meshStandardMaterial color={accent} roughness={0.35} metalness={0.7} />
      </mesh>

      {/* Left & right static paper blocks */}
      <mesh position={[-0.29, 0.024, 0]}>
        <boxGeometry args={[0.54, 0.028, 0.7]} />
        <meshStandardMaterial color="#EAE4D8" roughness={0.85} metalness={0.02} />
      </mesh>
      <mesh position={[0.29, 0.024, 0]}>
        <boxGeometry args={[0.54, 0.028, 0.7]} />
        <meshStandardMaterial color="#EAE4D8" roughness={0.85} metalness={0.02} />
      </mesh>

      {/* 5 physical hinged turning paper pages driven by article scroll progress */}
      {Array.from({ length: LEAF_COUNT }).map((_, idx) => (
        <group
          key={idx}
          ref={(el) => {
            leafRefs.current[idx] = el;
          }}
          position={[0, 0.04 + idx * 0.002, 0]}
          rotation={[0, 0, 0.06]}
        >
          <mesh position={[0.27, 0, 0]}>
            <boxGeometry args={[0.53, 0.005, 0.69]} />
            <meshStandardMaterial color="#F7F3EA" roughness={0.84} metalness={0.02} />
          </mesh>
          {/* Subtle printed text bars on the page */}
          <mesh position={[0.26, 0.004, -0.14]}>
            <boxGeometry args={[0.32, 0.002, 0.024]} />
            <meshBasicMaterial color={accent} />
          </mesh>
          <mesh position={[0.27, 0.004, 0.02]}>
            <boxGeometry args={[0.38, 0.002, 0.016]} />
            <meshBasicMaterial color="#4B515C" />
          </mesh>
          <mesh position={[0.24, 0.004, 0.14]}>
            <boxGeometry args={[0.3, 0.002, 0.016]} />
            <meshBasicMaterial color="#4B515C" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export default function ArticleArtifact3D({
  category,
  scrollProgressRef,
}: {
  category: 'tech' | 'farming';
  scrollProgressRef: React.MutableRefObject<number>;
}) {
  return (
    <div className="relative w-full h-[180px] sm:w-[220px] sm:h-[180px] shrink-0 border border-[var(--line)] bg-[var(--surface)]/65 overflow-hidden">
      <InteractiveStage
        cameraPosition={[0, 0.92, 1.95]}
        fov={35}
        target={[0, -0.15, 0]}
        shadowY={-0.38}
        glowColor={
          category === 'farming'
            ? 'rgba(67, 217, 139, 0.16)'
            : 'rgba(201, 122, 70, 0.16)'
        }
        accentLightColor={category === 'farming' ? '#43D98B' : '#C97A46'}
        ariaLabel="Interactive grounded 3D open monograph whose pages turn as you scroll the essay"
      >
        <ScrollTurningBook category={category} scrollProgressRef={scrollProgressRef} />
      </InteractiveStage>
      <span className="pointer-events-none absolute bottom-1.5 right-2 font-mono text-[9px] uppercase tracking-[0.14em] text-[var(--ink-50)]">
        Scroll turns pages
      </span>
    </div>
  );
}
