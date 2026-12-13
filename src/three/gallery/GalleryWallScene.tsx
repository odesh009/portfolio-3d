'use client';

import React, {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Canvas, ThreeEvent, useFrame, useLoader, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  CAMERA_FOV,
  CAPTION_HEIGHT,
  CAPTION_WIDTH,
  ChapterRingPiece,
  computeFocusCameraPose,
  computeOrbitCameraPose,
  getCaptionPlacement,
  getNearestPieceIndex,
  getSpotlightPlacement,
  GLOW_ALPHA,
  GLOW_RADIUS,
  GLOW_SCALE,
  PhotoRingPiece,
  PIECE_RADIUS,
  PLINTH_COLOR,
  PLINTH_HEIGHT,
  RingPiece,
  RING_RADIUS,
  RING_SEGMENTS,
  shortestAngle,
  START_ANGLE,
  WALL_BOTTOM,
  WALL_CENTER_Y,
  WALL_HEIGHT,
  wrapTheta,
} from './galleryLayout';
import { GalleryTokens, resolveGalleryTokens } from './galleryTokens';
import {
  createRingWallGradientTexture,
  createSpotlightGlowTexture,
  getCachedCaptionTexture,
  getCachedPosterTexture,
} from './printTextures';

const DRAG_CLICK_THRESHOLD_PX = 6;
const WHEEL_SENSITIVITY = 0.0011;
const DRAG_SENSITIVITY = 0.0042;
const DAMPING_RATE = 4.2;
const POSE_DAMPING_RATE = 5.0;
const ANGLE_EPSILON = 0.0002;
const POSE_EPSILON = 0.0004;
const BOB_AMPLITUDE = 0.014;
const BOB_FREQUENCY = 3.4;
const ROLL_AMPLITUDE = 0.0025;
const ROLL_FREQUENCY = 1.7;
/** Angular speed that maps to full bob/roll amplitude. */
const MOTION_SPEED_NORM = 0.12;

interface RingHangProps {
  piece: RingPiece;
  map: THREE.Texture;
  tokens: GalleryTokens;
  maxAnisotropy: number;
  glowTex: THREE.Texture;
  index: number;
  onFontsRedraw: () => void;
  onPieceClick: (index: number) => void;
  onHoverChange: (hovered: boolean) => void;
}

/**
 * Curved panel that follows the plaster. A flat plane tangent to the ring
 * would push its outer edges behind the 24-gon wall; this strip keeps every
 * vertex inside the nearest chord, so the print reads as flush at any angle.
 */
function createCurvedPanelGeometry(
  angle: number,
  radius: number,
  width: number,
  height: number,
  centerY: number
): THREE.BufferGeometry {
  const segments = Math.max(10, Math.ceil(width * 10));
  const span = width / radius;
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const a = angle - span * 0.5 + span * t;
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    const x = radius * cos;
    const z = radius * sin;
    positions.push(
      x, centerY + height * 0.5, z,
      x, centerY - height * 0.5, z
    );
    normals.push(
      -cos, 0, -sin,
      -cos, 0, -sin
    );
    uvs.push(t, 1, t, 0);
  }

  for (let i = 0; i < segments; i++) {
    const top = i * 2;
    const bottom = top + 1;
    const nextTop = (i + 1) * 2;
    const nextBottom = nextTop + 1;
    // Inward-facing winding for a camera inside the ring.
    indices.push(top, bottom, nextTop, bottom, nextBottom, nextTop);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeBoundingSphere();
  return geometry;
}

