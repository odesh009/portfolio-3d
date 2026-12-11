'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { ColoredGeometryPart, mergeColoredParts } from '@/three/Studio/geometryHelpers';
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
  soil: '#2B2119',
  leafDark: '#2D7D57',
  leafBright: '#43D98B',
  bulb: '#FFE5C4',
} as const;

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

function createHeroMonitorTexture(): THREE.CanvasTexture {
  const width = 512;
  const height = 320;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#090B0E';
    ctx.fillRect(0, 0, width, height);

    // Subtle grid backdrop
    ctx.strokeStyle = 'rgba(236, 237, 239, 0.04)';
    ctx.lineWidth = 1;
    for (let x = 32; x < width; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 42);
      ctx.lineTo(x, height);
      ctx.stroke();
    }

    // Window bar
    ctx.fillStyle = '#14171C';
    ctx.fillRect(0, 0, width, 40);
    ctx.strokeStyle = '#23262B';
    ctx.beginPath();
    ctx.moveTo(0, 40);
    ctx.lineTo(width, 40);
    ctx.stroke();

    const dots = ['#C97A46', '#6B8CFF', '#43D98B'];
    dots.forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(24 + i * 18, 20, 4.5, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.fillStyle = '#71767E';
    ctx.font = '600 15px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText('AGENT STACK · LIVE', 88, 25);

    // Telemetry lines
    const lines = [
      { text: '$ hindsight recall --scope prod', color: '#43D98B' },
      { text: 'graph.nodes = 1482  edges = 4190', color: '#ECEDEF' },
      { text: 'mcp.bitbucket · pr #142 reviewed', color: '#A8ACB3' },
      { text: 'soil.moisture = 34.2% · valve ok', color: '#C97A46' },
      { text: 'status: 4 systems nominal', color: '#43D98B' },
    ];

    ctx.font = '500 17px ui-monospace, SFMono-Regular, Menlo, monospace';
    lines.forEach((line, idx) => {
      const y = 72 + idx * 44;
      if (idx === lines.length - 1) {
        ctx.fillStyle = 'rgba(67, 217, 139, 0.12)';
        ctx.fillRect(20, y - 22, width - 40, 32);
      }
      ctx.fillStyle = line.color;
      ctx.fillText(line.text, 28, y);
    });

    // Bottom status rules
    ctx.fillStyle = '#C97A46';
    ctx.fillRect(28, height - 22, 92, 3);
    ctx.fillStyle = '#43D98B';
    ctx.fillRect(128, height - 22, 46, 3);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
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

function HeroDeskCluster({ reducedMotion }: { reducedMotion: boolean }) {
  const clusterRef = useRef<THREE.Group>(null);
  const [keyboardFailed, setKeyboardFailed] = useState(false);
  const [cameraFailed, setCameraFailed] = useState(false);

  const handleKeyboardError = useCallback(() => setKeyboardFailed(true), []);
  const handleCameraError = useCallback(() => setCameraFailed(true), []);

  const screenTex = useMemo(() => createHeroMonitorTexture(), []);

  // ~12 desk objects merged into 1 matte-dark draw call + 1 copper accent draw call + plant leaves + keycaps + screen + LEDs
  const staticDeskGeo = useMemo(() => {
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
      // 4. Primary monitor (stand + arm + crisp matte bezel)
      ...transformParts(
        [
          {
            geometry: new RoundedBoxGeometry(0.18, 0.014, 0.14, 1, 0.004),
            color: DESK_TOKENS.chassis,
            position: [0, 0.007, -0.02],
          },
          {
            geometry: new RoundedBoxGeometry(0.055, 0.22, 0.045, 1, 0.006),
            color: DESK_TOKENS.chassis,
            position: [0, 0.115, -0.03],
          },
          {
            geometry: new RoundedBoxGeometry(0.68, 0.42, 0.028, 1, 0.01),
            color: DESK_TOKENS.surface,
            position: [0, 0.37, 0],
          },
        ],
        [-0.08, 0.688, -0.18],
        0.08
      ),
      // 5. Rear desk riser shelf (holds camera prop behind the desk mat/MCP zone)
      {
        geometry: new RoundedBoxGeometry(0.36, 0.02, 0.17, 1, 0.005),
        color: DESK_TOKENS.surface2,
        position: [0.44, 0.86, -0.38],
      },
      {
        geometry: new RoundedBoxGeometry(0.022, 0.18, 0.022, 1, 0.004),
        color: DESK_TOKENS.chassis,
        position: [0.3, 0.775, -0.43],
      },
      {
        geometry: new RoundedBoxGeometry(0.022, 0.18, 0.022, 1, 0.004),
        color: DESK_TOKENS.chassis,
        position: [0.58, 0.775, -0.43],
      },
      // 6. Mouse
      {
        geometry: new RoundedBoxGeometry(0.06, 0.026, 0.102, 1, 0.01),
        color: DESK_TOKENS.chassis,
        position: [0.22, 0.708, 0.16],
      },
      // 7. Laptop (angled on right side)
      ...transformParts(
        [
          {
            geometry: new RoundedBoxGeometry(0.34, 0.015, 0.23, 1, 0.005),
            color: DESK_TOKENS.chassis,
            position: [0, 0.008, 0],
          },
          {
            geometry: new RoundedBoxGeometry(0.34, 0.22, 0.011, 1, 0.004),
            color: DESK_TOKENS.surface,
            position: [0, 0.11 * Math.cos(-0.34) + 0.015, -0.11 + 0.11 * Math.sin(-0.34)],
            rotation: [-0.34, 0, 0],
          },
          {
            geometry: new THREE.PlaneGeometry(0.30, 0.18),
            color: '#111622',
            position: [0, 0.11 * Math.cos(-0.34) + 0.015, -0.103 + 0.11 * Math.sin(-0.34)],
            rotation: [-0.34, 0, 0],
          },
        ],
        [0.54, 0.688, 0.04],
        -0.42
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
        [-0.68, 0.688, -0.18],
        0.18
      ),
      // 10. Potted plant base (stoneware pot + soil)
      ...transformParts(
        [
          {
            geometry: new THREE.CylinderGeometry(0.078, 0.062, 0.13, 16),
            color: DESK_TOKENS.chassis,
            position: [0, 0.065, 0],
          },
          {
            geometry: new THREE.CylinderGeometry(0.072, 0.072, 0.014, 16),
            color: DESK_TOKENS.soil,
            position: [0, 0.126, 0],
          },
        ],
        [-0.50, 0.688, -0.22]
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
          // Bottom book cover + pages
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
          // Top book cover + pages (slightly offset and rotated)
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
        [-0.68, 0.688, 0.18],
        0.16
      ),
      // 13. Small foreground-right ceramic plant pot + soil
      ...transformParts(
        [
          {
            geometry: new THREE.CylinderGeometry(0.064, 0.048, 0.095, 16),
            color: DESK_TOKENS.paper,
            position: [0, 0.0475, 0],
          },
          {
            geometry: new THREE.CylinderGeometry(0.058, 0.058, 0.012, 16),
            color: DESK_TOKENS.soil,
            position: [0, 0.092, 0],
          },
        ],
        [0.75, 0.688, -0.25]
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
    ];

    return mergeColoredParts(parts);
  }, []);

  // Copper metallic accents (12. coffee mug + lamp collar + pot rim + pen)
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
        geometry: new THREE.CylinderGeometry(0.08, 0.08, 0.012, 16),
        color: DESK_TOKENS.copper,
        position: [-0.50, 0.816, -0.22],
      },
      // Pen resting next to notebook
      {
        geometry: new THREE.CylinderGeometry(0.006, 0.006, 0.145, 8),
        color: DESK_TOKENS.copper,
        position: [-0.26, 0.702, 0.24],
        rotation: [Math.PI / 2, 0, 0.34],
      },
      // Lamp shade copper rim
      {
        geometry: new RoundedBoxGeometry(0.162, 0.012, 0.098, 1, 0.004),
        color: DESK_TOKENS.copper,
        position: [-0.57, 1.015, -0.115],
        rotation: [0.18, 0.18, -0.38],
      },
    ];

    return mergeColoredParts(parts);
  }, []);

  // Plant leaves (merged botanical foliage cluster)
  const plantLeavesGeo = useMemo(() => {
    const leafSpecs: Array<{ rotY: number; tilt: number; height: number; bright: boolean }> = [
      { rotY: 0.2, tilt: 0.45, height: 0.18, bright: true },
      { rotY: 1.25, tilt: 0.52, height: 0.16, bright: false },
      { rotY: 2.35, tilt: 0.38, height: 0.20, bright: true },
      { rotY: 3.4, tilt: 0.58, height: 0.15, bright: false },
      { rotY: 4.55, tilt: 0.44, height: 0.19, bright: true },
      { rotY: 5.5, tilt: 0.32, height: 0.21, bright: false },
      { rotY: 0.8, tilt: 0.18, height: 0.22, bright: true },
    ];

    const parts: ColoredGeometryPart[] = [
      ...leafSpecs.map((leaf) => ({
        geometry: new RoundedBoxGeometry(0.044, leaf.height, 0.01, 1, 0.004),
        color: leaf.bright ? DESK_TOKENS.leafBright : DESK_TOKENS.leafDark,
        position: [
          -0.50 + Math.sin(leaf.rotY) * 0.032,
          0.82 + leaf.height * 0.42,
          -0.22 + Math.cos(leaf.rotY) * 0.032,
        ] as [number, number, number],
        rotation: [Math.cos(leaf.rotY) * leaf.tilt, leaf.rotY, -Math.sin(leaf.rotY) * leaf.tilt] as [
          number,
          number,
          number,
        ],
      })),
      // Small succulent leaves on right-back corner pot
      ...leafSpecs.slice(0, 6).map((leaf, i) => {
        const angle = (i / 6) * Math.PI * 2 + 0.3;
        const h = 0.095 + (i % 2) * 0.025;
        return {
          geometry: new RoundedBoxGeometry(0.032, h, 0.009, 1, 0.003),
          color: i % 2 === 0 ? DESK_TOKENS.leafBright : DESK_TOKENS.leafDark,
          position: [
            0.75 + Math.sin(angle) * 0.022,
            0.785 + h * 0.38,
            -0.25 + Math.cos(angle) * 0.022,
          ] as [number, number, number],
          rotation: [Math.cos(angle) * 0.55, angle, -Math.sin(angle) * 0.55] as [
            number,
            number,
            number,
          ],
        };
      }),
    ];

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
      // Monitor status dot
      {
        geometry: new THREE.SphereGeometry(0.006, 8, 8),
        color: DESK_TOKENS.green,
        position: [0.22, 0.875, -0.18],
      },
      // Warm lamp bulb
      {
        geometry: new THREE.SphereGeometry(0.02, 10, 10),
        color: DESK_TOKENS.bulb,
        position: [-0.57, 1.005, -0.115],
      },
    ];
    return mergeColoredParts(parts);
  }, []);

  useEffect(() => {
    return () => {
      screenTex.dispose();
      staticDeskGeo.dispose();
      copperAccentGeo.dispose();
      plantLeavesGeo.dispose();
      ledsGeo.dispose();
    };
  }, [screenTex, staticDeskGeo, copperAccentGeo, plantLeavesGeo, ledsGeo]);

  useFrame((state) => {
    if (!clusterRef.current || reducedMotion) return;
    const t = state.clock.getElapsedTime();
    clusterRef.current.rotation.y = -0.32 + Math.sin(t * 0.35) * 0.14;
  });

  return (
    <group ref={clusterRef} rotation={[0, -0.32, 0]} position={[0, -0.45, 0]}>
      {/* Desk + monitor bezel + laptop + lamp + notebook + pot + rear shelf */}
      <mesh geometry={staticDeskGeo}>
        <meshStandardMaterial vertexColors roughness={0.62} metalness={0.14} />
      </mesh>

      {/* Copper accents (mug, pot collar, pen, lamp rim) */}
      <mesh geometry={copperAccentGeo}>
        <meshStandardMaterial vertexColors roughness={0.28} metalness={0.76} />
      </mesh>

      {/* Plant foliage */}
      <mesh geometry={plantLeavesGeo}>
        <meshStandardMaterial vertexColors roughness={0.55} metalness={0.05} />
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
        <ProceduralCamera position={[0.44, 0.87, -0.37]} rotation={[0, 0.12, 0]} />
      ) : (
        <Suspense
          fallback={
            <ProceduralCamera position={[0.44, 0.87, -0.37]} rotation={[0, 0.12, 0]} />
          }
        >
          <PropModel
            name="camera"
            size={0.23}
            position={[0.44, 0.87, -0.37]}
            rotation={[0, 0.12, 0]}
            onError={handleCameraError}
          />
        </Suspense>
      )}

      {/* Monitor screen plane */}
      <group position={[-0.08, 0.688, -0.18]} rotation={[0, 0.08, 0]}>
        <mesh position={[0, 0.37, 0.015]}>
          <planeGeometry args={[0.635, 0.38]} />
          <meshStandardMaterial
            map={screenTex}
            emissiveMap={screenTex}
            emissive="#ffffff"
            emissiveIntensity={0.78}
            roughness={0.22}
            metalness={0.05}
          />
        </mesh>
      </group>

      {/* Live indicator LEDs & lamp bulb */}
      <mesh geometry={ledsGeo}>
        <meshBasicMaterial vertexColors toneMapped={false} />
      </mesh>

      {/* Warm desk lamp pool light */}
      <pointLight
        position={[-0.48, 0.98, -0.06]}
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

export interface HeroDeskSceneProps {
  paused: boolean;
  reducedMotion: boolean;
  onFirstFrame: () => void;
  onDrawCalls: (calls: number) => void;
  onError: () => void;
}

export default function HeroDeskScene({
  paused,
  reducedMotion,
  onFirstFrame,
  onDrawCalls,
  onError,
}: HeroDeskSceneProps) {
  const frameloop = paused ? 'never' : reducedMotion ? 'demand' : 'always';

  return (
    <Canvas
      dpr={[1, 1.5]}
      frameloop={frameloop}
      shadows={false}
      camera={{
        position: [2.15, 1.56, 2.55],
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

      <HeroDeskCluster reducedMotion={reducedMotion} />
      <FirstFrameProbe onFirstFrame={onFirstFrame} onDrawCalls={onDrawCalls} />
    </Canvas>
  );
}
