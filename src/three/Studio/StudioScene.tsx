'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { ContactShadows } from '@react-three/drei';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { worldContent } from '@/lib/worldContent';
import { CharacterSprite } from './CharacterSprite';
import { ColoredGeometryPart, mergeColoredParts } from './geometryHelpers';
import { STUDIO_PALETTE } from './palette';
import {
  createClockFaceTexture,
  createFloorTexture,
  createLeafTexture,
  createPolaroidTexture,
  createScreenTexture,
  createStickyNoteTexture,
  createWhiteboardTexture,
} from './studioTextures';

const KEYCAP_ROWS = 5;
const KEYCAP_COLS = 13;
const KEYCAP_COUNT = KEYCAP_ROWS * KEYCAP_COLS;

const RACK_BLADES = 6;
const RACK_VENT_SLOTS = 18;
const RACK_LEDS = 36;
const RACK_HANDLES = RACK_BLADES * 2;

const SPROUT_COUNT = 6;
const PLANT_LEAF_COUNT = 6;
const STICKY_NOTE_COUNT = 4;
const PEN_COUNT = 3;
const SHIPPING_BOX_COUNT = 3;

const POLAROID_LAYOUT = [
  { x: 0.38, y: 0.14, z: 0.018, rotZ: -0.06, kind: 'portrait' as const },
  { x: 0.44, y: -0.14, z: 0.018, rotZ: 0.05, kind: 'ndvi' as const },
  { x: -0.43, y: 0.13, z: 0.018, rotZ: 0.07, kind: 'circuit' as const },
  { x: -0.41, y: -0.14, z: 0.018, rotZ: -0.05, kind: 'rack' as const },
];

function transformParts(
  parts: ColoredGeometryPart[],
  offset: [number, number, number],
  rotY = 0
): ColoredGeometryPart[] {
  if (rotY === 0 && offset[0] === 0 && offset[1] === 0 && offset[2] === 0) {
    return parts;
  }
  const groupMat = new THREE.Matrix4().compose(
    new THREE.Vector3(...offset),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rotY, 0)),
    new THREE.Vector3(1, 1, 1)
  );
  const localMat = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  const euler = new THREE.Euler();

  return parts.map((p) => {
    localMat.compose(
      new THREE.Vector3(...(p.position ?? [0, 0, 0])),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...(p.rotation ?? [0, 0, 0]))),
      new THREE.Vector3(...(p.scale ?? [1, 1, 1]))
    );
    localMat.premultiply(groupMat);
    localMat.decompose(pos, quat, scale);
    euler.setFromQuaternion(quat);
    return {
      ...p,
      position: [pos.x, pos.y, pos.z],
      rotation: [euler.x, euler.y, euler.z],
      scale: [scale.x, scale.y, scale.z],
    };
  });
}

/**
 * Procedural 3D studio diorama built with RoundedBoxGeometry, merged vertex-colored assemblies,
 * instanced details, and the seated character of Om.
 * Zero external models, zero CDN requests, zero @react-three/drei Text.
 */
