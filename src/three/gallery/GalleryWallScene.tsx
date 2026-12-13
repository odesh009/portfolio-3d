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
  CAMERA_FAR,
  CAMERA_FOV,
  CAMERA_NEAR,
  CAPTION_HEIGHT,
  CAPTION_WIDTH,
  ChapterGalleryPiece,
  computeFocusCameraPose,
  computeWalkCameraPose,
  GalleryPiece,
  getCaptionPlacement,
  getCenteredPieceIndex,
  GLOW_SCALE_HEIGHT,
  GLOW_SCALE_WIDTH,
  GLOW_STANDOFF,
  PhotoGalleryPiece,
  PIECE_STANDOFF,
  shortestWalkDelta,
  START_WALK,
  VOID_COLOR,
  WALL_BACK_DEPTH,
  WALL_BACK_OPACITY,
  WALL_BOTTOM,
  WALL_COLOR,
  WALL_OPACITY,
  WALL_SEGMENTS,
  WALL_TOP,
  WALL_WIDTH,
  WALL_HALF,
  wallZAt,
  wrapWalk,
} from './galleryLayout';
import { GalleryTokens, resolveGalleryTokens } from './galleryTokens';
import {
  createSpotlightGlowTexture,
  getCachedCaptionTexture,
  getCachedPosterTexture,
} from './printTextures';

const DRAG_CLICK_THRESHOLD_PX = 6;
/** Metres per wheel pixel, exactly the reference's 0.0016. */
const WHEEL_SENSITIVITY = 0.0016;
/** Metres per dragged pixel, exactly the reference's 0.004. */
const DRAG_SENSITIVITY = 0.004;
const DAMPING_RATE = 4.2;
const POSE_DAMPING_RATE = 5.0;
const WALK_EPSILON = 0.0004;
const POSE_EPSILON = 0.0004;
const BOB_AMPLITUDE = 0.014;
const BOB_FREQUENCY = 0.9;
const ROLL_AMPLITUDE = 0.0025;
const ROLL_FREQUENCY = 0.45;
/** Walk speed that maps to full bob/roll amplitude. */
const MOTION_SPEED_NORM = 0.55;
/** Same lamp as before: 0.35 m in front of the print, intensity 0.9. */
const POINT_LIGHT_STANDOFF = 0.35;
const PHOTO_HAIRLINE_INSET = 0.0008;
const PHOTO_HAIRLINE_LIFT = 0.0012;

/**
 * The reference's 60-point parabola, extruded from y 0.1 to 3.5. The wall is
 * one ribbon, unlit, white and semi-transparent over the void.
 */
function createParabolaWallGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= WALL_SEGMENTS; i++) {
    const t = i / WALL_SEGMENTS;
    const u = -WALL_HALF + WALL_WIDTH * t;
    const z = wallZAt(u);
    positions.push(u, WALL_BOTTOM, z, u, WALL_TOP, z);
    uvs.push(t, 0, t, 1);
  }

  for (let i = 0; i < WALL_SEGMENTS; i++) {
    const bottom = i * 2;
    const top = bottom + 1;
    const nextBottom = (i + 1) * 2;
    const nextTop = nextBottom + 1;
    indices.push(bottom, nextBottom, top, nextBottom, nextTop, top);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeBoundingSphere();
  return geometry;
}

/** The ribbon and its 5 cm rear copy; no floor, ceiling, plinth or fog. */
function ParabolaWall() {
  const geometry = useMemo(() => createParabolaWallGeometry(), []);

  useEffect(() => {
    return () => geometry.dispose();
  }, [geometry]);

  return (
    <>
      <mesh geometry={geometry} position={[0, 0, -WALL_BACK_DEPTH]} renderOrder={-2}>
        <meshBasicMaterial
          color={WALL_COLOR}
          transparent
          opacity={WALL_BACK_OPACITY}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      <mesh geometry={geometry} renderOrder={-1}>
        <meshBasicMaterial
          color={WALL_COLOR}
          transparent
          opacity={WALL_OPACITY}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
    </>
  );
}

interface HangProps {
  piece: GalleryPiece;
  map: THREE.Texture;
  tokens: GalleryTokens;
  maxAnisotropy: number;
  glowTex: THREE.Texture;
  showPhotoHairline: boolean;
  index: number;
  onFontsRedraw: () => void;
  onPieceClick: (index: number) => void;
  onHoverChange: (hovered: boolean) => void;
}

/**
 * A flat print on the curved wall. The group sits on the parabola at the
 * piece's own u and turns with the wall normal, so the hang follows the bend.
 */
