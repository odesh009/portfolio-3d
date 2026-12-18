'use client';

import React, {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, OrbitControls } from '@react-three/drei';
import { CoffeeSteam } from '@/components/three/AnimatedRealObjects';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { StillFrameTrigger } from '../three/StillFrameTrigger';
import { worldContent } from '@/lib/worldContent';
import { ColoredGeometryPart, mergeColoredParts } from '@/three/Studio/geometryHelpers';
import { createScreenTexture } from '@/three/Studio/studioTextures';
import { preloadProp, PropModel } from '@/three/models/PropModel';

preloadProp('keyboard');
preloadProp('camera');

const DESK_TOKENS = {
  ground: '#0B0C0E',
  surface: '#1C2027',
  surface2: '#252A33',
  chassis: '#303642',
  metal: '#6E7685',
  paper: '#F2EFE9',
  copper: '#C97A46',
  green: '#43D98B',
  blue: '#6B8CFF',
  soil: '#241B14',
  moss: '#2D4E34',
  leafDeep: '#1E5438',
  leafDark: '#2B7550',
  leafBright: '#41B375',
  leafHighlight: '#5ED691',
  stemGreen: '#23593B',
  bulb: '#FFE5C4',
} as const;

/**
 * Create an organic tapered & arched botanical leaf mesh whose base sits at y = 0.
 * Subdividing along length and width allows a natural midrib cup and outward arch.
 */
function createOrganicLeafGeometry(
  length: number,
  width: number,
  arch: number,
  cup = 0.012
): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(width, length, 6, 12);
  geo.translate(0, length / 2, 0);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const v = THREE.MathUtils.clamp(y / length, 0, 1); // 0 = base, 1 = tip
    const uNorm = width > 0 ? x / (width / 2) : 0; // -1..1 across width

    // Taper from slim petiole base -> rounded broad belly (~v=0.35) -> pointed apex
    const silhouette = Math.pow(Math.sin(v * Math.PI), 0.62) * (1 - 0.16 * v);
    const nextX = x * Math.max(0.06, silhouette);

    // Arch outward/downward along leaf length and cup sides softly around the midrib
    const archZ = arch * v * v;
    const cupZ = -cup * (1 - Math.abs(uNorm)) * Math.sin(v * Math.PI);
    const edgeRipple = Math.sin(v * Math.PI * 3) * 0.0025 * Math.abs(uNorm);

    pos.setXYZ(i, nextX, y * (1 - 0.04 * v * v), archZ + cupZ + edgeRipple);
  }

  geo.computeVertexNormals();
  return geo;
}

const KEY_ROWS = 4;
const KEY_COLS = 12;
const KEY_COUNT = KEY_ROWS * KEY_COLS;