export function StudioScene({ isHighTier }: { isHighTier: boolean }) {
  const keycapsRef = useRef<THREE.InstancedMesh>(null);
  const drawerFrontsRef = useRef<THREE.InstancedMesh>(null);
  const drawerPullsRef = useRef<THREE.InstancedMesh>(null);
  const bladesRef = useRef<THREE.InstancedMesh>(null);
  const ventsRef = useRef<THREE.InstancedMesh>(null);
  const ledsRef = useRef<THREE.InstancedMesh>(null);
  const rackHandlesRef = useRef<THREE.InstancedMesh>(null);
  const sproutsRef = useRef<THREE.InstancedMesh>(null);
  const polaroidCardsRef = useRef<THREE.InstancedMesh>(null);
  const plantLeavesRef = useRef<THREE.InstancedMesh>(null);
  const stickyNotesRef = useRef<THREE.InstancedMesh>(null);
  const pensRef = useRef<THREE.InstancedMesh>(null);
  const shippingBoxesRef = useRef<THREE.InstancedMesh>(null);

  // Generated textures (created once per mount and disposed on unmount)
  const floorTex = useMemo(() => createFloorTexture(), []);
  const leafTex = useMemo(() => createLeafTexture(), []);
  const stickyNoteTex = useMemo(() => createStickyNoteTexture(), []);
  const whiteboardTex = useMemo(() => createWhiteboardTexture(), []);
  const clockFaceTex = useMemo(() => createClockFaceTexture(), []);

  // Framed cartoon portrait (om-cartoon-portrait.png)
  const cartoonPortraitTex = useMemo(() => {
    const tex = new THREE.TextureLoader().load('/images/character/om-cartoon-portrait.png');
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }, []);

  const screenTextures = useMemo(() => {
    const deskScreens = worldContent.stations[0]?.screens ?? [];
    return deskScreens.slice(0, 3).map((screen) => createScreenTexture(screen));
  }, []);

  const polaroidTextures = useMemo(
    () => ({
      ndvi: createPolaroidTexture('ndvi'),
      circuit: createPolaroidTexture('circuit'),
      rack: createPolaroidTexture('rack'),
    }),
    []
  );

  // Real photo kept on the small polaroid pinned to the photo board
  const portraitCropTex = useMemo(() => {
    const crop = new THREE.TextureLoader().load('/images/portrait/om-portrait-512.jpg');
    crop.colorSpace = THREE.SRGBColorSpace;
    crop.anisotropy = 4;
    crop.repeat.set(0.68, 0.68);
    crop.offset.set(0.16, 0.22);
    return crop;
  }, []);

  // Vertex-colored back wall geometry for subtle room corner & skirting shadows
  const wallGeo = useMemo(() => {
    const w = 8.4;
    const h = 1.92;
    const geo = new THREE.PlaneGeometry(w, h, 8, 4);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);

    const centerColor = new THREE.Color(STUDIO_PALETTE.wall);
    const cornerShadow = new THREE.Color(STUDIO_PALETTE.wall).lerp(
      new THREE.Color(STUDIO_PALETTE.shadow),
      0.08
    );
    const floorShadow = new THREE.Color(STUDIO_PALETTE.wall).lerp(
      new THREE.Color(STUDIO_PALETTE.shadow),
      0.07
    );
    const topShadow = new THREE.Color(STUDIO_PALETTE.wall).lerp(
      new THREE.Color(STUDIO_PALETTE.shadow),
      0.04
    );
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const nx = Math.min(1, Math.abs(x) / (w * 0.48));
      const nyBottom = Math.max(0, Math.min(1, 1 - (y + h / 2) / 0.52));
      const nyTop = Math.max(0, Math.min(1, (y + h / 2 - (h - 0.35)) / 0.35));

      tmp.copy(centerColor);
      tmp.lerp(cornerShadow, Math.pow(nx, 1.8) * 0.85);
      tmp.lerp(floorShadow, nyBottom * 0.55);
      tmp.lerp(topShadow, nyTop * 0.45);

      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geo;
  }, []);

  // Merged wall static geometry (wall backing, skirting, whiteboard frame, wall shelf + brackets + books + vase,
  // photo board + mat, clock rim, coat hook + jacket, pendant lamp wall plate/arm/cord/shade)
  const wallStaticGeo = useMemo(() => {
    const wallBooks: ColoredGeometryPart[] = [
      {
        geometry: new THREE.BoxGeometry(0.042, 0.21, 0.15),
        color: STUDIO_PALETTE.ink,
        position: [-0.22, 0.115, 0],
      },
      {
        geometry: new THREE.BoxGeometry(0.038, 0.195, 0.14),
        color: STUDIO_PALETTE.graphite,
        position: [-0.17, 0.108, 0],
        rotation: [0, 0, 0.02],
      },
      {
        geometry: new THREE.BoxGeometry(0.036, 0.19, 0.14),
        color: STUDIO_PALETTE.paper,
        position: [-0.10, 0.105, 0],
        rotation: [0, 0, -0.22],
      },
    ];

    const parts: ColoredGeometryPart[] = [
      // Wall backing thickness & skirting board
      {
        geometry: new THREE.BoxGeometry(8.4, 1.92, 0.08),
        color: STUDIO_PALETTE.wall,
        position: [-0.55, 0.96, -1.40],
      },
      {
        geometry: new THREE.BoxGeometry(8.4, 0.084, 0.03),
        color: STUDIO_PALETTE.ink,
        position: [-0.55, 0.042, -1.345],
      },
      // Whiteboard frame
      {
        geometry: new RoundedBoxGeometry(0.92, 0.68, 0.024, 1, 0.008),
        color: STUDIO_PALETTE.graphite,
        position: [-2.25, 1.38, -1.335],
      },
      // Wall shelf + brackets + stoneware + books
      ...transformParts(
        [
          {
            geometry: new RoundedBoxGeometry(0.68, 0.028, 0.20, 1, 0.006),
            color: STUDIO_PALETTE.paper,
          },
          {
            geometry: new THREE.BoxGeometry(0.022, 0.06, 0.12),
            color: STUDIO_PALETTE.graphite,
            position: [-0.22, -0.04, -0.04],
          },
          {
            geometry: new THREE.BoxGeometry(0.022, 0.06, 0.12),
            color: STUDIO_PALETTE.graphite,
            position: [0.22, -0.04, -0.04],
          },
          {
            geometry: new THREE.CylinderGeometry(0.036, 0.046, 0.10, 10),
            color: STUDIO_PALETTE.paper,
            position: [0.20, 0.065, 0.01],
          },
          ...wallBooks,
        ],
        [-1.25, 1.46, -1.24]
      ),
      // Photo board backing + portrait paper mat
      {
        geometry: new RoundedBoxGeometry(1.24, 0.64, 0.022, 1, 0.01),
        color: STUDIO_PALETTE.paper,
        position: [-0.14, 1.48, -1.335],
      },
      {
        geometry: new THREE.BoxGeometry(0.39, 0.39, 0.004),
        color: STUDIO_PALETTE.paper,
        position: [-0.15, 1.48, -1.309],
      },
      // Wall clock rim
      {
        geometry: new THREE.CylinderGeometry(0.155, 0.155, 0.026, 20),
        color: STUDIO_PALETTE.ink,
        position: [0.96, 1.60, -1.33],
        rotation: [Math.PI / 2, 0, 0],
      },
      // Coat hook + jacket (kept clear of scaled-down rack)
      ...transformParts(
        [
          {
            geometry: new THREE.BoxGeometry(0.028, 0.04, 0.03),
            color: STUDIO_PALETTE.graphite,
            position: [0, 0.02, 0.015],
          },
          {
            geometry: new RoundedBoxGeometry(0.24, 0.56, 0.06, 1, 0.022),
            color: STUDIO_PALETTE.graphite,
            position: [0, -0.28, 0.032],
            rotation: [0.03, 0, -0.03],
          },
        ],
        [1.26, 1.44, -1.325]
      ),
      // Pendant lamp lowered & shifted left of wall clock so arm/cable stay clear of clock & header
      ...transformParts(
        [
          {
            geometry: new THREE.BoxGeometry(0.055, 0.075, 0.02),
            color: STUDIO_PALETTE.ink,
            position: [0, 0.06, -1.25],
          },
          {
            geometry: new THREE.BoxGeometry(0.016, 0.016, 1.25),
            color: STUDIO_PALETTE.ink,
            position: [0, 0.06, -0.625],
          },
          {
            geometry: new THREE.CylinderGeometry(0.005, 0.005, 0.06, 6),
            color: STUDIO_PALETTE.ink,
            position: [0, 0.035, 0],
          },
          {
            geometry: new THREE.CylinderGeometry(0.048, 0.165, 0.13, 16),
            color: STUDIO_PALETTE.ink,
            position: [0, -0.01, 0],
          },
        ],
        [0.70, 1.50, -0.04]
      ),
    ];

    return mergeColoredParts(parts);
  }, []);

  // Thin copper portrait frame (kept separate for metallic copper material)
  const copperFrameGeo = useMemo(
    () => new RoundedBoxGeometry(0.41, 0.41, 0.014, 1, 0.004),
    []
  );

  // Merged desk & desk props static geometry (in desk local space -> 1 draw call!)
  const deskStaticGeo = useMemo(() => {
    const cableCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.24, 1.02, -0.22),
      new THREE.Vector3(-0.18, 0.80, -0.34),
      new THREE.Vector3(0.14, 0.78, -0.36),
      new THREE.Vector3(0.42, 0.80, -0.28),
      new THREE.Vector3(0.44, 1.02, -0.18),
    ]);

    const parts: ColoredGeometryPart[] = [
      // Wood desk slab + graphite drawer pedestals
      {
        geometry: new RoundedBoxGeometry(2.32, 0.06, 0.94, 2, 0.018),
        color: STUDIO_PALETTE.wood,
        position: [0, 0.74, 0],
      },
      {
        geometry: new RoundedBoxGeometry(0.44, 0.71, 0.82, 1, 0.018),
        color: STUDIO_PALETTE.graphite,
        position: [-0.82, 0.355, 0],
      },
      {
        geometry: new RoundedBoxGeometry(0.44, 0.71, 0.82, 1, 0.018),
        color: STUDIO_PALETTE.graphite,
        position: [0.82, 0.355, 0],
      },
      // Desk mat
      {
        geometry: new RoundedBoxGeometry(0.96, 0.008, 0.42, 1, 0.003),
        color: STUDIO_PALETTE.ink,
        position: [0.10, 0.774, 0.16],
      },
      // Monitor 1 stand & bezel
      ...transformParts(
        [
          {
            geometry: new RoundedBoxGeometry(0.07, 0.24, 0.06, 1, 0.008),
            color: STUDIO_PALETTE.graphite,
            position: [0, 0.12, -0.02],
          },
          {
            geometry: new RoundedBoxGeometry(0.64, 0.39, 0.028, 1, 0.01),
            color: STUDIO_PALETTE.ink,
            position: [0, 0.39, 0],
          },
        ],
        [-0.24, 0.77, -0.14],
        0.16
      ),
      // Monitor 2 stand & bezel
      ...transformParts(
        [
          {
            geometry: new RoundedBoxGeometry(0.07, 0.24, 0.06, 1, 0.008),
            color: STUDIO_PALETTE.graphite,
            position: [0, 0.12, -0.02],
          },
          {
            geometry: new RoundedBoxGeometry(0.64, 0.39, 0.028, 1, 0.01),
            color: STUDIO_PALETTE.ink,
            position: [0, 0.39, 0],
          },
        ],
        [0.44, 0.77, -0.11],
        -0.09
      ),
      // Laptop base & lid
      ...transformParts(
        [
          {
            geometry: new RoundedBoxGeometry(0.37, 0.016, 0.25, 1, 0.005),
            color: STUDIO_PALETTE.graphite,
            position: [0, 0.008, 0],
          },
          {
            geometry: new RoundedBoxGeometry(0.37, 0.23, 0.012, 1, 0.004),
            color: STUDIO_PALETTE.ink,
            position: [0, 0.115 * Math.cos(-0.32) + 0.016, -0.12 + 0.115 * Math.sin(-0.32)],
            rotation: [-0.32, 0, 0],
          },
        ],
        [0.88, 0.774, 0.08],
        -0.34
      ),
      // Mechanical keyboard chassis
      {
        geometry: new RoundedBoxGeometry(0.40, 0.022, 0.14, 1, 0.005),
        color: STUDIO_PALETTE.graphite,
        position: [0.08, 0.785, 0.22],
      },
      // Mouse
      {
        geometry: new RoundedBoxGeometry(0.062, 0.028, 0.105, 1, 0.01),
        color: STUDIO_PALETTE.graphite,
        position: [0.41, 0.788, 0.22],
      },
      // Phone body
      {
        geometry: new RoundedBoxGeometry(0.068, 0.009, 0.138, 1, 0.003),
        color: STUDIO_PALETTE.ink,
        position: [0.56, 0.778, 0.25],
        rotation: [0, -0.22, 0],
      },
      // Notebook cover & spine
      ...transformParts(
        [
          {
            geometry: new RoundedBoxGeometry(0.16, 0.014, 0.21, 1, 0.003),
            color: STUDIO_PALETTE.paper,
          },
          {
            geometry: new THREE.BoxGeometry(0.016, 0.015, 0.21),
            color: STUDIO_PALETTE.ink,
            position: [-0.072, 0.001, 0],
          },
        ],
        [-0.36, 0.778, 0.26],
        0.12
      ),
      // Mug 1 & Mug 2
      {
        geometry: new THREE.CylinderGeometry(0.040, 0.036, 0.098, 12),
        color: STUDIO_PALETTE.paper,
        position: [-0.45, 0.822, 0.12],
      },
      {
        geometry: new THREE.CylinderGeometry(0.038, 0.035, 0.092, 12),
        color: STUDIO_PALETTE.graphite,
        position: [0.60, 0.818, 0.02],
      },
      // Pen cup
      {
        geometry: new THREE.CylinderGeometry(0.036, 0.032, 0.092, 12),
        color: STUDIO_PALETTE.graphite,
        position: [-0.58, 0.816, 0.02],
      },
      // Headphones on stand
      ...transformParts(
        [
          {
            geometry: new THREE.CylinderGeometry(0.055, 0.058, 0.016, 12),
            color: STUDIO_PALETTE.graphite,
            position: [0, 0.008, 0],
          },
          {
            geometry: new THREE.BoxGeometry(0.016, 0.23, 0.016),
            color: STUDIO_PALETTE.metal,
            position: [0, 0.125, 0],
          },
          {
            geometry: new RoundedBoxGeometry(0.14, 0.024, 0.035, 1, 0.006),
            color: STUDIO_PALETTE.graphite,
            position: [0, 0.24, 0],
          },
          {
            geometry: new RoundedBoxGeometry(0.034, 0.082, 0.068, 1, 0.012),
            color: STUDIO_PALETTE.ink,
            position: [-0.068, 0.16, 0],
          },
          {
            geometry: new RoundedBoxGeometry(0.034, 0.082, 0.068, 1, 0.012),
            color: STUDIO_PALETTE.ink,
            position: [0.068, 0.16, 0],
          },
        ],
        [0.74, 0.77, -0.22],
        -0.3
      ),
      // USB hub body
      {
        geometry: new RoundedBoxGeometry(0.11, 0.02, 0.052, 1, 0.004),
        color: STUDIO_PALETTE.graphite,
        position: [0.96, 0.78, -0.26],
      },
      // Desk lamp
      ...transformParts(
        [
          {
            geometry: new THREE.CylinderGeometry(0.085, 0.09, 0.03, 14),
            color: STUDIO_PALETTE.ink,
            position: [0, 0.015, 0],
          },
          {
            geometry: new RoundedBoxGeometry(0.024, 0.42, 0.024, 1, 0.005),
            color: STUDIO_PALETTE.graphite,
            position: [0.05, 0.22, 0.02],
            rotation: [0.12, 0, -0.22],
          },
          {
            geometry: new RoundedBoxGeometry(0.17, 0.075, 0.10, 1, 0.018),
            color: STUDIO_PALETTE.ink,
            position: [0.15, 0.42, 0.06],
            rotation: [0.2, 0, -0.36],
          },
        ],
        [-0.86, 0.77, -0.18]
      ),
      // Small desk succulent (paper pot + graphite sculptural leaves)
      ...transformParts(
        [
          {
            geometry: new THREE.CylinderGeometry(0.06, 0.048, 0.104, 12),
            color: STUDIO_PALETTE.paper,
            position: [0, 0.052, 0],
          },
          {
            geometry: new RoundedBoxGeometry(0.10, 0.095, 0.10, 1, 0.032),
            color: STUDIO_PALETTE.graphite,
            position: [0, 0.14, 0],
          },
        ],
        [-0.66, 0.77, -0.26]
      ),
      // Monitor cable run
      {
        geometry: new THREE.TubeGeometry(cableCurve, 16, 0.008, 6, false),
        color: STUDIO_PALETTE.ink,
      },
    ];

    return mergeColoredParts(parts);
  }, []);

  // Merged office chair geometry (wood legs, graphite seat/back, ink armrests)
  const chairStaticGeo = useMemo(() => {
    const parts: ColoredGeometryPart[] = [
      {
        geometry: new THREE.CylinderGeometry(0.032, 0.27, 0.42, 12),
        color: STUDIO_PALETTE.wood,
        position: [0, 0.21, 0],
      },
      {
        geometry: new RoundedBoxGeometry(0.48, 0.08, 0.46, 1, 0.022),
        color: STUDIO_PALETTE.graphite,
        position: [0, 0.45, 0],
      },
      {
        geometry: new RoundedBoxGeometry(0.44, 0.46, 0.07, 1, 0.022),
        color: STUDIO_PALETTE.graphite,
        position: [0, 0.73, 0.21],
        rotation: [0.08, 0, 0],
      },
      {
        geometry: new THREE.BoxGeometry(0.055, 0.04, 0.26),
        color: STUDIO_PALETTE.ink,
        position: [-0.29, 0.59, 0.02],
      },
      {
        geometry: new THREE.BoxGeometry(0.055, 0.04, 0.26),
        color: STUDIO_PALETTE.ink,
        position: [0.29, 0.59, 0.02],
      },
    ];
    return mergeColoredParts(parts);
  }, []);

  // Merged room floor props & low-shelf static props (potted plant pot/soil, messenger bag,
  // low shelf, drone, trophy, terrarium tray/soil, books, hardware boards -> 1 draw call!)
  const roomPropsStaticGeo = useMemo(() => {
    const lowShelfParts: ColoredGeometryPart[] = [
      // Top & bottom shelf slabs
      {
        geometry: new RoundedBoxGeometry(1.28, 0.042, 0.46, 1, 0.012),
        color: STUDIO_PALETTE.paper,
        position: [0, 0.82, 0],
      },
      {
        geometry: new RoundedBoxGeometry(1.24, 0.036, 0.42, 1, 0.01),
        color: STUDIO_PALETTE.paper,
        position: [0, 0.42, 0],
      },
      // 4 legs
      ...[
        [-0.60, -0.19],
        [0.60, -0.19],
        [-0.60, 0.19],
        [0.60, 0.19],
      ].map(([lx, lz]) => ({
        geometry: new THREE.BoxGeometry(0.04, 0.82, 0.04),
        color: STUDIO_PALETTE.ink,
        position: [lx, 0.42, lz] as [number, number, number],
      })),
      // Drone body + 4 rotors
      {
        geometry: new RoundedBoxGeometry(0.14, 0.045, 0.14, 1, 0.012),
        color: STUDIO_PALETTE.ink,
        position: [-0.34, 0.88, 0],
      },
      ...[
        [-0.12, -0.10],
        [0.12, -0.10],
        [-0.12, 0.10],
        [0.12, 0.10],
      ].map(([ox, oz]) => ({
        geometry: new THREE.CylinderGeometry(0.062, 0.062, 0.012, 10),
        color: STUDIO_PALETTE.metal,
        position: [-0.34 + ox, 0.90, oz] as [number, number, number],
      })),
      // Trophy base & cup
      {
        geometry: new THREE.BoxGeometry(0.09, 0.028, 0.065),
        color: STUDIO_PALETTE.ink,
        position: [0, 0.854, -0.02],
      },
      {
        geometry: new THREE.CylinderGeometry(0.032, 0.018, 0.095, 10),
        color: STUDIO_PALETTE.metal,
        position: [0, 0.915, -0.02],
      },
      // Terrarium tray & soil
      {
        geometry: new RoundedBoxGeometry(0.38, 0.06, 0.26, 1, 0.01),
        color: STUDIO_PALETTE.graphite,
        position: [0.34, 0.87, 0],
      },
      {
        geometry: new THREE.BoxGeometry(0.34, 0.025, 0.22),
        color: STUDIO_PALETTE.shadow,
        position: [0.34, 0.895, 0],
      },
      // 4 books on lower shelf left
      ...[
        { y: 0.455, sx: 0.26, sy: 0.042, sz: 0.19, rotY: 0.04, hex: STUDIO_PALETTE.ink },
        { y: 0.498, sx: 0.24, sy: 0.040, sz: 0.18, rotY: -0.06, hex: STUDIO_PALETTE.metal },
        { y: 0.538, sx: 0.22, sy: 0.036, sz: 0.17, rotY: 0.09, hex: STUDIO_PALETTE.graphite },
        { y: 0.573, sx: 0.21, sy: 0.032, sz: 0.16, rotY: -0.03, hex: STUDIO_PALETTE.paper },
      ].map((b) => ({
        geometry: new THREE.BoxGeometry(b.sx, b.sy, b.sz),
        color: b.hex,
        position: [-0.34, b.y, 0] as [number, number, number],
        rotation: [0, b.rotY, 0] as [number, number, number],
      })),
      // 3 hardware boards on lower shelf right
      ...[
        { y: 0.448, rotY: 0.02, hex: STUDIO_PALETTE.ink },
        { y: 0.468, rotY: -0.08, hex: STUDIO_PALETTE.graphite },
        { y: 0.488, rotY: 0.06, hex: STUDIO_PALETTE.ink },
      ].map((b) => ({
        geometry: new THREE.BoxGeometry(0.32, 0.016, 0.22),
        color: b.hex,
        position: [0.24, b.y, 0] as [number, number, number],
        rotation: [0, b.rotY, 0] as [number, number, number],
      })),
    ];

    const parts: ColoredGeometryPart[] = [
      // Potted plant pot & soil
      ...transformParts(
        [
          {
            geometry: new THREE.CylinderGeometry(0.14, 0.105, 0.44, 12),
            color: STUDIO_PALETTE.paper,
            position: [0, 0.22, 0],
          },
          {
            geometry: new THREE.CylinderGeometry(0.125, 0.125, 0.02, 12),
            color: STUDIO_PALETTE.shadow,
            position: [0, 0.43, 0],
          },
        ],
        [-0.86, 0, -1.04]
      ),
      // Structured messenger bag on floor under right desk
      ...transformParts(
        [
          {
            geometry: new RoundedBoxGeometry(0.32, 0.24, 0.12, 1, 0.02),
            color: STUDIO_PALETTE.graphite,
            position: [0, 0.12, 0],
          },
          {
            geometry: new RoundedBoxGeometry(0.325, 0.10, 0.125, 1, 0.015),
            color: STUDIO_PALETTE.ink,
            position: [0, 0.19, 0.005],
          },
        ],
        [0.90, 0, -0.34],
        0.28
      ),
      // Low shelf with props (left side)
      ...transformParts(lowShelfParts, [-1.58, 0, -0.78], 0.16),
    ];

    return mergeColoredParts(parts);
  }, []);

  // Scaled-down matte server rack (~65% size, pushed back toward wall)
  const rackCabinetGeo = useMemo(
    () => new RoundedBoxGeometry(0.45, 1.22, 0.45, 1, 0.016),
    []
  );

  // The ONE copper cable: running from the desk USB hub down to the scaled server rack
  const copperRackCableGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.16, 0.78, -0.30),
      new THREE.Vector3(1.24, 0.52, -0.52),
      new THREE.Vector3(1.32, 0.14, -0.78),
      new THREE.Vector3(1.42, 0.10, -0.96),
      new THREE.Vector3(1.50, 0.30, -1.04),
    ]);
    return new THREE.TubeGeometry(curve, 20, 0.010, 6, false);
  }, []);

  useEffect(() => {
    return () => {
      floorTex.dispose();
      leafTex.dispose();
      stickyNoteTex.dispose();
      whiteboardTex.dispose();
      cartoonPortraitTex.dispose();
      clockFaceTex.dispose();
      screenTextures.forEach((t) => t.dispose());
      polaroidTextures.ndvi.dispose();
      polaroidTextures.circuit.dispose();
      polaroidTextures.rack.dispose();
      portraitCropTex.dispose();
      wallGeo.dispose();
      wallStaticGeo.dispose();
      copperFrameGeo.dispose();
      deskStaticGeo.dispose();
      chairStaticGeo.dispose();
      roomPropsStaticGeo.dispose();
      rackCabinetGeo.dispose();
      copperRackCableGeo.dispose();
    };
  }, [
    floorTex,
    leafTex,
    stickyNoteTex,
    whiteboardTex,
    cartoonPortraitTex,
    clockFaceTex,
    screenTextures,
    polaroidTextures,
    portraitCropTex,
    wallGeo,
    wallStaticGeo,
    copperFrameGeo,
    deskStaticGeo,
    chairStaticGeo,
    roomPropsStaticGeo,
    rackCabinetGeo,
    copperRackCableGeo,
  ]);

  // Populate instanced keycaps
  useEffect(() => {
    const mesh = keycapsRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    let idx = 0;
    for (let r = 0; r < KEYCAP_ROWS; r++) {
      for (let c = 0; c < KEYCAP_COLS; c++) {
        const x = -0.168 + c * 0.028;
        const z = -0.048 + r * 0.024;
        dummy.position.set(x, 0.015, z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        mesh.setMatrixAt(idx, dummy.matrix);

        if (c === 0 || c === KEYCAP_COLS - 1 || r === KEYCAP_ROWS - 1) {
          color.set(STUDIO_PALETTE.graphite);
        } else {
          color.set(STUDIO_PALETTE.paper);
        }
        mesh.setColorAt(idx, color);
        idx++;
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, []);

  // Populate desk drawer fronts & gunmetal pulls
  useEffect(() => {
    const fronts = drawerFrontsRef.current;
    const pulls = drawerPullsRef.current;
    if (!fronts || !pulls) return;
    const dummy = new THREE.Object3D();
    let idx = 0;
    for (const px of [-0.82, 0.82]) {
      for (let row = 0; row < 3; row++) {
        const y = 0.16 + row * 0.21;
        dummy.position.set(px, y, 0.415);
        dummy.updateMatrix();
        fronts.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(px, y + 0.03, 0.43);
        dummy.updateMatrix();
        pulls.setMatrixAt(idx, dummy.matrix);
        idx++;
      }
    }
    fronts.instanceMatrix.needsUpdate = true;
    pulls.instanceMatrix.needsUpdate = true;
  }, []);

  // Server LED metadata: green LEDs + crisp paper status LEDs (strictly within palette)
  const ledMeta = useMemo(() => {
    const list: Array<{ phase: number; speed: number; baseHex: string }> = [];
    for (let i = 0; i < RACK_LEDS; i++) {
      const isGreen = i === 7 || i === 16 || i === 25;
      list.push({
        phase: (i * 1.37) % (Math.PI * 2),
        speed: 0.75 + ((i * 19) % 11) * 0.14,
        baseHex: isGreen ? STUDIO_PALETTE.green : STUDIO_PALETTE.paper,
      });
    }
    return list;
  }, []);

  // Populate scaled-down matte server rack blades, vent slots, and LEDs
  useEffect(() => {
    const blades = bladesRef.current;
    if (blades) {
      const dummy = new THREE.Object3D();
      for (let i = 0; i < RACK_BLADES; i++) {
        const y = 0.19 + i * 0.168;
        dummy.position.set(0, y, 0.218);
        dummy.updateMatrix();
        blades.setMatrixAt(i, dummy.matrix);
      }
      blades.instanceMatrix.needsUpdate = true;
    }

    const vents = ventsRef.current;
    if (vents) {
      const dummy = new THREE.Object3D();
      let vIdx = 0;
      for (let b = 0; b < RACK_BLADES; b++) {
        const baseY = 0.19 + b * 0.168;
        for (let slot = 0; slot < 3; slot++) {
          dummy.position.set(-0.045, baseY + 0.028 - slot * 0.018, 0.232);
          dummy.updateMatrix();
          vents.setMatrixAt(vIdx++, dummy.matrix);
        }
      }
      vents.instanceMatrix.needsUpdate = true;
    }

    const leds = ledsRef.current;
    if (leds) {
      const dummy = new THREE.Object3D();
      const color = new THREE.Color();
      let idx = 0;
      for (let row = 0; row < RACK_BLADES; row++) {
        const y = 0.155 + row * 0.168;
        for (let col = 0; col < 6; col++) {
          const x = -0.13 + col * 0.052;
          dummy.position.set(x, y, 0.233);
          dummy.updateMatrix();
          leds.setMatrixAt(idx, dummy.matrix);
          color.set(ledMeta[idx].baseHex);
          leds.setColorAt(idx, color);
          idx++;
        }
      }
      leds.instanceMatrix.needsUpdate = true;
      if (leds.instanceColor) leds.instanceColor.needsUpdate = true;
    }

    const handles = rackHandlesRef.current;
    if (handles) {
      const dummy = new THREE.Object3D();
      let hIdx = 0;
      for (let b = 0; b < RACK_BLADES; b++) {
        const y = 0.19 + b * 0.168;
        for (const hx of [-0.155, 0.155]) {
          dummy.position.set(hx, y, 0.236);
          dummy.updateMatrix();
          handles.setMatrixAt(hIdx++, dummy.matrix);
        }
      }
      handles.instanceMatrix.needsUpdate = true;
    }
  }, [ledMeta]);

  // Populate sprouts, polaroids, plant leaves, sticky notes, pens, shipping boxes
  useEffect(() => {
    const sprouts = sproutsRef.current;
    if (sprouts) {
      const dummy = new THREE.Object3D();
      const color = new THREE.Color();
      const pos: Array<[number, number, number, string]> = [
        [0.24, 0.92, -0.05, STUDIO_PALETTE.green],
        [0.32, 0.94, 0.03, STUDIO_PALETTE.green],
        [0.39, 0.91, -0.04, STUDIO_PALETTE.green],
        [0.28, 0.93, 0.08, STUDIO_PALETTE.green],
        [0.42, 0.92, 0.06, STUDIO_PALETTE.green],
        [0.46, 0.94, 0.0, STUDIO_PALETTE.metal],
      ];
      pos.forEach(([x, y, z, hex], i) => {
        dummy.position.set(x, y, z);
        dummy.scale.set(i === 5 ? 0.5 : 1, i === 5 ? 1.4 : 1, i === 5 ? 0.5 : 1);
        dummy.updateMatrix();
        sprouts.setMatrixAt(i, dummy.matrix);
        color.set(hex);
        sprouts.setColorAt(i, color);
      });
      sprouts.instanceMatrix.needsUpdate = true;
      if (sprouts.instanceColor) sprouts.instanceColor.needsUpdate = true;
    }

    const cards = polaroidCardsRef.current;
    if (cards) {
      const dummy = new THREE.Object3D();
      for (let i = 0; i < POLAROID_LAYOUT.length; i++) {
        const p = POLAROID_LAYOUT[i];
        dummy.position.set(p.x, p.y, p.z);
        dummy.rotation.set(0, 0, p.rotZ);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        cards.setMatrixAt(i, dummy.matrix);
      }
      cards.instanceMatrix.needsUpdate = true;
    }

    const leaves = plantLeavesRef.current;
    if (leaves) {
      const dummy = new THREE.Object3D();
      const specs = [
        { x: 0.0, y: 0.78, z: 0.0, rx: -0.35, ry: 0.2, rz: 0.1, s: 1.2 },
        { x: -0.11, y: 0.69, z: 0.06, rx: -0.65, ry: 1.2, rz: 0.25, s: 1.1 },
        { x: 0.11, y: 0.70, z: 0.05, rx: -0.60, ry: -1.1, rz: -0.2, s: 1.1 },
        { x: -0.06, y: 0.62, z: -0.08, rx: 0.65, ry: 2.6, rz: 0.15, s: 1.0 },
        { x: 0.08, y: 0.63, z: -0.07, rx: 0.60, ry: -2.4, rz: -0.15, s: 1.0 },
        { x: 0.01, y: 0.85, z: -0.02, rx: -0.15, ry: 0.7, rz: -0.05, s: 0.95 },
      ];
      specs.forEach((l, i) => {
        dummy.position.set(l.x, l.y, l.z);
        dummy.rotation.set(l.rx, l.ry, l.rz);
        dummy.scale.set(l.s, l.s, l.s);
        dummy.updateMatrix();
        leaves.setMatrixAt(i, dummy.matrix);
      });
      leaves.instanceMatrix.needsUpdate = true;
    }

    const notes = stickyNotesRef.current;
    if (notes) {
      const dummy = new THREE.Object3D();
      const color = new THREE.Color();
      const noteSpecs = [
        { x: -0.295, y: 0.47, rz: 0.06, hex: STUDIO_PALETTE.paper },
        { x: -0.292, y: 0.38, rz: -0.08, hex: STUDIO_PALETTE.wall },
        { x: -0.22, y: 0.215, rz: 0.04, hex: STUDIO_PALETTE.paper },
        { x: -0.145, y: 0.216, rz: -0.05, hex: STUDIO_PALETTE.wall },
      ];
      noteSpecs.forEach((n, i) => {
        dummy.position.set(n.x, n.y, 0.017);
        dummy.rotation.set(0, 0, n.rz);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        notes.setMatrixAt(i, dummy.matrix);
        color.set(n.hex);
        notes.setColorAt(i, color);
      });
      notes.instanceMatrix.needsUpdate = true;
      if (notes.instanceColor) notes.instanceColor.needsUpdate = true;
    }

    const pens = pensRef.current;
    if (pens) {
      const dummy = new THREE.Object3D();
      const color = new THREE.Color();
      const penSpecs = [
        { x: -0.012, z: 0.006, rx: 0.14, rz: 0.18, hex: STUDIO_PALETTE.ink },
        { x: 0.012, z: -0.005, rx: -0.12, rz: -0.16, hex: STUDIO_PALETTE.graphite },
        { x: 0.0, z: 0.012, rx: 0.08, rz: -0.08, hex: STUDIO_PALETTE.paper },
      ];
      penSpecs.forEach((p, i) => {
        dummy.position.set(p.x, 0.075, p.z);
        dummy.rotation.set(p.rx, 0, p.rz);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        pens.setMatrixAt(i, dummy.matrix);
        color.set(p.hex);
        pens.setColorAt(i, color);
      });
      pens.instanceMatrix.needsUpdate = true;
      if (pens.instanceColor) pens.instanceColor.needsUpdate = true;
    }

    const boxes = shippingBoxesRef.current;
    if (boxes) {
      const dummy = new THREE.Object3D();
      const color = new THREE.Color();
      const boxSpecs = [
        { x: 0, y: 0.095, z: 0, sx: 0.28, sy: 0.19, sz: 0.24, ry: 0.04, hex: STUDIO_PALETTE.paper },
        { x: -0.015, y: 0.26, z: 0.01, sx: 0.22, sy: 0.14, sz: 0.20, ry: -0.14, hex: STUDIO_PALETTE.wall },
        { x: 0.01, y: 0.38, z: -0.01, sx: 0.17, sy: 0.10, sz: 0.15, ry: 0.18, hex: STUDIO_PALETTE.paper },
      ];
      boxSpecs.forEach((b, i) => {
        dummy.position.set(b.x, b.y, b.z);
        dummy.rotation.set(0, b.ry, 0);
        dummy.scale.set(b.sx, b.sy, b.sz);
        dummy.updateMatrix();
        boxes.setMatrixAt(i, dummy.matrix);
        color.set(b.hex);
        boxes.setColorAt(i, color);
      });
      boxes.instanceMatrix.needsUpdate = true;
      if (boxes.instanceColor) boxes.instanceColor.needsUpdate = true;
    }
  }, []);

  // Animate slow random blink on the rack LEDs
  const tempLedColor = useMemo(() => new THREE.Color(), []);
  const offColor = useMemo(() => new THREE.Color(STUDIO_PALETTE.graphite), []);
  const ledTimerRef = useRef(0);

  useFrame((state, delta) => {
    const leds = ledsRef.current;
    if (!leds) return;
    ledTimerRef.current += delta;
    if (ledTimerRef.current < 0.14) return;
    ledTimerRef.current = 0;

    const t = state.clock.elapsedTime;
    for (let i = 0; i < RACK_LEDS; i++) {
      const meta = ledMeta[i];
      const wave = Math.sin(t * meta.speed + meta.phase);
      const bright = wave > -0.25 ? 1.0 : 0.28;
      tempLedColor.set(meta.baseHex).lerp(offColor, 1 - bright);
      leds.setColorAt(i, tempLedColor);
    }
    if (leds.instanceColor) leds.instanceColor.needsUpdate = true;
  });

  return (
    <group>
      {/* Floating radial-faded floor (#E6DFD3) with subtle plank pattern */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.2, 0, -0.25]}>
        <planeGeometry args={[15, 15]} />
        <meshStandardMaterial
          map={floorTex}
          transparent
          depthWrite={false}
          roughness={0.92}
          metalness={0}
        />
      </mesh>

      {/* Soft grounded contact shadows (subtle so tall rack casts no heavy black blob) */}
      <ContactShadows
        position={[0.2, 0.002, -0.25]}
        opacity={0.26}
        scale={10.0}
        blur={2.4}
        far={1.35}
        resolution={isHighTier ? 512 : 256}
        frames={1}
        color={STUDIO_PALETTE.shadow}
      />

      {/* === BACK WALL FRONT SHADED PLANE + MERGED WALL STATIC PROPS === */}
      <mesh geometry={wallGeo} position={[-0.55, 0.96, -1.358]}>
        <meshStandardMaterial vertexColors roughness={0.92} metalness={0} />
      </mesh>

      <mesh geometry={wallStaticGeo}>
        <meshStandardMaterial vertexColors roughness={0.86} metalness={0} />
      </mesh>

      {/* Whiteboard canvas */}
      <mesh position={[-2.25, 1.38, -1.321]}>
        <planeGeometry args={[0.86, 0.62]} />
        <meshStandardMaterial map={whiteboardTex} roughness={0.78} metalness={0} />
      </mesh>

      {/* Framed cartoon portrait (thin copper frame + om-cartoon-portrait.png + warm spotlight) */}
      <group position={[-0.15, 1.48, -1.317]}>
        <mesh geometry={copperFrameGeo}>
          <meshStandardMaterial
            color={STUDIO_PALETTE.copper}
            roughness={0.75}
            metalness={0.75}
          />
        </mesh>
        <mesh position={[0, 0, 0.009]}>
          <planeGeometry args={[0.375, 0.375]} />
          <meshStandardMaterial color={STUDIO_PALETTE.paper} roughness={0.88} metalness={0} />
        </mesh>
        <mesh position={[0, 0, 0.012]}>
          <planeGeometry args={[0.36, 0.36]} />
          <meshStandardMaterial
            map={cartoonPortraitTex}
            transparent
            alphaTest={0.1}
            roughness={0.82}
            metalness={0}
          />
        </mesh>
        <pointLight
          position={[0, 0.34, 0.28]}
          color="#ffe6c4"
          intensity={1.6}
          distance={1.6}
          decay={2}
        />
      </group>

      {/* Photo board polaroids (keeps one real-photo polaroid of Om) */}
      <group position={[-0.14, 1.48, -1.335]}>
        <instancedMesh
          ref={polaroidCardsRef}
          args={[undefined, undefined, POLAROID_LAYOUT.length]}
          frustumCulled={false}
        >
          <boxGeometry args={[0.17, 0.20, 0.007]} />
          <meshStandardMaterial color={STUDIO_PALETTE.paper} roughness={0.85} metalness={0} />
        </instancedMesh>

        {POLAROID_LAYOUT.map((p) => {
          const map =
            p.kind === 'portrait' ? portraitCropTex : polaroidTextures[p.kind];
          return (
            <mesh
              key={p.kind}
              position={[p.x, p.y + 0.012, p.z + 0.005]}
              rotation={[0, 0, p.rotZ]}
            >
              <planeGeometry args={[0.135, 0.135]} />
              <meshStandardMaterial
                map={map}
                emissiveMap={map}
                emissive={STUDIO_PALETTE.paper}
                emissiveIntensity={0.05}
                roughness={0.8}
                metalness={0}
              />
            </mesh>
          );
        })}
      </group>

      {/* Wall clock face (hands baked onto canvas texture) */}
      <mesh position={[0.96, 1.60, -1.316]}>
        <circleGeometry args={[0.135, 20]} />
        <meshStandardMaterial map={clockFaceTex} roughness={0.85} metalness={0} />
      </mesh>

      {/* Pendant lamp diffuser + practical warm pool on desk */}
      <group position={[0.70, 1.49, -0.04]}>
        <mesh position={[0, -0.066, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.148, 16]} />
          <meshStandardMaterial
            color={STUDIO_PALETTE.paper}
            emissive={STUDIO_PALETTE.paper}
            emissiveIntensity={0.8}
            roughness={0.78}
            metalness={0}
          />
        </mesh>
        <pointLight
          position={[0, -0.14, 0.04]}
          color="#ffc67d"
          intensity={7.2}
          distance={2.6}
          decay={2}
        />
      </group>

      {/* === DESK ASSEMBLY (merged static geometry + screens/instanced details) === */}
      <group position={[0.22, 0, -0.14]} rotation={[0, 0.14, 0]}>
        <mesh geometry={deskStaticGeo}>
          <meshStandardMaterial vertexColors roughness={0.84} metalness={0} />
        </mesh>

        <instancedMesh
          ref={drawerFrontsRef}
          args={[undefined, undefined, 6]}
          frustumCulled={false}
        >
          <boxGeometry args={[0.38, 0.17, 0.015]} />
          <meshStandardMaterial color={STUDIO_PALETTE.graphite} roughness={0.85} metalness={0} />
        </instancedMesh>
        <instancedMesh
          ref={drawerPullsRef}
          args={[undefined, undefined, 6]}
          frustumCulled={false}
        >
          <boxGeometry args={[0.13, 0.012, 0.02]} />
          <meshStandardMaterial color={STUDIO_PALETTE.metal} roughness={0.78} metalness={0} />
        </instancedMesh>

        {/* Monitor 1 screen + sticky notes */}
        <group position={[-0.24, 0.77, -0.14]} rotation={[0, 0.16, 0]}>
          <mesh position={[0, 0.39, 0.016]}>
            <planeGeometry args={[0.59, 0.34]} />
            <meshStandardMaterial
              map={screenTextures[0]}
              emissiveMap={screenTextures[0]}
              emissive={STUDIO_PALETTE.paper}
              emissiveIntensity={0.85}
              roughness={0.75}
              metalness={0}
            />
          </mesh>
          <instancedMesh
            ref={stickyNotesRef}
            args={[undefined, undefined, STICKY_NOTE_COUNT]}
            frustumCulled={false}
          >
            <planeGeometry args={[0.058, 0.058]} />
            <meshStandardMaterial map={stickyNoteTex} roughness={0.88} metalness={0} />
          </instancedMesh>
        </group>

        {/* Monitor 2 screen */}
        <group position={[0.44, 0.77, -0.11]} rotation={[0, -0.09, 0]}>
          <mesh position={[0, 0.39, 0.016]}>
            <planeGeometry args={[0.59, 0.34]} />
            <meshStandardMaterial
              map={screenTextures[1]}
              emissiveMap={screenTextures[1]}
              emissive={STUDIO_PALETTE.paper}
              emissiveIntensity={0.85}
              roughness={0.75}
              metalness={0}
            />
          </mesh>
        </group>

        {/* Laptop screen */}
        <group position={[0.88, 0.774, 0.08]} rotation={[0, -0.34, 0]}>
          <group position={[0, 0.016, -0.12]} rotation={[-0.32, 0, 0]}>
            <mesh position={[0, 0.115, 0.007]}>
              <planeGeometry args={[0.34, 0.205]} />
              <meshStandardMaterial
                map={screenTextures[2]}
                emissiveMap={screenTextures[2]}
                emissive={STUDIO_PALETTE.paper}
                emissiveIntensity={0.85}
                roughness={0.75}
                metalness={0}
              />
            </mesh>
          </group>
        </group>

        {/* Instanced keycaps */}
        <group position={[0.08, 0.785, 0.22]}>
          <instancedMesh
            ref={keycapsRef}
            args={[undefined, undefined, KEYCAP_COUNT]}
            frustumCulled={false}
          >
            <boxGeometry args={[0.022, 0.012, 0.019]} />
            <meshStandardMaterial roughness={0.82} metalness={0} />
          </instancedMesh>
        </group>

        {/* Phone screen */}
        <group position={[0.56, 0.778, 0.25]} rotation={[0, -0.22, 0]}>
          <mesh position={[0, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.058, 0.124]} />
            <meshStandardMaterial
              color={STUDIO_PALETTE.ink}
              emissive={STUDIO_PALETTE.graphite}
              emissiveIntensity={0.35}
              roughness={0.76}
              metalness={0}
            />
          </mesh>
        </group>

        {/* Pens in cup */}
        <group position={[-0.58, 0.77, 0.02]}>
          <instancedMesh
            ref={pensRef}
            args={[undefined, undefined, PEN_COUNT]}
            frustumCulled={false}
          >
            <cylinderGeometry args={[0.004, 0.004, 0.12, 6]} />
            <meshStandardMaterial roughness={0.8} metalness={0} />
          </instancedMesh>
        </group>

        {/* USB hub status LED */}
        <mesh position={[0.925, 0.791, -0.26]}>
          <boxGeometry args={[0.012, 0.003, 0.012]} />
          <meshBasicMaterial color={STUDIO_PALETTE.green} toneMapped={false} />
        </mesh>

        {/* Desk lamp warm practical */}
        <pointLight
          position={[-0.69, 1.11, -0.08]}
          color="#ffd4a3"
          intensity={1.8}
          distance={3.2}
          decay={2}
        />
      </group>

      {/* THE ONE COPPER CABLE: USB hub to server rack */}
      <mesh geometry={copperRackCableGeo}>
        <meshStandardMaterial
          color={STUDIO_PALETTE.copper}
          roughness={0.75}
          metalness={0.75}
        />
      </mesh>

      {/* === OFFICE CHAIR === */}
      <group position={[-0.08, 0, 0.70]} rotation={[0, -0.46, 0]}>
        <mesh geometry={chairStaticGeo}>
          <meshStandardMaterial vertexColors roughness={0.85} metalness={0} />
        </mesh>
      </group>

      {/* === ANIMATED CHARACTER SPRITE OF OM SEATED AT DESK === */}
      <CharacterSprite isHighTier={isHighTier} />

      {/* === ROOM PROPS (merged static pots/bag/shelf + instanced leaves/sprouts/boxes) === */}
      <mesh geometry={roomPropsStaticGeo}>
        <meshStandardMaterial vertexColors roughness={0.86} metalness={0} />
      </mesh>

      <group position={[-0.86, 0, -1.04]}>
        <instancedMesh
          ref={plantLeavesRef}
          args={[undefined, undefined, PLANT_LEAF_COUNT]}
          frustumCulled={false}
        >
          <planeGeometry args={[0.22, 0.28]} />
          <meshStandardMaterial
            map={leafTex}
            alphaTest={0.45}
            side={THREE.DoubleSide}
            roughness={0.85}
            metalness={0}
          />
        </instancedMesh>
      </group>

      <group position={[-1.58, 0, -0.78]} rotation={[0, 0.16, 0]}>
        <instancedMesh
          ref={sproutsRef}
          args={[undefined, undefined, SPROUT_COUNT]}
          frustumCulled={false}
        >
          <boxGeometry args={[0.032, 0.06, 0.032]} />
          <meshStandardMaterial roughness={0.84} metalness={0} />
        </instancedMesh>
      </group>

      <group position={[1.26, 0, -1.06]}>
        <instancedMesh
          ref={shippingBoxesRef}
          args={[undefined, undefined, SHIPPING_BOX_COUNT]}
          frustumCulled={false}
        >
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial roughness={0.9} metalness={0} />
        </instancedMesh>
      </group>

      {/* === SERVER RACK (~65% scale, pushed back toward wall, matte vented front) === */}
      <group position={[1.64, 0, -1.08]} rotation={[0, -0.22, 0]}>
        <mesh geometry={rackCabinetGeo} position={[0, 0.61, 0]}>
          <meshStandardMaterial color={STUDIO_PALETTE.ink} roughness={0.92} metalness={0} />
        </mesh>

        {/* Matte server blades */}
        <instancedMesh
          ref={bladesRef}
          args={[undefined, undefined, RACK_BLADES]}
          frustumCulled={false}
        >
          <boxGeometry args={[0.37, 0.118, 0.022]} />
          <meshStandardMaterial color={STUDIO_PALETTE.graphite} roughness={0.9} metalness={0} />
        </instancedMesh>

        {/* Copper rack handles */}
        <instancedMesh
          ref={rackHandlesRef}
          args={[undefined, undefined, RACK_HANDLES]}
          frustumCulled={false}
        >
          <boxGeometry args={[0.014, 0.058, 0.016]} />
          <meshStandardMaterial color={STUDIO_PALETTE.copper} roughness={0.75} metalness={0.75} />
        </instancedMesh>

        {/* Dark matte front vent slots (breaks up flat panels so it reads as a server rack) */}
        <instancedMesh
          ref={ventsRef}
          args={[undefined, undefined, RACK_VENT_SLOTS]}
          frustumCulled={false}
        >
          <boxGeometry args={[0.24, 0.007, 0.006]} />
          <meshStandardMaterial color={STUDIO_PALETTE.shadow} roughness={0.95} metalness={0} />
        </instancedMesh>

        {/* 36 crisp self-luminous LEDs */}
        <instancedMesh
          ref={ledsRef}
          args={[undefined, undefined, RACK_LEDS]}
          frustumCulled={false}
        >
          <boxGeometry args={[0.017, 0.011, 0.010]} />
          <meshBasicMaterial color={STUDIO_PALETTE.paper} toneMapped={false} />
        </instancedMesh>
      </group>
    </group>
  );
}