function Hang({
  piece,
  map,
  tokens,
  maxAnisotropy,
  glowTex,
  showPhotoHairline,
  index,
  onFontsRedraw,
  onPieceClick,
  onHoverChange,
}: HangProps) {
  const panelGeo = useMemo(
    () => new THREE.PlaneGeometry(piece.width, piece.height),
    [piece.width, piece.height]
  );
  const glowGeo = useMemo(
    () =>
      new THREE.PlaneGeometry(
        piece.width * GLOW_SCALE_WIDTH,
        piece.height * GLOW_SCALE_HEIGHT
      ),
    [piece.width, piece.height]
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
  // Photographs have no printed border, so a hairline marks their own edge.
  const hairlineGeo = useMemo(() => {
    if (!showPhotoHairline) return null;
    const halfWidth = (piece.width - PHOTO_HAIRLINE_INSET * 2) * 0.5;
    const halfHeight = (piece.height - PHOTO_HAIRLINE_INSET * 2) * 0.5;
    const geometry = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-halfWidth, halfHeight, 0),
      new THREE.Vector3(halfWidth, halfHeight, 0),
      new THREE.Vector3(halfWidth, -halfHeight, 0),
      new THREE.Vector3(-halfWidth, -halfHeight, 0),
    ]);
    geometry.computeBoundingSphere();
    return geometry;
  }, [showPhotoHairline, piece.width, piece.height]);

  useEffect(() => {
    return () => {
      panelGeo.dispose();
      glowGeo.dispose();
      captionGeo.dispose();
      hairlineGeo?.dispose();
    };
  }, [panelGeo, glowGeo, captionGeo, hairlineGeo]);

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
    <group position={[piece.u, 0, piece.z]} rotation={[0, piece.rotationY, 0]}>
      {/* Additive pool, 2 mm off the plaster and behind the print. */}
      <mesh
        geometry={glowGeo}
        position={[0, piece.centerY, GLOW_STANDOFF]}
        renderOrder={0}
      >
        <meshBasicMaterial
          map={glowTex}
          color="#FFFFFF"
          transparent
          opacity={1}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>

      <mesh
        geometry={panelGeo}
        position={[0, piece.centerY, PIECE_STANDOFF]}
        onClick={handleClick}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
      >
        <meshBasicMaterial map={map} toneMapped={false} />
      </mesh>

      {hairlineGeo && (
        <lineLoop
          geometry={hairlineGeo}
          position={[0, piece.centerY, PIECE_STANDOFF + PHOTO_HAIRLINE_LIFT]}
          renderOrder={1}
        >
          <lineBasicMaterial
            color="#FFFFFF"
            transparent
            opacity={0.12}
            depthWrite={false}
            toneMapped={false}
          />
        </lineLoop>
      )}

      <mesh
        geometry={captionGeo}
        position={[caption.offsetX, caption.y, PIECE_STANDOFF]}
      >
        <meshBasicMaterial map={captionTex} toneMapped={false} />
      </mesh>

      <pointLight
        position={[0, piece.centerY, POINT_LIGHT_STANDOFF]}
        color="#FFF6E8"
        intensity={0.9}
        distance={3.2}
        decay={2}
      />
    </group>
  );
}

interface ChapterHangsProps {
  pieces: ChapterGalleryPiece[];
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
  piece: ChapterGalleryPiece;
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
      showPhotoHairline={false}
      index={index}
      onFontsRedraw={onFontsRedraw}
      onPieceClick={onPieceClick}
      onHoverChange={onHoverChange}
    />
  );
}

