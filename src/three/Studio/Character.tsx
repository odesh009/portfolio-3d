'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { useScene } from '@/context/SceneContext';
import {
  ColoredGeometryPart,
  createRoundedRectFrameGeometry,
  mergeColoredParts,
} from './geometryHelpers';

const SKIN = '#B67B52';
const SKIN_SHADOW = '#A26943';
const HAIR = '#17181C';
const BEARD = '#191A1E';
const SHIRT = '#6B1D2C';
const SHIRT_DARK = '#551522';
const BUTTON = '#EAE3D6';
const TROUSERS = '#20242C';
const SNEAKER_UPPER = '#272C35';
const SNEAKER_SOLE = '#ECE7DC';
const GLASSES = '#6E3E22';
const SCLERA = '#F7F4ED';
const IRIS = '#191412';
const HIGHLIGHT = '#FFFFFF';
const MOUTH = '#6A382C';

const CHAIR_POS: [number, number, number] = [-0.08, 0, 0.70];
const CHAR_YAW = -0.52; // Seated in chair (-0.46) angled toward keyboard center

const FINGER_COUNT = 8; // 4 finger nubs on each hand
const EYELID_COUNT = 2;

const BASE_TORSO_LEAN = 0.17; // ~9.7 degrees forward lean toward desk
const BASE_HEAD_YAW = -0.18; // Looking naturally toward monitors / front-right
const MAX_POINTER_YAW = THREE.MathUtils.degToRad(10);
const MAX_POINTER_PITCH = THREE.MathUtils.degToRad(5);

// Pre-allocated animation scratch objects (zero per-frame heap allocation)
const _dummy = new THREE.Object3D();

// Keyframe targets in character-local space (seated at [-0.08, 0, 0.70], yaw -0.52):
// Pelvis perched slightly forward on seat (z = -0.13) so elbows bend naturally & forearms clear desk slab
const L_SHOULDER: [number, number, number] = [-0.152, 0.870, -0.190];
const R_SHOULDER: [number, number, number] = [0.152, 0.870, -0.190];
const L_ELBOW: [number, number, number] = [-0.215, 0.745, -0.370];
const R_ELBOW: [number, number, number] = [0.215, 0.745, -0.415];
const L_HAND: [number, number, number] = [-0.050, 0.822, -0.665];
const R_HAND: [number, number, number] = [0.130, 0.822, -0.770];

const FINGER_REST_POSITIONS: ReadonlyArray<{
  x: number;
  y: number;
  z: number;
  phase: number;
}> = [
  // Left hand 4 finger nubs over left keys
  { x: -0.077, y: 0.816, z: -0.702, phase: 0.0 },
  { x: -0.059, y: 0.817, z: -0.707, phase: 1.4 },
  { x: -0.041, y: 0.817, z: -0.706, phase: 2.8 },
  { x: -0.023, y: 0.816, z: -0.700, phase: 4.1 },
  // Right hand 4 finger nubs over right keys
  { x: 0.103, y: 0.816, z: -0.801, phase: 0.7 },
  { x: 0.121, y: 0.817, z: -0.807, phase: 2.1 },
  { x: 0.139, y: 0.817, z: -0.806, phase: 3.5 },
  { x: 0.157, y: 0.816, z: -0.800, phase: 5.0 },
];

/**
 * Builds a limb segment geometry (capsule) connecting two 3D points without joint gaps.
 */
function buildLimbPart(
  start: [number, number, number],
  end: [number, number, number],
  radius: number,
  color: string,
  segments = 8
): ColoredGeometryPart {
  const a = new THREE.Vector3(...start);
  const b = new THREE.Vector3(...end);
  const mid = a.clone().add(b).multiplyScalar(0.5);
  const dir = b.clone().sub(a);
  const len = Math.max(0.01, dir.length() - radius * 0.25);
  const quat = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    dir.normalize()
  );
  const euler = new THREE.Euler().setFromQuaternion(quat);

  return {
    geometry: new THREE.CapsuleGeometry(radius, len, 4, segments),
    color,
    position: [mid.x, mid.y, mid.z],
    rotation: [euler.x, euler.y, euler.z],
  };
}

