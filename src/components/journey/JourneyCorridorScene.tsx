'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { JourneyRoom } from '@/lib/journeyContent';
import { StillFrameTrigger } from '../three/StillFrameTrigger';
import { preloadProp } from '@/three/models/PropModel';
import {
  BAY_DEPTH,
  BAY_HEIGHT,
  BAY_SPECS,
  BAY_WIDTH,
  CAMERA_Z_START,
  CORRIDOR_HALF_WIDTH,
  CORRIDOR_Z_END,
  CORRIDOR_Z_START,
  computeCorridorCameraPose,
  getActiveRoomIndexFromScroll,
} from '@/three/corridor/corridorLayout';
import { CorridorShell } from '@/three/corridor/CorridorShell';
import { BayDebugRefs, RoomBay } from '@/three/corridor/RoomBay';
import {
  GUIDE_MOBILE_SCALE,
  GUIDE_TARGET_HEIGHT,
  Guide,
  GuidePoseState,
  SCOUT_MODEL_PATH,
} from '@/three/character/Guide';

useGLTF.setDecoderPath('/draco/');
useGLTF.preload(SCOUT_MODEL_PATH);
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

export interface ScreenBoxRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface RoomBoxRect extends ScreenBoxRect {
  widthPct: number;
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
  guideLoaded: boolean;
  canvasWidth: number;
  canvasHeight: number;
  corridorBehindPct: number;
  roomRect: RoomBoxRect;
  subjectRect: CorridorSubjectRect;
  largestPropRect: CorridorSubjectRect;
  guideRect: CorridorSubjectRect;
  numberPlateRect: ScreenBoxRect;
  titlePlateRect: ScreenBoxRect;
}

function getLargestPropLocalBox(roomId: string, side: 1 | -1, out: THREE.Box3): void {
  const s = side === -1 ? 1 : -1;
  switch (roomId) {
    case 'school':
      out.min.set(-s * 0.36 - 0.76, 0, -1.26 - 0.42);
      out.max.set(-s * 0.36 + 0.76, 1.18, -1.26 + 0.42);
      return;
    case 'college':
      out.min.set(-s * 0.30 - 0.90, 0, -1.28 - 0.44);
      out.max.set(-s * 0.30 + 0.90, 1.12, -1.28 + 0.44);
      return;
    case 'hardware':
      // Server rack is the largest prop by volume in Room 03
      out.min.set(-s * 1.32 - 0.36, 0, -1.78 - 0.38);
      out.max.set(-s * 1.32 + 0.36, 1.82, -1.78 + 0.38);
      return;
    case 'coding':
      out.min.set(-s * 0.30 - 0.94, 0, -1.24 - 0.44);
      out.max.set(-s * 0.30 + 0.94, 1.20, -1.24 + 0.44);
      return;
    case 'cloud':
      out.min.set(-s * 0.34 - 0.68, 0.40, -1.52 - 0.50);
      out.max.set(-s * 0.34 + 0.68, 1.75, -1.52 + 0.44);
      return;
    case 'agents':
      out.min.set(-s * 0.24 - 0.80, 0, -1.24 - 0.42);
      out.max.set(-s * 0.24 + 0.80, 1.22, -1.24 + 0.42);
      return;
    case 'farming':
    default:
      // 2.6m wide x 3.0m tall hydroponic steel rack
      out.min.set(-s * 0.32 - 1.3, 0, -1.68 - 0.43);
      out.max.set(-s * 0.32 + 1.3, 3.0, -1.68 + 0.43);
      return;
  }
}

function projectBoxToRect(
  box: THREE.Box3,
  camera: THREE.Camera,
  width: number,
  height: number,
  corner: THREE.Vector3,
  out: ScreenBoxRect | CorridorSubjectRect
): void {
  const min = box.min;
  const max = box.max;
  let left = Infinity;
  let top = Infinity;
  let right = -Infinity;
  let bottom = -Infinity;

  for (let ix = 0; ix < 2; ix++) {
    for (let iy = 0; iy < 2; iy++) {
      for (let iz = 0; iz < 2; iz++) {
        corner.set(
          ix === 0 ? min.x : max.x,
          iy === 0 ? min.y : max.y,
          iz === 0 ? min.z : max.z
        );
        corner.project(camera);
        const sx = (corner.x * 0.5 + 0.5) * width;
        const sy = (-corner.y * 0.5 + 0.5) * height;
        if (sx < left) left = sx;
        if (sx > right) right = sx;
        if (sy < top) top = sy;
        if (sy > bottom) bottom = sy;
      }
    }
  }

  out.left = Math.round(left);
  out.top = Math.round(top);
  out.right = Math.round(right);
  out.bottom = Math.round(bottom);
  if ('centerXPct' in out) {
    const cx = (left + right) * 0.5;
    const cy = (top + bottom) * 0.5;
    out.centerXPct = Math.round((cx / width) * 1000) / 10;
    out.centerYPct = Math.round((cy / height) * 1000) / 10;
  }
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
  isUnder1100: boolean;
  isHighTier: boolean;
  reducedMotion: boolean;
  guideFrozen: boolean;
  onFirstFrame: () => void;
  onDrawCalls: (calls: number) => void;
}

