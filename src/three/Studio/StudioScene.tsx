'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { ContactShadows, RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { worldContent } from '@/lib/worldContent';
import {
  createFloorTexture,
  createPolaroidTexture,
  createScreenTexture,
} from './studioTextures';

const KEYCAP_ROWS = 5;
const KEYCAP_COLS = 13;
const KEYCAP_COUNT = KEYCAP_ROWS * KEYCAP_COLS;

const RACK_BLADES = 8;
const RACK_LEDS = 42;

const BOOK_COUNT = 4;
const ROTOR_COUNT = 4;
const SPROUT_COUNT = 6;
const CHIP_COUNT = 6;

const POLAROID_LAYOUT = [
  { x: 0.44, y: 0.21, z: 0.02, rotZ: -0.06, kind: 'portrait' as const },
  { x: 0.56, y: -0.14, z: 0.02, rotZ: 0.05, kind: 'ndvi' as const },
  { x: -0.54, y: 0.16, z: 0.02, rotZ: 0.07, kind: 'circuit' as const },
  { x: -0.50, y: -0.19, z: 0.02, rotZ: -0.05, kind: 'rack' as const },
];

/**
 * Procedural isometric-ish 3D studio diorama built with RoundedBox and instanced details.
 * Zero external models, zero CDN requests, zero @react-three/drei Text.
 */
