'use client';

import React, { Component, ReactNode, Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  ContactShadows,
  Environment,
  Lightformer,
  OrbitControls,
  useGLTF,
} from '@react-three/drei';
import * as THREE from 'three';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { preloadProp, PropModel } from '@/three/models/PropModel';
import { Books, DualMonitors, Rack, Terminal } from '@/three/props';
import {
  AnimatedDeskLamp,
  AnimatedWeatherMast,
  CoffeeSteam,
} from '@/components/three/AnimatedRealObjects';
import {
  LANDING_STATIONS,
  OVERVIEW_CAMERA,
  type LandingStation,
} from './portals';

useGLTF.setDecoderPath('/draco/');
const SCOUT_PATH = '/models/character/scout.glb';
useGLTF.preload(SCOUT_PATH);
preloadProp('keyboard');
preloadProp('mug');
preloadProp('mountain');

class ScoutErrorBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/**
 * Animated real 3D Scout character standing grounded beside the command plinth,
 * playing its built-in animation and smoothly turning toward whichever station is active.
 */
function GroundedScout({
  activeStation,
  reducedMotion,
}: {
  activeStation: LandingStation | null;
  reducedMotion: boolean;
}) {
  const gltf = useGLTF(SCOUT_PATH);
  const groupRef = useRef<THREE.Group>(null);
  const mixerRef = useRef<THREE.AnimationMixer | null>(null);

  const prepared = useMemo(() => {
    const cloned = cloneSkeleton(gltf.scene);
    cloned.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      obj.frustumCulled = false;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (m instanceof THREE.MeshStandardMaterial) {
          m.envMapIntensity = 0.95;
        }
      }
    });
    cloned.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(cloned);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);
    const scale = size.y > 0 ? 1.38 / size.y : 1;
    const root = new THREE.Group();
    root.add(cloned);
    root.scale.setScalar(scale);
    root.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
    return root;
  }, [gltf.scene]);

  useEffect(() => {
    if (!gltf.animations || gltf.animations.length === 0 || reducedMotion) return;
    const mixer = new THREE.AnimationMixer(prepared);
    const idleClip =
      gltf.animations.find((c) => /idle|breath|stand/i.test(c.name)) ??
      gltf.animations[0];
    if (idleClip) {
      const action = mixer.clipAction(idleClip);
      action.timeScale = 0.65;
      action.play();
    }
    mixerRef.current = mixer;
    return () => {
      mixer.stopAllAction();
      mixerRef.current = null;
    };
  }, [gltf.animations, prepared, reducedMotion]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    mixerRef.current?.update(dt);

    if (groupRef.current) {
      const targetPos = activeStation ? activeStation.stationPos : [0.0, 0.6, 1.5];
      const dx = targetPos[0] - 0.72;
      const dz = targetPos[2] - 0.78;
      const desiredYaw = activeStation
        ? Math.atan2(dx, dz)
        : -0.35 + (reducedMotion ? 0 : Math.sin(state.clock.elapsedTime * 0.6) * 0.14);
      groupRef.current.rotation.y = THREE.MathUtils.damp(
        groupRef.current.rotation.y,
        desiredYaw,
        5,
        dt
      );
    }
  });

  return (
    <group ref={groupRef} position={[0.72, 0.0, 0.78]} rotation={[0, -0.35, 0]}>
      <primitive object={prepared} />
    </group>
  );
}

/**
 * Physical fiber-optic conduit cable embedded on the tabletop carrying animated light pulses
 * between grounded hardware stations.
 */