function RingRoom({ pieces }: { pieces: RingPiece[] }) {
  const wallGeo = useMemo(
    () =>
      new THREE.CylinderGeometry(
        RING_RADIUS,
        RING_RADIUS,
        WALL_HEIGHT,
        RING_SEGMENTS,
        1,
        true
      ),
    []
  );
  const plinthGeo = useMemo(
    () =>
      new THREE.CylinderGeometry(
        RING_RADIUS - 0.002,
        RING_RADIUS - 0.002,
        PLINTH_HEIGHT,
        RING_SEGMENTS,
        1,
        true
      ),
    []
  );
  // Pools are baked from the content angles so the unlit plaster still falls
  // to shadow between hangs; adding a piece rebuilds this map automatically.
  const wallTex = useMemo(
    () => createRingWallGradientTexture(pieces.map((piece) => piece.angle)),
    [pieces]
  );

  useEffect(() => {
    return () => {
      wallGeo.dispose();
      plinthGeo.dispose();
      wallTex.dispose();
    };
  }, [wallGeo, plinthGeo, wallTex]);

  return (
    <>
      <mesh geometry={wallGeo} position={[0, WALL_CENTER_Y, 0]}>
        <meshBasicMaterial
          map={wallTex}
          side={THREE.BackSide}
          toneMapped={false}
        />
      </mesh>

      {/* A 6 cm dark plinth at the foot; the top edge is the void. */}
      <mesh geometry={plinthGeo} position={[0, WALL_BOTTOM + PLINTH_HEIGHT * 0.5, 0]}>
        <meshBasicMaterial
          color={PLINTH_COLOR}
          side={THREE.BackSide}
          toneMapped={false}
        />
      </mesh>
    </>
  );
}

function RingSpotlight({ piece }: { piece: RingPiece }) {
  const target = useMemo(() => new THREE.Object3D(), []);
  const placement = useMemo(() => getSpotlightPlacement(piece), [piece]);

  return (
    <>
      <primitive object={target} position={placement.target} />
      <spotLight
        position={placement.position}
        target={target}
        color="#FFF6E8"
        intensity={4}
        distance={5.5}
        angle={0.5}
        penumbra={0.9}
        decay={1.2}
        castShadow={false}
      />
    </>
  );
}

function Hang({
  piece,
  map,
  tokens,
  maxAnisotropy,
  glowTex,
  index,
  onFontsRedraw,
  onPieceClick,
  onHoverChange,
}: RingHangProps) {
  const panelGeo = useMemo(
    () =>
      createCurvedPanelGeometry(
        piece.angle,
        PIECE_RADIUS,
        piece.width,
        piece.height,
        piece.centerY
      ),
    [piece.angle, piece.width, piece.height, piece.centerY]
  );
  const glowGeo = useMemo(
    () =>
      createCurvedPanelGeometry(
        piece.angle,
        GLOW_RADIUS,
        piece.width * GLOW_SCALE,
        piece.height * GLOW_SCALE,
        piece.centerY
      ),
    [piece.angle, piece.width, piece.height, piece.centerY]
  );
  const captionGeo = useMemo(
    () => new THREE.PlaneGeometry(CAPTION_WIDTH, CAPTION_HEIGHT),
    []
  );
  const captionTex = useMemo(
    () =>
      getCachedCaptionTexture(
        piece.caption.line1,
        piece.caption.line2,
        piece.caption.meta,
        CAPTION_WIDTH,
        CAPTION_HEIGHT,
        tokens,
        maxAnisotropy,
        onFontsRedraw
      ),
    [piece.caption, tokens, maxAnisotropy, onFontsRedraw]
  );
  const caption = useMemo(() => getCaptionPlacement(piece), [piece]);
  const captionPosition = useMemo<[number, number, number]>(
    () => [
      caption.radius * Math.cos(caption.angle),
      caption.y,
      caption.radius * Math.sin(caption.angle),
    ],
    [caption]
  );

  useEffect(() => {
    return () => {
      panelGeo.dispose();
      glowGeo.dispose();
      captionGeo.dispose();
    };
  }, [panelGeo, glowGeo, captionGeo]);

  const handleClick = useCallback(
    (e: ThreeEvent<MouseEvent>) => {
      e.stopPropagation();
      onPieceClick(index);
    },
    [onPieceClick, index]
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
    <>
      {/* Additive 1.1× pool, 2 mm behind the piece and still ahead of plaster. */}
      <mesh geometry={glowGeo} renderOrder={-1}>
        <meshBasicMaterial
          map={glowTex}
          color="#FFF6E8"
          transparent
          opacity={GLOW_ALPHA}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>

      <mesh
        geometry={panelGeo}
        onClick={handleClick}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
      >
        <meshBasicMaterial map={map} toneMapped={false} />
      </mesh>

      <group position={captionPosition} rotation={[0, caption.rotationY, 0]}>
        <mesh geometry={captionGeo}>
          <meshBasicMaterial map={captionTex} toneMapped={false} />
        </mesh>
      </group>
    </>
  );
}