export function StudioScene({ isHighTier }: { isHighTier: boolean }) {
  const keycapsRef = useRef<THREE.InstancedMesh>(null);
  const drawerFrontsRef = useRef<THREE.InstancedMesh>(null);
  const drawerPullsRef = useRef<THREE.InstancedMesh>(null);
  const bladesRef = useRef<THREE.InstancedMesh>(null);
  const ledsRef = useRef<THREE.InstancedMesh>(null);
  const booksRef = useRef<THREE.InstancedMesh>(null);
  const rotorsRef = useRef<THREE.InstancedMesh>(null);
  const sproutsRef = useRef<THREE.InstancedMesh>(null);
  const chipsRef = useRef<THREE.InstancedMesh>(null);
  const shelfLegsRef = useRef<THREE.InstancedMesh>(null);
  const armrestsRef = useRef<THREE.InstancedMesh>(null);
  const polaroidCardsRef = useRef<THREE.InstancedMesh>(null);

  // Generated textures (created once per mount and disposed on unmount)
  const floorTex = useMemo(() => createFloorTexture(), []);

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

  // Subtle cable path behind the monitors
  const cableGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.22, 1.02, -0.22),
      new THREE.Vector3(-0.18, 0.80, -0.34),
      new THREE.Vector3(0.15, 0.78, -0.38),
      new THREE.Vector3(0.42, 0.80, -0.28),
      new THREE.Vector3(0.45, 1.02, -0.18),
    ]);
    return new THREE.TubeGeometry(curve, 18, 0.009, 6, false);
  }, []);

  useEffect(() => {
    return () => {
      floorTex.dispose();
      screenTextures.forEach((t) => t.dispose());
      polaroidTextures.ndvi.dispose();
      polaroidTextures.circuit.dispose();
      polaroidTextures.rack.dispose();
      portraitTex.dispose();
      portraitCropTex.dispose();
      cableGeo.dispose();
    };
  }, [floorTex, screenTextures, polaroidTextures, portraitTex, portraitCropTex, cableGeo]);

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
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        mesh.setMatrixAt(idx, dummy.matrix);

        if (r === 0 && c === 0) {
          color.set('#B87333'); // Copper Esc
        } else if (r === 2 && c === KEYCAP_COLS - 1) {
          color.set('#3DDC84'); // Green Enter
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

  // Populate desk drawer fronts & pulls
  useEffect(() => {
    const fronts = drawerFrontsRef.current;
    const pulls = drawerPullsRef.current;
    if (!fronts || !pulls) return;
    const dummy = new THREE.Object3D();
    let idx = 0;
    for (const px of [-0.86, 0.86]) {
      for (let row = 0; row < 3; row++) {
        const y = 0.16 + row * 0.21;
        dummy.position.set(px, y, 0.425);
        dummy.updateMatrix();
        fronts.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(px, y + 0.03, 0.44);
        dummy.updateMatrix();
        pulls.setMatrixAt(idx, dummy.matrix);
        idx++;
      }
    }
    fronts.instanceMatrix.needsUpdate = true;
    pulls.instanceMatrix.needsUpdate = true;
  }, [isHighTier]);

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

  // Populate server blades & initial LED transforms
  const ledMeta = useMemo(() => {
    const list: Array<{ phase: number; speed: number; baseHex: string }> = [];
    for (let i = 0; i < RACK_LEDS; i++) {
      const isBlue = i === 5 || i === 29;
      const isAmber = !isBlue && i % 4 === 1;
      list.push({
        phase: (i * 1.37) % (Math.PI * 2),
        speed: 0.7 + ((i * 19) % 11) * 0.14,
        baseHex: isBlue ? '#2F5BFF' : isAmber ? '#E0A46A' : '#3DDC84',
      });
    }
    return list;
  }, []);

  useEffect(() => {
    const blades = bladesRef.current;
    if (blades) {
      const dummy = new THREE.Object3D();
      for (let i = 0; i < RACK_BLADES; i++) {
        const y = 0.24 + i * 0.22;
        dummy.position.set(0, y, 0.365);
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
        const y = 0.36 + row * 0.22;
        for (let col = 0; col < 6; col++) {
          const x = -0.23 + col * 0.072;
          dummy.position.set(x, y, 0.388);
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

  // Populate shelf props (books, drone rotors, terrarium sprouts, PCB chips)
  useEffect(() => {
    const books = booksRef.current;
    if (books) {
      const dummy = new THREE.Object3D();
      const color = new THREE.Color();
      const bookSpecs = [
        { y: 0.455, sx: 0.26, sy: 0.042, sz: 0.19, rotY: 0.04, hex: '#2B2E33' },
        { y: 0.498, sx: 0.24, sy: 0.040, sz: 0.18, rotY: -0.06, hex: '#B87333' },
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
        dummy.position.set(-0.32 + ox, 0.90, 0.0 + oz);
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
        [0.46, 0.94, 0.0, '#B87333'], // Moisture sensor probe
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

    const chips = chipsRef.current;
    if (chips) {
      const dummy = new THREE.Object3D();
      for (let i = 0; i < CHIP_COUNT; i++) {
        const cx = 0.16 + (i % 3) * 0.095;
        const cz = -0.05 + Math.floor(i / 3) * 0.1;
        dummy.position.set(cx, 0.462, cz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        chips.setMatrixAt(i, dummy.matrix);
      }
      chips.instanceMatrix.needsUpdate = true;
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

  // Populate polaroid card backing frames
  useEffect(() => {
    const mesh = polaroidCardsRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    const count = isHighTier ? POLAROID_LAYOUT.length : 1;
    for (let i = 0; i < count; i++) {
      const p = POLAROID_LAYOUT[i];
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(0, 0, p.rotZ);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.count = count;
    mesh.instanceMatrix.needsUpdate = true;
  }, [isHighTier]);

  // Animate slow random blink on the ~42 rack LEDs
  const tempLedColor = useMemo(() => new THREE.Color(), []);
  const offColor = useMemo(() => new THREE.Color('#19201D'), []);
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
      const bright = wave > -0.15 ? 1.0 : 0.18;
      tempLedColor.set(meta.baseHex).lerp(offColor, 1 - bright);
      leds.setColorAt(i, tempLedColor);
    }
    if (leds.instanceColor) leds.instanceColor.needsUpdate = true;
  });

  return (
    <group>
      {/* Floating radial-faded floor with subtle grid */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0.3, 0, -0.2]}
      >
        <planeGeometry args={[15, 15]} />
        <meshStandardMaterial
          map={floorTex}
          transparent
          depthWrite={false}
          roughness={0.92}
          metalness={0}
        />
      </mesh>

      <ContactShadows
        position={[0.3, 0.002, -0.2]}
        opacity={0.34}
        scale={10.5}
        blur={2.4}
        far={2.6}
        resolution={isHighTier ? 512 : 256}
        frames={1}
        color="#332B22"
      />

      {/* Low back wall */}
      <RoundedBox
        args={[6.2, 2.36, 0.14]}
        radius={0.03}
        smoothness={2}
        position={[0.35, 1.18, -1.36]}
      >
        <meshStandardMaterial color="#E6E1D7" roughness={0.88} metalness={0} />
      </RoundedBox>
      {isHighTier && (
        <mesh position={[0.35, 0.04, -1.29]}>
          <boxGeometry args={[6.16, 0.08, 0.03]} />
          <meshStandardMaterial color="#272A2F" roughness={0.82} metalness={0.08} />
        </mesh>
      )}

      {/* === WALL-MOUNTED PHOTO BOARD === */}
      <group position={[-0.12, 1.84, -1.27]}>
        <RoundedBox args={[1.56, 0.90, 0.025]} radius={0.012} smoothness={2}>
          <meshStandardMaterial color="#DCD5C7" roughness={0.9} metalness={0} />
        </RoundedBox>

        {/* Main portrait: copper frame + off-white mat + 1:1 photo */}
        <group position={[-0.02, 0.0, 0.02]}>
          <RoundedBox args={[0.58, 0.58, 0.02]} radius={0.006} smoothness={2}>
            <meshStandardMaterial color="#B87333" roughness={0.28} metalness={0.8} />
          </RoundedBox>
          {isHighTier && (
            <mesh position={[0, 0, 0.011]}>
              <planeGeometry args={[0.52, 0.52]} />
              <meshStandardMaterial color="#F7F4ED" roughness={0.85} metalness={0} />
            </mesh>
          )}
          <mesh position={[0, 0, 0.013]}>
            <planeGeometry args={[0.46, 0.46]} />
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

        {/* Polaroid frames (instanced cards + photo surfaces) */}
        <instancedMesh
          ref={polaroidCardsRef}
          args={[undefined, undefined, POLAROID_LAYOUT.length]}
        >
          <boxGeometry args={[0.21, 0.25, 0.008]} />
          <meshStandardMaterial color="#FAF7F1" roughness={0.82} metalness={0} />
        </instancedMesh>

        {POLAROID_LAYOUT.slice(0, isHighTier ? 4 : 1).map((p) => {
          const map =
            p.kind === 'portrait'
              ? portraitCropTex
              : polaroidTextures[p.kind];
          return (
            <mesh
              key={p.kind}
              position={[p.x, p.y + 0.015, p.z + 0.006]}
              rotation={[0, 0, p.rotZ]}
            >
              <planeGeometry args={[0.17, 0.17]} />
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

      {/* === DESK ASSEMBLY (angled toward camera) === */}
      <group position={[0.4, 0, -0.12]} rotation={[0, 0.14, 0]}>
        {/* Slab */}
        <RoundedBox
          args={[2.42, 0.06, 0.96]}
          radius={0.018}
          smoothness={2}
          position={[0, 0.74, 0]}
        >
          <meshStandardMaterial color="#EDE9E0" roughness={0.78} metalness={0.04} />
        </RoundedBox>

        {/* Two drawer pedestals */}
        <RoundedBox
          args={[0.46, 0.71, 0.84]}
          radius={0.018}
          smoothness={2}
          position={[-0.86, 0.355, 0]}
        >
          <meshStandardMaterial color="#26292E" roughness={0.82} metalness={0.08} />
        </RoundedBox>
        <RoundedBox
          args={[0.46, 0.71, 0.84]}
          radius={0.018}
          smoothness={2}
          position={[0.86, 0.355, 0]}
        >
          <meshStandardMaterial color="#26292E" roughness={0.82} metalness={0.08} />
        </RoundedBox>

        {isHighTier && (
          <>
            <instancedMesh ref={drawerFrontsRef} args={[undefined, undefined, 6]}>
              <boxGeometry args={[0.40, 0.17, 0.015]} />
              <meshStandardMaterial color="#30343B" roughness={0.8} metalness={0.08} />
            </instancedMesh>
            <instancedMesh ref={drawerPullsRef} args={[undefined, undefined, 6]}>
              <boxGeometry args={[0.14, 0.012, 0.02]} />
              <meshStandardMaterial color="#B87333" roughness={0.28} metalness={0.8} />
            </instancedMesh>
          </>
        )}

        {/* Desk mat */}
        <RoundedBox
          args={[0.98, 0.008, 0.42]}
          radius={0.003}
          smoothness={2}
          position={[0.14, 0.774, 0.16]}
        >
          <meshStandardMaterial color="#1E2125" roughness={0.88} metalness={0.02} />
        </RoundedBox>

        {/* Upright Monitor 1: agent.log */}
        <group position={[-0.22, 0.77, -0.14]} rotation={[0, 0.16, 0]}>
          <RoundedBox args={[0.07, 0.24, 0.06]} radius={0.008} smoothness={2} position={[0, 0.12, -0.02]}>
            <meshStandardMaterial color="#2B2E34" roughness={0.78} metalness={0.14} />
          </RoundedBox>
          <RoundedBox args={[0.64, 0.39, 0.028]} radius={0.01} smoothness={2} position={[0, 0.39, 0]}>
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
        </group>

        {/* Upright Monitor 2: org.graph (Salesforce) */}
        <group position={[0.46, 0.77, -0.11]} rotation={[0, -0.09, 0]}>
          <RoundedBox args={[0.07, 0.24, 0.06]} radius={0.008} smoothness={2} position={[0, 0.12, -0.02]}>
            <meshStandardMaterial color="#2B2E34" roughness={0.78} metalness={0.14} />
          </RoundedBox>
          <RoundedBox args={[0.64, 0.39, 0.028]} radius={0.01} smoothness={2} position={[0, 0.39, 0]}>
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
        <group position={[0.92, 0.774, 0.08]} rotation={[0, -0.34, 0]}>
          <RoundedBox args={[0.37, 0.016, 0.25]} radius={0.005} smoothness={2} position={[0, 0.008, 0]}>
            <meshStandardMaterial color="#2C3036" roughness={0.72} metalness={0.18} />
          </RoundedBox>
          <group position={[0, 0.016, -0.12]} rotation={[-0.32, 0, 0]}>
            <RoundedBox args={[0.37, 0.23, 0.012]} radius={0.004} smoothness={2} position={[0, 0.115, 0]}>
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
        <group position={[0.12, 0.785, 0.22]}>
          <RoundedBox args={[0.40, 0.022, 0.14]} radius={0.005} smoothness={2}>
            <meshStandardMaterial color="#22252B" roughness={0.78} metalness={0.12} />
          </RoundedBox>
          <instancedMesh ref={keycapsRef} args={[undefined, undefined, KEYCAP_COUNT]}>
            <boxGeometry args={[0.022, 0.012, 0.019]} />
            <meshStandardMaterial roughness={0.76} metalness={0.04} />
          </instancedMesh>
        </group>

        {/* Mouse */}
        <RoundedBox
          args={[0.062, 0.028, 0.105]}
          radius={0.012}
          smoothness={2}
          position={[0.46, 0.788, 0.22]}
        >
          <meshStandardMaterial color="#272B30" roughness={0.74} metalness={0.1} />
        </RoundedBox>

        {/* Mug */}
        <mesh position={[-0.44, 0.825, 0.22]}>
          <cylinderGeometry args={[0.042, 0.038, 0.105, 16]} />
          <meshStandardMaterial color="#F5F0E6" roughness={0.72} metalness={0.02} />
        </mesh>

        {/* Desk lamp with practical warm pointLight (no visible bulb geometry) */}
        <group position={[-0.90, 0.77, -0.18]}>
          <mesh position={[0, 0.015, 0]}>
            <cylinderGeometry args={[0.09, 0.095, 0.03, 18]} />
            <meshStandardMaterial color="#26292E" roughness={0.76} metalness={0.16} />
          </mesh>
          <RoundedBox
            args={[0.026, 0.44, 0.026]}
            radius={0.006}
            smoothness={2}
            position={[0.05, 0.23, 0.02]}
            rotation={[0.12, 0, -0.22]}
          >
            <meshStandardMaterial color="#B87333" roughness={0.32} metalness={0.8} />
          </RoundedBox>
          <RoundedBox
            args={[0.18, 0.08, 0.11]}
            radius={0.02}
            smoothness={2}
            position={[0.16, 0.44, 0.06]}
            rotation={[0.2, 0, -0.36]}
          >
            <meshStandardMaterial color="#26292E" roughness={0.74} metalness={0.14} />
          </RoundedBox>
          <pointLight
            position={[0.18, 0.36, 0.10]}
            color="#ffd4a3"
            intensity={2.4}
            distance={3.6}
            decay={2}
          />
        </group>

        {/* Small desk plant */}
        <group position={[-0.68, 0.77, -0.28]}>
          <mesh position={[0, 0.055, 0]}>
            <cylinderGeometry args={[0.065, 0.05, 0.11, 14]} />
            <meshStandardMaterial color="#B87333" roughness={0.58} metalness={0.45} />
          </mesh>
          <RoundedBox
            args={[0.12, 0.11, 0.12]}
            radius={0.04}
            smoothness={2}
            position={[0, 0.15, 0]}
          >
            <meshStandardMaterial color="#2F8A59" roughness={0.84} metalness={0} />
          </RoundedBox>
        </group>

        {/* Cable run */}
        {isHighTier && (
          <mesh geometry={cableGeo}>
            <meshStandardMaterial color="#181A1E" roughness={0.86} metalness={0.04} />
          </mesh>
        )}
      </group>

      {/* === OFFICE CHAIR (copper-orange seat, positioned as if he just got up) === */}
      <group position={[-0.08, 0, 0.74]} rotation={[0, -0.46, 0]}>
        {/* Central base + stem */}
        <mesh position={[0, 0.21, 0]}>
          <cylinderGeometry args={[0.032, 0.28, 0.42, 12]} />
          <meshStandardMaterial color="#22252A" roughness={0.78} metalness={0.16} />
        </mesh>
        {/* Copper-orange seat cushion */}
        <RoundedBox
          args={[0.50, 0.08, 0.48]}
          radius={0.025}
          smoothness={2}
          position={[0, 0.45, 0]}
        >
          <meshStandardMaterial color="#C66B35" roughness={0.74} metalness={0.12} />
        </RoundedBox>
        {/* Backrest */}
        <RoundedBox
          args={[0.46, 0.48, 0.07]}
          radius={0.025}
          smoothness={2}
          position={[0, 0.74, 0.22]}
          rotation={[0.08, 0, 0]}
        >
          <meshStandardMaterial color="#C66B35" roughness={0.74} metalness={0.12} />
        </RoundedBox>
        {/* Instanced armrests */}
        <instancedMesh ref={armrestsRef} args={[undefined, undefined, 2]}>
          <boxGeometry args={[0.055, 0.04, 0.28]} />
          <meshStandardMaterial color="#25282D" roughness={0.78} metalness={0.12} />
        </instancedMesh>
      </group>

      {/* === SERVER RACK (right edge) === */}
      <group position={[2.86, 0, -0.76]} rotation={[0, -0.28, 0]}>
        <RoundedBox
          args={[0.76, 2.04, 0.76]}
          radius={0.024}
          smoothness={2}
          position={[0, 1.02, 0]}
        >
          <meshStandardMaterial color="#16181C" roughness={0.78} metalness={0.15} />
        </RoundedBox>

        {/* Server blades & vent slots */}
        <instancedMesh ref={bladesRef} args={[undefined, undefined, RACK_BLADES]}>
          <boxGeometry args={[0.64, 0.16, 0.035]} />
          <meshStandardMaterial color="#242830" roughness={0.74} metalness={0.16} />
        </instancedMesh>

        {/* ~42 blinking LEDs */}
        <instancedMesh ref={ledsRef} args={[undefined, undefined, RACK_LEDS]}>
          <boxGeometry args={[0.022, 0.016, 0.016]} />
          <meshStandardMaterial
            color="#ffffff"
            emissive="#3DDC84"
            emissiveIntensity={0.45}
            roughness={0.35}
            metalness={0.1}
          />
        </instancedMesh>

        {isHighTier && (
          <mesh position={[0, 1.98, 0.382]}>
            <boxGeometry args={[0.64, 0.025, 0.012]} />
            <meshStandardMaterial color="#B87333" roughness={0.28} metalness={0.8} />
          </mesh>
        )}
      </group>

      {/* === LOW SHELF WITH 4-5 PROPS (left side) === */}
      <group position={[-1.78, 0, -0.68]} rotation={[0, 0.16, 0]}>
        {/* Open two-tier shelf: top deck, middle deck, 4 instanced legs */}
        <RoundedBox
          args={[1.28, 0.042, 0.46]}
          radius={0.012}
          smoothness={2}
          position={[0, 0.82, 0]}
        >
          <meshStandardMaterial color="#EAE5DB" roughness={0.82} metalness={0.04} />
        </RoundedBox>
        <RoundedBox
          args={[1.24, 0.036, 0.42]}
          radius={0.01}
          smoothness={2}
          position={[0, 0.42, 0]}
        >
          <meshStandardMaterial color="#DCD6CA" roughness={0.84} metalness={0.04} />
        </RoundedBox>
        <instancedMesh ref={shelfLegsRef} args={[undefined, undefined, 4]}>
          <boxGeometry args={[0.04, 0.82, 0.04]} />
          <meshStandardMaterial color="#272A30" roughness={0.82} metalness={0.1} />
        </instancedMesh>

        {/* Prop 1: Drone (top-left) */}
        <RoundedBox
          args={[0.14, 0.045, 0.14]}
          radius={0.012}
          smoothness={2}
          position={[-0.32, 0.88, 0]}
        >
          <meshStandardMaterial color="#22252A" roughness={0.72} metalness={0.18} />
        </RoundedBox>
        <instancedMesh ref={rotorsRef} args={[undefined, undefined, ROTOR_COUNT]}>
          <cylinderGeometry args={[0.065, 0.065, 0.012, 12]} />
          <meshStandardMaterial color="#B87333" roughness={0.32} metalness={0.8} />
        </instancedMesh>

        {/* Prop 2: Terrarium tray + soil + sprouts + sensor (top-right) */}
        <RoundedBox
          args={[0.38, 0.06, 0.26]}
          radius={0.01}
          smoothness={2}
          position={[0.34, 0.87, 0]}
        >
          <meshStandardMaterial color="#2C3036" roughness={0.78} metalness={0.12} />
        </RoundedBox>
        <mesh position={[0.34, 0.895, 0]}>
          <boxGeometry args={[0.34, 0.025, 0.22]} />
          <meshStandardMaterial color="#4A3A2F" roughness={0.92} metalness={0} />
        </mesh>
        <instancedMesh ref={sproutsRef} args={[undefined, undefined, SPROUT_COUNT]}>
          <boxGeometry args={[0.032, 0.06, 0.032]} />
          <meshStandardMaterial roughness={0.8} metalness={0.05} />
        </instancedMesh>

        {/* Prop 3: Stack of books (lower shelf left) */}
        <instancedMesh ref={booksRef} args={[undefined, undefined, BOOK_COUNT]}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial roughness={0.82} metalness={0.04} />
        </instancedMesh>

        {/* Prop 4: Hardware PCB board + chips (lower shelf right) */}
        <RoundedBox
          args={[0.34, 0.018, 0.24]}
          radius={0.004}
          smoothness={2}
          position={[0.26, 0.448, 0]}
        >
          <meshStandardMaterial color="#164E3F" roughness={0.72} metalness={0.12} />
        </RoundedBox>
        {isHighTier && (
          <instancedMesh ref={chipsRef} args={[undefined, undefined, CHIP_COUNT]}>
            <boxGeometry args={[0.042, 0.016, 0.042]} />
            <meshStandardMaterial color="#B87333" roughness={0.3} metalness={0.8} />
          </instancedMesh>
        )}
      </group>
    </group>
  );
}