function FiberConduit({
  points,
  color,
  boost,
  reducedMotion,
}: {
  points: Array<[number, number, number]>;
  color: string;
  boost: boolean;
  reducedMotion: boolean;
}) {
  const pulseRefs = useRef<Array<THREE.Mesh | null>>([]);

  const { curve, tubeGeo } = useMemo(() => {
    const vecs = points.map((p) => new THREE.Vector3(...p));
    const c = new THREE.CatmullRomCurve3(vecs);
    const geo = new THREE.TubeGeometry(c, 36, 0.011, 8, false);
    return { curve: c, tubeGeo: geo };
  }, [points]);

  useEffect(() => () => tubeGeo.dispose(), [tubeGeo]);

  const scratch = useMemo(() => new THREE.Vector3(), []);

  useFrame((state) => {
    if (reducedMotion) return;
    const speed = boost ? 0.62 : 0.24;
    const t = state.clock.elapsedTime * speed;
    pulseRefs.current.forEach((mesh, idx) => {
      if (!mesh) return;
      const u = (t + idx / 3) % 1;
      curve.getPointAt(u, scratch);
      mesh.position.copy(scratch);
    });
  });

  return (
    <group>
      <mesh geometry={tubeGeo}>
        <meshStandardMaterial
          color={boost ? color : '#282D36'}
          emissive={color}
          emissiveIntensity={boost ? 0.55 : 0.14}
          roughness={0.4}
          metalness={0.5}
        />
      </mesh>
      {!reducedMotion &&
        [0, 1, 2].map((i) => (
          <mesh
            key={i}
            ref={(el) => {
              pulseRefs.current[i] = el;
            }}
          >
            <sphereGeometry args={[boost ? 0.028 : 0.02, 10, 10]} />
            <meshBasicMaterial color={color} toneMapped={false} />
          </mesh>
        ))}
    </group>
  );
}

/**
 * Grounded architectural drafting plinth + matte studio floor with hairline coordinate grid.
 */
function ArchitecturalPlinth() {
  const slabGeo = useMemo(() => new RoundedBoxGeometry(4.6, 0.14, 2.2, 2, 0.025), []);
  const baseGeo = useMemo(() => new RoundedBoxGeometry(4.2, 0.36, 1.85, 2, 0.02), []);
  const trimGeo = useMemo(() => new RoundedBoxGeometry(4.64, 0.018, 2.24, 1, 0.005), []);
  const blueprintFrameGeo = useMemo(() => new RoundedBoxGeometry(0.95, 0.035, 0.72, 1, 0.006), []);

  useEffect(() => {
    return () => {
      slabGeo.dispose();
      baseGeo.dispose();
      trimGeo.dispose();
      blueprintFrameGeo.dispose();
    };
  }, [slabGeo, baseGeo, trimGeo, blueprintFrameGeo]);

  return (
    <group>
      {/* Matte studio floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.002, 0]}>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial color="#090A0C" roughness={0.92} metalness={0.05} />
      </mesh>

      {/* Subtle architectural coordinate grid on floor */}
      <gridHelper args={[24, 32, '#2A2F38', '#16191F']} position={[0, 0.001, 0]} />

      {/* Grounded monolithic plinth pedestal */}
      <mesh geometry={baseGeo} position={[0, 0.18, 0]}>
        <meshStandardMaterial color="#121418" roughness={0.78} metalness={0.18} />
      </mesh>

      {/* Top architectural workbench slab (top surface at Y = 0.50) */}
      <mesh geometry={slabGeo} position={[0, 0.43, 0]}>
        <meshStandardMaterial color="#191D24" roughness={0.62} metalness={0.22} />
      </mesh>

      {/* Hairline brushed-copper edge reveal */}
      <mesh geometry={trimGeo} position={[0, 0.365, 0]}>
        <meshStandardMaterial color="#C97A46" roughness={0.32} metalness={0.75} />
      </mesh>

      {/* Recessed desk mat at center console */}
      <mesh position={[0.0, 0.503, 0.18]}>
        <boxGeometry args={[1.38, 0.008, 0.78]} />
        <meshStandardMaterial color="#0D0F13" roughness={0.88} metalness={0.05} />
      </mesh>

      {/* Machined slate frame for the Sahyadri topographic relief (Journey corner) */}
      <mesh geometry={blueprintFrameGeo} position={[-1.15, 0.515, 0.68]}>
        <meshStandardMaterial color="#14181F" roughness={0.55} metalness={0.35} />
      </mesh>
    </group>
  );
}