interface ChapterHangsProps {
  pieces: ChapterRingPiece[];
  indexes: number[];
  chapterTotal: number;
  tokens: GalleryTokens;
  maxAnisotropy: number;
  glowTex: THREE.Texture;
  onFontsRedraw: () => void;
  onPieceClick: (index: number) => void;
  onHoverChange: (hovered: boolean) => void;
}

function ChapterHangs({
  pieces,
  indexes,
  chapterTotal,
  tokens,
  maxAnisotropy,
  glowTex,
  onFontsRedraw,
  onPieceClick,
  onHoverChange,
}: ChapterHangsProps) {
  return (
    <>
      {pieces.map((piece, i) => (
        <ChapterHang
          key={piece.id}
          piece={piece}
          index={indexes[i]}
          chapterTotal={chapterTotal}
          tokens={tokens}
          maxAnisotropy={maxAnisotropy}
          glowTex={glowTex}
          onFontsRedraw={onFontsRedraw}
          onPieceClick={onPieceClick}
          onHoverChange={onHoverChange}
        />
      ))}
    </>
  );
}

function ChapterHang({
  piece,
  index,
  chapterTotal,
  tokens,
  maxAnisotropy,
  glowTex,
  onFontsRedraw,
  onPieceClick,
  onHoverChange,
}: {
  piece: ChapterRingPiece;
  index: number;
  chapterTotal: number;
  tokens: GalleryTokens;
  maxAnisotropy: number;
  glowTex: THREE.Texture;
  onFontsRedraw: () => void;
  onPieceClick: (index: number) => void;
  onHoverChange: (hovered: boolean) => void;
}) {
  const posterTex = useMemo(
    () =>
      getCachedPosterTexture(
        piece.room,
        chapterTotal,
        piece.width,
        piece.height,
        piece.roomIndex % tokens.posterPalette.length,
        tokens,
        maxAnisotropy,
        onFontsRedraw
      ),
    [piece, chapterTotal, tokens, maxAnisotropy, onFontsRedraw]
  );

  return (
    <Hang
      piece={piece}
      map={posterTex}
      tokens={tokens}
      maxAnisotropy={maxAnisotropy}
      glowTex={glowTex}
      index={index}
      onFontsRedraw={onFontsRedraw}
      onPieceClick={onPieceClick}
      onHoverChange={onHoverChange}
    />
  );
}

interface PhotoHangsProps {
  hangs: Array<{ piece: PhotoRingPiece; index: number }>;
  tokens: GalleryTokens;
  maxAnisotropy: number;
  glowTex: THREE.Texture;
  onFontsRedraw: () => void;
  onPieceClick: (index: number) => void;
  onHoverChange: (hovered: boolean) => void;
}