function transformParts(
  parts: ColoredGeometryPart[],
  offset: [number, number, number],
  rotY = 0
): ColoredGeometryPart[] {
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

function createDeskScreenTextures(): {
  agentLogTex: THREE.CanvasTexture;
  orgGraphTex: THREE.CanvasTexture;
} {
  const deskScreens = worldContent.stations[0]?.screens ?? [];
  const agentLogScreen = deskScreens.find((s) => s.id === 'agent-log') ?? {
    id: 'agent-log',
    title: 'agent.log',
    lines: [
      'turn 04  tool_call  jira.search',
      'turn 04  ok  12 issues',
      'turn 05  recall  bank=hermes',
      'turn 06  write  memory',
      'status    retained',
    ],
  };
  const orgGraphScreen = deskScreens.find((s) => s.id === 'salesforce') ?? {
    id: 'salesforce',
    title: 'org.graph',
    lines: ['Sales Cloud', 'Service Cloud', 'Data Cloud', 'Agentforce'],
  };

  return {
    agentLogTex: createScreenTexture(agentLogScreen),
    orgGraphTex: createScreenTexture(orgGraphScreen),
  };
}

function ProceduralKeyboard() {
  const keycapsRef = useRef<THREE.InstancedMesh>(null);

  const chassisGeo = useMemo(
    () =>
      mergeColoredParts([
        {
          geometry: new RoundedBoxGeometry(0.38, 0.022, 0.135, 1, 0.006),
          color: DESK_TOKENS.chassis,
          position: [-0.06, 0.706, 0.15],
        },
      ]),
    []
  );

  const keycapGeo = useMemo(
    () => new RoundedBoxGeometry(0.022, 0.011, 0.022, 1, 0.003),
    []
  );

  useEffect(() => {
    const mesh = keycapsRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    let idx = 0;

    for (let r = 0; r < KEY_ROWS; r++) {
      for (let c = 0; c < KEY_COLS; c++) {
        dummy.position.set(
          -0.06 - 0.155 + c * 0.028,
          0.721,
          0.15 - 0.042 + r * 0.028
        );
        dummy.updateMatrix();
        mesh.setMatrixAt(idx, dummy.matrix);

        if ((r === 0 && c === 0) || (r === KEY_ROWS - 1 && c === KEY_COLS - 1)) {
          color.set(DESK_TOKENS.copper);
        } else {
          color.set('#14161B');
        }
        mesh.setColorAt(idx, color);
        idx++;
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, []);

  useEffect(() => {
    return () => {
      chassisGeo.dispose();
      keycapGeo.dispose();
    };
  }, [chassisGeo, keycapGeo]);

  return (
    <group>
      <mesh geometry={chassisGeo}>
        <meshStandardMaterial vertexColors roughness={0.62} metalness={0.14} />
      </mesh>
      <instancedMesh ref={keycapsRef} args={[keycapGeo, undefined, KEY_COUNT]}>
        <meshStandardMaterial roughness={0.5} metalness={0.1} />
      </instancedMesh>
    </group>
  );
}

function ProceduralCamera({
  position,
  rotation,
}: {
  position: [number, number, number];
  rotation?: [number, number, number];
}) {
  const cameraGeo = useMemo(() => {
    const parts: ColoredGeometryPart[] = [
      {
        geometry: new RoundedBoxGeometry(0.14, 0.088, 0.065, 1, 0.01),
        color: DESK_TOKENS.chassis,
        position: [0, 0.044, 0],
      },
      {
        geometry: new RoundedBoxGeometry(0.052, 0.018, 0.046, 1, 0.005),
        color: DESK_TOKENS.surface,
        position: [0, 0.096, 0],
      },
      {
        geometry: new THREE.CylinderGeometry(0.032, 0.034, 0.046, 16),
        color: DESK_TOKENS.surface,
        position: [0.006, 0.044, 0.048],
        rotation: [Math.PI / 2, 0, 0],
      },
      {
        geometry: new THREE.CylinderGeometry(0.025, 0.025, 0.012, 16),
        color: DESK_TOKENS.copper,
        position: [0.006, 0.044, 0.07],
        rotation: [Math.PI / 2, 0, 0],
      },
      {
        geometry: new THREE.CylinderGeometry(0.01, 0.01, 0.01, 12),
        color: DESK_TOKENS.copper,
        position: [-0.045, 0.092, 0.01],
      },
    ];
    return mergeColoredParts(parts);
  }, []);

  useEffect(() => {
    return () => {
      cameraGeo.dispose();
    };
  }, [cameraGeo]);

  return (
    <group position={position} rotation={rotation}>
      <mesh geometry={cameraGeo}>
        <meshStandardMaterial vertexColors roughness={0.45} metalness={0.28} />
      </mesh>
    </group>
  );
}

import { DESK_HOTSPOTS } from './deskHotspots';

function HeroDeskCluster({
  reducedMotion,
  activeSpot,
  onSelectSpot,
}: {
  reducedMotion: boolean;
  activeSpot: string | null;
  onSelectSpot: (id: string | null) => void;
}) {
  const clusterRef = useRef<THREE.Group>(null);
  const [keyboardFailed, setKeyboardFailed] = useState(false);
  const [cameraFailed, setCameraFailed] = useState(false);

  const handleKeyboardError = useCallback(() => setKeyboardFailed(true), []);
  const handleCameraError = useCallback(() => setCameraFailed(true), []);

  const { agentLogTex, orgGraphTex } = useMemo(() => createDeskScreenTextures(), []);

  // Desk objects merged into 1 matte-dark draw call + 1 copper accent draw call + plant leaves + keycaps + 2 screens + LEDs
  const staticDeskGeo = useMemo(() => {
    const mainCableCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.05, 0.96, -0.39),
      new THREE.Vector3(-0.05, 0.78, -0.43),
      new THREE.Vector3(-0.05, 0.67, -0.505),
      new THREE.Vector3(-0.04, 0.44, -0.515),
      new THREE.Vector3(-0.02, 0.14, -0.49),
    ]);
    const leftMonitorCable = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.24, 0.96, -0.22),
      new THREE.Vector3(-0.15, 0.96, -0.32),
      new THREE.Vector3(-0.055, 0.96, -0.39),
    ]);
    const rightMonitorCable = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.14, 0.96, -0.22),
      new THREE.Vector3(0.05, 0.96, -0.32),
      new THREE.Vector3(-0.045, 0.96, -0.39),
    ]);

    const parts: ColoredGeometryPart[] = [
      // 1. Desk slab (dark graphite bevelled top)
      {
        geometry: new RoundedBoxGeometry(1.88, 0.055, 0.96, 2, 0.016),
        color: DESK_TOKENS.surface2,
        position: [0, 0.66, 0],
      },
      // 2. Left & right desk pedestals
      {
        geometry: new RoundedBoxGeometry(0.32, 0.63, 0.78, 1, 0.014),
        color: DESK_TOKENS.surface,
        position: [-0.68, 0.315, 0],
      },
      {
        geometry: new RoundedBoxGeometry(0.32, 0.63, 0.78, 1, 0.014),
        color: DESK_TOKENS.surface,
        position: [0.68, 0.315, 0],
      },
      // 3. Desk mat
      {
        geometry: new RoundedBoxGeometry(0.86, 0.008, 0.42, 1, 0.004),
        color: DESK_TOKENS.ground,
        position: [-0.02, 0.692, 0.14],
      },
      // 4. Dual 27" monitors on one slim clamped dual-arm mount (angled ~12 deg inward)
      // Desk edge C-clamp + pole
      {
        geometry: new RoundedBoxGeometry(0.085, 0.022, 0.095, 1, 0.004),
        color: DESK_TOKENS.chassis,
        position: [-0.05, 0.695, -0.435],
      },
      {
        geometry: new RoundedBoxGeometry(0.075, 0.08, 0.025, 1, 0.004),
        color: DESK_TOKENS.chassis,
        position: [-0.05, 0.662, -0.485],
      },
      {
        geometry: new THREE.CylinderGeometry(0.017, 0.019, 0.34, 12),
        color: DESK_TOKENS.chassis,
        position: [-0.05, 0.86, -0.415],
      },
      // Dual articulating arm links from pole hub to VESA mounts
      {
        geometry: new RoundedBoxGeometry(0.28, 0.022, 0.024, 1, 0.005),
        color: DESK_TOKENS.metal,
        position: [-0.165, 0.99, -0.315],
        rotation: [0, -0.63, 0],
      },
      {
        geometry: new RoundedBoxGeometry(0.28, 0.022, 0.024, 1, 0.005),
        color: DESK_TOKENS.metal,
        position: [0.065, 0.99, -0.315],
        rotation: [0, 0.63, 0],
      },
      // Left 27" monitor (chassis + VESA mount) angled +12 deg toward viewer
      ...transformParts(
        [
          {
            geometry: new RoundedBoxGeometry(0.08, 0.08, 0.018, 1, 0.004),
            color: DESK_TOKENS.chassis,
            position: [0, 0, -0.018],
          },
          {
            geometry: new RoundedBoxGeometry(0.45, 0.28, 0.022, 1, 0.008),
            color: DESK_TOKENS.surface,
            position: [0, 0, 0],
          },
        ],
        [-0.29, 0.99, -0.18],
        0.21
      ),
      // Right 27" monitor (chassis + VESA mount) angled -12 deg toward viewer
      ...transformParts(
        [
          {
            geometry: new RoundedBoxGeometry(0.08, 0.08, 0.018, 1, 0.004),
            color: DESK_TOKENS.chassis,
            position: [0, 0, -0.018],
          },
          {
            geometry: new RoundedBoxGeometry(0.45, 0.28, 0.022, 1, 0.008),
            color: DESK_TOKENS.surface,
            position: [0, 0, 0],
          },
        ],
        [0.19, 0.99, -0.18],
        -0.21
      ),
      // Cable run from monitors & arm down behind the desk
      {
        geometry: new THREE.TubeGeometry(mainCableCurve, 14, 0.008, 6, false),
        color: DESK_TOKENS.ground,
      },
      {
        geometry: new THREE.TubeGeometry(leftMonitorCable, 8, 0.005, 6, false),
        color: DESK_TOKENS.ground,
      },
      {
        geometry: new THREE.TubeGeometry(rightMonitorCable, 8, 0.005, 6, false),
        color: DESK_TOKENS.ground,
      },
      // 5. Rear desk riser shelf (holds camera prop off to rear-right)
      {
        geometry: new RoundedBoxGeometry(0.32, 0.02, 0.17, 1, 0.005),
        color: DESK_TOKENS.surface2,
        position: [0.56, 0.86, -0.36],
      },
      {
        geometry: new RoundedBoxGeometry(0.022, 0.18, 0.022, 1, 0.004),
        color: DESK_TOKENS.chassis,
        position: [0.44, 0.775, -0.41],
      },
      {
        geometry: new RoundedBoxGeometry(0.022, 0.18, 0.022, 1, 0.004),
        color: DESK_TOKENS.chassis,
        position: [0.68, 0.775, -0.41],
      },
      // 6. Mouse
      {
        geometry: new RoundedBoxGeometry(0.06, 0.026, 0.102, 1, 0.01),
        color: DESK_TOKENS.chassis,
        position: [0.22, 0.708, 0.16],
      },
      // 7. Closed laptop off to the right as a desk object
      ...transformParts(
        [
          {
            geometry: new RoundedBoxGeometry(0.33, 0.012, 0.22, 1, 0.004),
            color: DESK_TOKENS.chassis,
            position: [0, 0.006, 0],
          },
          {
            geometry: new RoundedBoxGeometry(0.33, 0.008, 0.22, 1, 0.004),
            color: DESK_TOKENS.surface,
            position: [0, 0.016, 0],
          },
          {
            geometry: new RoundedBoxGeometry(0.24, 0.006, 0.014, 1, 0.002),
            color: DESK_TOKENS.metal,
            position: [0, 0.013, -0.106],
          },
        ],
        [0.60, 0.688, 0.08],
        -0.36
      ),
      // 8. Paper notebook + dark spine (high-contrast tactile prop)
      ...transformParts(
        [
          {
            geometry: new RoundedBoxGeometry(0.16, 0.015, 0.22, 1, 0.003),
            color: DESK_TOKENS.paper,
          },
          {
            geometry: new THREE.BoxGeometry(0.016, 0.016, 0.22),
            color: DESK_TOKENS.surface,
            position: [-0.072, 0.001, 0],
          },
        ],
        [-0.38, 0.701, 0.22],
        0.16
      ),
      // 9. Desk lamp (base, angled stem, dark outer hood)
      ...transformParts(
        [
          {
            geometry: new THREE.CylinderGeometry(0.078, 0.084, 0.026, 16),
            color: DESK_TOKENS.surface,
            position: [0, 0.013, 0],
          },
          {
            geometry: new RoundedBoxGeometry(0.022, 0.36, 0.022, 1, 0.005),
            color: DESK_TOKENS.chassis,
            position: [0.03, 0.18, 0.01],
            rotation: [0.1, 0, -0.22],
          },
          {
            geometry: new RoundedBoxGeometry(0.16, 0.068, 0.095, 1, 0.016),
            color: DESK_TOKENS.surface,
            position: [0.12, 0.36, 0.05],
            rotation: [0.18, 0, -0.38],
          },
        ],
        [-0.75, 0.688, -0.27],
        0.22
      ),
      // 10. Potted plant base (stoneware pot + collar lip + mounded soil)
      ...transformParts(
        [
          {
            geometry: new THREE.CylinderGeometry(0.074, 0.056, 0.125, 20),
            color: DESK_TOKENS.chassis,
            position: [0, 0.0625, 0],
          },
          {
            geometry: new THREE.CylinderGeometry(0.079, 0.077, 0.014, 20),
            color: DESK_TOKENS.surface2,
            position: [0, 0.122, 0],
          },
          {
            geometry: new THREE.SphereGeometry(0.069, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
            color: DESK_TOKENS.soil,
            position: [0, 0.118, 0],
            scale: [1, 0.28, 1],
          },
        ],
        [-0.58, 0.688, -0.30]
      ),
      // 11. MCP edge compute block
      {
        geometry: new RoundedBoxGeometry(0.15, 0.048, 0.11, 1, 0.008),
        color: DESK_TOKENS.surface,
        position: [0.36, 0.712, -0.22],
        rotation: [0, -0.15, 0],
      },
      // 12. Stack of two books (left-front)
      ...transformParts(
        [
          {
            geometry: new RoundedBoxGeometry(0.21, 0.032, 0.27, 1, 0.004),
            color: DESK_TOKENS.chassis,
            position: [0, 0.016, 0],
          },
          {
            geometry: new THREE.BoxGeometry(0.195, 0.024, 0.256),
            color: DESK_TOKENS.paper,
            position: [0.006, 0.016, 0],
          },
          {
            geometry: new RoundedBoxGeometry(0.185, 0.026, 0.24, 1, 0.004),
            color: DESK_TOKENS.copper,
            position: [0.008, 0.045, -0.006],
            rotation: [0, -0.14, 0],
          },
          {
            geometry: new THREE.BoxGeometry(0.172, 0.019, 0.228),
            color: DESK_TOKENS.paper,
            position: [0.013, 0.045, -0.006],
            rotation: [0, -0.14, 0],
          },
        ],
        [-0.64, 0.688, 0.22],
        0.18
      ),
      // 13. Small foreground-right ceramic plant pot + rim lip + soil dome
      ...transformParts(
        [
          {
            geometry: new THREE.CylinderGeometry(0.064, 0.047, 0.095, 20),
            color: DESK_TOKENS.paper,
            position: [0, 0.0475, 0],
          },
          {
            geometry: new THREE.CylinderGeometry(0.069, 0.066, 0.012, 20),
            color: DESK_TOKENS.paper,
            position: [0, 0.092, 0],
          },
          {
            geometry: new THREE.SphereGeometry(0.059, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
            color: DESK_TOKENS.soil,
            position: [0, 0.088, 0],
            scale: [1, 0.28, 1],
          },
        ],
        [0.78, 0.688, -0.22]
      ),
      // 14. Ceramic coffee mug + coaster (front-right)
      ...transformParts(
        [
          {
            geometry: new THREE.CylinderGeometry(0.056, 0.056, 0.006, 16),
            color: DESK_TOKENS.chassis,
            position: [0, 0.003, 0],
          },
          {
            geometry: new THREE.CylinderGeometry(0.044, 0.04, 0.092, 16),
            color: DESK_TOKENS.paper,
            position: [0, 0.052, 0],
          },
          {
            geometry: new THREE.CylinderGeometry(0.038, 0.038, 0.006, 16),
            color: DESK_TOKENS.soil,
            position: [0, 0.094, 0],
          },
          {
            geometry: new THREE.TorusGeometry(0.021, 0.006, 8, 16, Math.PI),
            color: DESK_TOKENS.paper,
            position: [0.042, 0.052, 0],
            rotation: [0, 0, -Math.PI / 2],
          },
        ],
        [0.44, 0.688, 0.33],
        -0.35
      ),
      // 15. Small headphone stand + over-ear headphones on the left
      ...transformParts(
        [
          {
            geometry: new THREE.CylinderGeometry(0.05, 0.055, 0.012, 16),
            color: DESK_TOKENS.chassis,
            position: [0, 0.006, 0],
          },
          {
            geometry: new THREE.CylinderGeometry(0.008, 0.008, 0.21, 10),
            color: DESK_TOKENS.metal,
            position: [0, 0.11, -0.018],
          },
          {
            geometry: new THREE.TorusGeometry(0.074, 0.01, 8, 18, Math.PI),
            color: DESK_TOKENS.chassis,
            position: [0, 0.145, 0.008],
          },
          {
            geometry: new THREE.CylinderGeometry(0.04, 0.04, 0.028, 14),
            color: DESK_TOKENS.surface,
            position: [-0.072, 0.105, 0.008],
            rotation: [0, 0, Math.PI / 2],
          },
          {
            geometry: new THREE.CylinderGeometry(0.04, 0.04, 0.028, 14),
            color: DESK_TOKENS.surface,
            position: [0.072, 0.105, 0.008],
            rotation: [0, 0, Math.PI / 2],
          },
        ],
        [-0.76, 0.688, -0.02],
        0.28
      ),
    ];

    return mergeColoredParts(parts);
  }, []);

  // Copper metallic accents (mug + lamp collar + pot rim + pen + monitor arm collar + headphone trim)
  const copperAccentGeo = useMemo(() => {
    const parts: ColoredGeometryPart[] = [
      // Mug body + handle loop
      {
        geometry: new THREE.CylinderGeometry(0.042, 0.038, 0.098, 16),
        color: DESK_TOKENS.copper,
        position: [0.35, 0.737, 0.22],
      },
      {
        geometry: new THREE.TorusGeometry(0.022, 0.006, 8, 16, Math.PI),
        color: DESK_TOKENS.copper,
        position: [0.39, 0.737, 0.22],
        rotation: [0, 0, -Math.PI / 2],
      },
      // Pot collar ring
      {
        geometry: new THREE.CylinderGeometry(0.076, 0.076, 0.012, 16),
        color: DESK_TOKENS.copper,
        position: [-0.58, 0.81, -0.30],
      },
      // Monitor arm collar hub
      {
        geometry: new THREE.CylinderGeometry(0.024, 0.024, 0.032, 14),
        color: DESK_TOKENS.copper,
        position: [-0.05, 0.99, -0.415],
      },
      // Headphone copper ear-cup trim
      ...transformParts(
        [
          {
            geometry: new RoundedBoxGeometry(0.01, 0.046, 0.046, 1, 0.003),
            color: DESK_TOKENS.copper,
            position: [-0.085, 0.105, 0.008],
          },
          {
            geometry: new RoundedBoxGeometry(0.01, 0.046, 0.046, 1, 0.003),
            color: DESK_TOKENS.copper,
            position: [0.085, 0.105, 0.008],
          },
        ],
        [-0.76, 0.688, -0.02],
        0.28
      ),
      // Pen resting next to notebook
      {
        geometry: new THREE.CylinderGeometry(0.006, 0.006, 0.145, 8),
        color: DESK_TOKENS.copper,
        position: [-0.26, 0.702, 0.24],
        rotation: [Math.PI / 2, 0, 0.34],
      },
      // Lamp shade copper rim
      ...transformParts(
        [
          {
            geometry: new RoundedBoxGeometry(0.162, 0.012, 0.098, 1, 0.004),
            color: DESK_TOKENS.copper,
            position: [0.12, 0.326, 0.05],
            rotation: [0.18, 0, -0.38],
          },
        ],
        [-0.75, 0.688, -0.27],
        0.22
      ),
    ];

    return mergeColoredParts(parts);
  }, []);

  // Organic botanical foliage clusters (curved stems + tapered arched leaves on both pots)
  const plantLeavesGeo = useMemo(() => {
    const parts: ColoredGeometryPart[] = [];

    // Helper to place a curved stem + tilted arched leaf radiating smoothly from a soil center
    const addStemLeaf = (
      cx: number,
      cy: number,
      cz: number,
      angle: number,
      leanRad: number,
      stemLen: number,
      leafLen: number,
      leafWidth: number,
      arch: number,
      color: string,
      radialSpread = 0.016
    ) => {
      const sinA = Math.sin(angle);
      const cosA = Math.cos(angle);
      const baseR = radialSpread;
      const midR = baseR + Math.sin(leanRad * 0.6) * (stemLen * 0.5);
      const tipR = baseR + Math.sin(leanRad) * stemLen;
      const tipY = cy + Math.cos(leanRad) * stemLen;

      if (stemLen > 0.012) {
        parts.push({
          geometry: new THREE.CylinderGeometry(0.0028, 0.0044, stemLen, 6),
          color: DESK_TOKENS.stemGreen,
          position: [
            cx + sinA * midR,
            cy + Math.cos(leanRad) * (stemLen * 0.5),
            cz + cosA * midR,
          ],
          rotation: [cosA * leanRad, angle, -sinA * leanRad],
        });
      }

      const leafTilt = leanRad + 0.34;
      parts.push({
        geometry: createOrganicLeafGeometry(leafLen, leafWidth, arch, leafWidth * 0.16),
        color,
        position: [cx + sinA * tipR, tipY - 0.004, cz + cosA * tipR],
        rotation: [cosA * leafTilt, angle, -sinA * leafTilt],
      });
    };

    // Rear-left stoneware planter: lush 11-leaf multi-tier botanical houseplant
    const leftLeaves: Array<[number, number, number, number, number, number, string]> = [
      // [angle, lean, stemLen, leafLen, leafWidth, arch, color]
      [0.15, 0.54, 0.085, 0.17, 0.072, 0.055, DESK_TOKENS.leafDeep],
      [1.22, 0.50, 0.080, 0.165, 0.068, 0.052, DESK_TOKENS.leafDark],
      [2.32, 0.58, 0.078, 0.175, 0.074, 0.058, DESK_TOKENS.leafDeep],
      [3.38, 0.52, 0.082, 0.160, 0.068, 0.050, DESK_TOKENS.leafDark],
      [4.52, 0.56, 0.084, 0.172, 0.072, 0.056, DESK_TOKENS.leafDeep],
      [5.58, 0.48, 0.088, 0.164, 0.066, 0.048, DESK_TOKENS.leafDark],
      // Mid arching shoots
      [0.72, 0.30, 0.115, 0.155, 0.064, 0.044, DESK_TOKENS.leafBright],
      [2.05, 0.28, 0.120, 0.152, 0.062, 0.042, DESK_TOKENS.leafDark],
      [3.88, 0.32, 0.112, 0.158, 0.064, 0.045, DESK_TOKENS.leafBright],
      [5.18, 0.26, 0.118, 0.148, 0.060, 0.040, DESK_TOKENS.leafBright],
      // Inner young fresh shoot
      [1.55, 0.12, 0.135, 0.125, 0.048, 0.024, DESK_TOKENS.leafHighlight],
    ];
    for (const [a, lean, sLen, lLen, lW, arch, col] of leftLeaves) {
      addStemLeaf(-0.58, 0.812, -0.30, a, lean, sLen, lLen, lW, arch, col, 0.015);
    }

    // Foreground-right ceramic pot: layered sculptural tropical botanical cluster
    const rightLeaves: Array<[number, number, number, number, number, number, string, number]> = [
      // Outer spreading broad leaves
      [0.25, 0.64, 0.052, 0.135, 0.062, 0.048, DESK_TOKENS.leafDeep, 0.016],
      [1.30, 0.60, 0.056, 0.132, 0.060, 0.046, DESK_TOKENS.leafDark, 0.016],
      [2.35, 0.66, 0.050, 0.138, 0.064, 0.050, DESK_TOKENS.leafDeep, 0.016],
      [3.42, 0.58, 0.054, 0.128, 0.058, 0.045, DESK_TOKENS.leafDark, 0.016],
      [4.48, 0.62, 0.052, 0.134, 0.060, 0.048, DESK_TOKENS.leafDeep, 0.016],
      [5.52, 0.56, 0.056, 0.126, 0.058, 0.044, DESK_TOKENS.leafDark, 0.016],
      // Mid rising bright shoots
      [0.78, 0.34, 0.075, 0.128, 0.054, 0.036, DESK_TOKENS.leafBright, 0.010],
      [2.12, 0.36, 0.078, 0.124, 0.052, 0.035, DESK_TOKENS.leafDark, 0.010],
      [3.70, 0.32, 0.074, 0.130, 0.054, 0.036, DESK_TOKENS.leafBright, 0.010],
      [5.05, 0.35, 0.076, 0.122, 0.050, 0.034, DESK_TOKENS.leafBright, 0.010],
      // Tight central shoots
      [1.45, 0.14, 0.088, 0.105, 0.042, 0.020, DESK_TOKENS.leafHighlight, 0.005],
      [4.15, 0.16, 0.086, 0.102, 0.040, 0.020, DESK_TOKENS.leafHighlight, 0.005],
    ];
    for (const [a, lean, sLen, lLen, lW, arch, col, spread] of rightLeaves) {
      addStemLeaf(0.78, 0.784, -0.22, a, lean, sLen, lLen, lW, arch, col, spread);
    }

    // Subtle moss & soil pebbles visible in pots
    parts.push(
      {
        geometry: new THREE.SphereGeometry(0.014, 7, 6),
        color: DESK_TOKENS.moss,
        position: [-0.55, 0.816, -0.27],
        scale: [1.3, 0.55, 1.1],
      },
      {
        geometry: new THREE.SphereGeometry(0.012, 7, 6),
        color: DESK_TOKENS.moss,
        position: [0.81, 0.788, -0.20],
        scale: [1.2, 0.5, 1.0],
      }
    );

    return mergeColoredParts(parts);
  }, []);

  // Live indicator dots + warm bulb
  const ledsGeo = useMemo(() => {
    const parts: ColoredGeometryPart[] = [
      // MCP node green + blue dots
      {
        geometry: new THREE.SphereGeometry(0.007, 8, 8),
        color: DESK_TOKENS.green,
        position: [0.31, 0.722, -0.163],
      },
      {
        geometry: new THREE.SphereGeometry(0.007, 8, 8),
        color: DESK_TOKENS.blue,
        position: [0.335, 0.722, -0.167],
      },
      // Dual monitor status dots
      ...transformParts(
        [
          {
            geometry: new THREE.SphereGeometry(0.005, 8, 8),
            color: DESK_TOKENS.green,
            position: [0.18, -0.128, 0.012],
          },
        ],
        [-0.29, 0.99, -0.18],
        0.21
      ),
      ...transformParts(
        [
          {
            geometry: new THREE.SphereGeometry(0.005, 8, 8),
            color: DESK_TOKENS.green,
            position: [0.18, -0.128, 0.012],
          },
        ],
        [0.19, 0.99, -0.18],
        -0.21
      ),
      // Warm lamp bulb
      ...transformParts(
        [
          {
            geometry: new THREE.SphereGeometry(0.02, 10, 10),
            color: DESK_TOKENS.bulb,
            position: [0.12, 0.318, 0.05],
          },
        ],
        [-0.75, 0.688, -0.27],
        0.22
      ),
    ];
    return mergeColoredParts(parts);
  }, []);

  useEffect(() => {
    return () => {
      agentLogTex.dispose();
      orgGraphTex.dispose();
      staticDeskGeo.dispose();
      copperAccentGeo.dispose();
      plantLeavesGeo.dispose();
      ledsGeo.dispose();
    };
  }, [agentLogTex, orgGraphTex, staticDeskGeo, copperAccentGeo, plantLeavesGeo, ledsGeo]);

  useFrame((state) => {
    if (!clusterRef.current || reducedMotion || activeSpot) return;
    const t = state.clock.getElapsedTime();
    clusterRef.current.rotation.y = -0.32 + Math.sin(t * 0.32) * 0.1;
  });

  return (
    <group ref={clusterRef} rotation={[0, -0.32, 0]} position={[0, -0.45, 0]}>
      {/* Desk + dual monitors + arm + cables + closed laptop + lamp + headphone stand + books */}
      <mesh geometry={staticDeskGeo}>
        <meshStandardMaterial vertexColors roughness={0.62} metalness={0.14} />
      </mesh>

      {/* Copper accents (mug, pot collar, arm collar, headphone trim, pen, lamp rim) */}
      <mesh geometry={copperAccentGeo}>
        <meshStandardMaterial vertexColors roughness={0.28} metalness={0.76} />
      </mesh>

      {/* Organic double-sided plant foliage */}
      <mesh geometry={plantLeavesGeo}>
        <meshStandardMaterial
          vertexColors
          roughness={0.44}
          metalness={0.04}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Keyboard GLB on desk mat, with procedural keyboard fallback if loading or missing */}
      {keyboardFailed ? (
        <ProceduralKeyboard />
      ) : (
        <Suspense fallback={<ProceduralKeyboard />}>
          <PropModel
            name="keyboard"
            size={0.39}
            position={[-0.06, 0.696, 0.15]}
            onError={handleKeyboardError}
          />
        </Suspense>
      )}

      {/* Camera GLB on rear desk shelf, with procedural camera fallback if loading or missing */}
      {cameraFailed ? (
        <ProceduralCamera position={[0.56, 0.87, -0.35]} rotation={[0, 0.08, 0]} />
      ) : (
        <Suspense
          fallback={
            <ProceduralCamera position={[0.56, 0.87, -0.35]} rotation={[0, 0.08, 0]} />
          }
        >
          <PropModel
            name="camera"
            size={0.23}
            position={[0.56, 0.87, -0.35]}
            rotation={[0, 0.08, 0]}
            onError={handleCameraError}
          />
        </Suspense>
      )}

      {/* Left monitor screen plane (agent.log) */}
      <group position={[-0.29, 0.99, -0.18]} rotation={[0, 0.21, 0]}>
        <mesh position={[0, 0, 0.012]}>
          <planeGeometry args={[0.422, 0.252]} />
          <meshStandardMaterial
            map={agentLogTex}
            emissiveMap={agentLogTex}
            emissive="#ffffff"
            emissiveIntensity={0.72}
            roughness={0.22}
            metalness={0.05}
          />
        </mesh>
      </group>

      {/* Right monitor screen plane (org.graph) */}
      <group position={[0.19, 0.99, -0.18]} rotation={[0, -0.21, 0]}>
        <mesh position={[0, 0, 0.012]}>
          <planeGeometry args={[0.422, 0.252]} />
          <meshStandardMaterial
            map={orgGraphTex}
            emissiveMap={orgGraphTex}
            emissive="#ffffff"
            emissiveIntensity={0.72}
            roughness={0.22}
            metalness={0.05}
          />
        </mesh>
      </group>

      {/* Live indicator LEDs & lamp bulb */}
      <mesh geometry={ledsGeo}>
        <meshBasicMaterial vertexColors toneMapped={false} />
      </mesh>

      {/* Rising steam over coffee mugs */}
      <CoffeeSteam position={[0.44, 0.79, 0.33]} reducedMotion={reducedMotion} />

      {/* Interactive hover/click hitboxes for desk objects */}
      {DESK_HOTSPOTS.map((spot) => {
        const isActive = activeSpot === spot.id;
        return (
          <group key={spot.id} position={spot.position}>
            <mesh
              onPointerOver={(e) => {
                e.stopPropagation();
                document.body.style.cursor = 'pointer';
                onSelectSpot(spot.id);
              }}
              onPointerOut={(e) => {
                e.stopPropagation();
                document.body.style.cursor = 'auto';
                onSelectSpot(null);
              }}
              onClick={(e) => {
                e.stopPropagation();
                onSelectSpot(isActive ? null : spot.id);
              }}
            >
              <boxGeometry args={spot.size} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            </mesh>
            {isActive && (
              <mesh position={[0, spot.size[1] * 0.55 + 0.04, 0]}>
                <sphereGeometry args={[0.022, 12, 12]} />
                <meshBasicMaterial color="#C97A46" toneMapped={false} />
              </mesh>
            )}
          </group>
        );
      })}

      {/* Warm desk lamp pool light */}
      <pointLight
        position={[-0.58, 0.98, -0.16]}
        color="#FFC085"
        intensity={2.2}
        distance={2.6}
        decay={1.8}
      />

      {/* Baked contact shadow beneath the desk */}
      <ContactShadows
        position={[0, 0.002, 0]}
        opacity={0.62}
        scale={3.6}
        blur={2.1}
        far={1.8}
        frames={1}
        resolution={256}
        color="#000000"
      />
    </group>
  );
}

