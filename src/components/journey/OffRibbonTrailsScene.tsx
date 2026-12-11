'use client';

import React, { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { ColoredGeometryPart, mergeColoredParts } from '@/three/Studio/geometryHelpers';
import { preloadProp, PropModel } from '@/three/models/PropModel';

// Preload ONLY the 5 journey props (~1.25 MB total); camera.glb (1.59 MB) is hero-only.
preloadProp('helmet');
preloadProp('football');
preloadProp('frying-pan');
preloadProp('mountain');
preloadProp('backpack');

export type TrailPropId = 'photography' | 'games' | 'trekking' | 'farming';

const PLINTH_POSITIONS: Record<TrailPropId, [number, number, number]> = {
  photography: [-1.32, 0, 0.22],
  games: [-0.44, 0, -0.1],
  trekking: [0.44, 0, -0.1],
  farming: [1.32, 0, 0.22],
};

const TRAIL_IDS: TrailPropId[] = ['photography', 'games', 'trekking', 'farming'];

const TOKENS = {
  plinthBase: '#181C23',
  plinthBody: '#242A34',
  plinthTrim: '#363E4D',
  arcTrack: '#2A303B',
  cameraBody: '#222832',
  cameraGrip: '#14171D',
  cameraMetal: '#768091',
  cameraGlass: '#1A2433',
  copper: '#C97A46',
  soil: '#3B2C20',
  green: '#43D98B',
  greenDark: '#267E53',
  planter: '#2A313D',
} as const;

function ProceduralTrailCamera({ dimmed }: { dimmed: boolean }) {
  const matRef = useRef<THREE.MeshStandardMaterial>(null);
  const dimMixRef = useRef(0);
  const baseColor = useMemo(() => new THREE.Color('#ffffff'), []);

  const geometry = useMemo(() => {
    const parts: ColoredGeometryPart[] = [
      // Body
      {
        geometry: new RoundedBoxGeometry(0.28, 0.165, 0.105, 2, 0.016),
        color: TOKENS.cameraBody,
        position: [0, 0.0825, 0],
      },
      // Grip band
      {
        geometry: new RoundedBoxGeometry(0.286, 0.11, 0.11, 1, 0.008),
        color: TOKENS.cameraGrip,
        position: [0, 0.072, 0],
      },
      // Top plate + viewfinder hump
      {
        geometry: new RoundedBoxGeometry(0.115, 0.045, 0.09, 1, 0.008),
        color: TOKENS.cameraMetal,
        position: [0, 0.184, -0.004],
      },
      // Copper shutter dial & accent ring
      {
        geometry: new THREE.CylinderGeometry(0.018, 0.018, 0.018, 16),
        color: TOKENS.copper,
        position: [-0.09, 0.172, 0.015],
      },
      // Lens outer barrel
      {
        geometry: new THREE.CylinderGeometry(0.062, 0.065, 0.088, 20),
        color: TOKENS.cameraMetal,
        position: [0.012, 0.086, 0.088],
        rotation: [Math.PI / 2, 0, 0],
      },
      // Copper focus ring
      {
        geometry: new THREE.CylinderGeometry(0.064, 0.064, 0.014, 20),
        color: TOKENS.copper,
        position: [0.012, 0.086, 0.102],
        rotation: [Math.PI / 2, 0, 0],
      },
      // Inner lens glass
      {
        geometry: new THREE.CylinderGeometry(0.048, 0.048, 0.012, 20),
        color: TOKENS.cameraGlass,
        position: [0.012, 0.086, 0.13],
        rotation: [Math.PI / 2, 0, 0],
      },
    ];
    return mergeColoredParts(parts);
  }, []);

  useEffect(() => {
    return () => geometry.dispose();
  }, [geometry]);

  useFrame((_, delta) => {
    const mat = matRef.current;
    if (!mat) return;
    const target = dimmed ? 1 : 0;
    if (Math.abs(dimMixRef.current - target) < 0.001) {
      if (dimMixRef.current === target) return;
      dimMixRef.current = target;
    } else {
      dimMixRef.current = THREE.MathUtils.damp(
        dimMixRef.current,
        target,
        10,
        Math.min(delta, 0.05)
      );
    }
    const factor = 1 - 0.68 * dimMixRef.current;
    mat.color.copy(baseColor).multiplyScalar(factor);
    mat.envMapIntensity = 0.8 * (1 - 0.65 * dimMixRef.current);
  });

  return (
    <mesh geometry={geometry}>
      <meshStandardMaterial
        ref={matRef}
        vertexColors
        roughness={0.42}
        metalness={0.32}
        envMapIntensity={0.8}
      />
    </mesh>
  );
}

function ProceduralFarmingSprout({ dimmed }: { dimmed: boolean }) {
  const matRef = useRef<THREE.MeshStandardMaterial>(null);
  const dimMixRef = useRef(0);
  const baseColor = useMemo(() => new THREE.Color('#ffffff'), []);

  const geometry = useMemo(() => {
    const leafSpecs = [
      { rotY: 0.25, tilt: 0.48, h: 0.16, bright: true },
      { rotY: 1.45, tilt: 0.56, h: 0.145, bright: false },
      { rotY: 2.75, tilt: 0.42, h: 0.175, bright: true },
      { rotY: 4.05, tilt: 0.52, h: 0.15, bright: false },
      { rotY: 5.2, tilt: 0.36, h: 0.185, bright: true },
      { rotY: 0.9, tilt: 0.16, h: 0.2, bright: true },
    ];

    const parts: ColoredGeometryPart[] = [
      // Planter pot
      {
        geometry: new THREE.CylinderGeometry(0.135, 0.105, 0.17, 20),
        color: TOKENS.planter,
        position: [0, 0.085, 0],
      },
      // Copper collar
      {
        geometry: new THREE.CylinderGeometry(0.138, 0.138, 0.018, 20),
        color: TOKENS.copper,
        position: [0, 0.162, 0],
      },
      // Soil bed
      {
        geometry: new THREE.CylinderGeometry(0.124, 0.124, 0.018, 20),
        color: TOKENS.soil,
        position: [0, 0.165, 0],
      },
      // Central sprout stem
      {
        geometry: new THREE.CylinderGeometry(0.011, 0.015, 0.14, 10),
        color: TOKENS.greenDark,
        position: [0, 0.23, 0],
      },
      // Botanical leaves
      ...leafSpecs.map((leaf) => ({
        geometry: new RoundedBoxGeometry(0.056, leaf.h, 0.013, 1, 0.004),
        color: leaf.bright ? TOKENS.green : TOKENS.greenDark,
        position: [
          Math.sin(leaf.rotY) * 0.042,
          0.22 + leaf.h * 0.42,
          Math.cos(leaf.rotY) * 0.042,
        ] as [number, number, number],
        rotation: [
          Math.cos(leaf.rotY) * leaf.tilt,
          leaf.rotY,
          -Math.sin(leaf.rotY) * leaf.tilt,
        ] as [number, number, number],
      })),
    ];

    return mergeColoredParts(parts);
  }, []);

  useEffect(() => {
    return () => geometry.dispose();
  }, [geometry]);

  useFrame((_, delta) => {
    const mat = matRef.current;
    if (!mat) return;
    const target = dimmed ? 1 : 0;
    if (Math.abs(dimMixRef.current - target) < 0.001) {
      if (dimMixRef.current === target) return;
      dimMixRef.current = target;
    } else {
      dimMixRef.current = THREE.MathUtils.damp(
        dimMixRef.current,
        target,
        10,
        Math.min(delta, 0.05)
      );
    }
    const factor = 1 - 0.68 * dimMixRef.current;
    mat.color.copy(baseColor).multiplyScalar(factor);
    mat.envMapIntensity = 0.8 * (1 - 0.65 * dimMixRef.current);
  });

  return (
    <mesh geometry={geometry}>
      <meshStandardMaterial
        ref={matRef}
        vertexColors
        roughness={0.5}
        metalness={0.12}
        envMapIntensity={0.8}
      />
    </mesh>
  );
}

interface PlinthSpecimenProps {
  id: TrailPropId;
  position: [number, number, number];
  hoveredId: TrailPropId | null;
  reducedMotion: boolean;
  onHover: (id: TrailPropId | null) => void;
  children: React.ReactNode;
}

function PlinthSpecimen({
  id,
  position,
  hoveredId,
  reducedMotion,
  onHover,
  children,
}: PlinthSpecimenProps) {
  const liftGroupRef = useRef<THREE.Group>(null);
  const spinGroupRef = useRef<THREE.Group>(null);
  const isHovered = hoveredId === id;

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    if (spinGroupRef.current && !reducedMotion) {
      spinGroupRef.current.rotation.y += delta * 0.08;
    }
    if (liftGroupRef.current) {
      const targetY = isHovered ? 0.06 : 0;
      if (reducedMotion) {
        liftGroupRef.current.position.y = targetY;
      } else {
        liftGroupRef.current.position.y = THREE.MathUtils.damp(
          liftGroupRef.current.position.y,
          targetY,
          12,
          delta
        );
      }
    }
  });

  const handleOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    onHover(id);
  };

  const handleOut = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    onHover(null);
  };

  return (
    <group position={position}>
      {/* Invisible pointer hit cylinder spanning the plinth & prop */}
      <mesh
        position={[0, 0.22, 0]}
        onPointerOver={handleOver}
        onPointerOut={handleOut}
      >
        <cylinderGeometry args={[0.4, 0.4, 0.56, 12]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      <group ref={liftGroupRef}>
        <group ref={spinGroupRef}>{children}</group>
      </group>
    </group>
  );
}

