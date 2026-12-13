'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { JourneyRoom } from '@/lib/journeyContent';
import { StillFrameTrigger } from '@/components/three/StillFrameTrigger';
import {
  buildPrintSpecs,
  CAMERA_FOV,
  CAMERA_PORTRAIT_STANDOFF,
  CAMERA_STANDOFF,
  clampS,
  computeGalleryCameraPose,
  FRAME_BORDER,
  FRAME_CHAMFER,
  FRAME_DEPTH,
  GalleryPrintSpec,
  getActiveChapterIndexFromS,
  WALL_HEIGHT,
  WALL_RADIUS,
  WALL_SPAN_RAD,
  WALL_START_ANGLE_RAD,
} from './galleryLayout';
import { GalleryTokens, resolveGalleryTokens } from './galleryTokens';
import {
  createContactShadowTexture,
  createFloorGradientTexture,
  createPlasterGrainTextures,
  getCachedPosterTexture,
} from './printTextures';

declare global {
  interface Window {
    __galleryFraming?: {
      activeIndex: number;
      drawCalls: number;
      prints: Array<{ index: number; x: number; y: number; visible: boolean }>;
    };
  }
}

const WALL_SEGMENTS = 96;
const FLOOR_SEGMENTS = 80;
const FLOOR_DEPTH = 3;
// The floor sits one skirting-height below the wall origin so the 7 cm board
// runs from y = -0.07 up to y = 0, with the floor meeting its bottom edge.
const SKIRTING_HEIGHT = 0.07;
const FLOOR_Y = -SKIRTING_HEIGHT;
// 4 px at the 3.5 m focused standoff (about 0.32 m per 100 px): 1.3 cm. The
// band is centred on y = 0, so it caps the skirting and reads as a hard line.
const FLOOR_LINE_HEIGHT = 0.013;
const FLOOR_LINE_INSET = 0.002;
const PICTURE_RAIL_Y = 2.9;
const PICTURE_RAIL_HEIGHT = 0.01;
const WALL_TRIM_INSET = 0.003;
const WALL_TOP_LIGHTEN = 1.04;
const CONTACT_SHADOW_SCALE = 1.18;
const CONTACT_SHADOW_OFFSET = -0.015;
const CONTACT_SHADOW_ALPHA = 0.3;
const DRAG_CLICK_THRESHOLD_PX = 6;
const WHEEL_SENSITIVITY = 0.0018;
const DRAG_SENSITIVITY = 0.004;
const DAMPING_RATE = 4.2;
const IDLE_EPSILON = 0.001;
// Half the widest the DOM caption block can be; only prints crossing this
// centre band can ever sit under the caption and force it down.
const CAPTION_BAND_HALF_PX = 280;

function createCurvedWallGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= WALL_SEGMENTS; i++) {
    const u = i / WALL_SEGMENTS;
    const theta = WALL_START_ANGLE_RAD + u * WALL_SPAN_RAD;
    const sinT = Math.sin(theta);
    const cosT = Math.cos(theta);

    const x = WALL_RADIUS * sinT;
    const z = -WALL_RADIUS * cosT;
    const nx = -sinT;
    const nz = cosT;

    positions.push(x, FLOOR_Y, z, x, WALL_HEIGHT, z);
    normals.push(nx, 0, nz, nx, 0, nz);
    uvs.push(u, 0, u, 1);
    // Hairline vertical lift: the plaster reads 4% lighter at the picture rail.
    colors.push(1, 1, 1, WALL_TOP_LIGHTEN, WALL_TOP_LIGHTEN, WALL_TOP_LIGHTEN);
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
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeBoundingSphere();
  return geo;
}

