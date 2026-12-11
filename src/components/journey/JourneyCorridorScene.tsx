'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { JourneyRoom } from '@/lib/journeyContent';
import { preloadProp } from '@/three/models/PropModel';
import {
  BAY_SPECS,
  CORRIDOR_Z_END,
  CORRIDOR_Z_START,
  computeCorridorCameraPose,
  getActiveRoomIndexFromScroll,
} from '@/three/corridor/corridorLayout';
import { CorridorShell } from '@/three/corridor/CorridorShell';
import { RoomBay } from '@/three/corridor/RoomBay';

preloadProp('keyboard');
preloadProp('mug');
preloadProp('backpack');

export interface CorridorSubjectRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
  centerXPct: number;
  centerYPct: number;
}

export interface JourneyFramingDebug {
  activeIndex: number;
  cameraX: number;
  cameraY: number;
  cameraZ: number;
  cameraYawDeg: number;
  drawCalls: number;
  mountedBays: number[];
  settled: boolean;
  canvasWidth: number;
  canvasHeight: number;
  subjectRect: CorridorSubjectRect;
}

declare global {
  interface Window {
    __journeyFraming?: JourneyFramingDebug;
  }
}

interface CorridorWorldProps {
  rooms: JourneyRoom[];
  scrollProgressRef: React.MutableRefObject<number>;
  isMobile: boolean;
  isHighTier: boolean;
  reducedMotion: boolean;
  onFirstFrame: () => void;
  onDrawCalls: (calls: number) => void;
}