function FirstFrameProbe({
  onFirstFrame,
  onDrawCalls,
}: {
  onFirstFrame: () => void;
  onDrawCalls: (calls: number) => void;
}) {
  const { gl, invalidate } = useThree();
  const frameCountRef = useRef(0);
  const lastReportedCallsRef = useRef(-1);

  useFrame(() => {
    frameCountRef.current += 1;
    if (frameCountRef.current === 1) {
      onFirstFrame();
      invalidate();
    } else {
      const calls = gl.info.render.calls;
      if (calls > 0 && calls !== lastReportedCallsRef.current) {
        lastReportedCallsRef.current = calls;
        onDrawCalls(calls);
      }
    }
  });

  return null;
}

const HERO_CAMERA_BASE_TUPLE: [number, number, number] = [2.32, 1.68, 2.75];
const HERO_CAMERA_BASE_POSITION = new THREE.Vector3(...HERO_CAMERA_BASE_TUPLE);
const HERO_CAMERA_TARGET = new THREE.Vector3(0, 0, 0);
const HERO_CAMERA_BASE_SPHERICAL = new THREE.Spherical().setFromVector3(
  HERO_CAMERA_BASE_POSITION
);

const ORBIT_MAX_YAW_RAD = THREE.MathUtils.degToRad(5);
const ORBIT_MAX_PITCH_RAD = THREE.MathUtils.degToRad(2.5);
const ORBIT_MAX_DOLLY_RATIO = 0.015;
const ORBIT_DAMPING_LAMBDA = 3;
const ORBIT_REST_EPSILON = 0.0005;