function PhotoHangs({
  hangs,
  tokens,
  maxAnisotropy,
  glowTex,
  onFontsRedraw,
  onPieceClick,
  onHoverChange,
}: PhotoHangsProps) {
  const urls = useMemo(
    () => hangs.map(({ piece }) => piece.frame.webp ?? piece.frame.src),
    [hangs]
  );
  const textures = useLoader(THREE.TextureLoader, urls);
  const advance = useThree((state) => state.advance);

  useMemo(() => {
    hangs.forEach(({ piece }, index) => {
      const texture = textures[index];
      if (!texture) return;

      texture.colorSpace = THREE.SRGBColorSpace;
      texture.minFilter = THREE.LinearMipmapLinearFilter;
      texture.magFilter = THREE.LinearFilter;
      texture.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
      texture.wrapS = THREE.ClampToEdgeWrapping;
      texture.wrapT = THREE.ClampToEdgeWrapping;

      // object-fit: cover against the metadata ratio, never stretch.
      const image = texture.image as { width?: number; height?: number } | undefined;
      const imageAspect =
        image?.width && image?.height ? image.width / image.height : null;
      const planeAspect = piece.width / piece.height;

      if (imageAspect && imageAspect > planeAspect + 0.001) {
        const visible = planeAspect / imageAspect;
        texture.repeat.set(visible, 1);
        texture.offset.set((1 - visible) * 0.5, 0);
      } else if (imageAspect && imageAspect < planeAspect - 0.001) {
        const visible = imageAspect / planeAspect;
        texture.repeat.set(1, visible);
        texture.offset.set(0, (1 - visible) * 0.5);
      } else {
        texture.repeat.set(1, 1);
        texture.offset.set(0, 0);
      }

      texture.needsUpdate = true;
    });
  }, [hangs, textures, maxAnisotropy]);

  useEffect(() => {
    advance(performance.now());
  }, [advance, textures]);

  return (
    <>
      {hangs.map(({ piece, index }, textureIndex) => {
        const texture = textures[textureIndex];
        if (!texture) return null;
        return (
          <Hang
            key={piece.id}
            piece={piece}
            map={texture}
            tokens={tokens}
            maxAnisotropy={maxAnisotropy}
            glowTex={glowTex}
            index={index}
            onFontsRedraw={onFontsRedraw}
            onPieceClick={onPieceClick}
            onHoverChange={onHoverChange}
          />
        );
      })}
    </>
  );
}

interface RingWorldProps {
  pieces: RingPiece[];
  tokens: GalleryTokens;
  targetThetaRef: React.MutableRefObject<number>;
  currentThetaRef: React.MutableRefObject<number>;
  focusedPieceIndex: number | null;
  activeIndex: number;
  isStill: boolean;
  reducedMotion: boolean;
  paused: boolean;
  onActiveIndexChange: (index: number) => void;
  onPieceClick: (index: number) => void;
  onHoverPrintChange: (hovered: boolean) => void;
  onFirstFrame: () => void;
  onDrawCalls: (calls: number) => void;
}

