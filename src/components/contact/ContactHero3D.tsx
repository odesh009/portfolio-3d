'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { InteractiveStage } from '@/components/three/InteractiveStage';

/**
 * Grounded machined brass-and-obsidian Signal Relay Console:
 * - Mounted brass gimbal globe with Pune origin beacon & animated global transmission arc
 * - Physical hinged copper transmit lever that depresses on click/hover/copy
 * - Analog VU meter with rotating physical needle
 * - Live oscilloscope LED bar strip
 */
function SignalRelayConsole({
  active,
  copied,
  onPressKey,
}: {
  active: boolean;
  copied: boolean;
  onPressKey: () => void;
}) {
  const globeRef = useRef<THREE.Group>(null);
  const leverRef = useRef<THREE.Group>(null);
  const needleRef = useRef<THREE.Group>(null);
  const pulseDotRef = useRef<THREE.Mesh>(null);
  const eqRefs = useRef<Array<THREE.Mesh | null>>([]);

  const chassisGeo = useMemo(
    () => new RoundedBoxGeometry(2.55, 0.22, 1.35, 2, 0.025),
    []
  );
  const panelGeo = useMemo(
    () => new RoundedBoxGeometry(1.15, 0.44, 0.22, 2, 0.02),
    []
  );

  // Curved transmission arc launching from Pune across the mounted gimbal globe
  const { arcCurve, arcGeo } = useMemo(() => {
    const start = new THREE.Vector3(0.18, 0.14, 0.34);
    const mid = new THREE.Vector3(-0.05, 0.56, 0.28);
    const end = new THREE.Vector3(-0.34, 0.18, -0.14);
    const curve = new THREE.CatmullRomCurve3([start, mid, end]);
    const geo = new THREE.TubeGeometry(curve, 32, 0.009, 8, false);
    return { arcCurve: curve, arcGeo: geo };
  }, []);

  useEffect(() => {
    return () => {
      chassisGeo.dispose();
      panelGeo.dispose();
      arcGeo.dispose();
    };
  }, [chassisGeo, panelGeo, arcGeo]);

  const scratch = useMemo(() => new THREE.Vector3(), []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const tx = active || copied;

    // Gentle globe rotation inside machined gimbal
    if (globeRef.current) {
      globeRef.current.rotation.y += dt * (tx ? 0.55 : 0.18);
    }

    // Physical copper transmit lever depresses when triggered
    if (leverRef.current) {
      const targetAngle = copied ? -0.22 : active ? -0.14 : 0.04;
      leverRef.current.rotation.x = THREE.MathUtils.damp(
        leverRef.current.rotation.x,
        targetAngle,
        14,
        dt
      );
    }

    // Analog VU meter needle sweeps right when transmitting
    if (needleRef.current) {
      const baseAngle = tx
        ? -0.62 + Math.sin(t * 14) * 0.14
        : 0.48 + Math.sin(t * 2.1) * 0.08;
      needleRef.current.rotation.z = THREE.MathUtils.damp(
        needleRef.current.rotation.z,
        baseAngle,
        10,
        dt
      );
    }

    // Signal packet racing across the globe arc
    if (pulseDotRef.current) {
      const u = (t * (tx ? 1.15 : 0.42)) % 1;
      arcCurve.getPointAt(u, scratch);
      pulseDotRef.current.position.copy(scratch);
    }

    // Live oscilloscope waveform bars on console front
    eqRefs.current.forEach((bar, i) => {
      if (!bar) return;
      const amp = tx ? 1.0 : 0.42;
      const h =
        0.04 +
        amp * 0.14 * (0.5 + 0.5 * Math.sin(t * (tx ? 9 : 3.2) + i * 0.65));
      bar.scale.y = h / 0.1;
      bar.position.y = 0.24 + h * 0.5;
    });
  });

  return (
    <group position={[0, -0.46, 0]}>
      {/* Grounded matte desk grid */}
      <gridHelper args={[8, 18, '#232832', '#13161C']} position={[0, -0.005, 0]} />

      {/* Heavy obsidian console chassis sitting solidly on floor */}
      <mesh geometry={chassisGeo} position={[0, 0.11, 0]}>
        <meshStandardMaterial color="#161A22" roughness={0.62} metalness={0.28} />
      </mesh>
      {/* Brushed copper base reveal */}
      <mesh position={[0, 0.015, 0]}>
        <boxGeometry args={[2.59, 0.02, 1.39]} />
        <meshStandardMaterial color="#C97A46" roughness={0.3} metalness={0.78} />
      </mesh>

      {/* LEFT SIDE: Machined Brass Gimbal Globe bolted to console deck */}
      <group position={[-0.64, 0.22, -0.04]}>
        {/* Pedestal collar + vertical stem */}
        <mesh position={[0, 0.03, 0]}>
          <cylinderGeometry args={[0.24, 0.28, 0.06, 24]} />
          <meshStandardMaterial color="#242934" roughness={0.45} metalness={0.5} />
        </mesh>
        <mesh position={[0, 0.12, 0]}>
          <cylinderGeometry args={[0.04, 0.05, 0.14, 16]} />
          <meshStandardMaterial color="#C97A46" roughness={0.3} metalness={0.78} />
        </mesh>

        {/* Outer brass meridian cradle ring */}
        <mesh position={[0, 0.56, 0]} rotation={[0, 0.25, 0]}>
          <torusGeometry args={[0.43, 0.018, 12, 48, Math.PI * 1.25]} />
          <meshStandardMaterial color="#C97A46" roughness={0.28} metalness={0.8} />
        </mesh>

        {/* Rotating dark wireframe + obsidian Earth globe */}
        <group ref={globeRef} position={[0, 0.56, 0]} rotation={[0.22, 0, 0]}>
          <mesh>
            <sphereGeometry args={[0.37, 28, 20]} />
            <meshStandardMaterial color="#121720" roughness={0.55} metalness={0.35} />
          </mesh>
          <mesh>
            <sphereGeometry args={[0.376, 18, 14]} />
            <meshBasicMaterial
              color="#3A4352"
              wireframe
              transparent
              opacity={0.48}
            />
          </mesh>
          {/* Glowing Pune origin beacon */}
          <mesh position={[0.18, 0.14, 0.34]}>
            <sphereGeometry args={[0.024, 12, 12]} />
            <meshBasicMaterial color="#43D98B" toneMapped={false} />
          </mesh>
          {/* Global signal arc */}
          <mesh geometry={arcGeo}>
            <meshBasicMaterial
              color={copied ? '#43D98B' : '#C97A46'}
              transparent
              opacity={active || copied ? 0.85 : 0.4}
            />
          </mesh>
          <mesh ref={pulseDotRef}>
            <sphereGeometry args={[0.022, 10, 10]} />
            <meshBasicMaterial
              color={copied ? '#43D98B' : '#FFE4C4'}
              toneMapped={false}
            />
          </mesh>
        </group>
      </group>

      {/* RIGHT-REAR: Angled Instrument Panel with Analog VU Meter + Oscilloscope Strip */}
      <group position={[0.56, 0.42, -0.32]} rotation={[-0.28, 0, 0]}>
        <mesh geometry={panelGeo}>
          <meshStandardMaterial color="#1D222B" roughness={0.52} metalness={0.35} />
        </mesh>

        {/* Recessed cream analog meter dial */}
        <mesh position={[-0.24, 0.04, 0.114]}>
          <planeGeometry args={[0.46, 0.24]} />
          <meshStandardMaterial color="#E9E4D9" roughness={0.75} metalness={0.05} />
        </mesh>
        {/* Copper scale arc on dial */}
        <mesh position={[-0.24, -0.02, 0.116]}>
          <ringGeometry args={[0.14, 0.155, 24, 1, Math.PI * 0.18, Math.PI * 0.64]} />
          <meshBasicMaterial color="#C97A46" />
        </mesh>
        {/* Rotating physical VU needle */}
        <group ref={needleRef} position={[-0.24, -0.05, 0.12]} rotation={[0, 0, 0.48]}>
          <mesh position={[0, 0.085, 0]}>
            <boxGeometry args={[0.01, 0.17, 0.008]} />
            <meshBasicMaterial color="#0B0C0E" />
          </mesh>
        </group>

        {/* Status lamp bezel on right of panel */}
        <mesh position={[0.32, 0.08, 0.116]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.042, 0.042, 0.018, 16]} />
          <meshStandardMaterial color="#2D333E" roughness={0.4} metalness={0.5} />
        </mesh>
        <mesh position={[0.32, 0.08, 0.128]}>
          <sphereGeometry args={[0.026, 12, 12]} />
          <meshBasicMaterial
            color={copied ? '#43D98B' : active ? '#C97A46' : '#2C6A4A'}
            toneMapped={false}
          />
        </mesh>
      </group>

      {/* Live 8-bar oscilloscope strip embedded in console top */}
      <group position={[0.56, 0, 0.0]}>
        {Array.from({ length: 8 }).map((_, i) => (
          <mesh
            key={i}
            ref={(el) => {
              eqRefs.current[i] = el;
            }}
            position={[-0.35 + i * 0.1, 0.27, 0.0]}
          >
            <boxGeometry args={[0.052, 0.1, 0.04]} />
            <meshBasicMaterial
              color={i >= 5 ? '#43D98B' : '#C97A46'}
              toneMapped={false}
            />
          </mesh>
        ))}
      </group>

      {/* RIGHT-FRONT: Clickable Physical Hinged Copper Transmit Key */}
      <group
        position={[0.56, 0.22, 0.36]}
        onClick={(e) => {
          e.stopPropagation();
          onPressKey();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          document.body.style.cursor = 'auto';
        }}
      >
        {/* Base mount */}
        <mesh position={[0, 0.025, 0]}>
          <boxGeometry args={[0.36, 0.05, 0.42]} />
          <meshStandardMaterial color="#232833" roughness={0.45} metalness={0.5} />
        </mesh>
        {/* Brass contact anvil */}
        <mesh position={[0, 0.06, 0.13]}>
          <cylinderGeometry args={[0.045, 0.05, 0.025, 16]} />
          <meshStandardMaterial color="#C97A46" roughness={0.28} metalness={0.82} />
        </mesh>
        {/* Hinged copper telegraph lever */}
        <group ref={leverRef} position={[0, 0.11, -0.12]} rotation={[0.04, 0, 0]}>
          <mesh position={[0, 0, 0.14]}>
            <boxGeometry args={[0.055, 0.028, 0.34]} />
            <meshStandardMaterial color="#C97A46" roughness={0.26} metalness={0.82} />
          </mesh>
          {/* Tactile Bakelite finger knob */}
          <mesh position={[0, 0.036, 0.28]}>
            <cylinderGeometry args={[0.072, 0.064, 0.042, 20]} />
            <meshStandardMaterial color="#121418" roughness={0.35} metalness={0.2} />
          </mesh>
          <mesh position={[0, 0.058, 0.28]}>
            <cylinderGeometry args={[0.032, 0.032, 0.008, 16]} />
            <meshBasicMaterial
              color={copied ? '#43D98B' : '#C97A46'}
              toneMapped={false}
            />
          </mesh>
        </group>
      </group>
    </group>
  );
}