interface PhotoHangsProps {
  hangs: Array<{ piece: PhotoGalleryPiece; index: number }>;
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
            showPhotoHairline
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

interface WallWorldProps {
  pieces: GalleryPiece[];
  tokens: GalleryTokens;
  targetWalkRef: React.MutableRefObject<number>;
  currentWalkRef: React.MutableRefObject<number>;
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

function WallWorld({
  pieces,
  tokens,
  targetWalkRef,
  currentWalkRef,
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
}: WallWorldProps) {
  const { gl, camera, advance } = useThree();
  const initializedRef = useRef(false);
  const firstFrameRef = useRef(false);
  const lastActiveIndexRef = useRef(-1);

  const maxAnisotropy = useMemo(() => gl.capabilities.getMaxAnisotropy(), [gl]);
  const glowTex = useMemo(() => createSpotlightGlowTexture(), []);

  const chapterPieces = useMemo(
    () =>
      pieces
        .map((piece, index) => ({ piece, index }))
        .filter(
          (entry): entry is { piece: ChapterGalleryPiece; index: number } =>
            entry.piece.kind === 'chapter'
        ),
    [pieces]
  );
  const photoHangs = useMemo(
    () =>
      pieces
        .map((piece, index) => ({ piece, index }))
        .filter(
          (entry): entry is { piece: PhotoGalleryPiece; index: number } =>
            entry.piece.kind === 'photo'
        ),
    [pieces]
  );

  useEffect(() => {
    return () => glowTex.dispose();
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
    (
      nextCamera: THREE.Camera,
      position: THREE.Vector3,
      lookAt: THREE.Vector3,
      roll: number
    ) => {
      nextCamera.up.set(0, 1, 0);
      nextCamera.position.copy(position);
      nextCamera.lookAt(lookAt);
      if (roll !== 0) nextCamera.rotateZ(roll);
      nextCamera.updateMatrixWorld();
    },
    []
  );

  // Demand-rendered tiers (save-data): snap to the written walk and make one
  // frame whenever input, focus or content changes.
  useEffect(() => {
    if (!isStill || paused) return;

    const target = wrapWalk(targetWalkRef.current);
    currentWalkRef.current = target;
    const focused =
      focusedPieceIndex !== null ? pieces[focusedPieceIndex] : undefined;

    if (focused) {
      computeFocusCameraPose(focused, scratch.posePos, scratch.poseLook);
    } else {
      computeWalkCameraPose(target, 0, scratch.posePos, scratch.poseLook);
    }
    applyPose(camera, scratch.posePos, scratch.poseLook, 0);

    reportActive(focusedPieceIndex !== null ? focusedPieceIndex : activeIndex);
    markFirstFrame();

    const raf = window.requestAnimationFrame(() => advance(performance.now()));
    return () => window.cancelAnimationFrame(raf);
  }, [
    isStill,
    paused,
    focusedPieceIndex,
    activeIndex,
    pieces,
    targetWalkRef,
    currentWalkRef,
    scratch,
    applyPose,
    camera,
    advance,
    reportActive,
    markFirstFrame,
  ]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1);
    const target = wrapWalk(targetWalkRef.current);
    let current = wrapWalk(currentWalkRef.current);
    const difference = shortestWalkDelta(current, target);
    const snap = !initializedRef.current || reducedMotion || isStill;
    let applied = 0;

    if (snap) {
      applied = difference;
      current = target;
    } else if (Math.abs(difference) < WALK_EPSILON) {
      applied = difference;
      current = target;
    } else {
      applied = difference * (1 - Math.exp(-DAMPING_RATE * dt));
      current = wrapWalk(current + applied);
    }
    currentWalkRef.current = current;

    const speed = dt > 0 ? Math.abs(applied) / dt : 0;
    const motion = snap ? 0 : Math.min(1, speed / MOTION_SPEED_NORM);
    const bob = BOB_AMPLITUDE * Math.sin(current * BOB_FREQUENCY) * motion;
    const roll = ROLL_AMPLITUDE * Math.sin(current * ROLL_FREQUENCY) * motion;

    const focused =
      focusedPieceIndex !== null ? pieces[focusedPieceIndex] : undefined;
    if (focused) {
      computeFocusCameraPose(focused, scratch.desiredPos, scratch.desiredLook);
    } else {
      computeWalkCameraPose(current, bob, scratch.desiredPos, scratch.desiredLook);
    }

    // Crossing the wrap teleports u by 30 m; snap the camera rather than
    // letting the pose damper fly it across the whole frame.
    const crossedWrap =
      !focused &&
      Math.abs(scratch.posePos.x - scratch.desiredPos.x) > WALL_HALF * 0.75;

    if (snap || crossedWrap) {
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

    applyPose(state.camera, scratch.posePos, scratch.poseLook, focused ? 0 : roll);
    initializedRef.current = true;

    reportActive(
      focusedPieceIndex !== null
        ? focusedPieceIndex
        : getCenteredPieceIndex(pieces, current)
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
      <ParabolaWall />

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
    </>
  );
}

export interface GalleryWallSceneProps {
  pieces: GalleryPiece[];
  targetWalkRef: React.MutableRefObject<number>;
  currentWalkRef: React.MutableRefObject<number>;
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
  targetWalkRef,
  currentWalkRef,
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
    computeWalkCameraPose(START_WALK, 0, position, lookAt);
    return {
      position: [position.x, position.y, position.z] as [number, number, number],
      lookAt: [lookAt.x, lookAt.y, lookAt.z] as [number, number, number],
    };
  }, []);

  // Wheel writes metres along the wall; u wraps so walking past the last
  // piece continues into the first with no clamp.
  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      if (e.ctrlKey) return;
      e.preventDefault();
      e.stopPropagation();
      onPointerInteract();
      onMotionInput();

      const next = wrapWalk(
        targetWalkRef.current + e.deltaY * WHEEL_SENSITIVITY
      );
      targetWalkRef.current = next;

      if (isStill) {
        currentWalkRef.current = next;
        onActiveIndexChange(getCenteredPieceIndex(pieces, next));
      }
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [
    isStill,
    pieces,
    targetWalkRef,
    currentWalkRef,
    onActiveIndexChange,
    onMotionInput,
    onPointerInteract,
  ]);

  // Horizontal drag: 0.004 m/px, with a click/drag threshold so a tap on a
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

      const next = wrapWalk(targetWalkRef.current + dx * DRAG_SENSITIVITY);
      targetWalkRef.current = next;

      if (isStill) {
        currentWalkRef.current = next;
        onActiveIndexChange(getCenteredPieceIndex(pieces, next));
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
    targetWalkRef,
    currentWalkRef,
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
          near: CAMERA_NEAR,
          far: CAMERA_FAR,
        }}
        onCreated={({ gl, scene, camera }) => {
          // One 30 m ribbon in a #1B1815 void: no floor, ceiling or fog.
          const voidColor = new THREE.Color(VOID_COLOR);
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
        <WallWorld
          pieces={pieces}
          tokens={tokens}
          targetWalkRef={targetWalkRef}
          currentWalkRef={currentWalkRef}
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
