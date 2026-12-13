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
import { JourneyRoom } from '@/lib/journeyContent';
import { PhotographyFrame } from '@/lib/photographyContent';
import { StillFrameTrigger } from '@/components/three/StillFrameTrigger';
import {
  buildChapterHangSpecs,
  buildPhotoHangSpecs,
  CAMERA_FOV,
  CAMERA_PORTRAIT_FOV,
  CAMERA_Y,
  CAPTION_GAP,
  CAPTION_HEIGHT,
  CAPTION_WIDTH,
  ChapterHangSpec,
  clampWalk,
  computeChapterFocusPose,
  computeWalkCameraPose,
  CONTACT_SHADOW_OFFSET,
  CONTACT_SHADOW_SCALE,
  CurveFrame,
  getActiveChapterIndexFromWalk,
  getCurveFrame,
  getNearestChapterYaw,
  HALF_WIDTH,
  JUNCTION_LINE_HEIGHT,
  PhotoHangSpec,
  PRINT_OFFSET,
  ROOM_LENGTH,
  ROOM_Z_END,
  ROOM_Z_START,
  SKIRTING_HEIGHT,
  TRIM_INSET,
  WALK_START_Z,
  WALL_HEIGHT,
  WALL_INSET,
  WALL_SEGMENTS,
} from './galleryLayout';
import { GalleryTokens, resolveGalleryTokens } from './galleryTokens';
import {
  createContactShadowTexture,
  createFloorGradientTexture,
  createSpotlightGlowTexture,
  createWallGradientTexture,
  getCachedCaptionTexture,
  getCachedPosterTexture,
} from './printTextures';

const DRAG_CLICK_THRESHOLD_PX = 6;
const WHEEL_SENSITIVITY = 0.0016;
const DRAG_SENSITIVITY = 0.004;
const DAMPING_RATE = 4.2;
const IDLE_EPSILON = 0.001;
const YAW_EPSILON = 0.001;

/** Baked wall wash: eye-height white, edge cream, far end a shade deeper. */
const WALL_EYE_HEX = '#FCFBF8';
const WALL_EDGE_HEX = '#F1EFEA';
const WALL_FAR_HEX = '#EDEAE4';

/** One additive pool per hang, 1.25x the piece and 4% above its centre. */
const GLOW_SCALE = 1.25;
const GLOW_Y_OFFSET_RATIO = 0.04;
/**
 * 3.5 mm off the wall: just in front of the plaster, 0.5 mm behind the print
 * plane, so the pool haloes the piece without washing the artwork itself.
 */
const GLOW_WALL_OFFSET = 0.0015;

/**
 * Both walls as one buffer geometry: 12 quads per side, plus the two end caps
 * in the same plaster material. Double-sided so the inside of the S-curve is
 * always lit; normals still point into the corridor.
 */
function createCorridorWallGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const frame = {} as CurveFrame;

  for (const side of [-1, 1] as const) {
    const base = positions.length / 3;

    for (let i = 0; i <= WALL_SEGMENTS; i++) {
      const z = ROOM_Z_START + (i / WALL_SEGMENTS) * ROOM_LENGTH;
      getCurveFrame(z, frame);
      const wallX = frame.x + side * HALF_WIDTH * frame.nx;
      const wallZ = frame.z + side * HALF_WIDTH * frame.nz;
      const inwardX = -side * frame.nx;
      const inwardZ = -side * frame.nz;
      const u = i / WALL_SEGMENTS;

      positions.push(wallX, 0, wallZ, wallX, WALL_HEIGHT, wallZ);
      normals.push(inwardX, 0, inwardZ, inwardX, 0, inwardZ);
      uvs.push(u, 0, u, 1);
    }

    for (let i = 0; i < WALL_SEGMENTS; i++) {
      const a = base + i * 2;
      const b = base + (i + 1) * 2;
      const c = b + 1;
      const d = a + 1;
      indices.push(a, b, c, a, c, d);
    }
  }

  // End caps, each a quad joining the two wall ends at the room's two z limits.
  const startFrame = getCurveFrame(ROOM_Z_START);
  const endFrame = getCurveFrame(ROOM_Z_END);
  const capCorners = [
    { z: ROOM_Z_START, normalX: startFrame.tx, normalZ: startFrame.tz },
    { z: ROOM_Z_END, normalX: -endFrame.tx, normalZ: -endFrame.tz },
  ];

  for (const cap of capCorners) {
    getCurveFrame(cap.z, frame);
    const leftX = frame.x - HALF_WIDTH * frame.nx;
    const leftZ = frame.z - HALF_WIDTH * frame.nz;
    const rightX = frame.x + HALF_WIDTH * frame.nx;
    const rightZ = frame.z + HALF_WIDTH * frame.nz;
    const base = positions.length / 3;

    positions.push(
      leftX, 0, leftZ,
      rightX, 0, rightZ,
      rightX, WALL_HEIGHT, rightZ,
      leftX, WALL_HEIGHT, leftZ
    );
    normals.push(
      cap.normalX, 0, cap.normalZ,
      cap.normalX, 0, cap.normalZ,
      cap.normalX, 0, cap.normalZ,
      cap.normalX, 0, cap.normalZ
    );
    // Sample the baked wash at the cap's station: near white at the entrance,
    // the deep far tone across the end wall.
    const capU = cap.z === ROOM_Z_START ? 0 : 1;
    uvs.push(capU, 0, capU, 0, capU, 1, capU, 1);
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeBoundingSphere();
  return geo;
}