export default function ContactHero3D({
  signalBoost,
  copied,
  onTransmit,
}: {
  signalBoost: boolean;
  copied: boolean;
  onTransmit?: () => void;
}) {
  return (
    <div className="relative w-full h-[310px] sm:h-[370px] lg:h-[420px] border border-[var(--line)] bg-[var(--surface)]/55 overflow-hidden">
      <InteractiveStage
        cameraPosition={[0.2, 1.4, 3.25]}
        fov={35}
        target={[0, 0.04, 0]}
        shadowY={-0.48}
        glowColor={
          copied
            ? 'rgba(67, 217, 139, 0.2)'
            : 'rgba(201, 122, 70, 0.15)'
        }
        accentLightColor={copied ? '#43D98B' : '#C97A46'}
        hint="Click copper key to copy · Drag to orbit"
        ariaLabel="Interactive grounded 3D direct signal relay console with gimbal globe, VU meter, and clickable copper transmit key"
      >
        <SignalRelayConsole
          active={signalBoost}
          copied={copied}
          onPressKey={() => onTransmit?.()}
        />
      </InteractiveStage>

      <div className="pointer-events-none absolute top-3 left-3 px-2.5 py-1 bg-[#0B0C0E]/85 backdrop-blur-sm border border-[var(--line)] font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--ink-70)]">
        <span
          className={`mr-1.5 ${copied ? 'text-[var(--green)]' : 'text-[var(--copper)]'}`}
        >
          ●
        </span>
        {copied
          ? 'TX CONFIRMED · EMAIL COPIED'
          : signalBoost
            ? 'RELAY ARMED · PUNE → GLOBAL'
            : 'SIGNAL RELAY · PUNE 18.52°N 73.85°E'}
      </div>
    </div>
  );
}