function getViewportFramingFactor(): number {
  if (typeof window === 'undefined') return 1;
  return Math.min(1.25, Math.max(1, window.innerHeight / 900));
}

function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
        return () => {};
      }
      const mql = window.matchMedia(query);
      mql.addEventListener('change', onStoreChange);
      return () => mql.removeEventListener('change', onStoreChange);
    },
    [query]
  );

  const getSnapshot = useCallback(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return false;
    }
    return window.matchMedia(query).matches;
  }, [query]);

  return useSyncExternalStore(subscribe, getSnapshot, () => false);
}

/*
 * Keep the dual-monitor desk framed across laptop heights and orbit the camera
 * gently around the hero target in response to pointer movement.
 */
function HeroCameraRig({ disabled }: { disabled: boolean }) {
  const camera = useThree((state) => state.camera);
  const gl = useThree((state) => state.gl);
  const events = useThree((state) => state.events);
  const pointer = useThree((state) => state.pointer);

  const factorRef = useRef<number>(getViewportFramingFactor());
  const pointerActiveRef = useRef<boolean>(false);
  const isAtRestRef = useRef<boolean>(true);
  const targetOffsetRef = useRef<THREE.Vector3>(new THREE.Vector3());
  const currentOffsetRef = useRef<THREE.Vector3>(new THREE.Vector3());
  const scratchSphericalRef = useRef<THREE.Spherical>(new THREE.Spherical());
  const scratchPositionRef = useRef<THREE.Vector3>(new THREE.Vector3());

  useEffect(() => {
    const applyFraming = () => {
      const factor = getViewportFramingFactor();
      factorRef.current = factor;
      if (disabled || isAtRestRef.current) {
        const offset = currentOffsetRef.current;
        scratchSphericalRef.current.set(
          HERO_CAMERA_BASE_SPHERICAL.radius * factor * (1 + offset.z),
          HERO_CAMERA_BASE_SPHERICAL.phi + offset.x,
          HERO_CAMERA_BASE_SPHERICAL.theta + offset.y
        );
        scratchPositionRef.current
          .setFromSpherical(scratchSphericalRef.current)
          .add(HERO_CAMERA_TARGET);
        camera.position.copy(scratchPositionRef.current);
        camera.lookAt(HERO_CAMERA_TARGET);
      } else {
        isAtRestRef.current = false;
      }
    };

    applyFraming();
    window.addEventListener('resize', applyFraming);
    return () => window.removeEventListener('resize', applyFraming);
  }, [camera, disabled]);

  useEffect(() => {
    if (!disabled) return;
    pointerActiveRef.current = false;
    targetOffsetRef.current.set(0, 0, 0);
    currentOffsetRef.current.set(0, 0, 0);
    isAtRestRef.current = true;
    camera.position
      .copy(HERO_CAMERA_BASE_POSITION)
      .multiplyScalar(factorRef.current);
    camera.lookAt(HERO_CAMERA_TARGET);
  }, [camera, disabled]);

  useEffect(() => {
    if (disabled) return;

    const pointerTarget =
      (events.connected instanceof HTMLElement ? events.connected : null) ??
      gl.domElement.parentElement ??
      gl.domElement;

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      pointerActiveRef.current = true;
    };

    const handleDeactivate = () => {
      pointerActiveRef.current = false;
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        pointerActiveRef.current = false;
      }
    };

    pointerTarget.addEventListener('pointermove', handlePointerMove as EventListener, {
      passive: true,
    });
    pointerTarget.addEventListener('pointerleave', handleDeactivate);
    window.addEventListener('blur', handleDeactivate);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      pointerTarget.removeEventListener('pointermove', handlePointerMove as EventListener);
      pointerTarget.removeEventListener('pointerleave', handleDeactivate);
      window.removeEventListener('blur', handleDeactivate);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [disabled, events.connected, gl.domElement]);

  useFrame((_, delta) => {
    if (disabled) return;

    const target = targetOffsetRef.current;
    const current = currentOffsetRef.current;

    if (pointerActiveRef.current) {
      const px = THREE.MathUtils.clamp(pointer.x, -1, 1);
      const py = THREE.MathUtils.clamp(pointer.y, -1, 1);
      target.set(
        py * ORBIT_MAX_PITCH_RAD,
        -px * ORBIT_MAX_YAW_RAD,
        py * ORBIT_MAX_DOLLY_RATIO
      );
    } else {
      target.set(0, 0, 0);
    }

    const dx = Math.abs(target.x - current.x);
    const dy = Math.abs(target.y - current.y);
    const dz = Math.abs(target.z - current.z);
    const maxTargetDelta = Math.max(dx, dy, dz);

    if (maxTargetDelta < ORBIT_REST_EPSILON && isAtRestRef.current) {
      return;
    }

    if (maxTargetDelta < ORBIT_REST_EPSILON) {
      current.copy(target);
      isAtRestRef.current = true;
    } else {
      isAtRestRef.current = false;
      const alpha = 1 - Math.exp(-ORBIT_DAMPING_LAMBDA * Math.min(delta, 0.1));
      current.lerp(target, alpha);
    }

    scratchSphericalRef.current.set(
      HERO_CAMERA_BASE_SPHERICAL.radius * factorRef.current * (1 + current.z),
      HERO_CAMERA_BASE_SPHERICAL.phi + current.x,
      HERO_CAMERA_BASE_SPHERICAL.theta + current.y
    );
    scratchPositionRef.current
      .setFromSpherical(scratchSphericalRef.current)
      .add(HERO_CAMERA_TARGET);
    camera.position.copy(scratchPositionRef.current);
    camera.lookAt(HERO_CAMERA_TARGET);
  });

  return null;
}