/** Floor or ceiling strip following the curved corridor. */
function createCorridorStripGeometry(y: number, normalY: 1 | -1): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const frame = {} as CurveFrame;

  for (let i = 0; i <= WALL_SEGMENTS; i++) {
    const z = ROOM_Z_START + (i / WALL_SEGMENTS) * ROOM_LENGTH;
    getCurveFrame(z, frame);
    const leftX = frame.x - HALF_WIDTH * frame.nx;
    const leftZ = frame.z - HALF_WIDTH * frame.nz;
    const rightX = frame.x + HALF_WIDTH * frame.nx;
    const rightZ = frame.z + HALF_WIDTH * frame.nz;
    const v = i / WALL_SEGMENTS;

    positions.push(leftX, y, leftZ, rightX, y, rightZ);
    normals.push(0, normalY, 0, 0, normalY, 0);
    uvs.push(0, v, 1, v);
  }

  for (let i = 0; i < WALL_SEGMENTS; i++) {
    const a = i * 2;
    const b = (i + 1) * 2;
    indices.push(a, b, b + 1, a, b + 1, a + 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeBoundingSphere();
  return geo;
}

/** A continuous trim band on both walls, following the spline. */
function createWallBandGeometry(
  yBottom: number,
  yTop: number,
  inset: number
): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const frame = {} as CurveFrame;

  for (const side of [-1, 1] as const) {
    const base = positions.length / 3;

    for (let i = 0; i <= WALL_SEGMENTS; i++) {
      const z = ROOM_Z_START + (i / WALL_SEGMENTS) * ROOM_LENGTH;
      getCurveFrame(z, frame);
      const inwardX = -side * frame.nx;
      const inwardZ = -side * frame.nz;
      const wallX = frame.x + side * HALF_WIDTH * frame.nx + inwardX * inset;
      const wallZ = frame.z + side * HALF_WIDTH * frame.nz + inwardZ * inset;
      const u = i / WALL_SEGMENTS;

      positions.push(wallX, yBottom, wallZ, wallX, yTop, wallZ);
      normals.push(inwardX, 0, inwardZ, inwardX, 0, inwardZ);
      uvs.push(u, 0, u, 1);
    }

    for (let i = 0; i < WALL_SEGMENTS; i++) {
      const a = base + i * 2;
      const b = base + (i + 1) * 2;
      const c = b + 1;
      const d = a + 1;
      indices.push(a, b, c, a, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeBoundingSphere();
  return geo;
}

function createFocusRingGeometry(width: number, height: number): THREE.BufferGeometry {
  const thickness = 0.012;
  const depth = 0.004;
  // Kept outside the frame but above the caption plate below it.
  const offset = 0.024;
  const w = width + offset * 2;
  const h = height + offset * 2;

  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  let vertexOffset = 0;

  const bars: Array<[number, number, number, number]> = [
    [0, h * 0.5, w + thickness, thickness],
    [0, -h * 0.5, w + thickness, thickness],
    [-w * 0.5, 0, thickness, h],
    [w * 0.5, 0, thickness, h],
  ];

  for (const [bx, by, bw, bh] of bars) {
    const box = new THREE.BoxGeometry(bw, bh, depth);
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

/**
 * Additive spotlight pool behind a hang. Sits behind the print plane, so only
 * the halo on the plaster shows and the artwork itself stays clean.
 */
function SpotlightGlow({
  width,
  height,
  texture,
}: {
  width: number;
  height: number;
  texture: THREE.Texture;
}) {
  const glowGeo = useMemo(
    () => new THREE.PlaneGeometry(width * GLOW_SCALE, height * GLOW_SCALE),
    [width, height]
  );

  useEffect(() => {
    return () => glowGeo.dispose();
  }, [glowGeo]);

  return (
    <mesh
      geometry={glowGeo}
      position={[0, height * GLOW_Y_OFFSET_RATIO, GLOW_WALL_OFFSET]}
    >
      <meshBasicMaterial
        map={texture}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
      />
    </mesh>
  );
}

interface GalleryPrintProps {
  room: JourneyRoom;
  total: number;
  spec: ChapterHangSpec;
  tokens: GalleryTokens;
  maxAnisotropy: number;
  shadowTex: THREE.Texture;
  glowTex: THREE.Texture;
  showFocusRing: boolean;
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
  shadowTex,
  glowTex,
  showFocusRing,
  onFontsRedraw,
  onClickPrint,
  onHoverChange,
}: GalleryPrintProps) {
  const printGeo = useMemo(
    () => new THREE.PlaneGeometry(spec.width, spec.height),
    [spec.width, spec.height]
  );
  const shadowGeo = useMemo(
    () =>
      new THREE.PlaneGeometry(
        spec.width * CONTACT_SHADOW_SCALE,
        spec.height * CONTACT_SHADOW_SCALE
      ),
    [spec.width, spec.height]
  );
  const captionGeo = useMemo(
    () => new THREE.PlaneGeometry(CAPTION_WIDTH, CAPTION_HEIGHT),
    []
  );
  const focusRingGeo = useMemo(
    () => createFocusRingGeometry(spec.width, spec.height),
    [spec.width, spec.height]
  );
  const posterTex = useMemo(
    () =>
      getCachedPosterTexture(
        room,
        total,
        spec.width,
        spec.height,
        spec.index % tokens.posterPalette.length,
        tokens,
        maxAnisotropy,
        onFontsRedraw
      ),
    [room, total, spec.width, spec.height, spec.index, tokens, maxAnisotropy, onFontsRedraw]
  );
  const captionTex = useMemo(
    () =>
      getCachedCaptionTexture(
        room.title,
        room.year,
        CAPTION_WIDTH,
        CAPTION_HEIGHT,
        tokens,
        maxAnisotropy,
        onFontsRedraw
      ),
    [room.title, room.year, tokens, maxAnisotropy, onFontsRedraw]
  );

  useEffect(() => {
    return () => {
      printGeo.dispose();
      shadowGeo.dispose();
      captionGeo.dispose();
      focusRingGeo.dispose();
    };
  }, [printGeo, shadowGeo, captionGeo, focusRingGeo]);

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

  // Plate is left-aligned with the print edge, 1.5 cm below its bottom.
  const captionX = -spec.width * 0.5 + CAPTION_WIDTH * 0.5;
  const captionY = -spec.height * 0.5 - CAPTION_GAP - CAPTION_HEIGHT * 0.5;

  return (
    <group
      position={[
        spec.wallX + spec.inwardX * WALL_INSET,
        spec.centerY,
        spec.wallZ + spec.inwardZ * WALL_INSET,
      ]}
      rotation={[0, spec.rotationY, 0]}
    >
      <SpotlightGlow width={spec.width} height={spec.height} texture={glowTex} />

      {/* Baked contact shadow: 8% larger, 2 cm down-right, no depth write. */}
      <mesh
        geometry={shadowGeo}
        position={[CONTACT_SHADOW_OFFSET, -CONTACT_SHADOW_OFFSET, 0.0002]}
      >
        <meshBasicMaterial
          map={shadowTex}
          transparent
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      <mesh
        geometry={printGeo}
        position={[0, 0, PRINT_OFFSET]}
        onClick={handleClick}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
      >
        <meshBasicMaterial map={posterTex} toneMapped={false} />
      </mesh>

      {/* 11 x 4.5 cm plate: chapter title and year, serif 8.5 pt. */}
      <mesh geometry={captionGeo} position={[captionX, captionY, PRINT_OFFSET]}>
        <meshBasicMaterial map={captionTex} toneMapped={false} />
      </mesh>

      <mesh
        geometry={focusRingGeo}
        position={[0, 0, PRINT_OFFSET + 0.004]}
        visible={showFocusRing}
      >
        <meshBasicMaterial color={tokens.copper} toneMapped={false} />
      </mesh>
    </group>
  );
}

interface GalleryPhotoProps {
  spec: PhotoHangSpec;
  texture: THREE.Texture;
  tokens: GalleryTokens;
  maxAnisotropy: number;
  shadowTex: THREE.Texture;
  glowTex: THREE.Texture;
  onFontsRedraw: () => void;
}

function GalleryPhoto({
  spec,
  texture,
  tokens,
  maxAnisotropy,
  shadowTex,
  glowTex,
  onFontsRedraw,
}: GalleryPhotoProps) {
  const photoGeo = useMemo(
    () => new THREE.PlaneGeometry(spec.width, spec.height),
    [spec.width, spec.height]
  );
  const shadowGeo = useMemo(
    () =>
      new THREE.PlaneGeometry(
        spec.width * CONTACT_SHADOW_SCALE,
        spec.height * CONTACT_SHADOW_SCALE
      ),
    [spec.width, spec.height]
  );
  const captionGeo = useMemo(
    () => new THREE.PlaneGeometry(CAPTION_WIDTH, CAPTION_HEIGHT),
    []
  );
  const captionTex = useMemo(
    () =>
      getCachedCaptionTexture(
        spec.caption,
        spec.place,
        CAPTION_WIDTH,
        CAPTION_HEIGHT,
        tokens,
        maxAnisotropy,
        onFontsRedraw
      ),
    [spec.caption, spec.place, tokens, maxAnisotropy, onFontsRedraw]
  );

  useEffect(() => {
    return () => {
      photoGeo.dispose();
      shadowGeo.dispose();
      captionGeo.dispose();
    };
  }, [photoGeo, shadowGeo, captionGeo]);

  // Plate is left-aligned with the photo edge, 1.5 cm below its bottom.
  const captionX = -spec.width * 0.5 + CAPTION_WIDTH * 0.5;
  const captionY = -spec.height * 0.5 - CAPTION_GAP - CAPTION_HEIGHT * 0.5;

  return (
    <group
      position={[
        spec.wallX + spec.inwardX * WALL_INSET,
        spec.centerY,
        spec.wallZ + spec.inwardZ * WALL_INSET,
      ]}
      rotation={[0, spec.rotationY, 0]}
    >
      <SpotlightGlow width={spec.width} height={spec.height} texture={glowTex} />

      {/* Same baked contact shadow as the chapter prints. */}
      <mesh
        geometry={shadowGeo}
        position={[CONTACT_SHADOW_OFFSET, -CONTACT_SHADOW_OFFSET, 0.0002]}
      >
        <meshBasicMaterial
          map={shadowTex}
          transparent
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      <mesh geometry={photoGeo} position={[0, 0, PRINT_OFFSET]}>
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>

      <mesh geometry={captionGeo} position={[captionX, captionY, PRINT_OFFSET]}>
        <meshBasicMaterial map={captionTex} toneMapped={false} />
      </mesh>
    </group>
  );
}

function PhotoHangs({
  specs,
  tokens,
  maxAnisotropy,
  shadowTex,
  glowTex,
  onFontsRedraw,
}: {
  specs: PhotoHangSpec[];
  tokens: GalleryTokens;
  maxAnisotropy: number;
  shadowTex: THREE.Texture;
  glowTex: THREE.Texture;
  onFontsRedraw: () => void;
}) {
  const urls = useMemo(() => specs.map((spec) => spec.textureUrl), [specs]);
  const textures = useLoader(THREE.TextureLoader, urls);
  const advance = useThree((state) => state.advance);

  useMemo(() => {
    specs.forEach((spec, index) => {
      const texture = textures[index];
      if (!texture) return;

      texture.colorSpace = THREE.SRGBColorSpace;
      texture.minFilter = THREE.LinearMipmapLinearFilter;
      texture.magFilter = THREE.LinearFilter;
      texture.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
      texture.wrapS = THREE.ClampToEdgeWrapping;
      texture.wrapT = THREE.ClampToEdgeWrapping;

      // object-fit: cover. The plane uses the metadata ratio; if the file's
      // intrinsic ratio is wider/taller, crop the overhang instead of stretching.
      const image = texture.image as { width?: number; height?: number } | undefined;
      const imageAspect =
        image?.width && image?.height ? image.width / image.height : null;
      const planeAspect = spec.width / spec.height;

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
  }, [specs, textures, maxAnisotropy]);

  // A still/demand canvas needs one manual frame when the images arrive.
  useEffect(() => {
    advance(performance.now());
  }, [advance, textures]);

  return (
    <>
      {specs.map((spec, index) => {
        const texture = textures[index];
        if (!texture) return null;
        return (
          <GalleryPhoto
            key={spec.frameId}
            spec={spec}
            texture={texture}
            tokens={tokens}
            maxAnisotropy={maxAnisotropy}
            shadowTex={shadowTex}
            glowTex={glowTex}
            onFontsRedraw={onFontsRedraw}
          />
        );
      })}
    </>
  );
}

function CorridorRoom({ tokens }: { tokens: GalleryTokens }) {
  const wallGeo = useMemo(() => createCorridorWallGeometry(), []);
  const floorGeo = useMemo(() => createCorridorStripGeometry(0, 1), []);
  const ceilingGeo = useMemo(
    () => createCorridorStripGeometry(WALL_HEIGHT, -1),
    []
  );
  const skirtingGeo = useMemo(
    () => createWallBandGeometry(0, SKIRTING_HEIGHT, WALL_INSET),
    []
  );
  const junctionGeo = useMemo(
    () => createWallBandGeometry(0, JUNCTION_LINE_HEIGHT, TRIM_INSET),
    []
  );

  // Walls are unlit: the daylight wash and plaster grain are baked, so the
  // material renders its own colour instead of losing it to the light rig.
  const wallTex = useMemo(
    () =>
      createWallGradientTexture(
        WALL_EYE_HEX,
        WALL_EDGE_HEX,
        WALL_FAR_HEX,
        CAMERA_Y / WALL_HEIGHT
      ),
    []
  );
  const floorTex = useMemo(
    () => createFloorGradientTexture(tokens.galleryFloorCenter, tokens.galleryFloorEdge),
    [tokens.galleryFloorCenter, tokens.galleryFloorEdge]
  );

  useEffect(() => {
    return () => {
      wallGeo.dispose();
      floorGeo.dispose();
      ceilingGeo.dispose();
      skirtingGeo.dispose();
      junctionGeo.dispose();
      wallTex.dispose();
      floorTex.dispose();
    };
  }, [wallGeo, floorGeo, ceilingGeo, skirtingGeo, junctionGeo, wallTex, floorTex]);

  return (
    <>
      <mesh geometry={wallGeo}>
        <meshBasicMaterial
          map={wallTex}
          toneMapped={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Floor and ceiling are baked, unlit colour: the wash cannot glint. */}
      <mesh geometry={floorGeo}>
        <meshBasicMaterial
          map={floorTex}
          toneMapped={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      <mesh geometry={ceilingGeo}>
        <meshBasicMaterial
          color={tokens.galleryCeiling}
          toneMapped={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* 7 cm skirting and the 3 px floor junction line. */}
      <mesh geometry={skirtingGeo}>
        <meshBasicMaterial
          color={tokens.gallerySkirting}
          toneMapped={false}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh geometry={junctionGeo}>
        <meshBasicMaterial
          color={tokens.galleryFloorLine}
          toneMapped={false}
          side={THREE.DoubleSide}
        />
      </mesh>
    </>
  );
}

interface GalleryWorldProps {
  rooms: JourneyRoom[];
  photos: PhotographyFrame[];
  tokens: GalleryTokens;
  targetWalkRef: React.MutableRefObject<number>;
  currentWalkRef: React.MutableRefObject<number>;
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
  photos,
  tokens,
  targetWalkRef,
  currentWalkRef,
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
  const initializedRef = useRef(false);
  const firstFrameRef = useRef(false);
  const reportedDrawCallsRef = useRef(false);
  const lastActiveIndexRef = useRef(-1);
  const currentYawRef = useRef(getNearestChapterYaw(0));

  const scratch = useMemo(
    () => ({
      desiredPos: new THREE.Vector3(),
      desiredLook: new THREE.Vector3(),
      posePos: new THREE.Vector3(),
      poseLook: new THREE.Vector3(),
    }),
    []
  );

  const chapterSpecs = useMemo(() => buildChapterHangSpecs(), []);
  const photoSpecs = useMemo(() => buildPhotoHangSpecs(photos), [photos]);
  const maxAnisotropy = useMemo(() => gl.capabilities.getMaxAnisotropy(), [gl]);
  const contactShadowTex = useMemo(
    () => createContactShadowTexture(tokens.galleryContactShadow, 0.18),
    [tokens.galleryContactShadow]
  );
  const glowTex = useMemo(() => createSpotlightGlowTexture(), []);

  useEffect(() => {
    return () => {
      contactShadowTex.dispose();
      glowTex.dispose();
    };
  }, [contactShadowTex, glowTex]);

  const markFirstFrame = useCallback(() => {
    if (firstFrameRef.current) return;
    firstFrameRef.current = true;
    onFirstFrame();
  }, [onFirstFrame]);

  const handleFontsRedraw = useCallback(() => {
    if (isStill) advance(performance.now());
  }, [advance, isStill]);

  const applyPose = useCallback(
    (nextCamera: THREE.Camera) => {
      nextCamera.up.set(0, 1, 0);
      nextCamera.position.copy(scratch.posePos);
      nextCamera.lookAt(scratch.poseLook);
      nextCamera.updateMatrixWorld();
    },
    [scratch]
  );

  // Report a draw-call count once the renderer has produced a frame, including
  // the frameloop="never" reduced-motion path.
  useEffect(() => {
    let raf = 0;
    let attempts = 0;
    const report = () => {
      const calls = gl.info.render.calls;
      if (calls > 0 || attempts >= 12) {
        if (!reportedDrawCallsRef.current) {
          reportedDrawCallsRef.current = true;
          onDrawCalls(calls);
        }
        return;
      }
      attempts += 1;
      raf = window.requestAnimationFrame(report);
    };
    raf = window.requestAnimationFrame(report);
    return () => window.cancelAnimationFrame(raf);
  }, [gl, onDrawCalls]);

  // Reduced-motion / still: snap to the requested pose and render one frame.
  useEffect(() => {
    if (!isStill) return;

    const targetWalk = clampWalk(targetWalkRef.current);
    currentWalkRef.current = targetWalk;
    currentYawRef.current = getNearestChapterYaw(targetWalk);

    if (focusedPrintIndex !== null) {
      computeChapterFocusPose(
        focusedPrintIndex,
        scratch.desiredPos,
        scratch.desiredLook
      );
    } else {
      computeWalkCameraPose(
        WALK_START_Z + targetWalk,
        currentYawRef.current,
        scratch.desiredPos,
        scratch.desiredLook
      );
    }

    scratch.posePos.copy(scratch.desiredPos);
    scratch.poseLook.copy(scratch.desiredLook);
    applyPose(camera);

    const nextIndex =
      focusedPrintIndex !== null
        ? focusedPrintIndex
        : getActiveChapterIndexFromWalk(targetWalk);
    if (nextIndex !== lastActiveIndexRef.current) {
      lastActiveIndexRef.current = nextIndex;
      onActiveIndexChange(nextIndex);
    }

    markFirstFrame();
    const raf = window.requestAnimationFrame(() => advance(performance.now()));
    return () => window.cancelAnimationFrame(raf);
  }, [
    isStill,
    focusedPrintIndex,
    activeIndex,
    keyboardFocusVisible,
    targetWalkRef,
    currentWalkRef,
    scratch,
    applyPose,
    camera,
    advance,
    onActiveIndexChange,
    markFirstFrame,
  ]);

  useFrame((state, delta) => {
    const targetWalk = clampWalk(targetWalkRef.current);
    const dt = Math.min(delta, 0.1);
    const alpha = 1 - Math.exp(-DAMPING_RATE * dt);

    if (!initializedRef.current || reducedMotion || isStill) {
      currentWalkRef.current = targetWalk;
      currentYawRef.current = getNearestChapterYaw(targetWalk);

      if (focusedPrintIndex !== null) {
        computeChapterFocusPose(
          focusedPrintIndex,
          scratch.desiredPos,
          scratch.desiredLook
        );
      } else {
        computeWalkCameraPose(
          WALK_START_Z + targetWalk,
          currentYawRef.current,
          scratch.desiredPos,
          scratch.desiredLook
        );
      }

      scratch.posePos.copy(scratch.desiredPos);
      scratch.poseLook.copy(scratch.desiredLook);
      applyPose(state.camera);
      initializedRef.current = true;
      markFirstFrame();

      const nextIndex =
        focusedPrintIndex !== null
          ? focusedPrintIndex
          : getActiveChapterIndexFromWalk(targetWalk);
      if (nextIndex !== lastActiveIndexRef.current) {
        lastActiveIndexRef.current = nextIndex;
        onActiveIndexChange(nextIndex);
      }
      return;
    }

    let nextWalk = THREE.MathUtils.lerp(currentWalkRef.current, targetWalk, alpha);
    if (Math.abs(targetWalk - nextWalk) < IDLE_EPSILON) nextWalk = targetWalk;
    currentWalkRef.current = nextWalk;

    const desiredYaw = getNearestChapterYaw(nextWalk);
    let nextYaw = THREE.MathUtils.lerp(currentYawRef.current, desiredYaw, alpha);
    if (Math.abs(desiredYaw - nextYaw) < YAW_EPSILON) nextYaw = desiredYaw;
    currentYawRef.current = nextYaw;

    if (focusedPrintIndex !== null) {
      computeChapterFocusPose(
        focusedPrintIndex,
        scratch.desiredPos,
        scratch.desiredLook
      );
    } else {
      computeWalkCameraPose(
        WALK_START_Z + nextWalk,
        nextYaw,
        scratch.desiredPos,
        scratch.desiredLook
      );
    }

    const posDistanceSq = scratch.desiredPos.distanceToSquared(scratch.posePos);
    const lookDistanceSq = scratch.desiredLook.distanceToSquared(scratch.poseLook);
    const poseSettled =
      posDistanceSq < IDLE_EPSILON * IDLE_EPSILON &&
      lookDistanceSq < IDLE_EPSILON * IDLE_EPSILON;

    if (poseSettled) {
      scratch.posePos.copy(scratch.desiredPos);
      scratch.poseLook.copy(scratch.desiredLook);
    } else {
      scratch.posePos.lerp(scratch.desiredPos, alpha);
      scratch.poseLook.lerp(scratch.desiredLook, alpha);
    }

    const nextIndex =
      focusedPrintIndex !== null
        ? focusedPrintIndex
        : getActiveChapterIndexFromWalk(nextWalk);
    if (nextIndex !== lastActiveIndexRef.current) {
      lastActiveIndexRef.current = nextIndex;
      onActiveIndexChange(nextIndex);
    }

    const walkSettled = Math.abs(targetWalk - nextWalk) < IDLE_EPSILON;
    const yawSettled = Math.abs(desiredYaw - nextYaw) < YAW_EPSILON;

    // Idle early-return: nothing moved and the last frame already holds this
    // pose. No vectors, no projection, no React work.
    if (walkSettled && yawSettled && poseSettled) {
      markFirstFrame();
      return;
    }

    applyPose(state.camera);
    markFirstFrame();
  });

  return (
    <>
      <CorridorRoom tokens={tokens} />

      {rooms.map((room, index) => {
        const spec = chapterSpecs[index];
        if (!spec) return null;
        return (
          <GalleryPrint
            key={room.id}
            room={room}
            total={rooms.length}
            spec={spec}
            tokens={tokens}
            maxAnisotropy={maxAnisotropy}
            shadowTex={contactShadowTex}
            glowTex={glowTex}
            showFocusRing={keyboardFocusVisible && activeIndex === index}
            onFontsRedraw={handleFontsRedraw}
            onClickPrint={onPrintClick}
            onHoverChange={onHoverPrintChange}
          />
        );
      })}

      {photoSpecs.length > 0 && (
        <Suspense fallback={null}>
          <PhotoHangs
            specs={photoSpecs}
            tokens={tokens}
            maxAnisotropy={maxAnisotropy}
            shadowTex={contactShadowTex}
            glowTex={glowTex}
            onFontsRedraw={handleFontsRedraw}
          />
        </Suspense>
      )}
    </>
  );
}

export interface GalleryWallSceneProps {
  rooms: JourneyRoom[];
  photos: PhotographyFrame[];
  targetWalkRef: React.MutableRefObject<number>;
  currentWalkRef: React.MutableRefObject<number>;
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
  onPointerInteract: () => void;
  onPrintClick: (index: number) => void;
  onFirstFrame: () => void;
  onDrawCalls: (calls: number) => void;
  onError: () => void;
}

export default function GalleryWallScene({
  rooms,
  photos,
  targetWalkRef,
  currentWalkRef,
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
  onPointerInteract,
  onPrintClick,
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

  const initialCamera = useMemo(() => {
    const position = new THREE.Vector3();
    const lookAt = new THREE.Vector3();
    computeWalkCameraPose(
      WALK_START_Z,
      getNearestChapterYaw(0),
      position,
      lookAt
    );
    return {
      position: [position.x, position.y, position.z] as [number, number, number],
      lookAt: [lookAt.x, lookAt.y, lookAt.z] as [number, number, number],
    };
  }, []);

  // Wheel advances the walk without scrolling the page.
  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      if (e.ctrlKey) return;
      e.preventDefault();
      e.stopPropagation();
      onPointerInteract();
      onMotionInput();
      const next = clampWalk(targetWalkRef.current + e.deltaY * WHEEL_SENSITIVITY);
      targetWalkRef.current = next;
      if (isStill) {
        currentWalkRef.current = next;
        onActiveIndexChange(getActiveChapterIndexFromWalk(next));
      }
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [
    onMotionInput,
    onPointerInteract,
    onActiveIndexChange,
    isStill,
    targetWalkRef,
    currentWalkRef,
  ]);

  // Global horizontal drag: 0.004 * deltaX, with a click/drag threshold.
  useEffect(() => {
    const handleWindowPointerMove = (e: PointerEvent) => {
      if (!isDraggingRef.current) return;
      const dx = lastPointerXRef.current - e.clientX;
      lastPointerXRef.current = e.clientX;
      dragDistanceRef.current += Math.abs(dx);
      if (dragDistanceRef.current >= DRAG_CLICK_THRESHOLD_PX) {
        onMotionInput();
      }
      const next = clampWalk(targetWalkRef.current + dx * DRAG_SENSITIVITY);
      targetWalkRef.current = next;
      if (isStill) {
        currentWalkRef.current = next;
        onActiveIndexChange(getActiveChapterIndexFromWalk(next));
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
    onMotionInput,
    onActiveIndexChange,
    isStill,
    targetWalkRef,
    currentWalkRef,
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

  const handlePrintClick = useCallback(
    (index: number) => {
      if (dragDistanceRef.current >= DRAG_CLICK_THRESHOLD_PX) return;
      onPrintClick(index);
    },
    [onPrintClick]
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
      className={`relative h-full w-full select-none ${cursorClass}`}
    >
      <Canvas
        dpr={isHighTier ? [1, 1.75] : [1, 1.25]}
        frameloop={paused || isStill ? 'never' : 'always'}
        shadows={false}
        camera={{
          position: initialCamera.position,
          fov: isMobile ? CAMERA_PORTRAIT_FOV : CAMERA_FOV,
          near: 0.1,
          far: 80,
        }}
        onCreated={({ gl, scene, camera }) => {
          // White haze: the room dissolves past 20 m instead of stacking tiny
          // prints to the end wall. The clear colour matches the fog so nothing
          // beyond the far plane reads as geometry.
          const hazeColor = new THREE.Color('#F7F4EF');
          gl.setClearColor(hazeColor, 1);
          scene.background = hazeColor;
          scene.fog = new THREE.Fog('#F7F4EF', 9, 20);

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
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
        }}
      >
        <GalleryWorld
          rooms={rooms}
          photos={photos}
          tokens={tokens}
          targetWalkRef={targetWalkRef}
          currentWalkRef={currentWalkRef}
          focusedPrintIndex={focusedPrintIndex}
          activeIndex={activeIndex}
          keyboardFocusVisible={keyboardFocusVisible}
          isStill={isStill}
          reducedMotion={reducedMotion}
          onActiveIndexChange={onActiveIndexChange}
          onPrintClick={handlePrintClick}
          onHoverPrintChange={setIsHoveringPrint}
          onFirstFrame={onFirstFrame}
          onDrawCalls={onDrawCalls}
        />
        <StillFrameTrigger active={isStill && !paused} />
      </Canvas>
    </div>
  );
}