/** A trim band following the wall curve, floated just off the plaster. */
function createCurvedWallBandGeometry(
  yBottom: number,
  yTop: number,
  inset: number
): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const radius = WALL_RADIUS - inset;

  for (let i = 0; i <= WALL_SEGMENTS; i++) {
    const u = i / WALL_SEGMENTS;
    const theta = WALL_START_ANGLE_RAD + u * WALL_SPAN_RAD;
    const sinT = Math.sin(theta);
    const cosT = Math.cos(theta);
    const x = radius * sinT;
    const z = -radius * cosT;

    positions.push(x, yBottom, z, x, yTop, z);
    normals.push(-sinT, 0, cosT, -sinT, 0, cosT);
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

/**
 * Real picture frame: a hollow border with 1 cm chamfered outer corners. The
 * chamfer flats catch the key light so the oak reads as geometry, not paint.
 */
function createChamferedFrameGeometry(
  outerWidth: number,
  outerHeight: number,
  openingWidth: number,
  openingHeight: number,
  depth: number,
  chamfer: number
): THREE.ExtrudeGeometry {
  const hw = outerWidth * 0.5;
  const hh = outerHeight * 0.5;
  const c = Math.min(chamfer, hw, hh);

  const shape = new THREE.Shape();
  shape.moveTo(-hw + c, -hh);
  shape.lineTo(hw - c, -hh);
  shape.lineTo(hw, -hh + c);
  shape.lineTo(hw, hh - c);
  shape.lineTo(hw - c, hh);
  shape.lineTo(-hw + c, hh);
  shape.lineTo(-hw, hh - c);
  shape.lineTo(-hw, -hh + c);
  shape.closePath();

  const ow = openingWidth * 0.5;
  const oh = openingHeight * 0.5;
  const hole = new THREE.Path();
  hole.moveTo(-ow, -oh);
  hole.lineTo(-ow, oh);
  hole.lineTo(ow, oh);
  hole.lineTo(ow, -oh);
  hole.closePath();
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: false,
    steps: 1,
    curveSegments: 1,
  });
  geo.translate(0, 0, -depth * 0.5);
  geo.computeBoundingSphere();
  return geo;
}

function createFocusRingGeometry(width: number, height: number): THREE.BufferGeometry {
  const t = 0.014;
  const d = 0.006;
  const offset = 0.055;
  const w = width + offset * 2;
  const h = height + offset * 2;

  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  let vertexOffset = 0;

  const bars: Array<[number, number, number, number]> = [
    [0, h * 0.5, w + t, t],
    [0, -h * 0.5, w + t, t],
    [-w * 0.5, 0, t, h],
    [w * 0.5, 0, t, h],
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
  contactShadowTexture: THREE.Texture;
  isFocused: boolean;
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
  contactShadowTexture,
  isFocused,
  showFocusRing,
  onFontsRedraw,
  onClickPrint,
  onHoverChange,
}: GalleryPrintProps) {
  const frameW = spec.width + FRAME_BORDER * 2;
  const frameH = spec.height + FRAME_BORDER * 2;

  const frameGeo = useMemo(
    () =>
      createChamferedFrameGeometry(
        frameW,
        frameH,
        spec.width,
        spec.height,
        FRAME_DEPTH,
        FRAME_CHAMFER
      ),
    [frameW, frameH, spec.width, spec.height]
  );
  const printPlaneGeo = useMemo(
    () => new THREE.PlaneGeometry(spec.width, spec.height),
    [spec.width, spec.height]
  );
  const contactShadowGeo = useMemo(
    () =>
      new THREE.PlaneGeometry(
        frameW * CONTACT_SHADOW_SCALE,
        frameH * CONTACT_SHADOW_SCALE
      ),
    [frameW, frameH]
  );
  const focusRingGeo = useMemo(
    () => createFocusRingGeometry(frameW, frameH),
    [frameW, frameH]
  );
  const posterTex = useMemo(
    () =>
      getCachedPosterTexture(
        room,
        total,
        spec.width,
        spec.height,
        spec.paletteIndex,
        tokens,
        maxAnisotropy,
        onFontsRedraw
      ),
    [room, total, spec.width, spec.height, spec.paletteIndex, tokens, maxAnisotropy, onFontsRedraw]
  );

  useEffect(() => {
    return () => {
      frameGeo.dispose();
      printPlaneGeo.dispose();
      contactShadowGeo.dispose();
      focusRingGeo.dispose();
    };
  }, [frameGeo, printPlaneGeo, contactShadowGeo, focusRingGeo]);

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
    <group position={spec.framePos} rotation={[0, spec.rotationY, 0]}>
      {/* Soft contact shadow on the plaster, 1.5 cm behind the frame. */}
      <mesh geometry={contactShadowGeo} position={[0, 0, CONTACT_SHADOW_OFFSET]}>
        <meshBasicMaterial
          map={contactShadowTexture}
          transparent
          depthWrite={false}
        />
      </mesh>

      {/* 4 cm oak frame with chamfered outer corners. */}
      <mesh
        geometry={frameGeo}
        onClick={handleClick}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
      >
        <meshStandardMaterial
          color={isFocused ? tokens.galleryFrameFocus : tokens.galleryFrame}
          roughness={0.5}
          metalness={0}
        />
      </mesh>

      {/* Full-bleed printed poster. */}
      <mesh
        geometry={printPlaneGeo}
        position={[0, 0, FRAME_DEPTH * 0.5 + 0.002]}
        onClick={handleClick}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
      >
        <meshStandardMaterial map={posterTex} roughness={0.92} metalness={0} />
      </mesh>

      {/* Keyboard-only focus ring, kept outside the frame. */}
      <mesh
        geometry={focusRingGeo}
        position={[0, 0, FRAME_DEPTH * 0.5 + 0.008]}
        visible={showFocusRing}
      >
        <meshBasicMaterial color={tokens.copper} toneMapped={false} />
      </mesh>
    </group>
  );
}