function CameraChoreographer({
  activeStation,
  entering,
  reducedMotion,
  controlsRef,
}: {
  activeStation: LandingStation | null;
  entering: boolean;
  reducedMotion: boolean;
  controlsRef: React.MutableRefObject<OrbitControlsImpl | null>;
}) {
  const { camera } = useThree();
  const desiredPos = useMemo(() => new THREE.Vector3(), []);
  const desiredTarget = useMemo(() => new THREE.Vector3(), []);
  const userDraggingRef = useRef(false);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    const onStart = () => {
      userDraggingRef.current = true;
    };
    const onEnd = () => {
      userDraggingRef.current = false;
    };
    controls.addEventListener('start', onStart);
    controls.addEventListener('end', onEnd);
    return () => {
      controls.removeEventListener('start', onStart);
      controls.removeEventListener('end', onEnd);
    };
  }, [controlsRef]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const controls = controlsRef.current;

    if (userDraggingRef.current && !activeStation && !entering) return;

    const basePos = activeStation ? activeStation.camPos : OVERVIEW_CAMERA.pos;
    const baseTarget = activeStation ? activeStation.camTarget : OVERVIEW_CAMERA.target;

    const px = reducedMotion ? 0 : state.pointer.x * 0.28;
    const py = reducedMotion ? 0 : state.pointer.y * 0.14;

    desiredPos.set(
      basePos[0] + px,
      basePos[1] + py,
      entering ? basePos[2] * 0.72 : basePos[2]
    );
    desiredTarget.set(baseTarget[0], baseTarget[1], baseTarget[2]);

    const speed = entering ? 8 : activeStation ? 4.5 : 3.2;
    camera.position.x = THREE.MathUtils.damp(camera.position.x, desiredPos.x, speed, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, desiredPos.y, speed, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, desiredPos.z, speed, dt);

    if (controls) {
      controls.target.x = THREE.MathUtils.damp(controls.target.x, desiredTarget.x, speed, dt);
      controls.target.y = THREE.MathUtils.damp(controls.target.y, desiredTarget.y, speed, dt);
      controls.target.z = THREE.MathUtils.damp(controls.target.z, desiredTarget.z, speed, dt);
      controls.update();
    } else {
      camera.lookAt(desiredTarget);
    }
  });

  return null;
}

