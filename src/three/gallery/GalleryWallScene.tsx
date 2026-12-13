'use client';

import React, {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { RefObject } from 'react';
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber';
import type { ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import {
  AMBIENT_COLOR,
  AMBIENT_INTENSITY,
  BOB_AMPLITUDE,
  BOB_FREQUENCY,
  CAMERA_FAR,
  CAMERA_FOV,
  CAMERA_NEAR,
  CAPTION_HEIGHT,
  computeFocusCameraPose,
  computeWalkCameraPose,
  DAMPING_RATE,
  DRAG_SENSITIVITY,
  FILL_COLOR,
  FILL_INTENSITY,
  FILL_POSITION,
  FRAME_COLOR,
  FRAME_GAP,
  FRAME_OPACITY,
  FRAME_STANDOFF,
  FRAME_THICKNESS,
  getActivePieceIndex,
  getCaptionPlacement,
  type GalleryPiece,
  MAX_STATION_LIGHTS,
  MOTION_SPEED_NORM,
  PHOTO_FACE_LIGHTNESS,
  PLINTH_COLOR,
  PLINTH_HEIGHT,
  POSE_DAMPING_RATE,
  POSE_EPSILON,
  POSTER_FACE_LIGHTNESS,
  REVEAL_COLOR,
  REVEAL_HEIGHT,
  RING_RADIUS,
  ROLL_AMPLITUDE,
  ROLL_FREQUENCY,
  SPOT_ANGLE,
  SPOT_COLOR,
  SPOT_DECAY,
  SPOT_DISTANCE,
  SPOT_INTENSITY,
  SPOT_LIFT,
  SPOT_PENUMBRA,
  SPOT_STANDOFF,
  SPOT_TARGET_RISE,
  STATION_START_ANGLE,
  VOID_COLOR,
  WALL_BOTTOM,
  WALL_BUMP_SCALE,
  WALL_COLOR,
  WALL_METALNESS,
  WALL_ROUGHNESS,
  WALL_SEGMENTS,
  WALL_TOP,
  WALL_VERTEX_RADIUS,
  WALK_EPSILON,
  WHEEL_SENSITIVITY,
  shortestAngleDelta,
} from './galleryLayout';
import { resolveGalleryTokens } from './galleryTokens';
import type { GalleryTokens } from './galleryTokens';
import {
  createPlasterBumpTexture,
  getCachedCaptionTexture,
  getCachedPosterTexture,
} from './printTextures';

const DRAG_CLICK_THRESHOLD_PX = 6;

/**
 * One seamless band around the ring: 32 segments, inward normals, and a UV
 * that runs once around the circumference so the plaster tiles without a seam.
 * Wound so the face is front-facing from inside the room.
 */
function createRingBandGeometry(
  radius: number,
  bottom: number,
  top: number,
  segments: number
): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segments; i += 1) {
    const angle = (i / segments) * Math.PI * 2;
    const sin = Math.sin(angle);
    const cos = Math.cos(angle);
    positions.push(radius * sin, bottom, radius * cos, radius * sin, top, radius * cos);
    normals.push(-sin, 0, -cos, -sin, 0, -cos);
    uvs.push(i / segments, 0, i / segments, 1);
  }

  for (let i = 0; i < segments; i += 1) {
    const bottomLeft = i * 2;
    const topLeft = bottomLeft + 1;
    const bottomRight = (i + 1) * 2;
    const topRight = bottomRight + 1;
    indices.push(bottomLeft, topLeft, bottomRight, bottomRight, topLeft, topRight);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeBoundingSphere();
  return geometry;
}

/** The curved plaster, the dark plinth under it, and the top reveal line. */
function NightRing() {
  const gl = useThree((state) => state.gl);
  const maxAnisotropy = useMemo(() => gl.capabilities.getMaxAnisotropy(), [gl]);

  const wallGeometry = useMemo(
    () =>
      createRingBandGeometry(
        WALL_VERTEX_RADIUS,
        WALL_BOTTOM,
        WALL_TOP,
        WALL_SEGMENTS
      ),
    []
  );
  const plinthGeometry = useMemo(
    () =>
      createRingBandGeometry(
        WALL_VERTEX_RADIUS - 0.001,
        WALL_BOTTOM - PLINTH_HEIGHT,
        WALL_BOTTOM,
        WALL_SEGMENTS
      ),
    []
  );
  const revealGeometry = useMemo(
    () =>
      createRingBandGeometry(
        WALL_VERTEX_RADIUS - 0.002,
        WALL_TOP - REVEAL_HEIGHT,
        WALL_TOP,
        WALL_SEGMENTS
      ),
    []
  );
  const bumpMap = useMemo(() => createPlasterBumpTexture(), []);

  useEffect(() => {
    bumpMap.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
    bumpMap.needsUpdate = true;
  }, [bumpMap, maxAnisotropy]);

  useEffect(() => {
    return () => {
      wallGeometry.dispose();
      plinthGeometry.dispose();
      revealGeometry.dispose();
      bumpMap.dispose();
    };
  }, [wallGeometry, plinthGeometry, revealGeometry, bumpMap]);

  return (
    <>
      <mesh geometry={wallGeometry}>
        <meshStandardMaterial
          color={WALL_COLOR}
          roughness={WALL_ROUGHNESS}
          metalness={WALL_METALNESS}
          bumpMap={bumpMap}
          bumpScale={WALL_BUMP_SCALE}
        />
      </mesh>

      <mesh geometry={plinthGeometry}>
        <meshBasicMaterial color={PLINTH_COLOR} toneMapped={false} />
      </mesh>

      <mesh geometry={revealGeometry}>
        <meshBasicMaterial color={REVEAL_COLOR} toneMapped={false} />
      </mesh>
    </>
  );
}

interface HangProps {
  piece: GalleryPiece;
  map: THREE.Texture;
  tokens: GalleryTokens;
  maxAnisotropy: number;
  index: number;
  onFontsRedraw: () => void;
  onPieceClick: (index: number) => void;
  onHoverChange: (hovered: boolean) => void;
}

/**
 * Four thin copper bars as one quad mesh in the print plane: a hairline that is
 * still a mesh, so it stays unlit and exact in the dark. Corners meet without
 * overlap by insetting the side bars between the top and bottom ones.
 */
function createFrameGeometry(width: number, height: number): THREE.BufferGeometry {
  const halfWidth = width * 0.5 + FRAME_GAP;
  const halfHeight = height * 0.5 + FRAME_GAP;
  const t = FRAME_THICKNESS;
  const bars: Array<[number, number, number, number]> = [
    [-halfWidth, halfHeight - t, halfWidth * 2, t],
    [-halfWidth, -halfHeight, halfWidth * 2, t],
    [-halfWidth, -halfHeight + t, t, halfHeight * 2 - t * 2],
    [halfWidth - t, -halfHeight + t, t, halfHeight * 2 - t * 2],
  ];

  const positions: number[] = [];
  const indices: number[] = [];

  bars.forEach(([x, y, barWidth, barHeight]) => {
    const base = positions.length / 3;
    positions.push(
      x,
      y,
      0,
      x + barWidth,
      y,
      0,
      x + barWidth,
      y + barHeight,
      0,
      x,
      y + barHeight,
      0
    );
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  });

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeBoundingSphere();
  return geometry;
}

/** A cream print held off the plaster, with a copper hairline and a caption. */
function Hang({
  piece,
  map,
  tokens,
  maxAnisotropy,
  index,
  onFontsRedraw,
  onPieceClick,
  onHoverChange,
}: HangProps) {
  const panelGeometry = useMemo(
    () => new THREE.PlaneGeometry(piece.width, piece.height),
    [piece.width, piece.height]
  );
  const caption = useMemo(() => getCaptionPlacement(piece), [piece]);
  const captionGeometry = useMemo(
    () => new THREE.PlaneGeometry(caption.width, CAPTION_HEIGHT),
    [caption.width]
  );
  const captionTexture = useMemo(
    () =>
      getCachedCaptionTexture(
        piece.caption.line1,
        piece.caption.line2,
        caption.width,
        CAPTION_HEIGHT,
        tokens,
        maxAnisotropy,
        onFontsRedraw
      ),
    [piece.caption, caption.width, tokens, maxAnisotropy, onFontsRedraw]
  );
  const frameGeometry = useMemo(
    () => createFrameGeometry(piece.width, piece.height),
    [piece.width, piece.height]
  );

  // Unlit face tint: the paper keeps its cream against the dark void.
  const faceLightness =
    piece.kind === 'chapter' ? POSTER_FACE_LIGHTNESS : PHOTO_FACE_LIGHTNESS;
  const faceColor = useMemo(
    () => new THREE.Color(faceLightness, faceLightness, faceLightness),
    [faceLightness]
  );

  // A photograph sits on a dark #0F1113 edge rather than a cream sheet.
  const edgeGeometry = useMemo(() => {
    if (piece.kind !== 'photo') return null;
    return new THREE.PlaneGeometry(piece.width + 0.02, piece.height + 0.02);
  }, [piece.kind, piece.width, piece.height]);

  useEffect(() => {
    return () => {
      panelGeometry.dispose();
      captionGeometry.dispose();
      frameGeometry.dispose();
      edgeGeometry?.dispose();
    };
  }, [panelGeometry, captionGeometry, frameGeometry, edgeGeometry]);

  const handleClick = useCallback(
    (event: ThreeEvent<MouseEvent>) => {
      event.stopPropagation();
      onPieceClick(index);
    },
    [index, onPieceClick]
  );

  const handlePointerOver = useCallback(
    (event: ThreeEvent<PointerEvent>) => {
      event.stopPropagation();
      onHoverChange(true);
    },
    [onHoverChange]
  );

  const handlePointerOut = useCallback(() => {
    onHoverChange(false);
  }, [onHoverChange]);

  const sin = Math.sin(piece.angle);
  const cos = Math.cos(piece.angle);

  return (
    <group
      position={[RING_RADIUS * sin, 0, RING_RADIUS * cos]}
      rotation={[0, piece.angle + Math.PI, 0]}
    >
      {edgeGeometry && (
        <mesh
          geometry={edgeGeometry}
          position={[0, piece.centerY, piece.standoff - 0.0015]}
        >
          <meshBasicMaterial color="#0F1113" toneMapped={false} />
        </mesh>
      )}

      <mesh
        geometry={panelGeometry}
        position={[0, piece.centerY, piece.standoff]}
        onClick={handleClick}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
      >
        <meshBasicMaterial map={map} color={faceColor} toneMapped={false} />
      </mesh>

      <mesh
        geometry={frameGeometry}
        position={[0, piece.centerY, piece.standoff + FRAME_STANDOFF]}
      >
        <meshBasicMaterial
          color={FRAME_COLOR}
          transparent
          opacity={FRAME_OPACITY}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      <mesh
        geometry={captionGeometry}
        position={[caption.offsetX, caption.y, piece.standoff + FRAME_STANDOFF]}
      >
        <meshBasicMaterial
          map={captionTexture}
          transparent
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

interface ChapterHangsProps {
  pieces: Array<{ piece: Extract<GalleryPiece, { kind: 'chapter' }>; index: number }>;
  tokens: GalleryTokens;
  maxAnisotropy: number;
  onFontsRedraw: () => void;
  onPieceClick: (index: number) => void;
  onHoverChange: (hovered: boolean) => void;
}

function ChapterHangs({
  pieces,
  tokens,
  maxAnisotropy,
  onFontsRedraw,
  onPieceClick,
  onHoverChange,
}: ChapterHangsProps) {
  return (
    <>
      {pieces.map(({ piece, index }) => (
        <ChapterHang
          key={piece.id}
          piece={piece}
          index={index}
          tokens={tokens}
          maxAnisotropy={maxAnisotropy}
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
  tokens,
  maxAnisotropy,
  onFontsRedraw,
  onPieceClick,
  onHoverChange,
}: {
  piece: Extract<GalleryPiece, { kind: 'chapter' }>;
  index: number;
  tokens: GalleryTokens;
  maxAnisotropy: number;
  onFontsRedraw: () => void;
  onPieceClick: (index: number) => void;
  onHoverChange: (hovered: boolean) => void;
}) {
  const posterTexture = useMemo(
    () =>
      getCachedPosterTexture(
        piece.room,
        piece.width,
        piece.height,
        tokens,
        maxAnisotropy,
        onFontsRedraw
      ),
    [piece.room, piece.width, piece.height, tokens, maxAnisotropy, onFontsRedraw]
  );

  return (
    <Hang
      piece={piece}
      map={posterTexture}
      tokens={tokens}
      maxAnisotropy={maxAnisotropy}
      index={index}
      onFontsRedraw={onFontsRedraw}
      onPieceClick={onPieceClick}
      onHoverChange={onHoverChange}
    />
  );
}

interface PhotoHangsProps {
  hangs: Array<{ piece: Extract<GalleryPiece, { kind: 'photo' }>; index: number }>;
  tokens: GalleryTokens;
  maxAnisotropy: number;
  onFontsRedraw: () => void;
  onPieceClick: (index: number) => void;
  onHoverChange: (hovered: boolean) => void;
}

function PhotoHangs({
  hangs,
  tokens,
  maxAnisotropy,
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

      // object-fit: cover against the native image ratio, never stretch.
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

/**
 * Eight copper spots stand in for every station's single light. When there are
 * more stations than lights, the eight nearest to the camera keep a lamp; the
 * assignment only ever changes far outside the frame. Each spot sits 0.45 m in
 * front of the plaster and 0.55 m above its print, aimed 12 cm above the piece
 * centre, so the cone lands as one soft pool that dies within its own halo
 * instead of running down onto the plinth.
 */
function StationLights({
  pieces,
  currentWalkRef,
  focusedPieceIndex,
  activeIndex,
  paused,
}: {
  pieces: GalleryPiece[];
  currentWalkRef: RefObject<number>;
  focusedPieceIndex: number | null;
  activeIndex: number;
  paused: boolean;
}) {
  const scene = useThree((state) => state.scene);
  const rig = useMemo(
    () =>
      Array.from({ length: MAX_STATION_LIGHTS }, () => {
        const target = new THREE.Object3D();
        const light = new THREE.SpotLight(
          SPOT_COLOR,
          SPOT_INTENSITY,
          SPOT_DISTANCE,
          SPOT_ANGLE,
          SPOT_PENUMBRA,
          SPOT_DECAY
        );
        light.target = target;
        light.castShadow = false;
        return { light, target };
      }),
    []
  );

  const positionLights = useCallback(() => {
    const focused =
      focusedPieceIndex !== null ? pieces[focusedPieceIndex] : undefined;
    const anchor = focused ? focused.angle : currentWalkRef.current;

    const order = pieces
      .map((piece, index) => ({
        index,
        distance: Math.abs(shortestAngleDelta(piece.angle, anchor)),
      }))
      .sort((a, b) => a.distance - b.distance);

    rig.forEach(({ light, target }, lightIndex) => {
      const entry = order[lightIndex];
      if (!entry) {
        light.visible = false;
        return;
      }

      const piece = pieces[entry.index];
      const sin = Math.sin(piece.angle);
      const cos = Math.cos(piece.angle);
      const lightRadius = RING_RADIUS - SPOT_STANDOFF;
      const pieceRadius = RING_RADIUS - piece.standoff;

      light.visible = true;
      light.position.set(
        lightRadius * sin,
        piece.centerY + SPOT_LIFT,
        lightRadius * cos
      );
      target.position.set(
        pieceRadius * sin,
        piece.centerY + SPOT_TARGET_RISE,
        pieceRadius * cos
      );
      target.updateMatrixWorld();
      light.updateMatrixWorld();
    });
  }, [focusedPieceIndex, pieces, currentWalkRef, rig]);

  useEffect(() => {
    rig.forEach(({ light, target }) => {
      scene.add(target);
      scene.add(light);
    });

    return () => {
      rig.forEach(({ light, target }) => {
        scene.remove(light);
        scene.remove(target);
        light.dispose();
      });
    };
  }, [rig, scene]);

  // Demand-rendered tiers have no frame loop; keep their lamps in place when
  // the station or focus changes, and place them once on mount.
  useEffect(() => {
    positionLights();
  }, [positionLights, activeIndex, focusedPieceIndex]);

  useFrame(() => {
    if (paused) return;
    positionLights();
  });

  return null;
}

interface WallWorldProps {
  pieces: GalleryPiece[];
  tokens: GalleryTokens;
  targetWalkRef: RefObject<number>;
  currentWalkRef: RefObject<number>;
  focusedPieceIndex: number | null;
  activeIndex: number;
  isStill: boolean;
  stillVersion: number;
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
  stillVersion,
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

  const chapterHangs = useMemo(
    () =>
      pieces
        .map((piece, index) => ({ piece, index }))
        .filter(
          (
            entry
          ): entry is { piece: Extract<GalleryPiece, { kind: 'chapter' }>; index: number } =>
            entry.piece.kind === 'chapter'
        ),
    [pieces]
  );

  const photoHangs = useMemo(
    () =>
      pieces
        .map((piece, index) => ({ piece, index }))
        .filter(
          (
            entry
          ): entry is { piece: Extract<GalleryPiece, { kind: 'photo' }>; index: number } =>
            entry.piece.kind === 'photo'
        ),
    [pieces]
  );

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
    if (isStill && !paused) advance(performance.now());
  }, [advance, isStill, paused]);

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

  // Demand-rendered tiers: snap to the written walk and make one frame whenever
  // input, focus or content changes.
  useEffect(() => {
    if (!isStill || paused) return;

    const target = targetWalkRef.current;
    currentWalkRef.current = target;
    const focused =
      focusedPieceIndex !== null ? pieces[focusedPieceIndex] : undefined;

    if (focused) {
      computeFocusCameraPose(focused, scratch.posePos, scratch.poseLook);
    } else {
      computeWalkCameraPose(target, 0, scratch.posePos, scratch.poseLook);
    }
    applyPose(camera, scratch.posePos, scratch.poseLook, 0);

    reportActive(
      focusedPieceIndex !== null
        ? focusedPieceIndex
        : getActivePieceIndex(pieces, target)
    );
    markFirstFrame();

    const raf = window.requestAnimationFrame(() => advance(performance.now()));
    return () => window.cancelAnimationFrame(raf);
  }, [
    isStill,
    stillVersion,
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
    const target = targetWalkRef.current;
    let current = currentWalkRef.current;
    const difference = target - current;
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
      current += applied;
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

    applyPose(state.camera, scratch.posePos, scratch.poseLook, focused ? 0 : roll);
    initializedRef.current = true;

    reportActive(
      focusedPieceIndex !== null
        ? focusedPieceIndex
        : getActivePieceIndex(pieces, current)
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
      <ambientLight color={AMBIENT_COLOR} intensity={AMBIENT_INTENSITY} />
      <directionalLight
        color={FILL_COLOR}
        intensity={FILL_INTENSITY}
        position={FILL_POSITION}
        castShadow={false}
      />
      <NightRing />
      <StationLights
        pieces={pieces}
        currentWalkRef={currentWalkRef}
        focusedPieceIndex={focusedPieceIndex}
        activeIndex={activeIndex}
        paused={paused}
      />

      <ChapterHangs
        pieces={chapterHangs}
        tokens={tokens}
        maxAnisotropy={maxAnisotropy}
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
  targetWalkRef: RefObject<number>;
  currentWalkRef: RefObject<number>;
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
  const [stillVersion, setStillVersion] = useState(0);

  const tokens = useMemo(() => resolveGalleryTokens(), []);

  const initialCamera = useMemo(() => {
    const position = new THREE.Vector3();
    const lookAt = new THREE.Vector3();
    computeWalkCameraPose(STATION_START_ANGLE, 0, position, lookAt);
    return {
      position: [position.x, position.y, position.z] as [number, number, number],
      lookAt: [lookAt.x, lookAt.y, lookAt.z] as [number, number, number],
    };
  }, []);

  // Wheel walks the ring. δθ = 0.0009 rad per pixel; θ wraps modulo 2π, so an
  // endless loop has no clamp and no end card.
  useEffect(() => {
    const element = wrapperRef.current;
    if (!element) return;

    const handleWheel = (event: WheelEvent) => {
      if (event.ctrlKey) return;
      event.preventDefault();
      event.stopPropagation();
      onPointerInteract();
      onMotionInput();

      const next = targetWalkRef.current - event.deltaY * WHEEL_SENSITIVITY;
      targetWalkRef.current = next;

      if (isStill) {
        currentWalkRef.current = next;
        onActiveIndexChange(getActivePieceIndex(pieces, next));
        setStillVersion((version) => version + 1);
      }
    };

    element.addEventListener('wheel', handleWheel, { passive: false });
    return () => element.removeEventListener('wheel', handleWheel);
  }, [
    isStill,
    pieces,
    targetWalkRef,
    currentWalkRef,
    onActiveIndexChange,
    onMotionInput,
    onPointerInteract,
  ]);

  // Horizontal drag: 0.0032 rad per pixel, with a click/drag threshold so a tap
  // on a piece still opens it instead of counting as a walk.
  useEffect(() => {
    const handleWindowPointerMove = (event: PointerEvent) => {
      if (!isDraggingRef.current) return;

      const dx = event.clientX - lastPointerXRef.current;
      lastPointerXRef.current = event.clientX;
      dragDistanceRef.current += Math.abs(dx);

      if (dragDistanceRef.current >= DRAG_CLICK_THRESHOLD_PX) {
        onMotionInput();
      }

      const next = targetWalkRef.current + dx * DRAG_SENSITIVITY;
      targetWalkRef.current = next;

      if (isStill) {
        currentWalkRef.current = next;
        onActiveIndexChange(getActivePieceIndex(pieces, next));
        setStillVersion((version) => version + 1);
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
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (event.button !== 0 && event.pointerType === 'mouse') return;
      onPointerInteract();
      isDraggingRef.current = true;
      lastPointerXRef.current = event.clientX;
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
          // The void is the clear colour: no floor, ceiling, fog or background
          // plane, so #0B0C0E is exact on every pixel beyond the wall.
          const voidColor = new THREE.Color(VOID_COLOR);
          gl.setClearColor(voidColor, 1);
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1;
          scene.background = null;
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
            (event) => {
              event.preventDefault();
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
          stillVersion={stillVersion}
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
