'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { ContactShadows, RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { worldContent } from '@/lib/worldContent';
import {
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

const RACK_BLADES = 8;
const RACK_LEDS = 42;

const BOOK_COUNT = 4;
const WALL_BOOK_COUNT = 3;
const ROTOR_COUNT = 4;
const SPROUT_COUNT = 6;
const BOARD_STACK_COUNT = 3;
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

/**
 * Procedural 3D studio diorama built with RoundedBox and instanced details.
 * Zero external models, zero CDN requests, zero @react-three/drei Text.
 */
export function StudioScene({ isHighTier }: { isHighTier: boolean }) {
  const keycapsRef = useRef<THREE.InstancedMesh>(null);
  const drawerFrontsRef = useRef<THREE.InstancedMesh>(null);
  const drawerPullsRef = useRef<THREE.InstancedMesh>(null);
  const bladesRef = useRef<THREE.InstancedMesh>(null);
  const ledsRef = useRef<THREE.InstancedMesh>(null);
  const booksRef = useRef<THREE.InstancedMesh>(null);
  const wallBooksRef = useRef<THREE.InstancedMesh>(null);
  const rotorsRef = useRef<THREE.InstancedMesh>(null);
  const sproutsRef = useRef<THREE.InstancedMesh>(null);
  const boardsRef = useRef<THREE.InstancedMesh>(null);
  const shelfLegsRef = useRef<THREE.InstancedMesh>(null);
  const armrestsRef = useRef<THREE.InstancedMesh>(null);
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

  // Portrait textures loaded from local /images/portrait/om-portrait-512.jpg
  const { portraitTex, portraitCropTex } = useMemo(() => {
    const main = new THREE.TextureLoader().load('/images/portrait/om-portrait-512.jpg');
    main.colorSpace = THREE.SRGBColorSpace;
    main.anisotropy = 8;

    const crop = new THREE.TextureLoader().load('/images/portrait/om-portrait-512.jpg');
    crop.colorSpace = THREE.SRGBColorSpace;
    crop.anisotropy = 4;
    crop.repeat.set(0.68, 0.68);
    crop.offset.set(0.16, 0.22);

    return { portraitTex: main, portraitCropTex: crop };
  }, []);

  // Vertex-colored back wall geometry for subtle room corner & skirting shadows
  const wallGeo = useMemo(() => {
    const w = 8.4;
    const h = 1.92;
    const geo = new THREE.PlaneGeometry(w, h, 8, 4);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);

    const centerColor = new THREE.Color('#EFE9DF');
    const cornerShadow = new THREE.Color('#DDD4C6');
    const floorShadow = new THREE.Color('#DED5C7');
    const topShadow = new THREE.Color('#E6DFD3');
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i); // -h/2 .. +h/2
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

  // Soft warm pool texture-free radial gradient via vertex colors on desk
  const lightPoolGeo = useMemo(() => {
    const geo = new THREE.CircleGeometry(0.68, 24);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const warm = new THREE.Color('#FFE4B8');
    for (let i = 0; i < pos.count; i++) {
      colors[i * 3] = warm.r;
      colors[i * 3 + 1] = warm.g;
      colors[i * 3 + 2] = warm.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geo;
  }, []);

  // Subtle dark monitor power cable behind the screens
  const cableGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.24, 1.02, -0.22),
      new THREE.Vector3(-0.18, 0.80, -0.34),
      new THREE.Vector3(0.14, 0.78, -0.36),
      new THREE.Vector3(0.42, 0.80, -0.28),
      new THREE.Vector3(0.44, 1.02, -0.18),
    ]);
    return new THREE.TubeGeometry(curve, 16, 0.008, 6, false);
  }, []);

  // The ONE copper cable: running from the desk USB hub down to the server rack
  const copperRackCableGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.16, 0.78, -0.30),
      new THREE.Vector3(1.26, 0.54, -0.48),
      new THREE.Vector3(1.36, 0.14, -0.68),
      new THREE.Vector3(1.48, 0.10, -0.82),
      new THREE.Vector3(1.56, 0.34, -0.88),
    ]);
    return new THREE.TubeGeometry(curve, 20, 0.011, 6, false);
  }, []);

  useEffect(() => {
    return () => {
      floorTex.dispose();
      leafTex.dispose();
      stickyNoteTex.dispose();
      whiteboardTex.dispose();
      screenTextures.forEach((t) => t.dispose());
      polaroidTextures.ndvi.dispose();
      polaroidTextures.circuit.dispose();
      polaroidTextures.rack.dispose();
      portraitTex.dispose();
      portraitCropTex.dispose();
      wallGeo.dispose();
      lightPoolGeo.dispose();
      cableGeo.dispose();
      copperRackCableGeo.dispose();
    };
  }, [
    floorTex,
    leafTex,
    stickyNoteTex,
    whiteboardTex,
    screenTextures,
    polaroidTextures,
    portraitTex,
    portraitCropTex,
    wallGeo,
    lightPoolGeo,
    cableGeo,
    copperRackCableGeo,
  ]);

  // Populate instanced keycaps (no copper or bright green)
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

        if (r === 0 && c === 0) {
          color.set('#2F5BFF'); // Blue Esc
        } else if (c === 0 || c === KEYCAP_COLS - 1 || r === KEYCAP_ROWS - 1) {
          color.set('#3A3F47'); // Graphite modifiers
        } else {
          color.set('#ECE8DF'); // Warm off-white alphas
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

  // Populate chair armrests
  useEffect(() => {
    const mesh = armrestsRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    [-0.29, 0.29].forEach((x, idx) => {
      dummy.position.set(x, 0.59, 0.02);
      dummy.updateMatrix();
      mesh.setMatrixAt(idx, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, []);

  // Server LED metadata: strictly TWO green LEDs; rest are amber, blue, or crisp cool white
  const ledMeta = useMemo(() => {
    const list: Array<{ phase: number; speed: number; baseHex: string }> = [];
    for (let i = 0; i < RACK_LEDS; i++) {
      const isGreen = i === 8 || i === 27;
      const isBlue = !isGreen && (i === 3 || i === 14 || i === 32 || i === 39);
      const isAmber = !isGreen && !isBlue && i % 3 === 1;
      list.push({
        phase: (i * 1.37) % (Math.PI * 2),
        speed: 0.75 + ((i * 19) % 11) * 0.14,
        baseHex: isGreen
          ? '#3DDC84'
          : isBlue
          ? '#5B84FF'
          : isAmber
          ? '#FFB870'
          : '#E8EEF5',
      });
    }
    return list;
  }, []);

  useEffect(() => {
    const blades = bladesRef.current;
    if (blades) {
      const dummy = new THREE.Object3D();
      for (let i = 0; i < RACK_BLADES; i++) {
        const y = 0.22 + i * 0.20;
        dummy.position.set(0, y, 0.325);
        dummy.updateMatrix();
        blades.setMatrixAt(i, dummy.matrix);
      }
      blades.instanceMatrix.needsUpdate = true;
    }

    const leds = ledsRef.current;
    if (leds) {
      const dummy = new THREE.Object3D();
      const color = new THREE.Color();
      let idx = 0;
      for (let row = 0; row < 7; row++) {
        const y = 0.325 + row * 0.20;
        for (let col = 0; col < 6; col++) {
          const x = -0.20 + col * 0.068;
          dummy.position.set(x, y, 0.346);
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
  }, [ledMeta]);

  // Populate low-shelf props & wall-shelf books
  useEffect(() => {
    const books = booksRef.current;
    if (books) {
      const dummy = new THREE.Object3D();
      const color = new THREE.Color();
      const bookSpecs = [
        { y: 0.455, sx: 0.26, sy: 0.042, sz: 0.19, rotY: 0.04, hex: '#2B2E33' },
        { y: 0.498, sx: 0.24, sy: 0.040, sz: 0.18, rotY: -0.06, hex: '#5E6570' },
        { y: 0.538, sx: 0.22, sy: 0.036, sz: 0.17, rotY: 0.09, hex: '#2F5BFF' },
        { y: 0.573, sx: 0.21, sy: 0.032, sz: 0.16, rotY: -0.03, hex: '#D8D2C7' },
      ];
      bookSpecs.forEach((b, i) => {
        dummy.position.set(-0.34, b.y, 0.0);
        dummy.rotation.set(0, b.rotY, 0);
        dummy.scale.set(b.sx, b.sy, b.sz);
        dummy.updateMatrix();
        books.setMatrixAt(i, dummy.matrix);
        color.set(b.hex);
        books.setColorAt(i, color);
      });
      books.instanceMatrix.needsUpdate = true;
      if (books.instanceColor) books.instanceColor.needsUpdate = true;
    }

    const wallBooks = wallBooksRef.current;
    if (wallBooks) {
      const dummy = new THREE.Object3D();
      const color = new THREE.Color();
      const specs = [
        { x: -0.22, y: 0.115, sx: 0.042, sy: 0.21, sz: 0.15, rotZ: 0.0, hex: '#2B2E33' },
        { x: -0.17, y: 0.108, sx: 0.038, sy: 0.195, sz: 0.14, rotZ: 0.02, hex: '#2F5BFF' },
        { x: -0.10, y: 0.105, sx: 0.036, sy: 0.19, sz: 0.14, rotZ: -0.22, hex: '#D8D2C7' },
      ];
      specs.forEach((b, i) => {
        dummy.position.set(b.x, b.y, 0);
        dummy.rotation.set(0, 0, b.rotZ);
        dummy.scale.set(b.sx, b.sy, b.sz);
        dummy.updateMatrix();
        wallBooks.setMatrixAt(i, dummy.matrix);
        color.set(b.hex);
        wallBooks.setColorAt(i, color);
      });
      wallBooks.instanceMatrix.needsUpdate = true;
      if (wallBooks.instanceColor) wallBooks.instanceColor.needsUpdate = true;
    }

    const rotors = rotorsRef.current;
    if (rotors) {
      const dummy = new THREE.Object3D();
      const offsets: Array<[number, number]> = [
        [-0.12, -0.10],
        [0.12, -0.10],
        [-0.12, 0.10],
        [0.12, 0.10],
      ];
      offsets.forEach(([ox, oz], i) => {
        dummy.position.set(-0.34 + ox, 0.90, 0.0 + oz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        rotors.setMatrixAt(i, dummy.matrix);
      });
      rotors.instanceMatrix.needsUpdate = true;
    }

    const sprouts = sproutsRef.current;
    if (sprouts) {
      const dummy = new THREE.Object3D();
      const color = new THREE.Color();
      const pos: Array<[number, number, number, string]> = [
        [0.24, 0.92, -0.05, '#3DDC84'],
        [0.32, 0.94, 0.03, '#2E8B57'],
        [0.39, 0.91, -0.04, '#3DDC84'],
        [0.28, 0.93, 0.08, '#2D8653'],
        [0.42, 0.92, 0.06, '#3DDC84'],
        [0.46, 0.94, 0.0, '#8D9399'], // Steel moisture probe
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

    const boards = boardsRef.current;
    if (boards) {
      const dummy = new THREE.Object3D();
      const color = new THREE.Color();
      const stack = [
        { y: 0.448, rotY: 0.02, hex: '#1D2C3A' },
        { y: 0.468, rotY: -0.08, hex: '#2B3540' },
        { y: 0.488, rotY: 0.06, hex: '#20262E' },
      ];
      stack.forEach((b, i) => {
        dummy.position.set(0.24, b.y, 0.0);
        dummy.rotation.set(0, b.rotY, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        boards.setMatrixAt(i, dummy.matrix);
        color.set(b.hex);
        boards.setColorAt(i, color);
      });
      boards.instanceMatrix.needsUpdate = true;
      if (boards.instanceColor) boards.instanceColor.needsUpdate = true;
    }

    const shelfLegs = shelfLegsRef.current;
    if (shelfLegs) {
      const dummy = new THREE.Object3D();
      const legOffsets: Array<[number, number]> = [
        [-0.60, -0.19],
        [0.60, -0.19],
        [-0.60, 0.19],
        [0.60, 0.19],
      ];
      legOffsets.forEach(([lx, lz], i) => {
        dummy.position.set(lx, 0.42, lz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        shelfLegs.setMatrixAt(i, dummy.matrix);
      });
      shelfLegs.instanceMatrix.needsUpdate = true;
    }
  }, []);

  // Populate polaroids, potted plant leaves, sticky notes, pens, shipping boxes
  useEffect(() => {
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
        { x: 0.0, y: 0.56, z: 0.0, rx: -0.35, ry: 0.2, rz: 0.1, s: 1.05 },
        { x: -0.09, y: 0.49, z: 0.05, rx: -0.65, ry: 1.2, rz: 0.25, s: 0.95 },
        { x: 0.09, y: 0.50, z: 0.04, rx: -0.60, ry: -1.1, rz: -0.2, s: 0.95 },
        { x: -0.05, y: 0.44, z: -0.08, rx: 0.65, ry: 2.6, rz: 0.15, s: 0.88 },
        { x: 0.07, y: 0.45, z: -0.07, rx: 0.60, ry: -2.4, rz: -0.15, s: 0.88 },
        { x: 0.01, y: 0.61, z: -0.02, rx: -0.15, ry: 0.7, rz: -0.05, s: 0.82 },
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
        { x: -0.295, y: 0.47, rz: 0.06, hex: '#F6E69D' },
        { x: -0.292, y: 0.38, rz: -0.08, hex: '#F2D3B8' },
        { x: -0.22, y: 0.215, rz: 0.04, hex: '#CEDFF0' },
        { x: -0.145, y: 0.216, rz: -0.05, hex: '#D5E3D0' },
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
        { x: -0.012, z: 0.006, rx: 0.14, rz: 0.18, hex: '#23272D' },
        { x: 0.012, z: -0.005, rx: -0.12, rz: -0.16, hex: '#2F5BFF' },
        { x: 0.0, z: 0.012, rx: 0.08, rz: -0.08, hex: '#D8D2C7' },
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
        { x: 0, y: 0.11, z: 0, sx: 0.34, sy: 0.22, sz: 0.30, ry: 0.04, hex: '#C6A87E' },
        { x: -0.02, y: 0.30, z: 0.01, sx: 0.28, sy: 0.16, sz: 0.25, ry: -0.14, hex: '#B9986E' },
        { x: 0.01, y: 0.44, z: -0.01, sx: 0.21, sy: 0.12, sz: 0.19, ry: 0.18, hex: '#D0B48C' },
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

  // Animate slow random blink on the 42 rack LEDs
  const tempLedColor = useMemo(() => new THREE.Color(), []);
  const offColor = useMemo(() => new THREE.Color('#252B31'), []);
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

      {/* Grounded contact shadows */}
      <ContactShadows
        position={[0.2, 0.002, -0.25]}
        opacity={0.48}
        scale={10.0}
        blur={1.9}
        far={2.4}
        resolution={isHighTier ? 512 : 256}
        frames={1}
        color="#2B241C"
      />

      {/* Explicit soft contact shadow ellipses under chair & pedestals so low-tier reads crisp */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-0.08, 0.003, 0.72]}>
        <circleGeometry args={[0.38, 18]} />
        <meshBasicMaterial color="#2A221A" transparent opacity={0.18} depthWrite={false} />
      </mesh>

      {/* === ARCHITECTURAL BACK WALL (#EFE9DF with corner & floor gradients) === */}
      <group position={[-0.55, 0.96, -1.36]}>
        {/* Backing box thickness */}
        <mesh position={[0, 0, -0.04]}>
          <boxGeometry args={[8.4, 1.92, 0.08]} />
          <meshStandardMaterial color="#E5DDD0" roughness={0.9} metalness={0} />
        </mesh>
        {/* Front vertex-shaded wall plane */}
        <mesh geometry={wallGeo} position={[0, 0, 0.002]}>
          <meshStandardMaterial vertexColors roughness={0.88} metalness={0} />
        </mesh>
      </group>

      {/* Wall skirting board (always rendered) */}
      <mesh position={[-0.55, 0.042, -1.345]}>
        <boxGeometry args={[8.4, 0.084, 0.03]} />
        <meshStandardMaterial color="#2B2825" roughness={0.82} metalness={0.06} />
      </mesh>

      {/* === WALL OBJECT 1: WHITEBOARD CORNER (left) === */}
      <group position={[-2.25, 1.38, -1.335]}>
        <RoundedBox args={[0.92, 0.68, 0.024]} radius={0.008} smoothness={1}>
          <meshStandardMaterial color="#2D3138" roughness={0.78} metalness={0.1} />
        </RoundedBox>
        <mesh position={[0, 0, 0.014]}>
          <planeGeometry args={[0.86, 0.62]} />
          <meshStandardMaterial map={whiteboardTex} roughness={0.62} metalness={0} />
        </mesh>
      </group>

      {/* === WALL OBJECT 2: WALL SHELF WITH 3 BOOKS + SMALL OBJECT === */}
      <group position={[-1.25, 1.46, -1.24]}>
        <RoundedBox args={[0.68, 0.028, 0.20]} radius={0.006} smoothness={1}>
          <meshStandardMaterial color="#C8B499" roughness={0.82} metalness={0.02} />
        </RoundedBox>
        {/* Two small wall brackets */}
        <mesh position={[-0.22, -0.04, -0.04]}>
          <boxGeometry args={[0.022, 0.06, 0.12]} />
          <meshStandardMaterial color="#2B2F36" roughness={0.78} metalness={0.14} />
        </mesh>
        <mesh position={[0.22, -0.04, -0.04]}>
          <boxGeometry args={[0.022, 0.06, 0.12]} />
          <meshStandardMaterial color="#2B2F36" roughness={0.78} metalness={0.14} />
        </mesh>
        {/* 3 books (instanced) */}
        <instancedMesh
          ref={wallBooksRef}
          args={[undefined, undefined, WALL_BOOK_COUNT]}
          frustumCulled={false}
        >
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial roughness={0.82} metalness={0.04} />
        </instancedMesh>
        {/* Small stoneware object on right end of wall shelf */}
        <mesh position={[0.20, 0.065, 0.01]}>
          <cylinderGeometry args={[0.036, 0.046, 0.10, 10]} />
          <meshStandardMaterial color="#D6CEC0" roughness={0.72} metalness={0.05} />
        </mesh>
      </group>

      {/* === WALL OBJECT 3: PHOTO BOARD (Copper frame ONLY on main portrait) === */}
      <group position={[-0.14, 1.48, -1.335]}>
        <RoundedBox args={[1.24, 0.64, 0.022]} radius={0.01} smoothness={1}>
          <meshStandardMaterial color="#DDD5C6" roughness={0.9} metalness={0} />
        </RoundedBox>

        {/* Main portrait: copper frame (#B87333) + off-white mat + 1:1 photo */}
        <group position={[-0.01, 0.0, 0.018]}>
          <RoundedBox args={[0.48, 0.48, 0.018]} radius={0.006} smoothness={1}>
            <meshStandardMaterial color="#B87333" roughness={0.28} metalness={0.8} />
          </RoundedBox>
          <mesh position={[0, 0, 0.01]}>
            <planeGeometry args={[0.42, 0.42]} />
            <meshStandardMaterial color="#F7F4ED" roughness={0.85} metalness={0} />
          </mesh>
          <mesh position={[0, 0, 0.012]}>
            <planeGeometry args={[0.37, 0.37]} />
            <meshStandardMaterial
              map={portraitTex}
              emissiveMap={portraitTex}
              emissive="#ffffff"
              emissiveIntensity={0.08}
              roughness={0.68}
              metalness={0}
            />
          </mesh>
        </group>

        {/* Polaroids */}
        <instancedMesh
          ref={polaroidCardsRef}
          args={[undefined, undefined, POLAROID_LAYOUT.length]}
          frustumCulled={false}
        >
          <boxGeometry args={[0.17, 0.20, 0.007]} />
          <meshStandardMaterial color="#FAF7F1" roughness={0.82} metalness={0} />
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
                emissive="#ffffff"
                emissiveIntensity={0.06}
                roughness={0.68}
                metalness={0}
              />
            </mesh>
          );
        })}
      </group>

      {/* === WALL OBJECT 4: MINIMALIST WALL CLOCK === */}
      <group position={[0.78, 1.56, -1.33]}>
        {/* Rim */}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.165, 0.165, 0.026, 20]} />
          <meshStandardMaterial color="#272B31" roughness={0.72} metalness={0.18} />
        </mesh>
        {/* Face */}
        <mesh position={[0, 0, 0.014]}>
          <circleGeometry args={[0.145, 20]} />
          <meshStandardMaterial color="#F7F3EB" roughness={0.82} metalness={0} />
        </mesh>
        {/* Hour & minute hands */}
        <mesh position={[0.028, 0.032, 0.017]} rotation={[0, 0, -0.7]}>
          <boxGeometry args={[0.009, 0.075, 0.004]} />
          <meshStandardMaterial color="#181A1E" roughness={0.6} />
        </mesh>
        <mesh position={[-0.02, 0.042, 0.018]} rotation={[0, 0, 0.42]}>
          <boxGeometry args={[0.007, 0.105, 0.004]} />
          <meshStandardMaterial color="#181A1E" roughness={0.6} />
        </mesh>
      </group>

      {/* === WALL OBJECT 5: COAT ON A HOOK === */}
      <group position={[1.20, 1.48, -1.325]}>
        <mesh position={[0, 0.02, 0.015]}>
          <boxGeometry args={[0.028, 0.04, 0.03]} />
          <meshStandardMaterial color="#2B2F36" roughness={0.6} metalness={0.35} />
        </mesh>
        {/* Draped jacket body */}
        <RoundedBox
          args={[0.24, 0.56, 0.06]}
          radius={0.022}
          smoothness={1}
          position={[0, -0.28, 0.032]}
          rotation={[0.03, 0, -0.03]}
        >
          <meshStandardMaterial color="#343B46" roughness={0.88} metalness={0.02} />
        </RoundedBox>
      </group>

      {/* === PENDANT LAMP HANGING INTO FRAME + WARM POOL ON DESK === */}
      <group position={[1.04, 1.66, -0.04]}>
        {/* Thin suspension cord extending above frame */}
        <mesh position={[0, 0.88, 0]}>
          <cylinderGeometry args={[0.0045, 0.0045, 1.72, 6]} />
          <meshStandardMaterial color="#1D2024" roughness={0.75} metalness={0.2} />
        </mesh>
        {/* Matte charcoal shade cone */}
        <mesh position={[0, 0, 0]}>
          <cylinderGeometry args={[0.048, 0.165, 0.14, 16]} />
          <meshStandardMaterial color="#202328" roughness={0.68} metalness={0.22} />
        </mesh>
        {/* Warm recessed diffuser inside shade (no visible bulb outside shade) */}
        <mesh position={[0, -0.066, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.148, 16]} />
          <meshStandardMaterial
            color="#FFF0D6"
            emissive="#FFC982"
            emissiveIntensity={1.25}
            roughness={0.4}
          />
        </mesh>
        {/* Strong warm practical casting pool onto the desk */}
        <pointLight
          position={[0, -0.14, 0.02]}
          color="#ffcb88"
          intensity={5.4}
          distance={3.0}
          decay={2}
        />
      </group>

      {/* === DESK ASSEMBLY (angled toward camera) === */}
      <group position={[0.22, 0, -0.14]} rotation={[0, 0.14, 0]}>
        {/* Slab */}
        <RoundedBox
          args={[2.32, 0.06, 0.94]}
          radius={0.018}
          smoothness={2}
          position={[0, 0.74, 0]}
        >
          <meshStandardMaterial color="#EDE9E0" roughness={0.78} metalness={0.04} />
        </RoundedBox>

        {/* Soft warm practical pool wash directly under the pendant */}
        <mesh
          geometry={lightPoolGeo}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0.74, 0.771, 0.08]}
        >
          <meshBasicMaterial
            vertexColors
            transparent
            opacity={0.14}
            depthWrite={false}
          />
        </mesh>

        {/* Two drawer pedestals */}
        <RoundedBox
          args={[0.44, 0.71, 0.82]}
          radius={0.018}
          smoothness={1}
          position={[-0.82, 0.355, 0]}
        >
          <meshStandardMaterial color="#26292E" roughness={0.82} metalness={0.08} />
        </RoundedBox>
        <RoundedBox
          args={[0.44, 0.71, 0.82]}
          radius={0.018}
          smoothness={1}
          position={[0.82, 0.355, 0]}
        >
          <meshStandardMaterial color="#26292E" roughness={0.82} metalness={0.08} />
        </RoundedBox>

        <instancedMesh
          ref={drawerFrontsRef}
          args={[undefined, undefined, 6]}
          frustumCulled={false}
        >
          <boxGeometry args={[0.38, 0.17, 0.015]} />
          <meshStandardMaterial color="#30343B" roughness={0.8} metalness={0.08} />
        </instancedMesh>
        <instancedMesh
          ref={drawerPullsRef}
          args={[undefined, undefined, 6]}
          frustumCulled={false}
        >
          <boxGeometry args={[0.13, 0.012, 0.02]} />
          <meshStandardMaterial color="#737982" roughness={0.35} metalness={0.65} />
        </instancedMesh>

        {/* Desk mat */}
        <RoundedBox
          args={[0.96, 0.008, 0.42]}
          radius={0.003}
          smoothness={1}
          position={[0.10, 0.774, 0.16]}
        >
          <meshStandardMaterial color="#1E2125" roughness={0.88} metalness={0.02} />
        </RoundedBox>

        {/* Upright Monitor 1: agent.log + Sticky Notes cluster on bezel */}
        <group position={[-0.24, 0.77, -0.14]} rotation={[0, 0.16, 0]}>
          <RoundedBox args={[0.07, 0.24, 0.06]} radius={0.008} smoothness={1} position={[0, 0.12, -0.02]}>
            <meshStandardMaterial color="#2B2E34" roughness={0.78} metalness={0.14} />
          </RoundedBox>
          <RoundedBox args={[0.64, 0.39, 0.028]} radius={0.01} smoothness={1} position={[0, 0.39, 0]}>
            <meshStandardMaterial color="#1C1F24" roughness={0.75} metalness={0.12} />
          </RoundedBox>
          <mesh position={[0, 0.39, 0.016]}>
            <planeGeometry args={[0.59, 0.34]} />
            <meshStandardMaterial
              map={screenTextures[0]}
              emissiveMap={screenTextures[0]}
              emissive="#ffffff"
              emissiveIntensity={0.88}
              roughness={0.18}
              metalness={0.08}
            />
          </mesh>
          {/* Sticky notes cluster on bezel */}
          <instancedMesh
            ref={stickyNotesRef}
            args={[undefined, undefined, STICKY_NOTE_COUNT]}
            frustumCulled={false}
          >
            <planeGeometry args={[0.058, 0.058]} />
            <meshStandardMaterial map={stickyNoteTex} roughness={0.85} metalness={0} />
          </instancedMesh>
        </group>

        {/* Upright Monitor 2: org.graph (Salesforce) */}
        <group position={[0.44, 0.77, -0.11]} rotation={[0, -0.09, 0]}>
          <RoundedBox args={[0.07, 0.24, 0.06]} radius={0.008} smoothness={1} position={[0, 0.12, -0.02]}>
            <meshStandardMaterial color="#2B2E34" roughness={0.78} metalness={0.14} />
          </RoundedBox>
          <RoundedBox args={[0.64, 0.39, 0.028]} radius={0.01} smoothness={1} position={[0, 0.39, 0]}>
            <meshStandardMaterial color="#1C1F24" roughness={0.75} metalness={0.12} />
          </RoundedBox>
          <mesh position={[0, 0.39, 0.016]}>
            <planeGeometry args={[0.59, 0.34]} />
            <meshStandardMaterial
              map={screenTextures[1]}
              emissiveMap={screenTextures[1]}
              emissive="#ffffff"
              emissiveIntensity={0.88}
              roughness={0.18}
              metalness={0.08}
            />
          </mesh>
        </group>

        {/* Laptop: ~/portfolio terminal */}
        <group position={[0.88, 0.774, 0.08]} rotation={[0, -0.34, 0]}>
          <RoundedBox args={[0.37, 0.016, 0.25]} radius={0.005} smoothness={1} position={[0, 0.008, 0]}>
            <meshStandardMaterial color="#2C3036" roughness={0.72} metalness={0.18} />
          </RoundedBox>
          <group position={[0, 0.016, -0.12]} rotation={[-0.32, 0, 0]}>
            <RoundedBox args={[0.37, 0.23, 0.012]} radius={0.004} smoothness={1} position={[0, 0.115, 0]}>
              <meshStandardMaterial color="#23262B" roughness={0.74} metalness={0.16} />
            </RoundedBox>
            <mesh position={[0, 0.115, 0.007]}>
              <planeGeometry args={[0.34, 0.205]} />
              <meshStandardMaterial
                map={screenTextures[2]}
                emissiveMap={screenTextures[2]}
                emissive="#ffffff"
                emissiveIntensity={0.88}
                roughness={0.18}
                metalness={0.08}
              />
            </mesh>
          </group>
        </group>

        {/* Mechanical Keyboard + instanced keycaps */}
        <group position={[0.08, 0.785, 0.22]}>
          <RoundedBox args={[0.40, 0.022, 0.14]} radius={0.005} smoothness={1}>
            <meshStandardMaterial color="#22252B" roughness={0.78} metalness={0.12} />
          </RoundedBox>
          <instancedMesh
            ref={keycapsRef}
            args={[undefined, undefined, KEYCAP_COUNT]}
            frustumCulled={false}
          >
            <boxGeometry args={[0.022, 0.012, 0.019]} />
            <meshStandardMaterial roughness={0.76} metalness={0.04} />
          </instancedMesh>
        </group>

        {/* Mouse */}
        <RoundedBox
          args={[0.062, 0.028, 0.105]}
          radius={0.01}
          smoothness={1}
          position={[0.41, 0.788, 0.22]}
        >
          <meshStandardMaterial color="#272B30" roughness={0.74} metalness={0.1} />
        </RoundedBox>

        {/* Phone on desk */}
        <group position={[0.56, 0.778, 0.25]} rotation={[0, -0.22, 0]}>
          <RoundedBox args={[0.068, 0.009, 0.138]} radius={0.003} smoothness={1}>
            <meshStandardMaterial color="#1C1F24" roughness={0.5} metalness={0.25} />
          </RoundedBox>
          <mesh position={[0, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.058, 0.124]} />
            <meshStandardMaterial
              color="#141B24"
              emissive="#25364C"
              emissiveIntensity={0.45}
              roughness={0.2}
            />
          </mesh>
        </group>

        {/* Notebook */}
        <group position={[-0.36, 0.778, 0.26]} rotation={[0, 0.12, 0]}>
          <RoundedBox args={[0.16, 0.014, 0.21]} radius={0.003} smoothness={1}>
            <meshStandardMaterial color="#CBBBA3" roughness={0.85} metalness={0} />
          </RoundedBox>
          <mesh position={[-0.072, 0.001, 0]}>
            <boxGeometry args={[0.016, 0.015, 0.21]} />
            <meshStandardMaterial color="#2B2E33" roughness={0.8} />
          </mesh>
        </group>

        {/* Mug 1 (cream stoneware) */}
        <mesh position={[-0.45, 0.822, 0.12]}>
          <cylinderGeometry args={[0.040, 0.036, 0.098, 12]} />
          <meshStandardMaterial color="#F5F0E6" roughness={0.72} metalness={0.02} />
        </mesh>

        {/* Mug 2 (dark slate ceramic) */}
        <mesh position={[0.60, 0.818, 0.02]}>
          <cylinderGeometry args={[0.038, 0.035, 0.092, 12]} />
          <meshStandardMaterial color="#343942" roughness={0.7} metalness={0.04} />
        </mesh>

        {/* Pen cup with 3 pens */}
        <group position={[-0.58, 0.77, 0.02]}>
          <mesh position={[0, 0.046, 0]}>
            <cylinderGeometry args={[0.036, 0.032, 0.092, 12]} />
            <meshStandardMaterial color="#2C3037" roughness={0.76} metalness={0.14} />
          </mesh>
          <instancedMesh
            ref={pensRef}
            args={[undefined, undefined, PEN_COUNT]}
            frustumCulled={false}
          >
            <cylinderGeometry args={[0.004, 0.004, 0.12, 6]} />
            <meshStandardMaterial roughness={0.6} metalness={0.1} />
          </instancedMesh>
        </group>

        {/* Headphones on a stand */}
        <group position={[0.74, 0.77, -0.22]} rotation={[0, -0.3, 0]}>
          <mesh position={[0, 0.008, 0]}>
            <cylinderGeometry args={[0.055, 0.058, 0.016, 12]} />
            <meshStandardMaterial color="#25282E" roughness={0.7} metalness={0.2} />
          </mesh>
          <mesh position={[0, 0.125, 0]}>
            <boxGeometry args={[0.016, 0.23, 0.016]} />
            <meshStandardMaterial color="#3A3F47" roughness={0.55} metalness={0.4} />
          </mesh>
          {/* Headband */}
          <RoundedBox args={[0.14, 0.024, 0.035]} radius={0.006} smoothness={1} position={[0, 0.24, 0]}>
            <meshStandardMaterial color="#23262C" roughness={0.74} metalness={0.12} />
          </RoundedBox>
          {/* Two earcups */}
          <RoundedBox args={[0.034, 0.082, 0.068]} radius={0.012} smoothness={1} position={[-0.068, 0.16, 0]}>
            <meshStandardMaterial color="#1E2126" roughness={0.78} metalness={0.1} />
          </RoundedBox>
          <RoundedBox args={[0.034, 0.082, 0.068]} radius={0.012} smoothness={1} position={[0.068, 0.16, 0]}>
            <meshStandardMaterial color="#1E2126" roughness={0.78} metalness={0.1} />
          </RoundedBox>
        </group>

        {/* USB hub on back-right of desk */}
        <group position={[0.96, 0.78, -0.26]}>
          <RoundedBox args={[0.11, 0.02, 0.052]} radius={0.004} smoothness={1}>
            <meshStandardMaterial color="#2A2E35" roughness={0.68} metalness={0.22} />
          </RoundedBox>
          <mesh position={[-0.035, 0.011, 0]}>
            <boxGeometry args={[0.012, 0.003, 0.012]} />
            <meshBasicMaterial color="#2F5BFF" />
          </mesh>
        </group>

        {/* Desk lamp (matte charcoal arm, warm pointLight, no visible bulb) */}
        <group position={[-0.86, 0.77, -0.18]}>
          <mesh position={[0, 0.015, 0]}>
            <cylinderGeometry args={[0.085, 0.09, 0.03, 14]} />
            <meshStandardMaterial color="#26292E" roughness={0.76} metalness={0.16} />
          </mesh>
          <RoundedBox
            args={[0.024, 0.42, 0.024]}
            radius={0.005}
            smoothness={1}
            position={[0.05, 0.22, 0.02]}
            rotation={[0.12, 0, -0.22]}
          >
            <meshStandardMaterial color="#3A3E45" roughness={0.52} metalness={0.45} />
          </RoundedBox>
          <RoundedBox
            args={[0.17, 0.075, 0.10]}
            radius={0.018}
            smoothness={1}
            position={[0.15, 0.42, 0.06]}
            rotation={[0.2, 0, -0.36]}
          >
            <meshStandardMaterial color="#26292E" roughness={0.74} metalness={0.14} />
          </RoundedBox>
          <pointLight
            position={[0.17, 0.34, 0.10]}
            color="#ffd4a3"
            intensity={2.0}
            distance={3.2}
            decay={2}
          />
        </group>

        {/* Small desk succulent in matte stoneware pot */}
        <group position={[-0.66, 0.77, -0.26]}>
          <mesh position={[0, 0.052, 0]}>
            <cylinderGeometry args={[0.06, 0.048, 0.104, 12]} />
            <meshStandardMaterial color="#D6CEC0" roughness={0.82} metalness={0.02} />
          </mesh>
          <RoundedBox
            args={[0.10, 0.095, 0.10]}
            radius={0.032}
            smoothness={1}
            position={[0, 0.14, 0]}
          >
            <meshStandardMaterial color="#587259" roughness={0.86} metalness={0} />
          </RoundedBox>
        </group>

        {/* Monitor cable run */}
        <mesh geometry={cableGeo}>
          <meshStandardMaterial color="#181A1E" roughness={0.86} metalness={0.04} />
        </mesh>
      </group>

      {/* THE ONE COPPER CABLE: USB hub to server rack (#B87333) */}
      <mesh geometry={copperRackCableGeo}>
        <meshStandardMaterial color="#B87333" roughness={0.34} metalness={0.75} />
      </mesh>

      {/* === OFFICE CHAIR (copper-orange seat, positioned as if he just got up) === */}
      <group position={[-0.08, 0, 0.70]} rotation={[0, -0.46, 0]}>
        <mesh position={[0, 0.21, 0]}>
          <cylinderGeometry args={[0.032, 0.27, 0.42, 12]} />
          <meshStandardMaterial color="#22252A" roughness={0.78} metalness={0.16} />
        </mesh>
        <RoundedBox
          args={[0.48, 0.08, 0.46]}
          radius={0.022}
          smoothness={1}
          position={[0, 0.45, 0]}
        >
          <meshStandardMaterial color="#C66B35" roughness={0.74} metalness={0.12} />
        </RoundedBox>
        <RoundedBox
          args={[0.44, 0.46, 0.07]}
          radius={0.022}
          smoothness={1}
          position={[0, 0.73, 0.21]}
          rotation={[0.08, 0, 0]}
        >
          <meshStandardMaterial color="#C66B35" roughness={0.74} metalness={0.12} />
        </RoundedBox>
        <instancedMesh
          ref={armrestsRef}
          args={[undefined, undefined, 2]}
          frustumCulled={false}
        >
          <boxGeometry args={[0.055, 0.04, 0.26]} />
          <meshStandardMaterial color="#25282D" roughness={0.78} metalness={0.12} />
        </instancedMesh>
      </group>

      {/* === ROOM PROP: POTTED PLANT WITH 6 LEAF PLANES === */}
      <group position={[-1.02, 0, -0.84]}>
        <mesh position={[0, 0.15, 0]}>
          <cylinderGeometry args={[0.13, 0.10, 0.30, 12]} />
          <meshStandardMaterial color="#CFC6B7" roughness={0.85} metalness={0.02} />
        </mesh>
        <mesh position={[0, 0.29, 0]}>
          <cylinderGeometry args={[0.115, 0.115, 0.02, 12]} />
          <meshStandardMaterial color="#46372C" roughness={0.95} />
        </mesh>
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
            roughness={0.78}
            metalness={0}
          />
        </instancedMesh>
      </group>

      {/* === ROOM PROP: WASTEBASKET === */}
      <mesh position={[1.38, 0.17, -0.36]}>
        <cylinderGeometry args={[0.125, 0.10, 0.34, 14]} />
        <meshStandardMaterial color="#25282D" roughness={0.82} metalness={0.12} />
      </mesh>

      {/* === ROOM PROP: STRUCTURED MESSENGER BAG ON FLOOR === */}
      <group position={[0.90, 0, -0.34]} rotation={[0, 0.28, 0]}>
        <RoundedBox args={[0.32, 0.24, 0.12]} radius={0.02} smoothness={1} position={[0, 0.12, 0]}>
          <meshStandardMaterial color="#3A4048" roughness={0.88} metalness={0.02} />
        </RoundedBox>
        <RoundedBox args={[0.325, 0.10, 0.125]} radius={0.015} smoothness={1} position={[0, 0.19, 0.005]}>
          <meshStandardMaterial color="#2B3036" roughness={0.86} metalness={0.04} />
        </RoundedBox>
      </group>

      {/* === ROOM PROP: STACK OF SHIPPING BOXES BY THE RACK === */}
      <group position={[1.26, 0, -0.94]}>
        <instancedMesh
          ref={shippingBoxesRef}
          args={[undefined, undefined, SHIPPING_BOX_COUNT]}
          frustumCulled={false}
        >
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial roughness={0.9} metalness={0} />
        </instancedMesh>
      </group>

      {/* === SERVER RACK (inside right margin, bright LEDs in right third) === */}
      <group position={[1.80, 0, -0.96]} rotation={[0, -0.26, 0]}>
        <RoundedBox
          args={[0.68, 1.84, 0.68]}
          radius={0.022}
          smoothness={1}
          position={[0, 0.92, 0]}
        >
          <meshStandardMaterial color="#17191E" roughness={0.78} metalness={0.14} />
        </RoundedBox>

        {/* Server blades */}
        <instancedMesh
          ref={bladesRef}
          args={[undefined, undefined, RACK_BLADES]}
          frustumCulled={false}
        >
          <boxGeometry args={[0.56, 0.145, 0.032]} />
          <meshStandardMaterial color="#252A32" roughness={0.72} metalness={0.16} />
        </instancedMesh>

        {/* 42 bright self-luminous LEDs (2 green, rest amber/blue/white; never frustum-culled) */}
        <instancedMesh
          ref={ledsRef}
          args={[undefined, undefined, RACK_LEDS]}
          frustumCulled={false}
        >
          <boxGeometry args={[0.024, 0.016, 0.018]} />
          <meshBasicMaterial color="#ffffff" toneMapped={false} />
        </instancedMesh>

        {/* Brushed graphite top accent bar (no copper) */}
        <mesh position={[0, 1.78, 0.342]}>
          <boxGeometry args={[0.56, 0.022, 0.012]} />
          <meshStandardMaterial color="#5A616B" roughness={0.4} metalness={0.65} />
        </mesh>
      </group>

      {/* === LOW SHELF WITH PROPS (left side) === */}
      <group position={[-1.58, 0, -0.78]} rotation={[0, 0.16, 0]}>
        <RoundedBox
          args={[1.28, 0.042, 0.46]}
          radius={0.012}
          smoothness={1}
          position={[0, 0.82, 0]}
        >
          <meshStandardMaterial color="#EAE5DB" roughness={0.82} metalness={0.04} />
        </RoundedBox>
        <RoundedBox
          args={[1.24, 0.036, 0.42]}
          radius={0.01}
          smoothness={1}
          position={[0, 0.42, 0]}
        >
          <meshStandardMaterial color="#DCD6CA" roughness={0.84} metalness={0.04} />
        </RoundedBox>
        <instancedMesh
          ref={shelfLegsRef}
          args={[undefined, undefined, 4]}
          frustumCulled={false}
        >
          <boxGeometry args={[0.04, 0.82, 0.04]} />
          <meshStandardMaterial color="#272A30" roughness={0.82} metalness={0.1} />
        </instancedMesh>

        {/* Drone (top-left, gunmetal rotors) */}
        <RoundedBox
          args={[0.14, 0.045, 0.14]}
          radius={0.012}
          smoothness={1}
          position={[-0.34, 0.88, 0]}
        >
          <meshStandardMaterial color="#22252A" roughness={0.72} metalness={0.18} />
        </RoundedBox>
        <instancedMesh
          ref={rotorsRef}
          args={[undefined, undefined, ROTOR_COUNT]}
          frustumCulled={false}
        >
          <cylinderGeometry args={[0.062, 0.062, 0.012, 10]} />
          <meshStandardMaterial color="#6D737C" roughness={0.38} metalness={0.65} />
        </instancedMesh>

        {/* Small Trophy / Plaque (top-center, champagne gold & slate) */}
        <group position={[0.0, 0.84, -0.02]}>
          <mesh position={[0, 0.014, 0]}>
            <boxGeometry args={[0.09, 0.028, 0.065]} />
            <meshStandardMaterial color="#23262B" roughness={0.75} metalness={0.15} />
          </mesh>
          <mesh position={[0, 0.075, 0]}>
            <cylinderGeometry args={[0.032, 0.018, 0.095, 10]} />
            <meshStandardMaterial color="#C8B17A" roughness={0.32} metalness={0.78} />
          </mesh>
        </group>

        {/* Terrarium tray + soil + green sprouts (top-right) */}
        <RoundedBox
          args={[0.38, 0.06, 0.26]}
          radius={0.01}
          smoothness={1}
          position={[0.34, 0.87, 0]}
        >
          <meshStandardMaterial color="#2C3036" roughness={0.78} metalness={0.12} />
        </RoundedBox>
        <mesh position={[0.34, 0.895, 0]}>
          <boxGeometry args={[0.34, 0.025, 0.22]} />
          <meshStandardMaterial color="#4A3A2F" roughness={0.92} metalness={0} />
        </mesh>
        <instancedMesh
          ref={sproutsRef}
          args={[undefined, undefined, SPROUT_COUNT]}
          frustumCulled={false}
        >
          <boxGeometry args={[0.032, 0.06, 0.032]} />
          <meshStandardMaterial roughness={0.8} metalness={0.05} />
        </instancedMesh>

        {/* Stack of 4 books (lower shelf left) */}
        <instancedMesh
          ref={booksRef}
          args={[undefined, undefined, BOOK_COUNT]}
          frustumCulled={false}
        >
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial roughness={0.82} metalness={0.04} />
        </instancedMesh>

        {/* Stack of 3 hardware boards (lower shelf right) */}
        <instancedMesh
          ref={boardsRef}
          args={[undefined, undefined, BOARD_STACK_COUNT]}
          frustumCulled={false}
        >
          <boxGeometry args={[0.32, 0.016, 0.22]} />
          <meshStandardMaterial roughness={0.7} metalness={0.18} />
        </instancedMesh>
      </group>
    </group>
  );
}