function CorridorWorld({
  rooms,
  scrollProgressRef,
  isMobile,
  isHighTier,
  reducedMotion,
  onFirstFrame,
  onDrawCalls,
}: CorridorWorldProps) {
  const { gl, size, invalidate } = useThree();
  const [activeBay, setActiveBay] = useState(0);

  const walkerLightRef = useRef<THREE.PointLight>(null);
  const currentCamZRef = useRef(0);
  const subjectGroupsRef = useRef<Array<THREE.Group | null>>([]);
  const frameCounterRef = useRef(0);
  const lastReportedBayRef = useRef(-1);
  const framesSinceMountChangeRef = useRef(0);

  const smoothState = useRef({
    initialized: false,
    progress: 0,
    lastMobile: isMobile,
  });

  const scratch = useMemo(
    () => ({
      camPos: new THREE.Vector3(),
      lookAt: new THREE.Vector3(),
      box: new THREE.Box3(),
      corner: new THREE.Vector3(),
    }),
    []
  );

  const framingDebugRef = useRef<JourneyFramingDebug>({
    activeIndex: 0,
    cameraX: 0,
    cameraY: 1.55,
    cameraZ: 0,
    cameraYawDeg: 0,
    drawCalls: 0,
    mountedBays: [0, 1],
    settled: false,
    canvasWidth: 0,
    canvasHeight: 0,
    subjectRect: {
      left: 0,
      top: 0,
      right: 0,
      bottom: 0,
      centerXPct: 50,
      centerYPct: 50,
    },
  });

  // Subtle floating dust motes along the dark corridor
  const motesGeo = useMemo(() => {
    const count = isHighTier ? 140 : 60;
    const positions = new Float32Array(count * 3);
    const spanZ = CORRIDOR_Z_END - CORRIDOR_Z_START;
    for (let i = 0; i < count; i++) {
      const s1 = Math.sin(i * 12.9898) * 43758.5453;
      const s2 = Math.sin(i * 78.233) * 43758.5453;
      const s3 = Math.sin(i * 39.425) * 43758.5453;
      const rx = (s1 - Math.floor(s1) - 0.5) * 5.2;
      const ry = 0.25 + (s2 - Math.floor(s2)) * 3.1;
      const rz = CORRIDOR_Z_START + (s3 - Math.floor(s3)) * spanZ;
      positions[i * 3] = rx;
      positions[i * 3 + 1] = ry;
      positions[i * 3 + 2] = rz;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geo;
  }, [isHighTier]);

  const motesMat = useMemo(
    () =>
      new THREE.PointsMaterial({
        color: '#8A9BB8',
        size: 0.028,
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
        sizeAttenuation: true,
      }),
    []
  );

  useEffect(() => {
    return () => {
      motesGeo.dispose();
      motesMat.dispose();
    };
  }, [motesGeo, motesMat]);

  const registerSubjectGroup = useCallback((index: number, group: THREE.Group | null) => {
    subjectGroupsRef.current[index] = group;
  }, []);

  // Only current bay ±1 mounted; fog hides the rest
  const mountedIndices = useMemo(() => {
    const list: number[] = [];
    for (let i = Math.max(0, activeBay - 1); i <= Math.min(BAY_SPECS.length - 1, activeBay + 1); i++) {
      list.push(i);
    }
    return list;
  }, [activeBay]);

  useFrame((state, delta) => {
    frameCounterRef.current += 1;
    framesSinceMountChangeRef.current += 1;
    const dt = Math.min(delta, 0.1);

    const perspCam = state.camera as THREE.PerspectiveCamera;
    const targetFov = isMobile ? 64 : 52;
    if (perspCam.fov !== targetFov) {
      perspCam.fov = targetFov;
      perspCam.updateProjectionMatrix();
    }

    const targetProgress = scrollProgressRef.current;
    if (!smoothState.current.initialized || smoothState.current.lastMobile !== isMobile) {
      smoothState.current.progress = targetProgress;
      smoothState.current.lastMobile = isMobile;
      smoothState.current.initialized = true;
    } else if (reducedMotion) {
      smoothState.current.progress = targetProgress;
    } else {
      const alpha = 1 - Math.exp(-11.0 * dt);
      smoothState.current.progress = THREE.MathUtils.lerp(
        smoothState.current.progress,
        targetProgress,
        alpha
      );
    }

    const { yawDeg } = computeCorridorCameraPose(
      smoothState.current.progress,
      isMobile,
      scratch.camPos,
      scratch.lookAt
    );

    state.camera.position.copy(scratch.camPos);
    state.camera.lookAt(scratch.lookAt);
    state.camera.updateMatrixWorld();
    currentCamZRef.current = scratch.camPos.z;

    if (walkerLightRef.current) {
      walkerLightRef.current.position.set(scratch.camPos.x * 0.4, 2.55, scratch.camPos.z + 1.5);
    }

    const nextActive = getActiveRoomIndexFromScroll(smoothState.current.progress);
    if (nextActive !== activeBay) {
      setActiveBay(nextActive);
      framesSinceMountChangeRef.current = 0;
    }

    if (frameCounterRef.current === 1) {
      onFirstFrame();
      invalidate();
    } else if (
      frameCounterRef.current === 2 ||
      (lastReportedBayRef.current !== activeBay && framesSinceMountChangeRef.current >= 4)
    ) {
      lastReportedBayRef.current = activeBay;
      onDrawCalls(gl.info.render.calls);
    }

    // Update framing telemetry (zero-alloc)
    if (typeof window !== 'undefined' && size.width > 0 && size.height > 0) {
      const dbg = framingDebugRef.current;
      dbg.activeIndex = nextActive;
      dbg.cameraX = Math.round(scratch.camPos.x * 100) / 100;
      dbg.cameraY = Math.round(scratch.camPos.y * 100) / 100;
      dbg.cameraZ = Math.round(scratch.camPos.z * 100) / 100;
      dbg.cameraYawDeg = Math.round(yawDeg * 10) / 10;
      dbg.drawCalls = gl.info.render.calls;
      dbg.mountedBays = mountedIndices;
      dbg.settled = Math.abs(smoothState.current.progress - targetProgress) < 0.002;
      dbg.canvasWidth = size.width;
      dbg.canvasHeight = size.height;

      const subjectGroup = subjectGroupsRef.current[nextActive];
      if (subjectGroup) {
        scratch.box.setFromObject(subjectGroup);
        if (!scratch.box.isEmpty()) {
          const min = scratch.box.min;
          const max = scratch.box.max;
          let left = Infinity;
          let top = Infinity;
          let right = -Infinity;
          let bottom = -Infinity;

          for (let ix = 0; ix < 2; ix++) {
            for (let iy = 0; iy < 2; iy++) {
              for (let iz = 0; iz < 2; iz++) {
                scratch.corner.set(
                  ix === 0 ? min.x : max.x,
                  iy === 0 ? min.y : max.y,
                  iz === 0 ? min.z : max.z
                );
                scratch.corner.project(state.camera);
                const sx = (scratch.corner.x * 0.5 + 0.5) * size.width;
                const sy = (-scratch.corner.y * 0.5 + 0.5) * size.height;
                if (sx < left) left = sx;
                if (sx > right) right = sx;
                if (sy < top) top = sy;
                if (sy > bottom) bottom = sy;
              }
            }
          }

          const cx = (left + right) * 0.5;
          const cy = (top + bottom) * 0.5;
          dbg.subjectRect.left = Math.round(left);
          dbg.subjectRect.top = Math.round(top);
          dbg.subjectRect.right = Math.round(right);
          dbg.subjectRect.bottom = Math.round(bottom);
          dbg.subjectRect.centerXPct = Math.round((cx / size.width) * 1000) / 10;
          dbg.subjectRect.centerYPct = Math.round((cy / size.height) * 1000) / 10;
        }
      }

      window.__journeyFraming = dbg;
    }
  });

  return (
    <>
      <Environment resolution={64} frames={1} environmentIntensity={0.35}>
        <Lightformer
          form="rect"
          intensity={1.2}
          color="#9AB0D4"
          position={[-4, 4, 2]}
          scale={[6, 3, 1]}
          target={[0, 1, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.3}
          color="#FFD6B0"
          position={[4, 4, -2]}
          scale={[6, 3, 1]}
          target={[0, 1, 0]}
        />
      </Environment>

      <ambientLight color="#262D3B" intensity={0.62} />
      <hemisphereLight color="#95A7C4" groundColor="#07080A" intensity={0.5} />
      <pointLight
        ref={walkerLightRef}
        position={[0, 2.55, 1.5]}
        color="#B0BDD4"
        intensity={3.2}
        distance={13.5}
        decay={1.35}
      />

      <CorridorShell isHighTier={isHighTier} />
      <points geometry={motesGeo} material={motesMat} />

      {mountedIndices.map((idx) => {
        const spec = BAY_SPECS[idx];
        const room = rooms[idx];
        if (!spec || !room) return null;
        return (
          <RoomBay
            key={room.id}
            spec={spec}
            room={room}
            isHighTier={isHighTier}
            reducedMotion={reducedMotion}
            currentCamZRef={currentCamZRef}
            registerSubjectGroup={registerSubjectGroup}
          />
        );
      })}
    </>
  );
}

export interface JourneyCorridorSceneProps {
  rooms: JourneyRoom[];
  scrollProgressRef: React.MutableRefObject<number>;
  isMobile: boolean;
  isHighTier: boolean;
  paused: boolean;
  reducedMotion: boolean;
  onFirstFrame: () => void;
  onDrawCalls: (calls: number) => void;
  onError: () => void;
}

export default function JourneyCorridorScene({
  rooms,
  scrollProgressRef,
  isMobile,
  isHighTier,
  paused,
  reducedMotion,
  onFirstFrame,
  onDrawCalls,
  onError,
}: JourneyCorridorSceneProps) {
  return (
    <Canvas
      dpr={[1, 1.5]}
      frameloop={paused ? 'never' : 'always'}
      shadows={false}
      camera={{
        position: [-1.1, 1.48, 0],
        fov: isMobile ? 64 : 52,
        near: 0.1,
        far: 45,
      }}
      onCreated={({ gl, scene }) => {
        gl.setClearColor(0x07080a, 1);
        gl.domElement.setAttribute('aria-hidden', 'true');
        gl.domElement.tabIndex = -1;
        scene.fog = new THREE.FogExp2('#07080A', 0.06);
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
        alpha: false,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.15,
      }}
    >
      <CorridorWorld
        rooms={rooms}
        scrollProgressRef={scrollProgressRef}
        isMobile={isMobile}
        isHighTier={isHighTier}
        reducedMotion={reducedMotion}
        onFirstFrame={onFirstFrame}
        onDrawCalls={onDrawCalls}
      />
    </Canvas>
  );
}