const DESK_ZOOM_MIN = 2.05;
const DESK_ZOOM_MAX = 6.2;
const DESK_ZOOM_TARGET = new THREE.Vector3(0, 0.22, 0);

export interface DeskZoomCommand {
  kind: 'in' | 'out' | 'reset';
  token: number;
}

export interface HeroDeskSceneProps {
  paused: boolean;
  isStill?: boolean;
  reducedMotion: boolean;
  activeSpot: string | null;
  onSelectSpot: (id: string | null) => void;
  zoomCommand?: DeskZoomCommand | null;
  onFirstFrame: () => void;
  onDrawCalls: (calls: number) => void;
  onError: () => void;
}

function DeskZoomController({
  zoomCommand,
}: {
  zoomCommand?: DeskZoomCommand | null;
}) {
  const camera = useThree((s) => s.camera);
  const invalidate = useThree((s) => s.invalidate);
  const controls = useThree((s) => s.controls) as {
    target: THREE.Vector3;
    update: () => void;
    addEventListener: (type: string, fn: () => void) => void;
    removeEventListener: (type: string, fn: () => void) => void;
  } | null;

  const targetDistRef = useRef<number | null>(null);
  const resettingRef = useRef<boolean>(false);
  const lastTokenRef = useRef<number>(0);
  const dirVecRef = useRef<THREE.Vector3>(new THREE.Vector3());

  useEffect(() => {
    if (!controls) return;
    const cancel = () => {
      targetDistRef.current = null;
      resettingRef.current = false;
    };
    controls.addEventListener('start', cancel);
    return () => controls.removeEventListener('start', cancel);
  }, [controls]);

  useEffect(() => {
    if (!zoomCommand || zoomCommand.token === lastTokenRef.current) return;
    lastTokenRef.current = zoomCommand.token;

    const focus = controls?.target ?? DESK_ZOOM_TARGET;
    const currentDist = camera.position.distanceTo(focus);

    if (zoomCommand.kind === 'reset') {
      resettingRef.current = true;
      targetDistRef.current = null;
      invalidate();
      return;
    }

    resettingRef.current = false;
    const baseDist = targetDistRef.current ?? currentDist;
    const nextDist =
      zoomCommand.kind === 'in'
        ? Math.max(DESK_ZOOM_MIN, baseDist * 0.8)
        : Math.min(DESK_ZOOM_MAX, baseDist * 1.25);
    targetDistRef.current = nextDist;
    invalidate();
  }, [zoomCommand, camera, controls, invalidate]);

  useFrame((_, delta) => {
    const focus = controls?.target ?? DESK_ZOOM_TARGET;
    const dt = Math.min(delta, 0.05);

    if (resettingRef.current) {
      const alpha = 1 - Math.exp(-8 * dt);
      camera.position.lerp(HERO_CAMERA_BASE_POSITION, alpha);
      if (controls) {
        controls.target.lerp(DESK_ZOOM_TARGET, alpha);
        controls.update();
      } else {
        camera.lookAt(DESK_ZOOM_TARGET);
      }
      invalidate();
      if (
        camera.position.distanceTo(HERO_CAMERA_BASE_POSITION) < 0.015 &&
        (!controls || controls.target.distanceTo(DESK_ZOOM_TARGET) < 0.015)
      ) {
        camera.position.copy(HERO_CAMERA_BASE_POSITION);
        if (controls) {
          controls.target.copy(DESK_ZOOM_TARGET);
          controls.update();
        }
        resettingRef.current = false;
      }
      return;
    }

    if (targetDistRef.current !== null) {
      dirVecRef.current.subVectors(camera.position, focus);
      const currentDist = dirVecRef.current.length();
      if (currentDist > 0.001) {
        const nextDist = THREE.MathUtils.damp(currentDist, targetDistRef.current, 10, dt);
        dirVecRef.current.normalize().multiplyScalar(nextDist);
        camera.position.copy(focus).add(dirVecRef.current);
        controls?.update();
        invalidate();
        if (Math.abs(nextDist - targetDistRef.current) < 0.01) {
          targetDistRef.current = null;
        }
      }
    }
  });

  return null;
}

