'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { JourneyRoom } from '@/lib/journeyContent';
import { StillFrameTrigger } from '@/components/three/StillFrameTrigger';
import {
  clampS,
  computeGalleryCameraPose,
  FRAME_DEPTH,
  FRAME_OUTER_HEIGHT,
  FRAME_OUTER_WIDTH,
  GalleryPrintSpec,
  getActiveChapterIndexFromS,
  PRINT_HEIGHT,
  PRINT_WIDTH,
  WALL_HALF_SPAN_RAD,
  WALL_HEIGHT,
  WALL_RADIUS,
  WALL_SPAN_RAD,
  buildPrintSpecs,
} from './galleryLayout';
import { GalleryTokens, resolveGalleryTokens } from './galleryTokens';
import {
  createFloorPoolTexture,
  createPlasterGrainTextures,
  getCachedPosterTexture,
} from './printTextures';

const WALL_SEGMENTS = 64;
const FLOOR_SEGMENTS = 64;
const DRAG_CLICK_THRESHOLD_PX = 6;
const WHEEL_SENSITIVITY = 0.0016;
const DRAG_SENSITIVITY = 0.004;
const DAMPING_RATE = 4;
const IDLE_EPSILON = 0.001;

function createCurvedWallGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= WALL_SEGMENTS; i++) {
    const u = i / WALL_SEGMENTS;
    const theta = -WALL_HALF_SPAN_RAD + u * WALL_SPAN_RAD;
    const sinT = Math.sin(theta);
    const cosT = Math.cos(theta);

    const x = WALL_RADIUS * sinT;
    const z = -WALL_RADIUS * cosT;
    const nx = -sinT;
    const nz = cosT;

    positions.push(x, 0, z, x, WALL_HEIGHT, z);
    normals.push(nx, 0, nz, nx, 0, nz);
    uvs.push(u, 0, u, 1);
  }

  for (let i = 0; i < WALL_SEGMENTS; i++) {
    const a = i * 2;
    const b = (i + 1) * 2;
    const c = (i + 1) * 2 + 1;
    const d = i * 2 + 1;
    indices.push(a, b, c, a, c, d);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeBoundingSphere();
  return geo;
}

