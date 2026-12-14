'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { InteractiveStage } from '@/components/three/InteractiveStage';

const CHANNEL_COUNT = 7;

/**
 * Grounded 3D Studio Acoustic & Echoes Console:
 * - Twin grounded studio monitor speakers with subtly pulsing woofer cones
 * - 7 physical brass-capped fader channels mapped to each colleague's endorsement
 * - Live acoustic LED level bar responding to the active endorsement
 */
function AcousticEchoConsole({ activeIndex }: { activeIndex: number }) {
  const faderRefs = useRef<Array<THREE.Group | null>>([]);
  const meterRefs = useRef<Array<THREE.Mesh | null>>([]);
  const leftConeRef = useRef<THREE.Mesh>(null);
  const rightConeRef = useRef<THREE.Mesh>(null);

  const deckGeo = useMemo(() => new RoundedBoxGeometry(2.6, 0.14, 1.15, 2, 0.02), []);
  useEffect(() => () => deckGeo.dispose(), [deckGeo]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const selected = activeIndex % CHANNEL_COUNT;

    faderRefs.current.forEach((fader, i) => {
      if (!fader) return;
      const targetZ = i === selected ? -0.18 : 0.16;
      fader.position.z = THREE.MathUtils.damp(fader.position.z, targetZ, 8, dt);
    });

    meterRefs.current.forEach((bar, i) => {
      if (!bar) return;
      const dist = Math.abs(i - selected);
      const base = Math.max(0.18, 1 - dist * 0.24);
      const h = 0.08 + base * (0.24 + 0.1 * Math.sin(t * 5.2 + i * 0.9));
      bar.scale.y = h / 0.12;
      bar.position.y = 0.14 + h * 0.5;
    });

    const pulse = 1 + Math.sin(t * 5.5) * 0.035;
    if (leftConeRef.current) leftConeRef.current.scale.set(pulse, pulse, 1);
    if (rightConeRef.current) rightConeRef.current.scale.set(pulse, pulse, 1);
  });

  return (
    <group position={[0, -0.38, 0]}>
      <gridHelper args={[8, 16, '#232832', '#13161C']} position={[0, -0.01, 0]} />

      {/* Grounded main studio mixing desk */}
      <mesh geometry={deckGeo} position={[0, 0.07, 0]}>
        <meshStandardMaterial color="#161A22" roughness={0.62} metalness={0.25} />
      </mesh>
      <mesh position={[0, 0.012, 0]}>
        <boxGeometry args={[2.64, 0.016, 1.19]} />
        <meshStandardMaterial color="#C97A46" roughness={0.32} metalness={0.75} />
      </mesh>

      {/* Left & Right grounded studio monitor speakers */}
      {[-0.98, 0.98].map((x, idx) => (
        <group
          key={x}
          position={[x, 0.14, -0.12]}
          rotation={[0, idx === 0 ? 0.22 : -0.22, 0]}
        >
          <mesh position={[0, 0.34, 0]}>
            <boxGeometry args={[0.42, 0.68, 0.38]} />
            <meshStandardMaterial color="#1D222C" roughness={0.55} metalness={0.22} />
          </mesh>
          {/* Woofer cone facing front (+Z) */}
          <mesh
            ref={idx === 0 ? leftConeRef : rightConeRef}
            position={[0, 0.24, 0.194]}
            rotation={[Math.PI / 2, 0, 0]}
          >
            <cylinderGeometry args={[0.13, 0.07, 0.03, 24]} />
            <meshStandardMaterial color="#C97A46" roughness={0.38} metalness={0.65} />
          </mesh>
          {/* Tweeter dome facing front (+Z) */}
          <mesh position={[0, 0.5, 0.194]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.055, 0.055, 0.02, 20]} />
            <meshStandardMaterial color="#2D3442" roughness={0.4} metalness={0.5} />
          </mesh>
        </group>
      ))}

      {/* 7 grounded physical channel faders + live acoustic bars */}
      {Array.from({ length: CHANNEL_COUNT }).map((_, i) => {
        const x = -0.54 + i * 0.18;
        const isSelected = i === activeIndex % CHANNEL_COUNT;
        return (
          <group key={i} position={[x, 0, 0]}>
            {/* Recessed fader track slot */}
            <mesh position={[0, 0.142, 0.16]}>
              <boxGeometry args={[0.022, 0.01, 0.52]} />
              <meshStandardMaterial color="#0A0B0E" roughness={0.9} />
            </mesh>
            {/* Moving physical brass-capped fader */}
            <group
              ref={(el) => {
                faderRefs.current[i] = el;
              }}
              position={[0, 0.175, 0.16]}
            >
              <mesh>
                <boxGeometry args={[0.075, 0.045, 0.11]} />
                <meshStandardMaterial
                  color={isSelected ? '#C97A46' : '#303642'}
                  roughness={0.32}
                  metalness={0.7}
                />
              </mesh>
            </group>

            {/* Acoustic level column behind each channel */}
            <mesh
              ref={(el) => {
                meterRefs.current[i] = el;
              }}
              position={[0, 0.24, -0.32]}
            >
              <boxGeometry args={[0.07, 0.12, 0.06]} />
              <meshBasicMaterial
                color={isSelected ? '#43D98B' : '#C97A46'}
                toneMapped={false}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

export default function RecommendationsHero3D({
  activeIndex,
  activeAuthor,
}: {
  activeIndex: number;
  activeAuthor: string | null;
}) {
  return (
    <div className="relative w-full h-[250px] sm:h-[290px] border border-[var(--line)] bg-[var(--surface)]/55 overflow-hidden">
      <InteractiveStage
        cameraPosition={[0.1, 1.35, 3.05]}
        fov={34}
        target={[0, 0.04, 0]}
        shadowY={-0.42}
        glowColor="rgba(201, 122, 70, 0.15)"
        accentLightColor="#C97A46"
        hint="Drag to orbit console"
        ariaLabel="Interactive grounded 3D studio acoustic mixing console mapped to colleague recommendations"
      >
        <AcousticEchoConsole activeIndex={activeIndex} />
      </InteractiveStage>

      <div className="pointer-events-none absolute top-3 left-3 px-2.5 py-1 bg-[#0B0C0E]/85 backdrop-blur-sm border border-[var(--line)] font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--ink-70)] max-w-[90%] truncate">
        <span className="text-[var(--copper)] mr-1.5">●</span>
        {activeAuthor
          ? `CH 0${(activeIndex % CHANNEL_COUNT) + 1} · ${activeAuthor}`
          : 'ACOUSTIC ECHOES CONSOLE'}
      </div>
    </div>
  );
}