function RingWorld({
  pieces,
  tokens,
  targetThetaRef,
  currentThetaRef,
  focusedPieceIndex,
  activeIndex,
  isStill,
  reducedMotion,
  paused,
  onActiveIndexChange,
  onPieceClick,
  onHoverPrintChange,
  onFirstFrame,
  onDrawCalls,
}: RingWorldProps) {
  const { gl, camera, advance } = useThree();
  const initializedRef = useRef(false);
  const firstFrameRef = useRef(false);
  const walkPhaseRef = useRef(0);
  const lastActiveIndexRef = useRef(-1);

  const maxAnisotropy = useMemo(() => gl.capabilities.getMaxAnisotropy(), [gl]);
  const glowTex = useMemo(() => createSpotlightGlowTexture(), []);

  const chapterPieces = useMemo(
    () =>
      pieces
        .map((piece, index) => ({ piece, index }))
        .filter(
          (entry): entry is { piece: ChapterRingPiece; index: number } =>
            entry.piece.kind === 'chapter'
        ),
    [pieces]
  );
  const photoHangs = useMemo(
    () =>
      pieces
        .map((piece, index) => ({ piece, index }))
        .filter(
          (entry): entry is { piece: PhotoRingPiece; index: number } =>
            entry.piece.kind === 'photo'
        ),
    [pieces]
  );

  useEffect(() => {
    return () => {
      glowTex.dispose();
    };
  }, [glowTex]);

  const scratch = useMemo(
    () => ({
      desiredPos: new THREE.Vector3(),
      desiredLook: new THREE.Vector3(),
      posePos: new THREE.Vector3(),
      poseLook: new THREE.Vector3(),
    }),
    []
  );

  const markFirstFrame = useCallback(() => {
    if (firstFrameRef.current) return;
    firstFrameRef.current = true;
    onFirstFrame();
  }, [onFirstFrame]);

  const reportActive = useCallback(
    (index: number) => {
      if (index < 0 || index === lastActiveIndexRef.current) return;
      lastActiveIndexRef.current = index;
      onActiveIndexChange(index);
    },
    [onActiveIndexChange]
  );

  const handleFontsRedraw = useCallback(() => {
    if (isStill) advance(performance.now());
  }, [advance, isStill]);

  const applyPose = useCallback(
    (nextCamera: THREE.Camera, position: THREE.Vector3, lookAt: THREE.Vector3, roll: number) => {
      nextCamera.up.set(0, 1, 0);
      nextCamera.position.copy(position);
      nextCamera.lookAt(lookAt);
      if (roll !== 0) nextCamera.rotateZ(roll);
      nextCamera.updateMatrixWorld();
    },
    []
  );

  // Demand-rendered tiers (save-data): snap to the written angle and make one
  // frame whenever input, focus or content changes.
  useEffect(() => {
    if (!isStill || paused) return;

    const target = wrapTheta(targetThetaRef.current);
    currentThetaRef.current = target;
    const focused =
      focusedPieceIndex !== null ? pieces[focusedPieceIndex] : undefined;

    if (focused) {
      computeFocusCameraPose(focused, scratch.posePos, scratch.poseLook);
    } else {
      computeOrbitCameraPose(target, 0, scratch.posePos, scratch.poseLook);
    }
    applyPose(camera, scratch.posePos, scratch.poseLook, 0);

    reportActive(
      focusedPieceIndex !== null ? focusedPieceIndex : activeIndex
    );
    markFirstFrame();

    const raf = window.requestAnimationFrame(() => advance(performance.now()));
    return () => window.cancelAnimationFrame(raf);
  }, [
    isStill,
    paused,
    focusedPieceIndex,
    activeIndex,
    pieces,
    targetThetaRef,
    currentThetaRef,
    scratch,
    applyPose,
    camera,
    advance,
    reportActive,
    markFirstFrame,
  ]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1);
    const target = wrapTheta(targetThetaRef.current);
    let current = wrapTheta(currentThetaRef.current);
    const turning = shortestAngle(current, target);
    const snap = !initializedRef.current || reducedMotion || isStill;
    let applied = 0;

    if (snap) {
      applied = turning;
      current = target;
    } else if (Math.abs(turning) < ANGLE_EPSILON) {
      applied = turning;
      current = target;
    } else {
      applied = turning * (1 - Math.exp(-DAMPING_RATE * dt));
      current = wrapTheta(current + applied);
    }
    currentThetaRef.current = current;

    const speed = dt > 0 ? Math.abs(applied) / dt : 0;
    const motion = snap
      ? 0
      : Math.min(1, speed / MOTION_SPEED_NORM);
    walkPhaseRef.current += applied;

    const bob =
      BOB_AMPLITUDE * Math.sin(walkPhaseRef.current * BOB_FREQUENCY) * motion;
    const roll =
      ROLL_AMPLITUDE * Math.sin(walkPhaseRef.current * ROLL_FREQUENCY) * motion;

    const focused =
      focusedPieceIndex !== null ? pieces[focusedPieceIndex] : undefined;
    if (focused) {
      computeFocusCameraPose(focused, scratch.desiredPos, scratch.desiredLook);
    } else {
      computeOrbitCameraPose(current, bob, scratch.desiredPos, scratch.desiredLook);
    }

    if (snap) {
      scratch.posePos.copy(scratch.desiredPos);
      scratch.poseLook.copy(scratch.desiredLook);
    } else {
      const poseAlpha = 1 - Math.exp(-POSE_DAMPING_RATE * dt);
      scratch.posePos.lerp(scratch.desiredPos, poseAlpha);
      scratch.poseLook.lerp(scratch.desiredLook, poseAlpha);
      if (scratch.posePos.distanceToSquared(scratch.desiredPos) < POSE_EPSILON ** 2) {
        scratch.posePos.copy(scratch.desiredPos);
      }
      if (scratch.poseLook.distanceToSquared(scratch.desiredLook) < POSE_EPSILON ** 2) {
        scratch.poseLook.copy(scratch.desiredLook);
      }
    }

    applyPose(state.camera, scratch.posePos, scratch.poseLook, roll);
    initializedRef.current = true;

    reportActive(
      focusedPieceIndex !== null
        ? focusedPieceIndex
        : getNearestPieceIndex(pieces, target)
    );
    markFirstFrame();
  });

  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    let maxCalls = 0;

    const poll = () => {
      maxCalls = Math.max(maxCalls, gl.info.render.calls);
      if (performance.now() - start < 1600) {
        raf = window.requestAnimationFrame(poll);
        return;
      }
      onDrawCalls(maxCalls);
    };
    raf = window.requestAnimationFrame(poll);
    return () => window.cancelAnimationFrame(raf);
  }, [gl, onDrawCalls]);

  return (
    <>
      <RingRoom pieces={pieces} />

      <ChapterHangs
        pieces={chapterPieces.map((entry) => entry.piece)}
        indexes={chapterPieces.map((entry) => entry.index)}
        chapterTotal={chapterPieces.length}
        tokens={tokens}
        maxAnisotropy={maxAnisotropy}
        glowTex={glowTex}
        onFontsRedraw={handleFontsRedraw}
        onPieceClick={onPieceClick}
        onHoverChange={onHoverPrintChange}
      />

      {photoHangs.length > 0 && (
        <Suspense fallback={null}>
          <PhotoHangs
            hangs={photoHangs}
            tokens={tokens}
            maxAnisotropy={maxAnisotropy}
            glowTex={glowTex}
            onFontsRedraw={handleFontsRedraw}
            onPieceClick={onPieceClick}
            onHoverChange={onHoverPrintChange}
          />
        </Suspense>
      )}

      {pieces.map((piece) => (
        <RingSpotlight key={`light:${piece.id}`} piece={piece} />
      ))}
    </>
  );
}