function createFocusRingGeometry(): THREE.BufferGeometry {
  const w = FRAME_OUTER_WIDTH + 0.07;
  const h = FRAME_OUTER_HEIGHT + 0.07;
  const t = 0.014;
  const d = 0.006;

  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  let vertexOffset = 0;

  const bars: Array<[number, number, number, number]> = [
    [0, h * 0.5, w + t, t], // top
    [0, -h * 0.5, w + t, t], // bottom
    [-w * 0.5, 0, t, h], // left
    [w * 0.5, 0, t, h], // right
  ];

  for (const [bx, by, bw, bh] of bars) {
    const box = new THREE.BoxGeometry(bw, bh, d);
    box.translate(bx, by, 0);
    const posAttr = box.getAttribute('position');
    const normAttr = box.getAttribute('normal');
    const idxAttr = box.getIndex();

    for (let i = 0; i < posAttr.count; i++) {
      positions.push(posAttr.getX(i), posAttr.getY(i), posAttr.getZ(i));
      normals.push(normAttr.getX(i), normAttr.getY(i), normAttr.getZ(i));
    }
    if (idxAttr) {
      for (let i = 0; i < idxAttr.count; i++) {
        indices.push(idxAttr.getX(i) + vertexOffset);
      }
    }
    vertexOffset += posAttr.count;
    box.dispose();
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setIndex(indices);
  geo.computeBoundingSphere();
  return geo;
}

interface GalleryPrintProps {
  room: JourneyRoom;
  total: number;
  spec: GalleryPrintSpec;
  tokens: GalleryTokens;
  maxAnisotropy: number;
  isFocused: boolean;
  showFocusRing: boolean;
  frameBoxGeo: THREE.BoxGeometry;
  printPlaneGeo: THREE.PlaneGeometry;
  underlineGeo: THREE.BoxGeometry;
  focusRingGeo: THREE.BufferGeometry;
  onFontsRedraw: () => void;
  onClickPrint: (index: number) => void;
  onHoverChange: (hovered: boolean) => void;
}

function GalleryPrint({
  room,
  total,
  spec,
  tokens,
  maxAnisotropy,
  isFocused,
  showFocusRing,
  frameBoxGeo,
  printPlaneGeo,
  underlineGeo,
  focusRingGeo,
  onFontsRedraw,
  onClickPrint,
  onHoverChange,
}: GalleryPrintProps) {
  const spotTarget = useMemo(() => new THREE.Object3D(), []);
  const posterTex = useMemo(
    () => getCachedPosterTexture(room, total, tokens, maxAnisotropy, onFontsRedraw),
    [room, total, tokens, maxAnisotropy, onFontsRedraw]
  );

  const handleClick = useCallback(
    (e: ThreeEvent<MouseEvent>) => {
      e.stopPropagation();
      onClickPrint(spec.index);
    },
    [onClickPrint, spec.index]
  );

  const handlePointerOver = useCallback(
    (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation();
      onHoverChange(true);
    },
    [onHoverChange]
  );

  const handlePointerOut = useCallback(() => {
    onHoverChange(false);
  }, [onHoverChange]);

  return (
    <group>
      <primitive object={spotTarget} position={spec.spotTargetPos} />
      <spotLight
        position={spec.spotPos}
        target={spotTarget}
        color={tokens.warmSpot}
        intensity={26}
        distance={9.5}
        angle={0.44}
        penumbra={0.9}
        decay={1.6}
        castShadow={false}
      />

      <group position={spec.framePos} rotation={[0, spec.rotationY, 0]}>
        {/* 3 cm copper frame box */}
        <mesh
          geometry={frameBoxGeo}
          onClick={handleClick}
          onPointerOver={handlePointerOver}
          onPointerOut={handlePointerOut}
        >
          <meshStandardMaterial
            color={isFocused ? tokens.copperBright : tokens.copper}
            emissive={tokens.copper}
            emissiveIntensity={isFocused ? 0.08 : 0}
            roughness={0.42}
            metalness={0.68}
          />
        </mesh>

        {/* Exhibition poster plane (1.15m x 1.55m) */}
        <mesh
          geometry={printPlaneGeo}
          position={[0, 0, FRAME_DEPTH * 0.5 + 0.002]}
          onClick={handleClick}
          onPointerOver={handlePointerOver}
          onPointerOut={handlePointerOut}
        >
          <meshStandardMaterial
            map={posterTex}
            roughness={0.86}
            metalness={0}
          />
        </mesh>

        {/* Copper hairline underline when focused */}
        <mesh
          geometry={underlineGeo}
          position={[0, -FRAME_OUTER_HEIGHT * 0.5 - 0.055, FRAME_DEPTH * 0.5 + 0.002]}
          visible={isFocused}
        >
          <meshBasicMaterial color={tokens.copper} toneMapped={false} />
        </mesh>

        {/* Keyboard focus-visible ring */}
        <mesh
          geometry={focusRingGeo}
          position={[0, 0, FRAME_DEPTH * 0.5 + 0.005]}
          visible={showFocusRing}
        >
          <meshBasicMaterial color={tokens.ink} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}

interface GalleryWorldProps {
  rooms: JourneyRoom[];
  tokens: GalleryTokens;
  targetSRef: React.MutableRefObject<number>;
  currentSRef: React.MutableRefObject<number>;
  isDraggingRef: React.MutableRefObject<boolean>;
  dragDistanceRef: React.MutableRefObject<number>;
  focusedPrintIndex: number | null;
  activeIndex: number;
  keyboardFocusVisible: boolean;
  isStill: boolean;
  reducedMotion: boolean;
  onActiveIndexChange: (index: number) => void;
  onPrintClick: (index: number) => void;
  onHoverPrintChange: (hovered: boolean) => void;
  onFirstFrame: () => void;
  onDrawCalls: (calls: number) => void;
}

function GalleryWorld({
  rooms,
  tokens,
  targetSRef,
  currentSRef,
  isDraggingRef,
  dragDistanceRef,
  focusedPrintIndex,
  activeIndex,
  keyboardFocusVisible,
  isStill,
  reducedMotion,
  onActiveIndexChange,
  onPrintClick,
  onHoverPrintChange,
  onFirstFrame,
  onDrawCalls,
}: GalleryWorldProps) {
  const { gl, camera, advance } = useThree();
  const poolMeshRef = useRef<THREE.InstancedMesh>(null);
  const initializedRef = useRef(false);
  const reportedDrawCallsRef = useRef(false);
  const lastActiveIndexRef = useRef(-1);

  // Pre-allocated scratch vectors for zero-allocation useFrame
  const scratch = useMemo(
    () => ({
      camPos: new THREE.Vector3(),
      lookAt: new THREE.Vector3(),
    }),
    []
  );

  const printSpecs = useMemo(() => buildPrintSpecs(rooms.length), [rooms.length]);
  const maxAnisotropy = useMemo(() => gl.capabilities.getMaxAnisotropy(), [gl]);

  const wallGeo = useMemo(() => createCurvedWallGeometry(), []);
  const floorGeo = useMemo(() => new THREE.CircleGeometry(12, FLOOR_SEGMENTS), []);
  const poolPlaneGeo = useMemo(() => new THREE.PlaneGeometry(2.3, 2.3), []);
  const frameBoxGeo = useMemo(
    () => new THREE.BoxGeometry(FRAME_OUTER_WIDTH, FRAME_OUTER_HEIGHT, FRAME_DEPTH),
    []
  );
  const printPlaneGeo = useMemo(() => new THREE.PlaneGeometry(PRINT_WIDTH, PRINT_HEIGHT), []);
  const underlineGeo = useMemo(() => new THREE.BoxGeometry(FRAME_OUTER_WIDTH, 0.012, 0.008), []);
  const focusRingGeo = useMemo(() => createFocusRingGeometry(), []);

  const wallGrain = useMemo(
    () => createPlasterGrainTextures(tokens.surface, tokens.surface2),
    [tokens.surface, tokens.surface2]
  );
  const floorGrain = useMemo(() => {
    const tex = createPlasterGrainTextures(tokens.ground, tokens.surface);
    tex.colorMap.repeat.set(8, 8);
    tex.bumpMap.repeat.set(8, 8);
    return tex;
  }, [tokens.ground, tokens.surface]);
  const floorPoolTex = useMemo(() => createFloorPoolTexture(tokens.warmSpot), [tokens.warmSpot]);

  useEffect(() => {
    const mesh = poolMeshRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    printSpecs.forEach((spec, idx) => {
      dummy.position.set(spec.floorPoolPos[0], spec.floorPoolPos[1], spec.floorPoolPos[2]);
      dummy.rotation.set(-Math.PI / 2, 0, -spec.angleRad);
      dummy.updateMatrix();
      mesh.setMatrixAt(idx, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [printSpecs]);

  useEffect(() => {
    return () => {
      wallGeo.dispose();
      floorGeo.dispose();
      poolPlaneGeo.dispose();
      frameBoxGeo.dispose();
      printPlaneGeo.dispose();
      underlineGeo.dispose();
      focusRingGeo.dispose();
      wallGrain.colorMap.dispose();
      wallGrain.bumpMap.dispose();
      floorGrain.colorMap.dispose();
      floorGrain.bumpMap.dispose();
      floorPoolTex.dispose();
    };
  }, [
    wallGeo,
    floorGeo,
    poolPlaneGeo,
    frameBoxGeo,
    printPlaneGeo,
    underlineGeo,
    focusRingGeo,
    wallGrain,
    floorGrain,
    floorPoolTex,
  ]);

  // Snap still frame cleanly whenever targetS or focus state changes under still/reduced-motion
  useEffect(() => {
    if (!isStill) return;
    currentSRef.current = targetSRef.current;
    computeGalleryCameraPose(currentSRef.current, scratch.camPos, scratch.lookAt);
    camera.position.copy(scratch.camPos);
    camera.lookAt(scratch.lookAt);
    camera.updateMatrixWorld();
    const rafId = window.requestAnimationFrame(() => {
      advance(performance.now());
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [
    isStill,
    activeIndex,
    focusedPrintIndex,
    keyboardFocusVisible,
    camera,
    advance,
    scratch,
    currentSRef,
    targetSRef,
  ]);

  const handleFontsRedraw = useCallback(() => {
    if (isStill) {
      advance(performance.now());
    }
  }, [isStill, advance]);

  const handlePrintMeshClick = useCallback(
    (index: number) => {
      if (dragDistanceRef.current >= DRAG_CLICK_THRESHOLD_PX) return;
      onPrintClick(index);
    },
    [dragDistanceRef, onPrintClick]
  );

  useFrame((state, delta) => {
    const target = targetSRef.current;
    const current = currentSRef.current;
    const diff = Math.abs(target - current);

    if (initializedRef.current && diff < IDLE_EPSILON && !isDraggingRef.current) {
      if (!reportedDrawCallsRef.current) {
        reportedDrawCallsRef.current = true;
        onDrawCalls(gl.info.render.calls);
      }
      return;
    }

    if (!initializedRef.current || reducedMotion || isStill) {
      currentSRef.current = target;
      initializedRef.current = true;
      onFirstFrame();
    } else {
      const dt = Math.min(delta, 0.1);
      const alpha = 1 - Math.exp(-DAMPING_RATE * dt);
      const nextS = THREE.MathUtils.lerp(current, target, alpha);
      currentSRef.current =
        Math.abs(target - nextS) < IDLE_EPSILON && !isDraggingRef.current ? target : nextS;
    }

    computeGalleryCameraPose(currentSRef.current, scratch.camPos, scratch.lookAt);
    state.camera.position.copy(scratch.camPos);
    state.camera.lookAt(scratch.lookAt);
    state.camera.updateMatrixWorld();

    const nextIdx = getActiveChapterIndexFromS(currentSRef.current, rooms.length);
    if (nextIdx !== lastActiveIndexRef.current) {
      lastActiveIndexRef.current = nextIdx;
      onActiveIndexChange(nextIdx);
    }

    if (!reportedDrawCallsRef.current) {
      reportedDrawCallsRef.current = true;
      onDrawCalls(gl.info.render.calls);
    }
  });

  return (
    <>
      <ambientLight color={tokens.ink} intensity={0.15} />
      <directionalLight
        position={[0, 2.4, 3.8]}
        color={tokens.coolFill}
        intensity={0.42}
        castShadow={false}
      />

      {/* Curved dark plaster wall: R=7m, 150 deg, 3.2m tall */}
      <mesh geometry={wallGeo}>
        <meshStandardMaterial
          map={wallGrain.colorMap}
          bumpMap={wallGrain.bumpMap}
          bumpScale={0.012}
          roughness={0.9}
          metalness={0}
        />
      </mesh>

      {/* Darker plaster floor */}
      <mesh geometry={floorGeo} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <meshStandardMaterial
          map={floorGrain.colorMap}
          bumpMap={floorGrain.bumpMap}
          bumpScale={0.008}
          roughness={0.9}
          metalness={0}
        />
      </mesh>

      {/* Soft warm light pool on floor under each framed print (1 instanced draw call) */}
      <instancedMesh ref={poolMeshRef} args={[poolPlaneGeo, undefined, printSpecs.length]}>
        <meshBasicMaterial
          map={floorPoolTex}
          transparent
          opacity={0.75}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </instancedMesh>

      {/* Seven framed chapter prints */}
      {rooms.map((room, idx) => {
        const spec = printSpecs[idx];
        if (!spec) return null;
        const isFocused = focusedPrintIndex === idx;
        const showFocusRing = keyboardFocusVisible && activeIndex === idx;

        return (
          <GalleryPrint
            key={room.id}
            room={room}
            total={rooms.length}
            spec={spec}
            tokens={tokens}
            maxAnisotropy={maxAnisotropy}
            isFocused={isFocused}
            showFocusRing={showFocusRing}
            frameBoxGeo={frameBoxGeo}
            printPlaneGeo={printPlaneGeo}
            underlineGeo={underlineGeo}
            focusRingGeo={focusRingGeo}
            onFontsRedraw={handleFontsRedraw}
            onClickPrint={handlePrintMeshClick}
            onHoverChange={onHoverPrintChange}
          />
        );
      })}
    </>
  );
}

export interface GalleryWallSceneProps {
  rooms: JourneyRoom[];
  targetSRef: React.MutableRefObject<number>;
  currentSRef: React.MutableRefObject<number>;
  activeIndex: number;
  focusedPrintIndex: number | null;
  keyboardFocusVisible: boolean;
  isMobile: boolean;
  isHighTier: boolean;
  isStill: boolean;
  paused: boolean;
  reducedMotion: boolean;
  onActiveIndexChange: (index: number) => void;
  onMotionInput: () => void;
  onPrintClick: (index: number) => void;
  onPointerInteract: () => void;
  onFirstFrame: () => void;
  onDrawCalls: (calls: number) => void;
  onError: () => void;
}

export default function GalleryWallScene({
  rooms,
  targetSRef,
  currentSRef,
  activeIndex,
  focusedPrintIndex,
  keyboardFocusVisible,
  isMobile,
  isHighTier,
  isStill,
  paused,
  reducedMotion,
  onActiveIndexChange,
  onMotionInput,
  onPrintClick,
  onPointerInteract,
  onFirstFrame,
  onDrawCalls,
  onError,
}: GalleryWallSceneProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const isDraggingRef = useRef(false);
  const lastPointerXRef = useRef(0);
  const dragDistanceRef = useRef(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isHoveringPrint, setIsHoveringPrint] = useState(false);

  const tokens = useMemo(() => resolveGalleryTokens(), []);

  // Initial camera pose at s = 0
  const initialCam = useMemo(() => {
    const pos = new THREE.Vector3();
    const look = new THREE.Vector3();
    computeGalleryCameraPose(0, pos, look);
    return { pos: [pos.x, pos.y, pos.z] as [number, number, number] };
  }, []);

  // Wheel over canvas advances targetS without scrolling the page
  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      if (e.ctrlKey) return;
      e.preventDefault();
      e.stopPropagation();
      onPointerInteract();
      onMotionInput();
      targetSRef.current = clampS(targetSRef.current + e.deltaY * WHEEL_SENSITIVITY);
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [onMotionInput, onPointerInteract, targetSRef]);

  // Global drag tracking while pointer is down
  useEffect(() => {
    const handleWindowPointerMove = (e: PointerEvent) => {
      if (!isDraggingRef.current) return;
      const dx = lastPointerXRef.current - e.clientX;
      lastPointerXRef.current = e.clientX;
      dragDistanceRef.current += Math.abs(dx);
      if (dragDistanceRef.current >= DRAG_CLICK_THRESHOLD_PX) {
        onMotionInput();
      }
      targetSRef.current = clampS(targetSRef.current + dx * DRAG_SENSITIVITY);
    };

    const handleWindowPointerUp = () => {
      if (!isDraggingRef.current) return;
      isDraggingRef.current = false;
      setIsDragging(false);
    };

    window.addEventListener('pointermove', handleWindowPointerMove, { passive: true });
    window.addEventListener('pointerup', handleWindowPointerUp);
    window.addEventListener('pointercancel', handleWindowPointerUp);
    return () => {
      window.removeEventListener('pointermove', handleWindowPointerMove);
      window.removeEventListener('pointerup', handleWindowPointerUp);
      window.removeEventListener('pointercancel', handleWindowPointerUp);
    };
  }, [onMotionInput, targetSRef]);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      onPointerInteract();
      isDraggingRef.current = true;
      lastPointerXRef.current = e.clientX;
      dragDistanceRef.current = 0;
      setIsDragging(true);
    },
    [onPointerInteract]
  );

  const cursorClass = isDragging
    ? 'cursor-grabbing'
    : isHoveringPrint
      ? 'cursor-pointer'
      : 'cursor-grab';

  return (
    <div
      ref={wrapperRef}
      onPointerDown={handlePointerDown}
      style={{ touchAction: 'none' }}
      className={`h-full w-full select-none ${cursorClass}`}
    >
      <Canvas
        dpr={isHighTier ? [1, 1.75] : [1, 1.25]}
        frameloop={paused || isStill ? 'never' : 'always'}
        shadows={false}
        camera={{
          position: initialCam.pos,
          fov: isMobile ? 64 : 54,
          near: 0.1,
          far: 32,
        }}
        onCreated={({ gl, scene }) => {
          const groundColor = new THREE.Color().setStyle(tokens.ground);
          gl.setClearColor(groundColor, 1);
          gl.domElement.setAttribute('aria-hidden', 'true');
          gl.domElement.tabIndex = -1;
          scene.fog = new THREE.FogExp2(tokens.ground, 0.068);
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
          toneMappingExposure: 1.12,
        }}
      >
        <GalleryWorld
          rooms={rooms}
          tokens={tokens}
          targetSRef={targetSRef}
          currentSRef={currentSRef}
          isDraggingRef={isDraggingRef}
          dragDistanceRef={dragDistanceRef}
          focusedPrintIndex={focusedPrintIndex}
          activeIndex={activeIndex}
          keyboardFocusVisible={keyboardFocusVisible}
          isStill={isStill}
          reducedMotion={reducedMotion}
          onActiveIndexChange={onActiveIndexChange}
          onPrintClick={onPrintClick}
          onHoverPrintChange={setIsHoveringPrint}
          onFirstFrame={onFirstFrame}
          onDrawCalls={onDrawCalls}
        />
        <StillFrameTrigger active={isStill && !paused} />
      </Canvas>
    </div>
  );
}