function TrailsArcCluster({
  hoveredId,
  reducedMotion,
  onHover,
}: {
  hoveredId: TrailPropId | null;
  reducedMotion: boolean;
  onHover: (id: TrailPropId | null) => void;
}) {
  // Single merged mesh for all 4 plinths + connecting floor arc track (1 draw call)
  const plinthsGeo = useMemo(() => {
    const parts: ColoredGeometryPart[] = [];

    for (const id of TRAIL_IDS) {
      const [px, py, pz] = PLINTH_POSITIONS[id];
      const isFarming = id === 'farming';
      parts.push(
        {
          geometry: new THREE.CylinderGeometry(0.41, 0.43, 0.036, 32),
          color: TOKENS.plinthBase,
          position: [px, py - 0.092, pz],
        },
        {
          geometry: new THREE.CylinderGeometry(0.385, 0.405, 0.068, 32),
          color: TOKENS.plinthBody,
          position: [px, py - 0.04, pz],
        },
        {
          geometry: new THREE.CylinderGeometry(0.376, 0.385, 0.006, 32),
          color: isFarming ? TOKENS.greenDark : TOKENS.plinthTrim,
          position: [px, py - 0.003, pz],
        }
      );
    }

    const arcCurve = new THREE.CatmullRomCurve3(
      TRAIL_IDS.map((id) => {
        const [px, , pz] = PLINTH_POSITIONS[id];
        return new THREE.Vector3(px, -0.095, pz);
      })
    );
    parts.push({
      geometry: new THREE.TubeGeometry(arcCurve, 32, 0.012, 6, false),
      color: TOKENS.arcTrack,
    });

    return mergeColoredParts(parts);
  }, []);

  // Single green accent ring under the farming plinth
  const farmingAccentGeo = useMemo(() => {
    const geo = new THREE.TorusGeometry(0.425, 0.011, 8, 32);
    geo.rotateX(Math.PI / 2);
    return geo;
  }, []);

  useEffect(() => {
    return () => {
      plinthsGeo.dispose();
      farmingAccentGeo.dispose();
    };
  }, [plinthsGeo, farmingAccentGeo]);

  const isDimmed = (id: TrailPropId) => hoveredId !== null && hoveredId !== id;

  return (
    <group>
      {/* Static dark plinths + connecting arc track */}
      <mesh geometry={plinthsGeo}>
        <meshStandardMaterial
          vertexColors
          roughness={0.68}
          metalness={0.18}
          envMapIntensity={0.65}
        />
      </mesh>

      {/* One green accent under the farming plinth */}
      <mesh
        geometry={farmingAccentGeo}
        position={[
          PLINTH_POSITIONS.farming[0],
          -0.098,
          PLINTH_POSITIONS.farming[2],
        ]}
      >
        <meshBasicMaterial color={TOKENS.green} toneMapped={false} />
      </mesh>
      <pointLight
        position={[
          PLINTH_POSITIONS.farming[0],
          -0.04,
          PLINTH_POSITIONS.farming[2] + 0.06,
        ]}
        color={TOKENS.green}
        intensity={1.4}
        distance={1.5}
        decay={2}
      />

      {/* 01: Photography -> procedural rangefinder (camera.glb excluded >2 MB journey budget) */}
      <PlinthSpecimen
        id="photography"
        position={PLINTH_POSITIONS.photography}
        hoveredId={hoveredId}
        reducedMotion={reducedMotion}
        onHover={onHover}
      >
        <ProceduralTrailCamera dimmed={isDimmed('photography')} />
      </PlinthSpecimen>

      {/* 02: Games -> football.glb and frying-pan.glb beside helmet.glb */}
      <PlinthSpecimen
        id="games"
        position={PLINTH_POSITIONS.games}
        hoveredId={hoveredId}
        reducedMotion={reducedMotion}
        onHover={onHover}
      >
        <Suspense fallback={null}>
          <PropModel
            name="helmet"
            size={0.36}
            position={[0.02, 0, -0.06]}
            rotation={[0, -0.35, 0]}
            dimmed={isDimmed('games')}
          />
        </Suspense>
        <Suspense fallback={null}>
          <PropModel
            name="football"
            size={0.21}
            position={[-0.2, 0, 0.15]}
            dimmed={isDimmed('games')}
          />
        </Suspense>
        <Suspense fallback={null}>
          <PropModel
            name="frying-pan"
            size={0.3}
            position={[0.2, 0, 0.12]}
            rotation={[0, 0.55, 0]}
            dimmed={isDimmed('games')}
          />
        </Suspense>
      </PlinthSpecimen>

      {/* 03: Trekking -> mountain.glb with backpack.glb in front of it */}
      <PlinthSpecimen
        id="trekking"
        position={PLINTH_POSITIONS.trekking}
        hoveredId={hoveredId}
        reducedMotion={reducedMotion}
        onHover={onHover}
      >
        <Suspense fallback={null}>
          <PropModel
            name="mountain"
            size={0.56}
            position={[0, 0, -0.09]}
            dimmed={isDimmed('trekking')}
          />
        </Suspense>
        <Suspense fallback={null}>
          <PropModel
            name="backpack"
            size={0.34}
            position={[0.04, 0, 0.22]}
            rotation={[0, 0.2, 0]}
            dimmed={isDimmed('trekking')}
          />
        </Suspense>
      </PlinthSpecimen>

      {/* 04: Farming -> procedural sprout/planter */}
      <PlinthSpecimen
        id="farming"
        position={PLINTH_POSITIONS.farming}
        hoveredId={hoveredId}
        reducedMotion={reducedMotion}
        onHover={onHover}
      >
        <ProceduralFarmingSprout dimmed={isDimmed('farming')} />
      </PlinthSpecimen>

      <ContactShadows
        position={[0, -0.112, 0.05]}
        opacity={0.55}
        scale={4.6}
        blur={2.0}
        far={1.4}
        frames={1}
        resolution={256}
        color="#000000"
      />
    </group>
  );
}

