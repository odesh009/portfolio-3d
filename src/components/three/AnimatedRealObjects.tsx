'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ColoredGeometryPart } from '@/three/Studio/geometryHelpers';
import { MergedPartsMesh, PROP_TOKENS, rbox } from '@/three/props/shared';

/**
 * Real animated AgriTech quadcopter drone with 4 independently spinning rotor blades,
 * subtle hover bob, cursor-reactive banking, and optional emerald scan cone.
 */
export function AnimatedDrone({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  reducedMotion = false,
  hoverAmp = 0.06,
  scanBeam = false,
}: {
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  reducedMotion?: boolean;
  hoverAmp?: number;
  scanBeam?: boolean;
}) {
  const rootRef = useRef<THREE.Group>(null);
  const rotorRefs = useRef<Array<THREE.Group | null>>([]);
  const beamRef = useRef<THREE.Mesh>(null);

  const bodyParts = useMemo<ColoredGeometryPart[]>(() => {
    const out: ColoredGeometryPart[] = [
      // Central fuselage + battery
      {
        geometry: rbox(0.18, 0.064, 0.24, 0.015),
        color: PROP_TOKENS.chassisLight,
        position: [0, 0.1, 0],
      },
      // Copper multispectral top sensor module
      {
        geometry: rbox(0.095, 0.024, 0.11, 0.006),
        color: PROP_TOKENS.copper,
        position: [0, 0.142, 0.01],
      },
      // Gimbal camera underneath
      {
        geometry: new THREE.CylinderGeometry(0.03, 0.03, 0.04, 14),
        color: PROP_TOKENS.ground,
        position: [0, 0.052, 0.065],
      },
      // Lens ring
      {
        geometry: new THREE.CylinderGeometry(0.018, 0.018, 0.014, 14),
        color: PROP_TOKENS.copperBright,
        position: [0, 0.052, 0.088],
        rotation: [Math.PI / 2, 0, 0],
      },
      // Landing skids
      {
        geometry: rbox(0.014, 0.014, 0.24, 0.003),
        color: PROP_TOKENS.metal,
        position: [-0.095, 0.007, 0],
      },
      {
        geometry: rbox(0.014, 0.014, 0.24, 0.003),
        color: PROP_TOKENS.metal,
        position: [0.095, 0.007, 0],
      },
      {
        geometry: rbox(0.012, 0.092, 0.016, 0.003),
        color: PROP_TOKENS.metal,
        position: [-0.088, 0.05, 0],
        rotation: [0, 0, -0.15],
      },
      {
        geometry: rbox(0.012, 0.092, 0.016, 0.003),
        color: PROP_TOKENS.metal,
        position: [0.088, 0.05, 0],
        rotation: [0, 0, 0.15],
      },
    ];

    const arms: Array<[number, number, number]> = [
      [-1, -1, 0.78],
      [1, -1, -0.78],
      [-1, 1, -0.78],
      [1, 1, 0.78],
    ];
    for (const [sx, sz, rotY] of arms) {
      out.push(
        {
          geometry: rbox(0.024, 0.016, 0.24, 0.004),
          color: PROP_TOKENS.chassis,
          position: [sx * 0.125, 0.106, sz * 0.125],
          rotation: [0, rotY, 0],
        },
        {
          geometry: new THREE.CylinderGeometry(0.022, 0.022, 0.03, 12),
          color: PROP_TOKENS.copper,
          position: [sx * 0.2, 0.12, sz * 0.2],
        }
      );
    }

    return out;
  }, []);

  const rotorOffsets: Array<[number, number, number]> = useMemo(
    () => [
      [-0.2, 0.142, -0.2],
      [0.2, 0.142, -0.2],
      [-0.2, 0.142, 0.2],
      [0.2, 0.142, 0.2],
    ],
    []
  );

  useFrame((state, delta) => {
    if (reducedMotion) return;
    const t = state.clock.elapsedTime;
    const dt = Math.min(delta, 0.05);

    rotorRefs.current.forEach((r, i) => {
      if (!r) return;
      const dir = i % 2 === 0 ? 1 : -1;
      r.rotation.y += dt * 24 * dir;
    });

    if (rootRef.current) {
      rootRef.current.position.y = Math.sin(t * 2.1) * hoverAmp;
      rootRef.current.rotation.z = Math.sin(t * 1.35) * 0.045;
      rootRef.current.rotation.x = Math.cos(t * 1.1) * 0.035;
    }

    if (beamRef.current) {
      const mat = beamRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.09 + 0.05 * Math.sin(t * 3.0);
    }
  });

  return (
    <group position={position} rotation={rotation} scale={scale}>
      <group ref={rootRef}>
        <MergedPartsMesh parts={bodyParts} roughness={0.38} metalness={0.42} />

        {/* 4 spinning dual-blade propellers + translucent rotor blur discs */}
        {rotorOffsets.map((pos, idx) => (
          <group
            key={idx}
            position={pos}
            ref={(el) => {
              rotorRefs.current[idx] = el;
            }}
          >
            <mesh>
              <boxGeometry args={[0.19, 0.005, 0.016]} />
              <meshStandardMaterial color="#ECEDEF" roughness={0.35} metalness={0.5} />
            </mesh>
            <mesh rotation={[0, Math.PI / 2, 0]}>
              <boxGeometry args={[0.19, 0.005, 0.016]} />
              <meshStandardMaterial color="#22D3EE" roughness={0.35} metalness={0.5} />
            </mesh>
            <mesh>
              <cylinderGeometry args={[0.096, 0.096, 0.003, 20]} />
              <meshBasicMaterial
                color="#43D98B"
                transparent
                opacity={0.14}
                depthWrite={false}
              />
            </mesh>
          </group>
        ))}

        {/* Forward green telemetry LED */}
        <mesh position={[0, 0.11, 0.125]}>
          <sphereGeometry args={[0.01, 10, 10]} />
          <meshBasicMaterial color="#43D98B" toneMapped={false} />
        </mesh>

        {/* Optional multispectral downward scan cone */}
        {scanBeam && (
          <mesh ref={beamRef} position={[0, -0.26, 0.06]}>
            <coneGeometry args={[0.26, 0.54, 24, 1, true]} />
            <meshBasicMaterial
              color="#43D98B"
              transparent
              opacity={0.12}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        )}
      </group>
    </group>
  );
}