function StudioCommandWorld({
  activeId,
  enteringId,
  reducedMotion,
  onHover,
  onSelect,
  onReady,
}: {
  activeId: LandingStation['id'] | null;
  enteringId: LandingStation['id'] | null;
  reducedMotion: boolean;
  onHover: (id: LandingStation['id'] | null) => void;
  onSelect: (station: LandingStation) => void;
  onReady: () => void;
}) {
  const firedReadyRef = useRef(false);
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const spotlightRef = useRef<THREE.PointLight>(null);

  const activeStation =
    LANDING_STATIONS.find((s) => s.id === (enteringId ?? activeId)) ?? null;

  useFrame((_, delta) => {
    if (!firedReadyRef.current) {
      firedReadyRef.current = true;
      onReady();
    }
    if (spotlightRef.current) {
      const dt = Math.min(delta, 0.05);
      const tx = activeStation ? activeStation.stationPos[0] : 0;
      const tz = activeStation ? activeStation.stationPos[2] : 0.2;
      spotlightRef.current.position.x = THREE.MathUtils.damp(
        spotlightRef.current.position.x,
        tx,
        5,
        dt
      );
      spotlightRef.current.position.z = THREE.MathUtils.damp(
        spotlightRef.current.position.z,
        tz,
        5,
        dt
      );
    }
  });

  const makeHandlers = (station: LandingStation) => ({
    onPointerOver: (e: { stopPropagation: () => void }) => {
      e.stopPropagation();
      document.body.style.cursor = 'pointer';
      onHover(station.id);
    },
    onPointerOut: (e: { stopPropagation: () => void }) => {
      e.stopPropagation();
      document.body.style.cursor = 'auto';
      onHover(null);
    },
    onClick: (e: { stopPropagation: () => void }) => {
      e.stopPropagation();
      onSelect(station);
    },
  });

  const dossierStation = LANDING_STATIONS[0];
  const workStation = LANDING_STATIONS[1];
  const writingStation = LANDING_STATIONS[2];
  const journeyStation = LANDING_STATIONS[3];
  const contactStation = LANDING_STATIONS[4];

  return (
    <>
      <fog attach="fog" args={['#0B0C0E', 8.5, 22]} />

      <ambientLight intensity={0.42} color="#E6E9F2" />
      <directionalLight position={[4.5, 7.5, 4.5]} intensity={1.55} color="#FFF3E6" />
      <directionalLight position={[-5, 4, -3]} intensity={0.65} color="#8BA6E6" />

      {/* Focused warm accent pool light that glides smoothly to whichever station is inspected */}
      <pointLight
        ref={spotlightRef}
        position={[0, 2.2, 0.2]}
        intensity={activeStation ? 2.6 : 1.5}
        distance={6.5}
        decay={2}
        color={activeStation?.accent ?? '#C97A46'}
      />

      <Environment resolution={128} frames={1}>
        <Lightformer
          form="rect"
          intensity={1.7}
          color="#FFF2E2"
          scale={[7, 3, 1]}
          position={[4, 5, 4]}
          target={[0, 0.6, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.0}
          color="#7D9CE8"
          scale={[6, 3, 1]}
          position={[-4, 2.5, -3]}
          target={[0, 0.6, 0]}
        />
      </Environment>

      {/* GROUNDED ARCHITECTURAL PLINTH & STUDIO FLOOR */}
      <ArchitecturalPlinth />

      {/* PHYSICAL FIBER-OPTIC DATA CONDUITS CONNECTING ALL HARDWARE STATIONS */}
      <FiberConduit
        points={[
          [-1.35, 0.515, -0.32],
          [-0.85, 0.515, -0.32],
          [-0.45, 0.515, -0.18],
          [-0.1, 0.515, -0.18],
        ]}
        color="#6B8CFF"
        boost={activeId === 'work' || activeId === 'dossier'}
        reducedMotion={reducedMotion}
      />
      <FiberConduit
        points={[
          [0.25, 0.515, -0.15],
          [0.72, 0.515, -0.15],
          [1.22, 0.515, -0.38],
          [1.68, 0.515, -0.45],
        ]}
        color="#43D98B"
        boost={activeId === 'contact' || activeId === 'dossier'}
        reducedMotion={reducedMotion}
      />
      <FiberConduit
        points={[
          [0.32, 0.515, 0.22],
          [0.8, 0.515, 0.22],
          [1.28, 0.515, 0.26],
        ]}
        color="#C97A46"
        boost={activeId === 'writing' || activeId === 'dossier'}
        reducedMotion={reducedMotion}
      />
      <FiberConduit
        points={[
          [-0.35, 0.515, 0.35],
          [-0.75, 0.515, 0.55],
          [-1.1, 0.515, 0.65],
        ]}
        color="#43D98B"
        boost={activeId === 'journey'}
        reducedMotion={reducedMotion}
      />

      {/* STATION 01 — CENTER ARCHITECT CONSOLE (DOSSIER / ABOUT) */}
      <group {...makeHandlers(dossierStation)}>
        <DualMonitors position={[-0.08, 0.5, -0.22]} rotation={[0, 0.08, 0]} />
        <Terminal
          variant="agent"
          position={[0.62, 0.5, -0.32]}
          rotation={[0, -0.32, 0]}
          scale={0.95}
        />
        <Suspense fallback={null}>
          <PropModel
            name="keyboard"
            size={0.56}
            position={[-0.06, 0.506, 0.22]}
            rotation={[0, 0.04, 0]}
          />
          <PropModel
            name="mug"
            size={0.18}
            position={[0.42, 0.504, 0.28]}
            rotation={[0, -0.4, 0]}
          />
        </Suspense>
        <CoffeeSteam position={[0.42, 0.68, 0.28]} reducedMotion={reducedMotion} />
      </group>

      {/* REAL ANIMATED 3D SCOUT CHARACTER STANDING GROUNDED BESIDE CONSOLE */}
      <ScoutErrorBoundary>
        <Suspense fallback={null}>
          <GroundedScout activeStation={activeStation} reducedMotion={reducedMotion} />
        </Suspense>
      </ScoutErrorBoundary>

      {/* STATION 02 — LEFT ENTERPRISE CLOUD SERVER RACKS (WORK / PROJECTS) */}
      <group {...makeHandlers(workStation)}>
        <Rack
          variant="server"
          height={1.25}
          position={[-1.68, 0.5, -0.42]}
          rotation={[0, 0.34, 0]}
          reducedMotion={reducedMotion}
        />
        <Rack
          variant="mcp"
          height={0.86}
          position={[-1.12, 0.5, -0.58]}
          rotation={[0, 0.22, 0]}
          reducedMotion={reducedMotion}
        />
      </group>

      {/* STATION 03 — RIGHT EDITORIAL DESK, BOOKS & LAMP (WRITING / BLOG) */}
      <group {...makeHandlers(writingStation)}>
        <Books
          variant="java"
          position={[1.34, 0.5, 0.24]}
          rotation={[0, -0.35, 0]}
        />
        <AnimatedDeskLamp
          position={[1.76, 0.5, 0.42]}
          rotation={[0, -2.35, 0]}
          scale={1.08}
          active={activeId === 'writing'}
        />
      </group>

      {/* STATION 04 — FRONT-LEFT TOPOGRAPHIC RELIEF PLAQUE (JOURNEY) */}
      <group {...makeHandlers(journeyStation)}>
        <Suspense fallback={null}>
          <PropModel
            name="mountain"
            size={0.74}
            position={[-1.15, 0.53, 0.68]}
            rotation={[0, 0.35, 0]}
          />
        </Suspense>
      </group>

      {/* STATION 05 — REAR-RIGHT BOLTED TELEMETRY SIGNAL MAST (CONTACT) */}
      <group {...makeHandlers(contactStation)}>
        <AnimatedWeatherMast
          position={[1.74, 0.5, -0.46]}
          rotation={[0, -0.4, 0]}
          scale={0.62}
          reducedMotion={reducedMotion}
          pulseBoost={activeId === 'contact' ? 1 : 0}
          showSignalWaves
        />
      </group>

      <ContactShadows
        position={[0, 0.002, 0]}
        opacity={0.58}
        scale={11}
        blur={2.2}
        far={3.5}
        resolution={256}
        frames={1}
        color="#000000"
      />

      <OrbitControls
        ref={controlsRef}
        makeDefault
        enablePan={false}
        enableZoom={false}
        enableDamping
        dampingFactor={0.07}
        minPolarAngle={Math.PI * 0.22}
        maxPolarAngle={Math.PI * 0.46}
        target={OVERVIEW_CAMERA.target}
      />

      <CameraChoreographer
        activeStation={activeStation}
        entering={Boolean(enteringId)}
        reducedMotion={reducedMotion}
        controlsRef={controlsRef}
      />
    </>
  );
}

export default function LandingScene({
  activeId,
  enteringId,
  reducedMotion,
  dpr,
  onHover,
  onSelect,
  onReady,
  onError,
}: {
  activeId: LandingStation['id'] | null;
  enteringId: LandingStation['id'] | null;
  reducedMotion: boolean;
  dpr: [number, number];
  onHover: (id: LandingStation['id'] | null) => void;
  onSelect: (station: LandingStation) => void;
  onReady: () => void;
  onError: () => void;
}) {
  return (
    <Canvas
      dpr={dpr}
      camera={{ position: OVERVIEW_CAMERA.pos, fov: 35, near: 0.1, far: 60 }}
      gl={{
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.12,
      }}
      onCreated={({ gl }) => {
        gl.setClearColor(0x000000, 0);
        gl.domElement.addEventListener(
          'webglcontextlost',
          (e) => {
            e.preventDefault();
            onError();
          },
          false
        );
      }}
    >
      <StudioCommandWorld
        activeId={activeId}
        enteringId={enteringId}
        reducedMotion={reducedMotion}
        onHover={onHover}
        onSelect={onSelect}
        onReady={onReady}
      />
    </Canvas>
  );
}