export default function HeroDeskScene({
  paused,
  isStill = false,
  reducedMotion,
  activeSpot,
  onSelectSpot,
  zoomCommand,
  onFirstFrame,
  onDrawCalls,
  onError,
}: HeroDeskSceneProps) {
  const prefersReducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const motionSuppressed = reducedMotion || isStill || prefersReducedMotion;
  // Use 'demand' instead of 'never' when motion is reduced so OrbitControls drag/zoom stays interactive (including Windows touch laptops)
  const frameloop = paused ? 'never' : motionSuppressed ? 'demand' : 'always';

  return (
    <Canvas
      dpr={[1, 1.5]}
      frameloop={frameloop}
      shadows={false}
      camera={{
        position: HERO_CAMERA_BASE_TUPLE,
        fov: 32,
        near: 0.1,
        far: 20,
      }}
      onCreated={({ gl }) => {
        gl.setClearColor(0x000000, 0);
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
        alpha: true,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.32,
      }}
    >
      <Environment resolution={64} frames={1} environmentIntensity={0.62}>
        <Lightformer
          form="rect"
          intensity={1.6}
          color="#FFD6B0"
          position={[-3, 4, 3]}
          scale={[4, 3, 1]}
          target={[0, 0.5, 0]}
        />
        <Lightformer
          form="rect"
          intensity={0.9}
          color="#A9C1FF"
          position={[4, 2.5, 2]}
          scale={[3, 3, 1]}
          target={[0, 0.5, 0]}
        />
      </Environment>

      <ambientLight color="#EDE8DF" intensity={0.85} />
      <directionalLight position={[-3.2, 4.5, 3.0]} intensity={2.4} color="#FFE8D0" />
      <directionalLight position={[3.6, 2.4, 1.6]} intensity={1.1} color="#C4D6FF" />
      <directionalLight position={[2.2, 2.4, -2.8]} intensity={1.4} color="#FFB375" />

      <HeroCameraRig disabled={true} />
      <HeroDeskCluster
        reducedMotion={motionSuppressed}
        activeSpot={activeSpot}
        onSelectSpot={onSelectSpot}
      />
      <OrbitControls
        makeDefault
        enabled={!paused}
        enablePan={false}
        enableZoom={!paused}
        zoomSpeed={0.85}
        minDistance={DESK_ZOOM_MIN}
        maxDistance={DESK_ZOOM_MAX}
        enableDamping
        dampingFactor={0.07}
        minPolarAngle={Math.PI * 0.2}
        maxPolarAngle={Math.PI * 0.48}
        target={[0, 0.22, 0]}
      />
      <DeskZoomController zoomCommand={zoomCommand} />
      <StillFrameTrigger active={motionSuppressed && !paused} />
      <FirstFrameProbe onFirstFrame={onFirstFrame} onDrawCalls={onDrawCalls} />
    </Canvas>
  );
}