/**
 * Stylised procedural cartoon character of Om seated at the studio desk.
 * Built strictly from primitives + merged vertex-colored geometry (~7 draw calls total).
 */
export function Character({ isHighTier }: { isHighTier: boolean }) {
  const { metricsRef } = useScene();

  const torsoGroupRef = useRef<THREE.Group>(null);
  const headGroupRef = useRef<THREE.Group>(null);
  const fingersRef = useRef<THREE.InstancedMesh>(null);
  const eyelidsRef = useRef<THREE.InstancedMesh>(null);

  // Pointer NDC stored in a ref without React state updates
  const pointerRef = useRef({ x: 0, y: 0 });
  const blinkStateRef = useRef({
    nextAt: 4.5,
    closingSince: -1,
  });

  useEffect(() => {
    if (!isHighTier || typeof window === 'undefined') return;
    const onPointerMove = (e: PointerEvent) => {
      const w = Math.max(window.innerWidth, 1);
      const h = Math.max(window.innerHeight, 1);
      pointerRef.current.x = (e.clientX / w) * 2 - 1;
      pointerRef.current.y = -((e.clientY / h) * 2 - 1);
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
    };
  }, [isHighTier]);

  // 1. Lower body: pelvis, thighs, shins, sneakers (1 draw call, grounded on chair & floor)
  const lowerBodyGeo = useMemo(() => {
    const parts: ColoredGeometryPart[] = [
      // Seated pelvis / trousers seat
      {
        geometry: new RoundedBoxGeometry(0.27, 0.11, 0.21, 2, 0.045),
        color: TROUSERS,
        position: [0, 0.545, -0.135],
      },
      // Left & right thighs resting on seat cushion (y_seat_top = 0.49)
      buildLimbPart([-0.088, 0.556, -0.14], [-0.112, 0.556, -0.40], 0.064, TROUSERS, 10),
      buildLimbPart([0.088, 0.556, -0.14], [0.112, 0.556, -0.40], 0.064, TROUSERS, 10),
      // Left & right shins dropping to ankles
      buildLimbPart([-0.112, 0.550, -0.39], [-0.112, 0.082, -0.41], 0.050, TROUSERS, 10),
      buildLimbPart([0.112, 0.550, -0.39], [0.112, 0.082, -0.41], 0.050, TROUSERS, 10),
      // Left & right sneaker soles (bottom flush with floor y = 0)
      {
        geometry: new RoundedBoxGeometry(0.092, 0.030, 0.185, 2, 0.010),
        color: SNEAKER_SOLE,
        position: [-0.112, 0.015, -0.455],
      },
      {
        geometry: new RoundedBoxGeometry(0.092, 0.030, 0.185, 2, 0.010),
        color: SNEAKER_SOLE,
        position: [0.112, 0.015, -0.455],
      },
      // Left & right sneaker uppers
      {
        geometry: new RoundedBoxGeometry(0.086, 0.054, 0.162, 2, 0.018),
        color: SNEAKER_UPPER,
        position: [-0.112, 0.048, -0.448],
      },
      {
        geometry: new RoundedBoxGeometry(0.086, 0.054, 0.162, 2, 0.018),
        color: SNEAKER_UPPER,
        position: [0.112, 0.048, -0.448],
      },
    ];
    return mergeColoredParts(parts);
  }, []);

  // 2. Torso: maroon shirt, collar, placket, buttons, neck, shoulder sleeves (1 draw call)
  // Coordinates relative to torso pivot at hip [0, 0.57, -0.09]
  const torsoGeo = useMemo(() => {
    const parts: ColoredGeometryPart[] = [
      // Main maroon torso
      {
        geometry: new RoundedBoxGeometry(0.285, 0.345, 0.185, 2, 0.068),
        color: SHIRT,
        position: [0, 0.175, 0],
      },
      // Shirt front button placket
      {
        geometry: new RoundedBoxGeometry(0.032, 0.27, 0.014, 1, 0.005),
        color: SHIRT_DARK,
        position: [0, 0.17, -0.091],
      },
      // Two small cream buttons
      {
        geometry: new THREE.CylinderGeometry(0.007, 0.007, 0.008, 8),
        color: BUTTON,
        position: [0, 0.24, -0.098],
        rotation: [Math.PI / 2, 0, 0],
      },
      {
        geometry: new THREE.CylinderGeometry(0.007, 0.007, 0.008, 8),
        color: BUTTON,
        position: [0, 0.145, -0.098],
        rotation: [Math.PI / 2, 0, 0],
      },
      // Shirt collar band + left/right folded collar points
      {
        geometry: new THREE.CylinderGeometry(0.062, 0.072, 0.042, 12),
        color: SHIRT_DARK,
        position: [0, 0.345, -0.004],
      },
      {
        geometry: new RoundedBoxGeometry(0.052, 0.034, 0.022, 1, 0.007),
        color: SHIRT,
        position: [-0.042, 0.336, -0.062],
        rotation: [0.3, 0.25, -0.35],
      },
      {
        geometry: new RoundedBoxGeometry(0.052, 0.034, 0.022, 1, 0.007),
        color: SHIRT,
        position: [0.042, 0.336, -0.062],
        rotation: [0.3, -0.25, 0.35],
      },
      // Neck
      {
        geometry: new THREE.CylinderGeometry(0.046, 0.052, 0.085, 12),
        color: SKIN,
        position: [0, 0.382, -0.005],
      },
      // Shoulder caps (maroon shirt sleeves)
      {
        geometry: new THREE.SphereGeometry(0.058, 12, 10),
        color: SHIRT,
        position: [-0.155, 0.295, -0.01],
      },
      {
        geometry: new THREE.SphereGeometry(0.058, 12, 10),
        color: SHIRT,
        position: [0.155, 0.295, -0.01],
      },
    ];
    return mergeColoredParts(parts);
  }, []);

  // 3. Arms + hands: upper maroon sleeves, rolled cuffs, bare forearms, simple palms (1 draw call)
  const armsGeo = useMemo(() => {
    const lMidCuff: [number, number, number] = [
      (L_SHOULDER[0] + L_ELBOW[0]) * 0.5,
      (L_SHOULDER[1] + L_ELBOW[1]) * 0.5,
      (L_SHOULDER[2] + L_ELBOW[2]) * 0.5,
    ];
    const rMidCuff: [number, number, number] = [
      (R_SHOULDER[0] + R_ELBOW[0]) * 0.5,
      (R_SHOULDER[1] + R_ELBOW[1]) * 0.5,
      (R_SHOULDER[2] + R_ELBOW[2]) * 0.5,
    ];

    const parts: ColoredGeometryPart[] = [
      // Left & right upper arms (maroon sleeves down to mid-bicep/elbow)
      buildLimbPart(L_SHOULDER, lMidCuff, 0.048, SHIRT, 10),
      buildLimbPart(R_SHOULDER, rMidCuff, 0.048, SHIRT, 10),
      // Rolled maroon cuffs
      buildLimbPart(
        [
          lMidCuff[0] * 0.96 + L_ELBOW[0] * 0.04,
          lMidCuff[1] * 0.96 + L_ELBOW[1] * 0.04,
          lMidCuff[2] * 0.96 + L_ELBOW[2] * 0.04,
        ],
        [
          lMidCuff[0] * 0.72 + L_ELBOW[0] * 0.28,
          lMidCuff[1] * 0.72 + L_ELBOW[1] * 0.28,
          lMidCuff[2] * 0.72 + L_ELBOW[2] * 0.28,
        ],
        0.053,
        SHIRT_DARK,
        10
      ),
      buildLimbPart(
        [
          rMidCuff[0] * 0.96 + R_ELBOW[0] * 0.04,
          rMidCuff[1] * 0.96 + R_ELBOW[1] * 0.04,
          rMidCuff[2] * 0.96 + R_ELBOW[2] * 0.04,
        ],
        [
          rMidCuff[0] * 0.72 + R_ELBOW[0] * 0.28,
          rMidCuff[1] * 0.72 + R_ELBOW[1] * 0.28,
          rMidCuff[2] * 0.72 + R_ELBOW[2] * 0.28,
        ],
        0.053,
        SHIRT_DARK,
        10
      ),
      // Skin lower upper-arm -> elbow -> forearm -> wrist
      buildLimbPart(
        [
          lMidCuff[0] * 0.78 + L_ELBOW[0] * 0.22,
          lMidCuff[1] * 0.78 + L_ELBOW[1] * 0.22,
          lMidCuff[2] * 0.78 + L_ELBOW[2] * 0.22,
        ],
        L_ELBOW,
        0.040,
        SKIN,
        10
      ),
      buildLimbPart(
        [
          rMidCuff[0] * 0.78 + R_ELBOW[0] * 0.22,
          rMidCuff[1] * 0.78 + R_ELBOW[1] * 0.22,
          rMidCuff[2] * 0.78 + R_ELBOW[2] * 0.22,
        ],
        R_ELBOW,
        0.040,
        SKIN,
        10
      ),
      buildLimbPart(L_ELBOW, L_HAND, 0.035, SKIN, 10),
      buildLimbPart(R_ELBOW, R_HAND, 0.035, SKIN, 10),
      // Smooth elbow joint spheres so limbs never pinch at bends
      {
        geometry: new THREE.SphereGeometry(0.039, 10, 8),
        color: SKIN,
        position: L_ELBOW,
      },
      {
        geometry: new THREE.SphereGeometry(0.039, 10, 8),
        color: SKIN,
        position: R_ELBOW,
      },
      // Simple palms resting just above keyboard
      {
        geometry: new RoundedBoxGeometry(0.072, 0.026, 0.068, 2, 0.011),
        color: SKIN,
        position: [L_HAND[0], L_HAND[1], L_HAND[2] - 0.012],
        rotation: [0.06, -0.28, 0],
      },
      {
        geometry: new RoundedBoxGeometry(0.072, 0.026, 0.068, 2, 0.011),
        color: SKIN,
        position: [R_HAND[0], R_HAND[1], R_HAND[2] - 0.012],
        rotation: [0.06, -0.28, 0],
      },
      // Left & right thumbs tucked inward
      {
        geometry: new THREE.CapsuleGeometry(0.011, 0.024, 3, 6),
        color: SKIN,
        position: [L_HAND[0] + 0.038, L_HAND[1] - 0.002, L_HAND[2] - 0.022],
        rotation: [Math.PI / 2, 0, -0.5],
      },
      {
        geometry: new THREE.CapsuleGeometry(0.011, 0.024, 3, 6),
        color: SKIN,
        position: [R_HAND[0] - 0.038, R_HAND[1] - 0.002, R_HAND[2] - 0.022],
        rotation: [Math.PI / 2, 0, 0.5],
      },
    ];
    return mergeColoredParts(parts);
  }, []);

  // 4. Cartoon oversized head (~1.5x realistic): skull, hair + quiff, beard, moustache,
  // glasses, sclera, pupils, highlights, brows, nose, smile, ears (1 draw call)
  // Coordinates relative to head pivot (base of skull / top of neck)
  const headGeo = useMemo(() => {
    const parts: ColoredGeometryPart[] = [
      // Slightly squashed cartoon skull sphere (oversized)
      {
        geometry: new THREE.SphereGeometry(0.148, 20, 16),
        color: SKIN,
        position: [0, 0.135, 0],
        scale: [0.97, 1.04, 0.95],
      },
      // Ears
      {
        geometry: new THREE.SphereGeometry(0.032, 10, 8),
        color: SKIN_SHADOW,
        position: [-0.142, 0.132, 0.012],
        scale: [0.55, 1.05, 0.78],
      },
      {
        geometry: new THREE.SphereGeometry(0.032, 10, 8),
        color: SKIN_SHADOW,
        position: [0.142, 0.132, 0.012],
        scale: [0.55, 1.05, 0.78],
      },

      // Hair: smooth sculpted dome + swept volume + front-right quiff (no blocky corners)
      {
        geometry: new THREE.SphereGeometry(0.153, 18, 14),
        color: HAIR,
        position: [0, 0.156, 0.022],
        scale: [0.99, 0.96, 0.97],
      },
      // Swept top wave (smooth ellipsoids instead of boxy cap)
      {
        geometry: new THREE.SphereGeometry(0.132, 16, 12),
        color: HAIR,
        position: [0.006, 0.238, 0.012],
        scale: [1.05, 0.62, 1.02],
        rotation: [-0.14, 0.06, -0.06],
      },
      // Front quiff lifted to viewer's right (matching photo sweep)
      {
        geometry: new THREE.SphereGeometry(0.088, 14, 10),
        color: HAIR,
        position: [0.038, 0.258, -0.048],
        scale: [1.22, 0.68, 1.05],
        rotation: [0.16, 0.14, -0.16],
      },
      {
        geometry: new THREE.SphereGeometry(0.068, 12, 10),
        color: HAIR,
        position: [-0.045, 0.246, -0.042],
        scale: [1.15, 0.62, 1.0],
        rotation: [0.14, -0.12, 0.14],
      },
      // Sideburn hair transitions
      {
        geometry: new THREE.CapsuleGeometry(0.022, 0.062, 4, 8),
        color: HAIR,
        position: [-0.132, 0.152, -0.008],
        rotation: [0.12, 0, 0],
      },
      {
        geometry: new THREE.CapsuleGeometry(0.022, 0.062, 4, 8),
        color: HAIR,
        position: [0.132, 0.152, -0.008],
        rotation: [0.12, 0, 0],
      },

      // Full dark beard following the jaw & chin
      {
        geometry: new THREE.SphereGeometry(0.134, 18, 12),
        color: BEARD,
        position: [0, 0.078, -0.016],
        scale: [1.03, 0.88, 0.96],
      },
      {
        geometry: new RoundedBoxGeometry(0.205, 0.085, 0.135, 2, 0.04),
        color: BEARD,
        position: [0, 0.036, -0.052],
        rotation: [0.12, 0, 0],
      },
      // Chin fullness
      {
        geometry: new THREE.SphereGeometry(0.068, 12, 10),
        color: BEARD,
        position: [0, 0.018, -0.085],
        scale: [1.18, 0.82, 0.82],
      },
      // Cheek skin patch to keep upper cheeks open & clean above beard line
      {
        geometry: new THREE.SphereGeometry(0.128, 16, 12),
        color: SKIN,
        position: [0, 0.136, -0.032],
        scale: [0.96, 0.78, 0.88],
      },

      // Moustache (two neat rounded boxes)
      {
        geometry: new RoundedBoxGeometry(0.052, 0.020, 0.026, 1, 0.008),
        color: BEARD,
        position: [-0.024, 0.086, -0.132],
        rotation: [0.12, 0.18, 0.18],
      },
      {
        geometry: new RoundedBoxGeometry(0.052, 0.020, 0.026, 1, 0.008),
        color: BEARD,
        position: [0.024, 0.086, -0.132],
        rotation: [0.12, -0.18, -0.18],
      },

      // Simple friendly smile line nestled below moustache
      {
        geometry: new RoundedBoxGeometry(0.048, 0.010, 0.014, 1, 0.004),
        color: MOUTH,
        position: [0, 0.066, -0.133],
      },

      // Small rounded nose
      {
        geometry: new THREE.CapsuleGeometry(0.015, 0.020, 4, 8),
        color: SKIN_SHADOW,
        position: [0, 0.122, -0.145],
        rotation: [-0.26, 0, 0],
      },

      // Eyebrows
      {
        geometry: new RoundedBoxGeometry(0.046, 0.011, 0.016, 1, 0.004),
        color: HAIR,
        position: [-0.048, 0.182, -0.130],
        rotation: [0, 0.12, 0.08],
      },
      {
        geometry: new RoundedBoxGeometry(0.046, 0.011, 0.016, 1, 0.004),
        color: HAIR,
        position: [0.048, 0.182, -0.130],
        rotation: [0, -0.12, -0.08],
      },

      // Eyes: white sclera, dark iris discs, tiny specular highlight dots
      // Left eye
      {
        geometry: new THREE.SphereGeometry(0.021, 12, 10),
        color: SCLERA,
        position: [-0.046, 0.146, -0.129],
        scale: [1.05, 0.92, 0.65],
      },
      {
        geometry: new THREE.SphereGeometry(0.013, 10, 8),
        color: IRIS,
        position: [-0.046, 0.146, -0.138],
        scale: [1.0, 1.0, 0.6],
      },
      {
        geometry: new THREE.SphereGeometry(0.0042, 6, 6),
        color: HIGHLIGHT,
        position: [-0.041, 0.151, -0.145],
      },
      // Right eye
      {
        geometry: new THREE.SphereGeometry(0.021, 12, 10),
        color: SCLERA,
        position: [0.046, 0.146, -0.129],
        scale: [1.05, 0.92, 0.65],
      },
      {
        geometry: new THREE.SphereGeometry(0.013, 10, 8),
        color: IRIS,
        position: [0.046, 0.146, -0.138],
        scale: [1.0, 1.0, 0.6],
      },
      {
        geometry: new THREE.SphereGeometry(0.0042, 6, 6),
        color: HIGHLIGHT,
        position: [0.051, 0.151, -0.145],
      },

      // Tortoiseshell glasses: two rounded-rectangle rims, bridge, and temple arms
      {
        geometry: createRoundedRectFrameGeometry(0.076, 0.056, 0.0075, 0.018, 0.008),
        color: GLASSES,
        position: [-0.048, 0.144, -0.149],
        rotation: [0, 0.12, 0],
      },
      {
        geometry: createRoundedRectFrameGeometry(0.076, 0.056, 0.0075, 0.018, 0.008),
        color: GLASSES,
        position: [0.048, 0.144, -0.149],
        rotation: [0, -0.12, 0],
      },
      // Glasses bridge
      {
        geometry: new RoundedBoxGeometry(0.026, 0.007, 0.008, 1, 0.002),
        color: GLASSES,
        position: [0, 0.156, -0.152],
      },
      // Left & right temple arms back to ears
      {
        geometry: new RoundedBoxGeometry(0.006, 0.007, 0.155, 1, 0.002),
        color: GLASSES,
        position: [-0.114, 0.152, -0.074],
        rotation: [0, -0.32, 0],
      },
      {
        geometry: new RoundedBoxGeometry(0.006, 0.007, 0.155, 1, 0.002),
        color: GLASSES,
        position: [0.114, 0.152, -0.074],
        rotation: [0, 0.32, 0],
      },
    ];
    return mergeColoredParts(parts);
  }, []);

  useEffect(() => {
    return () => {
      lowerBodyGeo.dispose();
      torsoGeo.dispose();
      armsGeo.dispose();
      headGeo.dispose();
    };
  }, [lowerBodyGeo, torsoGeo, armsGeo, headGeo]);

  // Initialize finger nubs & eyelids instances once
  useEffect(() => {
    const fingers = fingersRef.current;
    if (fingers) {
      FINGER_REST_POSITIONS.forEach((f, i) => {
        _dummy.position.set(f.x, f.y, f.z);
        _dummy.rotation.set(0.32, -0.28, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        fingers.setMatrixAt(i, _dummy.matrix);
      });
      fingers.instanceMatrix.needsUpdate = true;
    }

    const eyelids = eyelidsRef.current;
    if (eyelids) {
      [-0.046, 0.046].forEach((x, i) => {
        _dummy.position.set(x, 0.157, -0.135);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(1, 0.08, 1);
        _dummy.updateMatrix();
        eyelids.setMatrixAt(i, _dummy.matrix);
      });
      eyelids.instanceMatrix.needsUpdate = true;
    }
  }, []);

  // Dev-mode clearance verification log (character vs chair, desk, keyboard)
  useEffect(() => {
    if (process.env.NODE_ENV !== 'development') return;

    const charMat = new THREE.Matrix4().compose(
      new THREE.Vector3(...CHAIR_POS),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(0, CHAR_YAW, 0)),
      new THREE.Vector3(1, 1, 1)
    );
    const deskInv = new THREE.Matrix4()
      .compose(
        new THREE.Vector3(0.22, 0, -0.14),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.14, 0)),
        new THREE.Vector3(1, 1, 1)
      )
      .invert();

    const toDeskLocal = (p: [number, number, number]) =>
      new THREE.Vector3(...p).applyMatrix4(charMat).applyMatrix4(deskInv);

    const lHandDesk = toDeskLocal(L_HAND);
    const rHandDesk = toDeskLocal(R_HAND);
    const lKneeDesk = toDeskLocal([-0.112, 0.62, -0.39]);
    const rKneeDesk = toDeskLocal([0.112, 0.62, -0.39]);

    console.info(
      '[StudioFraming] characterClearance',
      JSON.stringify({
        seatTopGap: Number((0.556 - 0.064 - 0.49).toFixed(3)),
        kneeSlabBottomGap: Number((0.71 - Math.max(lKneeDesk.y, rKneeDesk.y)).toFixed(3)),
        kneePedestalClearX: [
          Number((lKneeDesk.x - -0.6).toFixed(3)),
          Number((0.6 - rKneeDesk.x).toFixed(3)),
        ],
        lHandAboveKeyboard: Number((lHandDesk.y - 0.013 - 0.806).toFixed(3)),
        rHandAboveKeyboard: Number((rHandDesk.y - 0.013 - 0.806).toFixed(3)),
        footFloorGap: 0.0,
      })
    );
  }, []);

  useFrame((state, delta) => {
    // Pause when tab is hidden or studio room is scrolled off-screen behind opaque sections
    if (typeof document !== 'undefined' && document.hidden) return;
    if (metricsRef.current.transitions.benchToWall > 0.85) return;

    const t = state.clock.elapsedTime;
    const dt = Math.min(delta, 0.1);

    // 1. Breathing (always on, low & high tier): 4.4s cycle
    const breathPhase = Math.sin(t * ((Math.PI * 2) / 4.4));
    let leanDelta = 0;

    if (isHighTier) {
      // Occasional micro-shift: lean back slightly & settle every ~20s
      const cycle = t % 20.5;
      if (cycle < 2.6) {
        const u = cycle / 2.6;
        const bell = Math.sin(u * Math.PI);
        leanDelta = -0.075 * bell * bell;
      }
    }

    const torso = torsoGroupRef.current;
    if (torso) {
      torso.rotation.x = BASE_TORSO_LEAN + leanDelta + breathPhase * 0.012;
      torso.scale.set(
        1.0 + breathPhase * 0.008,
        1.0 + breathPhase * 0.006,
        1.0 + breathPhase * 0.018
      );
    }

    // 2. Blink (always on, low & high tier): ~120ms blink every 4-7s
    const eyelids = eyelidsRef.current;
    if (eyelids) {
      const bs = blinkStateRef.current;
      let blinkScaleY = 0.08;
      if (bs.closingSince < 0 && t >= bs.nextAt) {
        bs.closingSince = t;
      }
      if (bs.closingSince >= 0) {
        const elapsedBlink = t - bs.closingSince;
        if (elapsedBlink >= 0.12) {
          bs.closingSince = -1;
          bs.nextAt = t + 4.0 + Math.random() * 3.0;
        } else {
          const u = elapsedBlink / 0.12;
          blinkScaleY = 0.08 + 0.98 * Math.sin(u * Math.PI);
        }
      }

      const eyeY = THREE.MathUtils.lerp(0.157, 0.146, (blinkScaleY - 0.08) / 0.98);
      for (let i = 0; i < EYELID_COUNT; i++) {
        _dummy.position.set(i === 0 ? -0.046 : 0.046, eyeY, -0.135);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(1, blinkScaleY, 1);
        _dummy.updateMatrix();
        eyelids.setMatrixAt(i, _dummy.matrix);
      }
      eyelids.instanceMatrix.needsUpdate = true;
    }

    // High-tier only: head idle sway + damped pointer look, and finger typing motion
    if (!isHighTier) return;

    const head = headGroupRef.current;
    if (head) {
      const idleYaw = Math.sin(t * 0.65) * 0.032;
      const idlePitch = Math.sin(t * 0.48 + 0.8) * 0.022;
      const targetYaw = BASE_HEAD_YAW + idleYaw - pointerRef.current.x * MAX_POINTER_YAW;
      const targetPitch = -0.05 + idlePitch - pointerRef.current.y * MAX_POINTER_PITCH;

      head.rotation.y = THREE.MathUtils.damp(head.rotation.y, targetYaw, 5.5, dt);
      head.rotation.x = THREE.MathUtils.damp(head.rotation.x, targetPitch, 5.5, dt);
    }

    const fingers = fingersRef.current;
    if (fingers) {
      for (let i = 0; i < FINGER_COUNT; i++) {
        const f = FINGER_REST_POSITIONS[i];
        const tap = Math.max(0, Math.sin(t * 11.5 + f.phase));
        _dummy.position.set(f.x, f.y - tap * 0.008, f.z);
        _dummy.rotation.set(0.32 + tap * 0.18, -0.28, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        fingers.setMatrixAt(i, _dummy.matrix);
      }
      fingers.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group position={CHAIR_POS} rotation={[0, CHAR_YAW, 0]}>
      {/* Pelvis, trousers, sneakers */}
      <mesh geometry={lowerBodyGeo}>
        <meshStandardMaterial vertexColors roughness={0.84} metalness={0.04} />
      </mesh>

      {/* Arms & palms (stay planted near keyboard while torso breathes) */}
      <mesh geometry={armsGeo}>
        <meshStandardMaterial vertexColors roughness={0.78} metalness={0.04} />
      </mesh>

      {/* 8 animated finger nubs (4 per hand) */}
      <instancedMesh
        ref={fingersRef}
        args={[undefined, undefined, FINGER_COUNT]}
        frustumCulled={false}
      >
        <capsuleGeometry args={[0.0075, 0.022, 3, 6]} />
        <meshStandardMaterial color={SKIN} roughness={0.76} metalness={0.02} />
      </instancedMesh>

      {/* Torso + head pivot at hips */}
      <group
        ref={torsoGroupRef}
        position={[0, 0.565, -0.135]}
        rotation={[BASE_TORSO_LEAN, 0, 0]}
      >
        <mesh geometry={torsoGeo}>
          <meshStandardMaterial vertexColors roughness={0.8} metalness={0.04} />
        </mesh>

        {/* Oversized cartoon head */}
        <group
          ref={headGroupRef}
          position={[0, 0.405, -0.005]}
          rotation={[-0.05, BASE_HEAD_YAW, 0]}
        >
          <mesh geometry={headGeo}>
            <meshStandardMaterial vertexColors roughness={0.74} metalness={0.04} />
          </mesh>

          {/* Animated skin-coloured eyelids */}
          <instancedMesh
            ref={eyelidsRef}
            args={[undefined, undefined, EYELID_COUNT]}
            frustumCulled={false}
          >
            <sphereGeometry args={[0.022, 10, 8]} />
            <meshStandardMaterial color={SKIN} roughness={0.74} metalness={0.02} />
          </instancedMesh>
        </group>
      </group>
    </group>
  );
}