interface GalleryWorldProps {
  rooms: JourneyRoom[];
  tokens: GalleryTokens;
  cameraStandoff: number;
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
  onPrintBottomChange: (bottomCssPx: number) => void;
  onFirstFrame: () => void;
  onDrawCalls: (calls: number) => void;
}

function GalleryWorld({
  rooms,
  tokens,
  cameraStandoff,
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
  onPrintBottomChange,
  onFirstFrame,
  onDrawCalls,
}: GalleryWorldProps) {
  const { gl, camera, advance } = useThree();
  const initializedRef = useRef(false);
  const reportedDrawCallsRef = useRef(false);
  const lastActiveIndexRef = useRef(-1);
  const lastReportedPrintBottomRef = useRef(-1);

  const scratch = useMemo(
    () => ({
      camPos: new THREE.Vector3(),
      lookAt: new THREE.Vector3(),
      printPoint: new THREE.Vector3(),
    }),
    []
  );

  const printSpecs = useMemo(() => buildPrintSpecs(rooms.length), [rooms.length]);
  const maxAnisotropy = useMemo(() => gl.capabilities.getMaxAnisotropy(), [gl]);

  // Projects the bottom edge of every print crossing the caption band and
  // reports the lowest one. The DOM caption clamps its top 24 px below this,
  // so it always sits clear of the hang. Writes a CSS custom property through
  // the parent callback, never React state, so the walk stays render-free.
  const reportPrintBottom = useCallback(() => {
    const el = gl.domElement;
    const width = el.clientWidth;
    const height = el.clientHeight;
    if (!width || !height) return;

    const centerX = width * 0.5;
    const bandHalf = Math.min(centerX, CAPTION_BAND_HALF_PX);
    let lowestBottom = 0;

    for (const spec of printSpecs) {
      const sinA = Math.sin(spec.angleRad);
      const cosA = Math.cos(spec.angleRad);
      const halfW = (spec.width + FRAME_BORDER * 2) * 0.5;
      const halfH = (spec.height + FRAME_BORDER * 2) * 0.5;
      const bottomY = spec.centerY - halfH;

      let cornerAX = 0;
      let cornerAY = 0;
      let cornerBX = 0;
      let cornerBY = 0;

      for (let i = 0; i < 2; i++) {
        const side = i === 0 ? -1 : 1;
        scratch.printPoint
          .set(
            spec.framePos[0] + cosA * halfW * side,
            bottomY,
            spec.framePos[2] + sinA * halfW * side
          )
          .project(camera);
        const px = (scratch.printPoint.x + 1) * 0.5 * width;
        const py = (1 - scratch.printPoint.y) * 0.5 * height;
        if (i === 0) {
          cornerAX = px;
          cornerAY = py;
        } else {
          cornerBX = px;
          cornerBY = py;
        }
      }

      const minX = Math.min(cornerAX, cornerBX);
      const maxX = Math.max(cornerAX, cornerBX);
      const overlapLeft = Math.max(minX, centerX - bandHalf);
      const overlapRight = Math.min(maxX, centerX + bandHalf);
      if (overlapRight <= overlapLeft) continue;

      // The bottom edge is a straight 3D line, so its projected y is linear in
      // x. Read it only across the caption's horizontal band rather than at
      // the print's widest corner, or an off-to-the-side frame would over-clamp
      // the caption for a part of the print the caption never reaches.
      const spanX = maxX - minX;
      const tLeft = spanX > 0 ? (overlapLeft - minX) / spanX : 0;
      const tRight = spanX > 0 ? (overlapRight - minX) / spanX : 0;
      const bottom = Math.max(
        cornerAY + (cornerBY - cornerAY) * tLeft,
        cornerAY + (cornerBY - cornerAY) * tRight
      );

      // A print already running off the bottom leaves no floor band to sit in.
      if (!Number.isFinite(bottom) || bottom < 0 || bottom > height - 8) continue;
      lowestBottom = Math.max(lowestBottom, bottom);
    }

    if (Math.abs(lowestBottom - lastReportedPrintBottomRef.current) >= 1) {
      lastReportedPrintBottomRef.current = lowestBottom;
      onPrintBottomChange(lowestBottom);
    }
  }, [gl, camera, printSpecs, scratch, onPrintBottomChange]);

  const wallGeo = useMemo(() => createCurvedWallGeometry(), []);
  const floorGeo = useMemo(
    () =>
      new THREE.RingGeometry(
        WALL_RADIUS - FLOOR_DEPTH,
        WALL_RADIUS,
        FLOOR_SEGMENTS
      ),
    []
  );
  const ceilingGeo = useMemo(
    () => new THREE.CircleGeometry(WALL_RADIUS, FLOOR_SEGMENTS),
    []
  );
  // 7 cm skirting below the origin, meeting the lowered floor plane.
  const skirtingGeo = useMemo(
    () => createCurvedWallBandGeometry(FLOOR_Y, 0, WALL_TRIM_INSET),
    []
  );
  // A 1.3 cm (about 4 px at the focused standoff) #C4BCAC line centred on
  // y = 0, capping the skirting so the wall has a hard edge to sit on instead
  // of a gradient into the floor.
  const floorLineGeo = useMemo(
    () =>
      createCurvedWallBandGeometry(
        -FLOOR_LINE_HEIGHT * 0.5,
        FLOOR_LINE_HEIGHT * 0.5,
        FLOOR_LINE_INSET
      ),
    []
  );
  const pictureRailGeo = useMemo(
    () =>
      createCurvedWallBandGeometry(
        PICTURE_RAIL_Y,
        PICTURE_RAIL_Y + PICTURE_RAIL_HEIGHT,
        WALL_TRIM_INSET
      ),
    []
  );

  const wallGrain = useMemo(
    () => createPlasterGrainTextures(tokens.galleryWall, tokens.galleryWallAccent),
    [tokens.galleryWall, tokens.galleryWallAccent]
  );
  const contactShadowTexture = useMemo(
    () =>
      createContactShadowTexture(tokens.galleryContactShadow, CONTACT_SHADOW_ALPHA),
    [tokens.galleryContactShadow]
  );
  // Very slight darker wash at the inner (camera-side) edge of the floor band,
  // lifting to the base floor tone as it meets the wall.
  const floorWashTexture = useMemo(
    () =>
      createFloorGradientTexture(
        tokens.galleryFloorCenter,
        tokens.galleryFloor,
        tokens.galleryFloor
      ),
    [tokens.galleryFloorCenter, tokens.galleryFloor]
  );

  useEffect(() => {
    return () => {
      wallGeo.dispose();
      floorGeo.dispose();
      ceilingGeo.dispose();
      skirtingGeo.dispose();
      floorLineGeo.dispose();
      pictureRailGeo.dispose();
      wallGrain.colorMap.dispose();
      wallGrain.bumpMap.dispose();
      contactShadowTexture.dispose();
      floorWashTexture.dispose();
    };
  }, [
    wallGeo,
    floorGeo,
    ceilingGeo,
    skirtingGeo,
    floorLineGeo,
    pictureRailGeo,
    wallGrain,
    contactShadowTexture,
    floorWashTexture,
  ]);

  // Report a draw-call count after the renderer has produced at least one frame,
  // including the frameloop="never" reduced-motion path.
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

  useEffect(() => {
    if (!isStill) return;
    currentSRef.current = targetSRef.current;
    computeGalleryCameraPose(
      currentSRef.current,
      scratch.camPos,
      scratch.lookAt,
      rooms.length,
      cameraStandoff
    );
    // Square-on assertion: the camera lives directly under the scene, no
    // rotated group, and its up axis stays world up (0, 1, 0).
    camera.up.set(0, 1, 0);
    camera.position.copy(scratch.camPos);
    camera.lookAt(scratch.lookAt);
    camera.updateMatrixWorld();
    reportPrintBottom();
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
    rooms.length,
    cameraStandoff,
    reportPrintBottom,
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
    const targetIdx = getActiveChapterIndexFromS(target, rooms.length);
    const dt = Math.min(delta, 0.1);
    const alpha = 1 - Math.exp(-DAMPING_RATE * dt);

    if (!initializedRef.current || reducedMotion || isStill) {
      currentSRef.current = target;
      initializedRef.current = true;
      onFirstFrame();
    } else {
      const nextS = THREE.MathUtils.lerp(current, target, alpha);
      currentSRef.current =
        Math.abs(target - nextS) < IDLE_EPSILON && !isDraggingRef.current ? target : nextS;
    }

    // Normal framing: s is already damped with the same alpha each frame, so
    // feeding it through the two neighbouring print normals gives a smooth
    // handoff with no separate yaw spring and no oblique view at a stop.
    computeGalleryCameraPose(
      currentSRef.current,
      scratch.camPos,
      scratch.lookAt,
      rooms.length,
      cameraStandoff
    );
    // Square-on assertion: up is world up, the camera has no rotated ancestor,
    // and lookAt therefore cannot introduce roll into the print's edges.
    state.camera.up.set(0, 1, 0);
    state.camera.position.copy(scratch.camPos);
    state.camera.lookAt(scratch.lookAt);
    state.camera.updateMatrixWorld();
    reportPrintBottom();

    const nextIdx = targetIdx;
    if (nextIdx !== lastActiveIndexRef.current) {
      lastActiveIndexRef.current = nextIdx;
      onActiveIndexChange(nextIdx);
    }

    if (!reportedDrawCallsRef.current && gl.info.render.calls > 0) {
      reportedDrawCallsRef.current = true;
      onDrawCalls(gl.info.render.calls);
    }

    // Expose projected centres so the screenshot harness can assert the
    // active print is centred and its neighbours sit inside the frame.
    const framingPrints = printSpecs.map((spec) => {
      scratch.printPoint
        .set(spec.framePos[0], spec.framePos[1], spec.framePos[2])
        .project(state.camera);
      const x = (scratch.printPoint.x + 1) * 0.5;
      const y = (1 - scratch.printPoint.y) * 0.5;
      return {
        index: spec.index,
        x: Number(x.toFixed(3)),
        y: Number(y.toFixed(3)),
        visible: x >= 0 && x <= 1 && y >= 0 && y <= 1,
      };
    });
    window.__galleryFraming = {
      activeIndex: nextIdx,
      drawCalls: gl.info.render.calls,
      prints: framingPrints,
    };
  });

  return (
    <>
      {/* Daylight: one broad ambient fill, one camera-side key, one soft sky bounce. */}
      <ambientLight color={tokens.gallerySky} intensity={0.9} />
      <directionalLight
        position={[0, 3.6, 2.4]}
        color={tokens.gallerySky}
        intensity={0.6}
        castShadow={false}
      />
      <hemisphereLight
        color={tokens.gallerySky}
        groundColor={tokens.galleryBounce}
        intensity={0.35}
      />

      {/* Warm off-white plaster: R = 6 m, 160 deg, 3.4 m tall. */}
      <mesh geometry={wallGeo}>
        <meshStandardMaterial
          map={wallGrain.colorMap}
          bumpMap={wallGrain.bumpMap}
          bumpScale={0.007}
          roughness={0.95}
          metalness={0}
          vertexColors
        />
      </mesh>

      {/* Trim: 6 cm skirting, its 3 px floor line, and a picture-rail hairline. */}
      <mesh geometry={skirtingGeo}>
        <meshStandardMaterial color={tokens.gallerySkirting} roughness={0.9} metalness={0} />
      </mesh>
      <mesh geometry={floorLineGeo}>
        <meshStandardMaterial color={tokens.galleryFloorLine} roughness={0.85} metalness={0} />
      </mesh>
      <mesh geometry={pictureRailGeo}>
        <meshStandardMaterial
          color={tokens.galleryPictureRail}
          roughness={0.85}
          metalness={0}
        />
      </mesh>

      {/* Matte floor band from the wall inward 3 m, meeting the 7 cm skirting at
          y = -0.07. The radial map gives a very slight darker wash on the
          camera-side edge so the ground plane reads against the wall. */}
      <mesh geometry={floorGeo} rotation={[-Math.PI / 2, 0, 0]} position={[0, FLOOR_Y, 0]}>
        <meshStandardMaterial
          map={floorWashTexture}
          roughness={0.95}
          metalness={0}
        />
      </mesh>
      <mesh
        geometry={ceilingGeo}
        rotation={[Math.PI / 2, 0, 0]}
        position={[0, WALL_HEIGHT, 0]}
      >
        <meshBasicMaterial color={tokens.galleryCeiling} />
      </mesh>

      {rooms.map((room, idx) => {
        const spec = printSpecs[idx];
        if (!spec) return null;
        return (
          <GalleryPrint
            key={room.id}
            room={room}
            total={rooms.length}
            spec={spec}
            tokens={tokens}
            maxAnisotropy={maxAnisotropy}
            contactShadowTexture={contactShadowTexture}
            isFocused={activeIndex === idx}
            showFocusRing={keyboardFocusVisible && activeIndex === idx}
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
  onPrintBottomChange: (bottomCssPx: number) => void;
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
  onPrintBottomChange,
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
  // Same normal line at every size; portrait only moves farther back so the
  // widest frame still fits the narrow hFOV.
  const cameraStandoff = isMobile ? CAMERA_PORTRAIT_STANDOFF : CAMERA_STANDOFF;

  const initialCam = useMemo(() => {
    const pos = new THREE.Vector3();
    const look = new THREE.Vector3();
    computeGalleryCameraPose(0, pos, look, rooms.length, cameraStandoff);
    return {
      position: [pos.x, pos.y, pos.z] as [number, number, number],
    };
  }, [rooms.length, cameraStandoff]);

  // Wheel over the wall advances the walk without scrolling the page.
  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      if (e.ctrlKey) return;
      e.preventDefault();
      e.stopPropagation();
      onPointerInteract();
      onMotionInput();
      const next = clampS(targetSRef.current + e.deltaY * WHEEL_SENSITIVITY, rooms.length);
      targetSRef.current = next;
      if (isStill) {
        currentSRef.current = next;
        onActiveIndexChange(getActiveChapterIndexFromS(next, rooms.length));
      }
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [
    onMotionInput,
    onPointerInteract,
    onActiveIndexChange,
    isStill,
    rooms.length,
    targetSRef,
    currentSRef,
  ]);

  // Global drag tracking while the pointer is down.
  useEffect(() => {
    const handleWindowPointerMove = (e: PointerEvent) => {
      if (!isDraggingRef.current) return;
      const dx = lastPointerXRef.current - e.clientX;
      lastPointerXRef.current = e.clientX;
      dragDistanceRef.current += Math.abs(dx);
      if (dragDistanceRef.current >= DRAG_CLICK_THRESHOLD_PX) {
        onMotionInput();
      }
      const next = clampS(targetSRef.current + dx * DRAG_SENSITIVITY, rooms.length);
      targetSRef.current = next;
      if (isStill) {
        currentSRef.current = next;
        onActiveIndexChange(getActiveChapterIndexFromS(next, rooms.length));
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
    rooms.length,
    targetSRef,
    currentSRef,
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
          position: initialCam.position,
          fov: CAMERA_FOV,
          near: 0.1,
          far: 40,
        }}
        onCreated={({ gl, scene, camera }) => {
          // --gallery-wall resolves to #EDE9E1: any gap past the plaster reads
          // as wall, never as a dark clear or page background.
          const wallColor = new THREE.Color().setStyle(tokens.galleryWall);
          gl.setClearColor(wallColor, 1);
          scene.background = wallColor;

          // Square-on assertion: the camera is the R3F default camera, not a
          // child of any rotated group, and its up axis stays (0, 1, 0). If an
          // ancestor ever carries a rotation, clear it so lookAt cannot roll.
          camera.up.set(0, 1, 0);
          for (let node = camera.parent; node; node = node.parent) {
            if (
              node.rotation.x !== 0 ||
              node.rotation.y !== 0 ||
              node.rotation.z !== 0
            ) {
              node.rotation.set(0, 0, 0);
              node.updateMatrixWorld(true);
            }
          }

          const pos = new THREE.Vector3();
          const look = new THREE.Vector3();
          computeGalleryCameraPose(0, pos, look, rooms.length, cameraStandoff);
          camera.position.copy(pos);
          camera.lookAt(look);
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
          toneMappingExposure: 1.18,
        }}
      >
        <GalleryWorld
          rooms={rooms}
          tokens={tokens}
          cameraStandoff={cameraStandoff}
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
          onPrintBottomChange={onPrintBottomChange}
          onFirstFrame={onFirstFrame}
          onDrawCalls={onDrawCalls}
        />
        <StillFrameTrigger active={isStill && !paused} />
      </Canvas>
    </div>
  );
}