export interface GalleryWallSceneProps {
  pieces: RingPiece[];
  targetThetaRef: React.MutableRefObject<number>;
  currentThetaRef: React.MutableRefObject<number>;
  activeIndex: number;
  focusedPieceIndex: number | null;
  isHighTier: boolean;
  isStill: boolean;
  paused: boolean;
  reducedMotion: boolean;
  onActiveIndexChange: (index: number) => void;
  onMotionInput: () => void;
  onPointerInteract: () => void;
  onPieceClick: (index: number) => void;
  onFirstFrame: () => void;
  onDrawCalls: (calls: number) => void;
  onError: () => void;
}

export default function GalleryWallScene({
  pieces,
  targetThetaRef,
  currentThetaRef,
  activeIndex,
  focusedPieceIndex,
  isHighTier,
  isStill,
  paused,
  reducedMotion,
  onActiveIndexChange,
  onMotionInput,
  onPointerInteract,
  onPieceClick,
  onFirstFrame,
  onDrawCalls,
  onError,
}: GalleryWallSceneProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const isDraggingRef = useRef(false);
  const lastPointerXRef = useRef(0);
  const dragDistanceRef = useRef(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isHoveringPiece, setIsHoveringPiece] = useState(false);

  const tokens = useMemo(() => resolveGalleryTokens(), []);

  const initialCamera = useMemo(() => {
    const position = new THREE.Vector3();
    const lookAt = new THREE.Vector3();
    computeOrbitCameraPose(wrapTheta(START_ANGLE), 0, position, lookAt);
    return {
      position: [position.x, position.y, position.z] as [number, number, number],
      lookAt: [lookAt.x, lookAt.y, lookAt.z] as [number, number, number],
    };
  }, []);

  // Wheel writes the same angular parameter the drag writes; θ is wrapped so
  // walking past the last piece continues into the first with no clamp.
  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      if (e.ctrlKey) return;
      e.preventDefault();
      e.stopPropagation();
      onPointerInteract();
      onMotionInput();

      const next = wrapTheta(
        targetThetaRef.current + e.deltaY * WHEEL_SENSITIVITY
      );
      targetThetaRef.current = next;

      if (isStill) {
        currentThetaRef.current = next;
        onActiveIndexChange(getNearestPieceIndex(pieces, next));
      }
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [
    isStill,
    pieces,
    targetThetaRef,
    currentThetaRef,
    onActiveIndexChange,
    onMotionInput,
    onPointerInteract,
  ]);

  // Horizontal drag: 0.0042 rad/px, with a click/drag threshold so a tap on a
  // piece still opens it instead of counting as a walk.
  useEffect(() => {
    const handleWindowPointerMove = (e: PointerEvent) => {
      if (!isDraggingRef.current) return;
      const dx = lastPointerXRef.current - e.clientX;
      lastPointerXRef.current = e.clientX;
      dragDistanceRef.current += Math.abs(dx);

      if (dragDistanceRef.current >= DRAG_CLICK_THRESHOLD_PX) {
        onMotionInput();
      }

      const next = wrapTheta(targetThetaRef.current + dx * DRAG_SENSITIVITY);
      targetThetaRef.current = next;

      if (isStill) {
        currentThetaRef.current = next;
        onActiveIndexChange(getNearestPieceIndex(pieces, next));
      }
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
  }, [
    isStill,
    pieces,
    targetThetaRef,
    currentThetaRef,
    onActiveIndexChange,
    onMotionInput,
  ]);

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

  const handlePieceClick = useCallback(
    (index: number) => {
      if (dragDistanceRef.current >= DRAG_CLICK_THRESHOLD_PX) return;
      onPieceClick(index);
    },
    [onPieceClick]
  );

  const cursorClass = isDragging
    ? 'cursor-grabbing'
    : isHoveringPiece
      ? 'cursor-pointer'
      : 'cursor-grab';

  return (
    <div
      ref={wrapperRef}
      onPointerDown={handlePointerDown}
      style={{ touchAction: 'none' }}
      className={`relative h-full w-full select-none ${cursorClass}`}
    >
      <Canvas
        dpr={isHighTier ? [1, 1.75] : [1, 1.25]}
        frameloop={paused || isStill ? 'never' : 'always'}
        shadows={false}
        camera={{
          position: initialCamera.position,
          fov: CAMERA_FOV,
          near: 0.05,
          far: 40,
        }}
        onCreated={({ gl, scene, camera }) => {
          // The ring floats in a dark void: no floor, no ceiling, no fog.
          const voidColor = new THREE.Color('#0B0C0E');
          gl.setClearColor(voidColor, 1);
          gl.toneMapping = THREE.NoToneMapping;
          scene.background = voidColor;
          scene.fog = null;

          camera.up.set(0, 1, 0);
          camera.position.set(
            initialCamera.position[0],
            initialCamera.position[1],
            initialCamera.position[2]
          );
          camera.lookAt(
            initialCamera.lookAt[0],
            initialCamera.lookAt[1],
            initialCamera.lookAt[2]
          );
          camera.updateMatrixWorld();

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
          alpha: false,
          powerPreference: 'high-performance',
        }}
      >
        <RingWorld
          pieces={pieces}
          tokens={tokens}
          targetThetaRef={targetThetaRef}
          currentThetaRef={currentThetaRef}
          focusedPieceIndex={focusedPieceIndex}
          activeIndex={activeIndex}
          isStill={isStill}
          reducedMotion={reducedMotion}
          paused={paused}
          onActiveIndexChange={onActiveIndexChange}
          onPieceClick={handlePieceClick}
          onHoverPrintChange={setIsHoveringPiece}
          onFirstFrame={onFirstFrame}
          onDrawCalls={onDrawCalls}
        />
      </Canvas>
    </div>
  );
}