function CameraLookAt() {
  const { camera } = useThree();
  useEffect(() => {
    camera.lookAt(0, 0.14, 0.04);
    camera.updateProjectionMatrix();
  }, [camera]);
  return null;
}

function TrailsFrameProbe({
  onFirstFrame,
  onDrawCalls,
}: {
  onFirstFrame: () => void;
  onDrawCalls: (calls: number) => void;
}) {
  const { gl, invalidate } = useThree();
  const frameCountRef = useRef(0);
  const lastReportedCallsRef = useRef(-1);

  useFrame(() => {
    frameCountRef.current += 1;
    if (frameCountRef.current === 1) {
      onFirstFrame();
      invalidate();
    } else {
      const calls = gl.info.render.calls;
      if (calls > 0 && calls !== lastReportedCallsRef.current) {
        lastReportedCallsRef.current = calls;
        onDrawCalls(calls);
      }
    }
  });

  return null;
}

export interface OffRibbonTrailsSceneProps {
  paused: boolean;
  reducedMotion: boolean;
  hoveredId: TrailPropId | null;
  onHover: (id: TrailPropId | null) => void;
  onFirstFrame: () => void;
  onDrawCalls: (calls: number) => void;
  onError: () => void;
}

export default function OffRibbonTrailsScene({
  paused,
  reducedMotion,
  hoveredId,
  onHover,
  onFirstFrame,
  onDrawCalls,
  onError,
}: OffRibbonTrailsSceneProps) {
  const frameloop = paused ? 'never' : reducedMotion ? 'demand' : 'always';

  return (
    <Canvas
      dpr={[1, 1.5]}
      frameloop={frameloop}
      shadows={false}
      camera={{
        position: [0, 2.15, 5.65],
        fov: 33,
        near: 0.1,
        far: 25,
      }}
      onPointerMissed={() => onHover(null)}
      onCreated={({ gl }) => {
        gl.setClearColor(0x000000, 0);
        gl.domElement.setAttribute('aria-hidden', 'true');
        gl.domElement.tabIndex = -1;
        gl.domElement.addEventListener(
          'webglcontextlost',
          (e) => {
            e.preventDefault();
            onError();
          },
          false
        );
      }}
      gl={{
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.28,
      }}
    >
      <CameraLookAt />

      <Environment resolution={64} frames={1} environmentIntensity={0.62}>
        <Lightformer
          form="rect"
          intensity={1.65}
          color="#FFD6B0"
          position={[-4, 3.5, 2.5]}
          scale={[4, 3, 1]}
          target={[0, 0.1, 0]}
        />
        <Lightformer
          form="rect"
          intensity={0.95}
          color="#A9C1FF"
          position={[4, 2.5, 2]}
          scale={[3, 3, 1]}
          target={[0, 0.1, 0]}
        />
      </Environment>

      {/* Warm copper key from the left + cool fill + rim */}
      <ambientLight color="#EDE8DF" intensity={0.85} />
      <directionalLight position={[-4.5, 4.0, 2.6]} intensity={2.4} color="#E69A66" />
      <directionalLight position={[4.2, 2.8, 2.0]} intensity={1.15} color="#B8CCF0" />
      <directionalLight position={[0.4, 3.2, -3.5]} intensity={1.2} color="#FFD2A8" />

      <TrailsArcCluster
        hoveredId={hoveredId}
        reducedMotion={reducedMotion}
        onHover={onHover}
      />
      <TrailsFrameProbe onFirstFrame={onFirstFrame} onDrawCalls={onDrawCalls} />
    </Canvas>
  );
}
