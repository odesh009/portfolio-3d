'use client';

import React, { Suspense, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Float } from '@react-three/drei';
import * as THREE from 'three';
import { InteractiveStage } from '@/components/three/InteractiveStage';
import { preloadProp, PropModel } from '@/three/models/PropModel';

preloadProp('camera');
preloadProp('mountain');
preloadProp('backpack');

function CameraStudioRig({
  activeIndex,
  flashPower,
  onShutter,
}: {
  activeIndex: number | null;
  flashPower: number;
  onShutter: () => void;
}) {
  const cameraGroupRef = useRef<THREE.Group>(null);
  const flashLightRef = useRef<THREE.PointLight>(null);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    if (cameraGroupRef.current) {
      const targetYaw =
        activeIndex !== null
          ? ((activeIndex % 6) - 2.5) * 0.22
          : Math.sin(t * 0.45) * 0.35;
      cameraGroupRef.current.rotation.y = THREE.MathUtils.damp(
        cameraGroupRef.current.rotation.y,
        targetYaw,
        6,
        dt
      );
      cameraGroupRef.current.rotation.x = THREE.MathUtils.damp(
        cameraGroupRef.current.rotation.x,
        activeIndex !== null ? 0.06 : Math.cos(t * 0.35) * 0.04,
        6,
        dt
      );
    }

    if (flashLightRef.current) {
      flashLightRef.current.intensity = THREE.MathUtils.damp(
        flashLightRef.current.intensity,
        flashPower > 0 ? 5.5 : 0.4,
        14,
        dt
      );
    }
  });

  return (
    <group position={[0, -0.35, 0]}>
      <Float speed={1.25} rotationIntensity={0.05} floatIntensity={0.1}>
        {/* Primary 35mm Film Camera (clickable shutter) */}
        <group
          ref={cameraGroupRef}
          position={[0.05, 0.24, 0.22]}
          onClick={(e) => {
            e.stopPropagation();
            onShutter();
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
          <Suspense fallback={null}>
            <PropModel name="camera" size={0.86} rotation={[0.04, -0.18, 0]} />
          </Suspense>
          <pointLight
            ref={flashLightRef}
            position={[0.05, 0.25, 0.55]}
            intensity={0.4}
            distance={4}
            decay={2}
            color="#FFF5E6"
          />
        </group>

        {/* Sahyadri mountain ridge prop behind */}
        <Suspense fallback={null}>
          <PropModel
            name="mountain"
            size={0.92}
            position={[-0.68, 0.0, -0.38]}
            rotation={[0, 0.45, 0]}
          />
          <PropModel
            name="backpack"
            size={0.48}
            position={[0.68, 0.02, -0.24]}
            rotation={[0, -0.6, 0]}
          />
        </Suspense>
      </Float>
    </group>
  );
}

export default function PhotographyHero3D({
  activeIndex,
  activeCaption,
  flashCount,
  onShutter,
}: {
  activeIndex: number | null;
  activeCaption: string | null;
  flashCount: number;
  onShutter: () => void;
}) {
  return (
    <div className="relative w-full h-[260px] sm:h-[300px] border border-[var(--line)] bg-[var(--surface)]/55 overflow-hidden">
      <InteractiveStage
        cameraPosition={[0.15, 1.05, 3.0]}
        fov={34}
        target={[0, 0.14, 0]}
        shadowY={-0.42}
        glowColor="rgba(201, 122, 70, 0.15)"
        accentLightColor="#C97A46"
        hint="Drag to orbit · Click camera"
        ariaLabel="Interactive 3D 35mm camera, Sahyadri mountain, and trekking pack"
      >
        <CameraStudioRig
          activeIndex={activeIndex}
          flashPower={flashCount}
          onShutter={onShutter}
        />
      </InteractiveStage>

      <div className="pointer-events-none absolute top-3 left-3 px-2.5 py-1 bg-[#0B0C0E]/82 backdrop-blur-sm border border-[var(--line)] font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--ink-70)] max-w-[85%] truncate">
        <span className="text-[var(--copper)] mr-1.5">●</span>
        {activeCaption
          ? `FRAME ${String((activeIndex ?? 0) + 1).padStart(2, '0')} — ${activeCaption}`
          : '35MM CAMERA · SAHYADRI RIDGE · TREK PACK'}
      </div>

      <button
        type="button"
        onClick={onShutter}
        className="absolute bottom-3 left-3 px-2.5 py-1 bg-[#0B0C0E]/85 hover:bg-[var(--copper)] text-[var(--ink)] hover:text-[var(--ground)] border border-[var(--copper)] font-mono text-[10px] uppercase tracking-[0.14em] transition-colors"
      >
        Shutter
      </button>
    </div>
  );
}