function CorridorWorld({
  rooms,
  scrollProgressRef,
  isMobile,
  isUnder1100,
  isHighTier,
  reducedMotion,
  guideFrozen,
  onFirstFrame,
  onDrawCalls,
}: CorridorWorldProps) {
  const { gl, size, invalidate } = useThree();
  const [activeBay, setActiveBay] = useState(0);

  const walkerLightRef = useRef<THREE.PointLight>(null);
  const currentCamZRef = useRef(CAMERA_Z_START);
  const subjectGroupsRef = useRef<Array<THREE.Group | null>>([]);
  const bayDebugRefs = useRef<Array<BayDebugRefs | null>>([]);
  const guideGroupRef = useRef<THREE.Group | null>(null);
  const guideSettledRef = useRef(true);
  const guideLoadedRef = useRef(false);
  const frameCounterRef = useRef(0);
  const lastReportedBayRef = useRef(-1);
  const lastReportedDrawCallsRef = useRef(-1);
  const framesSinceMountChangeRef = useRef(0);

  const guidePoseRef = useRef<GuidePoseState>({
    activeBayIndex: 0,
    activeBayWeight: 1,
    approachingBayIndex: 0,
    camPos: new THREE.Vector3(0.9, 1.45, CAMERA_Z_START),
  });

  const smoothState = useRef({
    initialized: false,
    progress: 0,
    lastMobile: isMobile,
    lastUnder1100: isUnder1100,
    parallaxX: 0,
    parallaxY: 0,
  });

  const scratch = useMemo(
    () => ({
      camPos: new THREE.Vector3(),
      lookAt: new THREE.Vector3(),
      box: new THREE.Box3(),
      localBox: new THREE.Box3(),
      corner: new THREE.Vector3(),
    }),
    []
  );

  const framingDebugRef = useRef<JourneyFramingDebug>({
    activeIndex: 0,
    cameraX: 0.9,
    cameraY: 1.45,
    cameraZ: CAMERA_Z_START,
    cameraYawDeg: -66,
    drawCalls: 0,
    mountedBays: [0, 1],
    settled: false,
    guideLoaded: false,
    canvasWidth: 0,
    canvasHeight: 0,
    corridorBehindPct: 0,
    roomRect: { left: 0, top: 0, right: 0, bottom: 0, widthPct: 0 },
    subjectRect: {
      left: 0,
      top: 0,
      right: 0,
      bottom: 0,
      centerXPct: 50,
      centerYPct: 50,
    },
    largestPropRect: {
      left: 0,
      top: 0,
      right: 0,
      bottom: 0,
      centerXPct: 50,
      centerYPct: 50,
    },
    guideRect: {
      left: 0,
      top: 0,
      right: 0,
      bottom: 0,
      centerXPct: 50,
      centerYPct: 50,
    },
    numberPlateRect: { left: 0, top: 0, right: 0, bottom: 0 },
    titlePlateRect: { left: 0, top: 0, right: 0, bottom: 0 },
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

  const registerBayDebug = useCallback((index: number, refs: BayDebugRefs | null) => {
    bayDebugRefs.current[index] = refs;
  }, []);

  const registerGuideGroup = useCallback((group: THREE.Group | null) => {
    guideGroupRef.current = group;
  }, []);

  const handleGuideSettledChange = useCallback((settled: boolean) => {
    guideSettledRef.current = settled;
  }, []);

  const handleGuideLoaded = useCallback(() => {
    guideLoadedRef.current = true;
    framesSinceMountChangeRef.current = 0;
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
    const targetFov = isMobile ? 68 : 59;
    if (perspCam.fov !== targetFov) {
      perspCam.fov = targetFov;
      perspCam.updateProjectionMatrix();
    }

    const targetProgress = scrollProgressRef.current;
    if (
      !smoothState.current.initialized ||
      smoothState.current.lastMobile !== isMobile ||
      smoothState.current.lastUnder1100 !== isUnder1100
    ) {
      smoothState.current.progress = targetProgress;
      smoothState.current.lastMobile = isMobile;
      smoothState.current.lastUnder1100 = isUnder1100;
      smoothState.current.initialized = true;
    } else if (reducedMotion) {
      smoothState.current.progress = targetProgress;
    } else {
      const alpha = 1 - Math.exp(-9.5 * dt);
      smoothState.current.progress = THREE.MathUtils.lerp(
        smoothState.current.progress,
        targetProgress,
        alpha
      );
    }

    const { yawDeg, activeBayIndex, activeBayWeight, approachingBayIndex } = computeCorridorCameraPose(
      smoothState.current.progress,
      isMobile,
      scratch.camPos,
      scratch.lookAt,
      isUnder1100
    );

    // Smooth interactive pointer parallax inside each room bay
    if (!reducedMotion && !isMobile) {
      smoothState.current.parallaxX = THREE.MathUtils.damp(
        smoothState.current.parallaxX,
        state.pointer.x * 0.24,
        4.5,
        dt
      );
      smoothState.current.parallaxY = THREE.MathUtils.damp(
        smoothState.current.parallaxY,
        state.pointer.y * 0.14,
        4.5,
        dt
      );
      scratch.camPos.x += smoothState.current.parallaxX;
      scratch.camPos.y += smoothState.current.parallaxY;
      scratch.lookAt.x += smoothState.current.parallaxX * 0.35;
      scratch.lookAt.y += smoothState.current.parallaxY * 0.25;
    }

    state.camera.position.copy(scratch.camPos);
    state.camera.lookAt(scratch.lookAt);
    state.camera.updateMatrixWorld();
    currentCamZRef.current = scratch.camPos.z;

    guidePoseRef.current.activeBayIndex = activeBayIndex;
    guidePoseRef.current.activeBayWeight = activeBayWeight;
    guidePoseRef.current.approachingBayIndex = approachingBayIndex;
    guidePoseRef.current.camPos.copy(scratch.camPos);

    if (walkerLightRef.current) {
      walkerLightRef.current.position.set(scratch.camPos.x * 0.4, 2.55, scratch.camPos.z + 1.5);
    }

    const nextActive = getActiveRoomIndexFromScroll(smoothState.current.progress);
    if (nextActive !== activeBay) {
      setActiveBay(nextActive);
      framesSinceMountChangeRef.current = 0;
    }

    const currentCalls = gl.info.render.calls;
    if (frameCounterRef.current === 1) {
      onFirstFrame();
      invalidate();
    } else if (
      frameCounterRef.current === 2 ||
      (framesSinceMountChangeRef.current >= 4 &&
        (lastReportedBayRef.current !== activeBay || lastReportedDrawCallsRef.current !== currentCalls))
    ) {
      lastReportedBayRef.current = activeBay;
      lastReportedDrawCallsRef.current = currentCalls;
      onDrawCalls(currentCalls);
    }

    // Update framing telemetry (zero-alloc)
    if (typeof window !== 'undefined' && size.width > 0 && size.height > 0) {
      const dbg = framingDebugRef.current;
      dbg.activeIndex = nextActive;
      dbg.cameraX = Math.round(scratch.camPos.x * 100) / 100;
      dbg.cameraY = Math.round(scratch.camPos.y * 100) / 100;
      dbg.cameraZ = Math.round(scratch.camPos.z * 100) / 100;
      dbg.cameraYawDeg = Math.round(yawDeg * 10) / 10;
      dbg.drawCalls = currentCalls;
      dbg.mountedBays = mountedIndices;
      dbg.settled =
        Math.abs(smoothState.current.progress - targetProgress) < 0.002 &&
        guideSettledRef.current;
      dbg.guideLoaded = guideLoadedRef.current;
      dbg.canvasWidth = size.width;
      dbg.canvasHeight = size.height;

      const subjectGroup = subjectGroupsRef.current[nextActive];
      if (subjectGroup) {
        scratch.box.setFromObject(subjectGroup);
        if (!scratch.box.isEmpty()) {
          projectBoxToRect(
            scratch.box,
            state.camera,
            size.width,
            size.height,
            scratch.corner,
            dbg.subjectRect
          );
        }
      }

      if (guideGroupRef.current) {
        const gp = guideGroupRef.current.position;
        const gScale = isMobile ? GUIDE_MOBILE_SCALE : 1;
        const gh = GUIDE_TARGET_HEIGHT * gScale;
        const gw = 0.26 * gScale;
        scratch.box.min.set(gp.x - gw, gp.y, gp.z - gw);
        scratch.box.max.set(gp.x + gw, gp.y + gh, gp.z + gw);
        projectBoxToRect(
          scratch.box,
          state.camera,
          size.width,
          size.height,
          scratch.corner,
          dbg.guideRect
        );
      }

      const bayDbg = bayDebugRefs.current[nextActive];
      if (bayDbg?.bayGroup) {
        bayDbg.bayGroup.updateMatrixWorld(true);

        scratch.localBox.min.set(-BAY_WIDTH * 0.5, 0, -BAY_DEPTH);
        scratch.localBox.max.set(BAY_WIDTH * 0.5, BAY_HEIGHT, 0);
        scratch.box.copy(scratch.localBox).applyMatrix4(bayDbg.bayGroup.matrixWorld);
        projectBoxToRect(
          scratch.box,
          state.camera,
          size.width,
          size.height,
          scratch.corner,
          dbg.roomRect
        );
        dbg.roomRect.widthPct =
          Math.round(((dbg.roomRect.right - dbg.roomRect.left) / size.width) * 1000) / 10;

        getLargestPropLocalBox(bayDbg.roomId, bayDbg.spec.side, scratch.localBox);
        scratch.box.copy(scratch.localBox).applyMatrix4(bayDbg.bayGroup.matrixWorld);
        projectBoxToRect(
          scratch.box,
          state.camera,
          size.width,
          size.height,
          scratch.corner,
          dbg.largestPropRect
        );

        // Far opening edge of the bay along +Z: corridor receding behind/beyond fills everything outside it
        scratch.corner.set(
          bayDbg.spec.side * CORRIDOR_HALF_WIDTH,
          1.44,
          bayDbg.spec.bayZ + BAY_WIDTH * 0.5
        );
        scratch.corner.project(state.camera);
        const farSx = (scratch.corner.x * 0.5 + 0.5) * size.width;
        const corridorPx =
          bayDbg.spec.side === -1
            ? Math.max(0, farSx)
            : Math.max(0, size.width - farSx);
        dbg.corridorBehindPct = Math.round((corridorPx / size.width) * 1000) / 10;

        if (bayDbg.numberPlate) {
          scratch.box.setFromObject(bayDbg.numberPlate);
          if (!scratch.box.isEmpty()) {
            projectBoxToRect(
              scratch.box,
              state.camera,
              size.width,
              size.height,
              scratch.corner,
              dbg.numberPlateRect
            );
          }
        }
        if (bayDbg.titlePlate) {
          scratch.box.setFromObject(bayDbg.titlePlate);
          if (!scratch.box.isEmpty()) {
            projectBoxToRect(
              scratch.box,
              state.camera,
              size.width,
              size.height,
              scratch.corner,
              dbg.titlePlateRect
            );
          }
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

      <CorridorShell isHighTier={isHighTier} showPhotoWalls={isHighTier && !isUnder1100} />
      <points geometry={motesGeo} material={motesMat} />
      <Guide
        poseRef={guidePoseRef}
        isMobile={isMobile}
        reducedMotion={reducedMotion}
        frozen={guideFrozen}
        onRegisterGroup={registerGuideGroup}
        onSettledChange={handleGuideSettledChange}
        onLoaded={handleGuideLoaded}
      />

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
            registerBayDebug={registerBayDebug}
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
  isUnder1100: boolean;
  isHighTier: boolean;
  isStill?: boolean;
  paused: boolean;
  guideFrozen?: boolean;
  reducedMotion: boolean;
  onFirstFrame: () => void;
  onDrawCalls: (calls: number) => void;
  onError: () => void;
}

export default function JourneyCorridorScene({
  rooms,
  scrollProgressRef,
  isMobile,
  isUnder1100,
  isHighTier,
  isStill = false,
  paused,
  guideFrozen = false,
  reducedMotion,
  onFirstFrame,
  onDrawCalls,
  onError,
}: JourneyCorridorSceneProps) {
  return (
    <Canvas
      dpr={[1, 1.5]}
      frameloop={paused || isStill ? 'never' : 'always'}
      shadows={false}
      camera={{
        position: [0.9, 1.45, CAMERA_Z_START],
        fov: isMobile ? 68 : 59,
        near: 0.1,
        far: 45,
      }}
      onCreated={({ gl, scene }) => {
        gl.setClearColor(0x07080a, 1);
        gl.domElement.setAttribute('aria-hidden', 'true');
        gl.domElement.tabIndex = -1;
        scene.fog = new THREE.FogExp2('#07080A', 0.045);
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
        isUnder1100={isUnder1100}
        isHighTier={isHighTier}
        reducedMotion={reducedMotion}
        guideFrozen={guideFrozen}
        onFirstFrame={onFirstFrame}
        onDrawCalls={onDrawCalls}
      />
      <StillFrameTrigger active={isStill && !paused} />
    </Canvas>
  );
}