/**
 * Real animated Weather & Signal Mast with spinning 3-cup copper anemometer
 * and optional pulsing radio-wave rings (great for Contact / AgriTech).
 */
export function AnimatedWeatherMast({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  reducedMotion = false,
  pulseBoost = 0,
  showSignalWaves = true,
}: {
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  reducedMotion?: boolean;
  pulseBoost?: number;
  showSignalWaves?: boolean;
}) {
  const cupsRef = useRef<THREE.Group>(null);
  const waveRefs = useRef<Array<THREE.Mesh | null>>([]);
  const ledRef = useRef<THREE.MeshBasicMaterial>(null);

  const mastParts = useMemo<ColoredGeometryPart[]>(
    () => [
      {
        geometry: new THREE.CylinderGeometry(0.14, 0.17, 0.028, 18),
        color: PROP_TOKENS.chassis,
        position: [0, 0.014, 0],
      },
      {
        geometry: new THREE.CylinderGeometry(0.02, 0.028, 1.75, 14),
        color: PROP_TOKENS.metal,
        position: [0, 0.88, 0],
      },
      // Rain gauge
      {
        geometry: new THREE.CylinderGeometry(0.056, 0.052, 0.14, 16),
        color: PROP_TOKENS.paper,
        position: [-0.15, 1.18, 0],
      },
      {
        geometry: rbox(0.17, 0.02, 0.024, 0.003),
        color: PROP_TOKENS.chassisLight,
        position: [-0.075, 1.13, 0],
      },
      // Tilted solar panel + frame
      {
        geometry: rbox(0.26, 0.016, 0.2, 0.003),
        color: PROP_TOKENS.chassis,
        position: [0.13, 1.4, 0.04],
        rotation: [0.46, 0, -0.22],
      },
      {
        geometry: rbox(0.23, 0.018, 0.17, 0.002),
        color: PROP_TOKENS.blue,
        position: [0.13, 1.404, 0.04],
        rotation: [0.46, 0, -0.22],
      },
      // Telemetry enclosure box
      {
        geometry: rbox(0.14, 0.18, 0.09, 0.008),
        color: PROP_TOKENS.surface2,
        position: [0, 0.72, 0.06],
      },
      // Antenna dipole
      {
        geometry: new THREE.CylinderGeometry(0.007, 0.009, 0.26, 8),
        color: PROP_TOKENS.copper,
        position: [0.045, 0.92, 0.06],
      },
    ],
    []
  );

  useFrame((state, delta) => {
    if (reducedMotion) return;
    const t = state.clock.elapsedTime;
    const dt = Math.min(delta, 0.05);

    if (cupsRef.current) {
      cupsRef.current.rotation.y += dt * (3.2 + pulseBoost * 6.0);
    }

    if (ledRef.current) {
      const blink = 0.55 + 0.45 * Math.sin(t * 4.2);
      ledRef.current.color.set(blink > 0.6 ? '#43D98B' : '#247A4F');
    }

    if (showSignalWaves) {
      waveRefs.current.forEach((mesh, idx) => {
        if (!mesh) return;
        const phase = ((t * (0.55 + pulseBoost * 0.4) + idx / 3) % 1);
        const s = 0.35 + phase * 1.9;
        mesh.scale.set(s, s, 1);
        const mat = mesh.material as THREE.MeshBasicMaterial;
        mat.opacity = (1 - phase) * (0.42 + pulseBoost * 0.28);
      });
    }
  });

  return (
    <group position={position} rotation={rotation} scale={scale}>
      <MergedPartsMesh parts={mastParts} roughness={0.42} metalness={0.48} />

      {/* Live status LED on telemetry box */}
      <mesh position={[-0.03, 0.76, 0.108]}>
        <sphereGeometry args={[0.011, 10, 10]} />
        <meshBasicMaterial ref={ledRef} color="#43D98B" toneMapped={false} />
      </mesh>

      {/* Spinning 3-cup anemometer */}
      <group ref={cupsRef} position={[0, 1.76, 0]}>
        <mesh>
          <cylinderGeometry args={[0.025, 0.025, 0.04, 12]} />
          <meshStandardMaterial color="#303642" roughness={0.4} metalness={0.5} />
        </mesh>
        {[0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].map((ang, i) => (
          <group key={i} rotation={[0, ang, 0]}>
            <mesh position={[0.09, 0.01, 0]}>
              <boxGeometry args={[0.18, 0.012, 0.012]} />
              <meshStandardMaterial color="#8A92A0" roughness={0.4} metalness={0.6} />
            </mesh>
            <mesh position={[0.18, 0.015, 0]}>
              <sphereGeometry args={[0.026, 12, 12]} />
              <meshStandardMaterial color="#22D3EE" roughness={0.28} metalness={0.75} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Pulsing copper signal rings */}
      {showSignalWaves &&
        [0, 1, 2].map((i) => (
          <mesh
            key={i}
            ref={(el) => {
              waveRefs.current[i] = el;
            }}
            position={[0, 1.76, 0]}
            rotation={[Math.PI / 2, 0, 0]}
          >
            <ringGeometry args={[0.24, 0.258, 40]} />
            <meshBasicMaterial
              color="#22D3EE"
              transparent
              opacity={0.35}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        ))}
    </group>
  );
}

/**
 * Animated rising warm steam wisps for ceramic coffee mugs.
 */
export function CoffeeSteam({
  position = [0, 0, 0],
  reducedMotion = false,
}: {
  position?: [number, number, number];
  reducedMotion?: boolean;
}) {
  const puffsRef = useRef<Array<THREE.Mesh | null>>([]);
  const geo = useMemo(() => new THREE.SphereGeometry(0.018, 8, 8), []);

  useEffect(() => () => geo.dispose(), [geo]);

  useFrame((state) => {
    if (reducedMotion) return;
    const t = state.clock.elapsedTime;
    puffsRef.current.forEach((mesh, i) => {
      if (!mesh) return;
      const p = (t * 0.42 + i / 5) % 1;
      mesh.position.set(
        Math.sin(t * 1.4 + i * 1.9) * 0.022 * p,
        p * 0.22,
        Math.cos(t * 1.2 + i * 1.4) * 0.016 * p
      );
      const s = 0.55 + p * 1.25;
      mesh.scale.set(s, s * 1.3, s);
      const mat = mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.sin(p * Math.PI) * 0.22;
    });
  });

  if (reducedMotion) return null;

  return (
    <group position={position}>
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh
          key={i}
          geometry={geo}
          ref={(el) => {
            puffsRef.current[i] = el;
          }}
        >
          <meshBasicMaterial
            color="#F2EFE9"
            transparent
            opacity={0.14}
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Animated potted plant with organic gentle foliage breeze sway
 * paired with an active copper soil moisture probe.
 */
export function AnimatedTerrariumPlant({
  position = [0, 0, 0],
  scale = 1,
  reducedMotion = false,
}: {
  position?: [number, number, number];
  scale?: number;
  reducedMotion?: boolean;
}) {
  const foliageRef = useRef<THREE.Group>(null);
  const ledRef = useRef<THREE.MeshBasicMaterial>(null);

  const potParts = useMemo<ColoredGeometryPart[]>(
    () => [
      // Sculpted dark stoneware planter
      {
        geometry: new THREE.CylinderGeometry(0.24, 0.18, 0.26, 24),
        color: PROP_TOKENS.surface2,
        position: [0, 0.13, 0],
      },
      // Copper rim collar
      {
        geometry: new THREE.TorusGeometry(0.238, 0.012, 10, 32),
        color: PROP_TOKENS.copper,
        position: [0, 0.255, 0],
        rotation: [Math.PI / 2, 0, 0],
      },
      // Rich dark soil bed
      {
        geometry: new THREE.CylinderGeometry(0.222, 0.222, 0.025, 24),
        color: PROP_TOKENS.soil,
        position: [0, 0.248, 0],
      },
      // Copper soil moisture probe inserted in soil
      {
        geometry: new THREE.CylinderGeometry(0.007, 0.005, 0.16, 8),
        color: PROP_TOKENS.metal,
        position: [0.11, 0.29, 0.08],
      },
      {
        geometry: new THREE.CylinderGeometry(0.007, 0.005, 0.16, 8),
        color: PROP_TOKENS.metal,
        position: [0.14, 0.29, 0.08],
      },
      {
        geometry: rbox(0.072, 0.056, 0.032, 0.006),
        color: PROP_TOKENS.copper,
        position: [0.125, 0.37, 0.08],
        rotation: [0, -0.35, 0],
      },
    ],
    []
  );

  const leafParts = useMemo<ColoredGeometryPart[]>(() => {
    const leaves: ColoredGeometryPart[] = [];
    const specs = [
      { angle: 0.1, tilt: 0.42, h: 0.34, w: 0.072, r: 0.06, bright: true },
      { angle: 0.95, tilt: 0.54, h: 0.3, w: 0.068, r: 0.075, bright: false },
      { angle: 1.85, tilt: 0.38, h: 0.38, w: 0.075, r: 0.055, bright: true },
      { angle: 2.75, tilt: 0.58, h: 0.28, w: 0.065, r: 0.08, bright: false },
      { angle: 3.65, tilt: 0.45, h: 0.35, w: 0.072, r: 0.065, bright: true },
      { angle: 4.55, tilt: 0.52, h: 0.31, w: 0.066, r: 0.072, bright: false },
      { angle: 5.4, tilt: 0.32, h: 0.4, w: 0.07, r: 0.045, bright: true },
      { angle: 2.3, tilt: 0.16, h: 0.42, w: 0.064, r: 0.02, bright: true },
    ];
    for (const s of specs) {
      leaves.push({
        geometry: rbox(s.w, s.h, 0.014, 0.006),
        color: s.bright ? PROP_TOKENS.green : PROP_TOKENS.greenDark,
        position: [
          Math.cos(s.angle) * s.r - 0.02,
          s.h * 0.46,
          Math.sin(s.angle) * s.r - 0.01,
        ],
        rotation: [Math.sin(s.angle) * s.tilt, -s.angle, -Math.cos(s.angle) * s.tilt],
      });
    }
    return leaves;
  }, []);

  useFrame((state) => {
    if (reducedMotion) return;
    const t = state.clock.elapsedTime;
    if (foliageRef.current) {
      foliageRef.current.rotation.z = Math.sin(t * 1.15) * 0.035;
      foliageRef.current.rotation.x = Math.cos(t * 0.85) * 0.028;
    }
    if (ledRef.current) {
      const pulse = 0.5 + 0.5 * Math.sin(t * 3.4);
      ledRef.current.color.set(pulse > 0.35 ? '#43D98B' : '#1E6140');
    }
  });

  return (
    <group position={position} scale={scale}>
      <MergedPartsMesh parts={potParts} roughness={0.48} metalness={0.32} />
      <group ref={foliageRef} position={[0, 0.25, 0]}>
        <MergedPartsMesh parts={leafParts} roughness={0.52} metalness={0.05} />
      </group>
      {/* Active telemetry LED on soil probe */}
      <mesh position={[0.132, 0.382, 0.1]}>
        <sphereGeometry args={[0.009, 8, 8]} />
        <meshBasicMaterial ref={ledRef} color="#43D98B" toneMapped={false} />
      </mesh>
    </group>
  );
}

/**
 * Animated mechanical desk lamp with warm glowing bulb.
 */
export function AnimatedDeskLamp({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  active = false,
}: {
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  active?: boolean;
}) {
  const parts = useMemo<ColoredGeometryPart[]>(
    () => [
      {
        geometry: new THREE.CylinderGeometry(0.11, 0.125, 0.032, 18),
        color: PROP_TOKENS.surface2,
        position: [0, 0.016, 0],
      },
      {
        geometry: rbox(0.026, 0.44, 0.026, 0.006),
        color: PROP_TOKENS.chassisLight,
        position: [0.035, 0.22, 0.01],
        rotation: [0.1, 0, -0.22],
      },
      {
        geometry: rbox(0.2, 0.082, 0.12, 0.018),
        color: PROP_TOKENS.surface2,
        position: [0.14, 0.44, 0.055],
        rotation: [0.16, 0, -0.38],
      },
      {
        geometry: rbox(0.204, 0.014, 0.124, 0.004),
        color: PROP_TOKENS.copper,
        position: [0.14, 0.402, 0.055],
        rotation: [0.16, 0, -0.38],
      },
    ],
    []
  );

  return (
    <group position={position} rotation={rotation} scale={scale}>
      <MergedPartsMesh parts={parts} roughness={0.44} metalness={0.35} />
      <mesh position={[0.14, 0.39, 0.055]}>
        <sphereGeometry args={[0.026, 12, 12]} />
        <meshBasicMaterial color={active ? '#FFF2D6' : '#FFE0B5'} toneMapped={false} />
      </mesh>
      <pointLight
        position={[0.16, 0.32, 0.08]}
        intensity={active ? 1.4 : 0.7}
        distance={2.6}
        decay={2}
        color="#FFD7A6"
      />
    </group>
  );
}
