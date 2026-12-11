'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { ColoredGeometryPart, mergeColoredParts } from '@/three/Studio/geometryHelpers';
import { JourneyEvent } from '@/lib/journeyContent';

const JOURNEY_TOKENS = {
  ground: '#0B0C0E',
  surface: '#242A34',
  surfaceLight: '#343C4A',
  graphite: '#6C798E',
  graphiteCool: '#95A7C4',
  paper: '#F2EFE9',
  copper: '#C97A46',
  copperBright: '#E59C68',
  green: '#43D98B',
  greenDark: '#267E53',
  soil: '#3B2C20',
  blue: '#6B8CFF',
} as const;

// 9 control points: lead-in, 7 journey nodes, lead-out.
// Primary progression along (+2.4, +0.55, -3.6) per beat (~4.36 units apart)
// with gentle lateral S-undulations so nodes stay clearly separated in depth.
const CURVE_CONTROL_POINTS: [number, number, number][] = [
  [-14.4, -3.45, 21.6],   // lead-in (off-screen lower-left at Beat 0)
  [-6.85, -1.8, 11.03],   // 0: School
  [-5.12, -1.25, 6.99],   // 1: College
  [-2.11, -0.7, 3.79],    // 2: Hardware and networking
  [-0.33, -0.15, -0.22],  // 3: Coding
  [2.7, 0.4, -3.4],       // 4: Cloud
  [4.59, 0.95, -7.34],    // 5: Agents
  [7.35, 1.5, -10.7],     // 6: Modern farming
  [16.8, 3.65, -25.2],    // lead-out (exits right edge cleanly at Beat 6)
];

const CHORD_DIRECTION = new THREE.Vector3(2.4, 0.55, -3.6).normalize();
const NODE_CENTER_Y = 0.26;
const NODE_OBJECT_MAX_DIM = 0.55;
const NODE_RING_RADIUS = 0.42;

export interface JourneyNodeRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
  centerX: number;
  centerY: number;
  centerXPct: number;
  centerYPct: number;
}

export interface JourneyRibbonBBox {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  sampleCount: number;
}

export interface JourneyFramingDebug {
  activeIndex: number;
  curveU: number;
  canvasWidth: number;
  canvasHeight: number;
  nodeRect: JourneyNodeRect;
  ribbonBox: JourneyRibbonBBox;
}

declare global {
  interface Window {
    __journeyFraming?: JourneyFramingDebug;
  }
}

function findArcLengthUForT(
  curve: THREE.CatmullRomCurve3,
  totalLength: number,
  targetT: number
): number {
  let lo = 0;
  let hi = 1;
  for (let iter = 0; iter < 24; iter++) {
    const mid = (lo + hi) * 0.5;
    const t = curve.getUtoTmapping(mid, mid * totalLength);
    if (t < targetT) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return (lo + hi) * 0.5;
}

/**
 * Maps linear scroll progress (0..1) across the 7 node curve positions with a
 * smooth sinusoidal dwell around each beat so the camera settles cleanly.
 */
export function mapScrollToCurveProgress(raw: number, nodeUs: number[]): number {
  const clamped = Math.min(1, Math.max(0, raw));
  const segments = Math.max(1, nodeUs.length - 1);
  const scaled = clamped * segments;
  const idx = Math.min(segments - 1, Math.floor(scaled));
  const u = scaled - idx;
  const dwell = 0.72;
  const mappedU = u - (dwell / (Math.PI * 2)) * Math.sin(Math.PI * 2 * u);
  return THREE.MathUtils.lerp(nodeUs[idx], nodeUs[idx + 1], mappedU);
}

function getEraColor(t: number, target: THREE.Color): THREE.Color {
  const cool = new THREE.Color(JOURNEY_TOKENS.graphiteCool);
  const copper = new THREE.Color(JOURNEY_TOKENS.copper);
  const green = new THREE.Color(JOURNEY_TOKENS.green);

  if (t <= 0.45) {
    return target.copy(cool).lerp(copper, THREE.MathUtils.smoothstep(t, 0.22, 0.45) * 0.45);
  }
  if (t <= 0.76) {
    return target.copy(cool).lerp(copper, 0.45 + THREE.MathUtils.smoothstep(t, 0.45, 0.74) * 0.55);
  }
  return target.copy(copper).lerp(green, THREE.MathUtils.smoothstep(t, 0.76, 0.90));
}

/**
 * Builds each stage's procedural studio-kit sculpture (merged into 1 vertex-colored
 * draw call) and normalises its longest bounding-box dimension to 0.55 units.
 */
function buildNodeSculptureGeometry(id: string): THREE.BufferGeometry {
  const parts: ColoredGeometryPart[] = [];

  switch (id) {
    case 'school': {
      // Open book: angled left & right covers + page blocks + copper bookmark
      parts.push(
        {
          geometry: new RoundedBoxGeometry(0.14, 0.018, 0.2, 1, 0.004),
          color: JOURNEY_TOKENS.graphite,
          position: [-0.072, 0.028, 0],
          rotation: [0, 0, 0.42],
        },
        {
          geometry: new RoundedBoxGeometry(0.14, 0.018, 0.2, 1, 0.004),
          color: JOURNEY_TOKENS.graphite,
          position: [0.072, 0.028, 0],
          rotation: [0, 0, -0.42],
        },
        {
          geometry: new RoundedBoxGeometry(0.128, 0.02, 0.184, 1, 0.003),
          color: JOURNEY_TOKENS.paper,
          position: [-0.066, 0.044, 0],
          rotation: [0, 0, 0.38],
        },
        {
          geometry: new RoundedBoxGeometry(0.128, 0.02, 0.184, 1, 0.003),
          color: JOURNEY_TOKENS.paper,
          position: [0.066, 0.044, 0],
          rotation: [0, 0, -0.38],
        },
        {
          geometry: new THREE.CylinderGeometry(0.012, 0.012, 0.2, 10),
          color: JOURNEY_TOKENS.graphiteCool,
          position: [0, 0.018, 0],
          rotation: [Math.PI / 2, 0, 0],
        },
        {
          geometry: new THREE.BoxGeometry(0.018, 0.007, 0.21),
          color: JOURNEY_TOKENS.copper,
          position: [0.03, 0.058, 0.01],
          rotation: [0, 0.08, -0.36],
        }
      );
      break;
    }
    case 'college': {
      // Gear: outer ring + hub + 6 radial teeth
      parts.push(
        {
          geometry: new THREE.TorusGeometry(0.095, 0.026, 10, 24),
          color: JOURNEY_TOKENS.graphiteCool,
          position: [0, 0, 0],
        },
        {
          geometry: new THREE.CylinderGeometry(0.046, 0.046, 0.05, 16),
          color: JOURNEY_TOKENS.copper,
          position: [0, 0, 0],
          rotation: [Math.PI / 2, 0, 0],
        }
      );
      const teeth = 6;
      for (let t = 0; t < teeth; t++) {
        const angle = (t / teeth) * Math.PI * 2;
        parts.push({
          geometry: new RoundedBoxGeometry(0.038, 0.048, 0.046, 1, 0.006),
          color: JOURNEY_TOKENS.graphite,
          position: [Math.cos(angle) * 0.122, Math.sin(angle) * 0.122, 0],
          rotation: [0, 0, angle + Math.PI / 2],
        });
      }
      break;
    }
    case 'hardware': {
      // Server rack: dark frame + 4 stacked blades + accent bar
      parts.push({
        geometry: new RoundedBoxGeometry(0.18, 0.25, 0.14, 1, 0.01),
        color: JOURNEY_TOKENS.surface,
        position: [0, 0, 0],
      });
      for (let b = 0; b < 4; b++) {
        const y = -0.075 + b * 0.05;
        parts.push({
          geometry: new RoundedBoxGeometry(0.15, 0.034, 0.15, 1, 0.005),
          color: b === 2 ? JOURNEY_TOKENS.copper : JOURNEY_TOKENS.graphite,
          position: [0, y, 0.004],
        });
      }
      parts.push({
        geometry: new THREE.BoxGeometry(0.014, 0.21, 0.01),
        color: JOURNEY_TOKENS.graphiteCool,
        position: [-0.065, 0, 0.078],
      });
      break;
    }
    case 'code': {
      // Code bracket pair < / > with solid 3D depth
      parts.push(
        {
          geometry: new RoundedBoxGeometry(0.108, 0.026, 0.042, 1, 0.006),
          color: JOURNEY_TOKENS.paper,
          position: [-0.09, 0.036, 0],
          rotation: [0, 0, 0.62],
        },
        {
          geometry: new RoundedBoxGeometry(0.108, 0.026, 0.042, 1, 0.006),
          color: JOURNEY_TOKENS.paper,
          position: [-0.09, -0.036, 0],
          rotation: [0, 0, -0.62],
        },
        {
          geometry: new RoundedBoxGeometry(0.024, 0.195, 0.038, 1, 0.006),
          color: JOURNEY_TOKENS.copper,
          position: [0, 0, 0],
          rotation: [0, 0, -0.3],
        },
        {
          geometry: new RoundedBoxGeometry(0.108, 0.026, 0.042, 1, 0.006),
          color: JOURNEY_TOKENS.paper,
          position: [0.09, 0.036, 0],
          rotation: [0, 0, -0.62],
        },
        {
          geometry: new RoundedBoxGeometry(0.108, 0.026, 0.042, 1, 0.006),
          color: JOURNEY_TOKENS.paper,
          position: [0.09, -0.036, 0],
          rotation: [0, 0, 0.62],
        }
      );
      break;
    }
    case 'cloud': {
      // Cloud of small cubes (6 varied cubes)
      const cubes: Array<{ pos: [number, number, number]; size: number; color: string }> = [
        { pos: [0, 0.02, 0], size: 0.115, color: JOURNEY_TOKENS.paper },
        { pos: [-0.088, -0.015, 0.02], size: 0.088, color: JOURNEY_TOKENS.graphiteCool },
        { pos: [0.092, -0.01, -0.015], size: 0.092, color: JOURNEY_TOKENS.graphiteCool },
        { pos: [-0.036, 0.075, -0.025], size: 0.072, color: JOURNEY_TOKENS.copper },
        { pos: [0.048, 0.062, 0.035], size: 0.068, color: JOURNEY_TOKENS.paper },
        { pos: [0.01, -0.045, 0.055], size: 0.064, color: JOURNEY_TOKENS.graphite },
      ];
      cubes.forEach((c) => {
        parts.push({
          geometry: new RoundedBoxGeometry(c.size, c.size, c.size, 1, 0.01),
          color: c.color,
          position: c.pos,
        });
      });
      break;
    }
    case 'agents': {
      // Microchip: thicker substrate + raised copper die + 4 pin rails, tilted for clear silhouette
      parts.push(
        {
          geometry: new RoundedBoxGeometry(0.17, 0.044, 0.17, 1, 0.01),
          color: JOURNEY_TOKENS.surface,
          position: [0, 0, 0],
        },
        {
          geometry: new RoundedBoxGeometry(0.088, 0.034, 0.088, 1, 0.006),
          color: JOURNEY_TOKENS.copper,
          position: [0, 0.034, 0],
        },
        {
          geometry: new RoundedBoxGeometry(0.028, 0.018, 0.14, 1, 0.004),
          color: JOURNEY_TOKENS.copperBright,
          position: [0.098, -0.006, 0],
        },
        {
          geometry: new RoundedBoxGeometry(0.028, 0.018, 0.14, 1, 0.004),
          color: JOURNEY_TOKENS.copperBright,
          position: [-0.098, -0.006, 0],
        },
        {
          geometry: new RoundedBoxGeometry(0.14, 0.018, 0.028, 1, 0.004),
          color: JOURNEY_TOKENS.copperBright,
          position: [0, -0.006, 0.098],
        },
        {
          geometry: new RoundedBoxGeometry(0.14, 0.018, 0.028, 1, 0.004),
          color: JOURNEY_TOKENS.copperBright,
          position: [0, -0.006, -0.098],
        }
      );
      break;
    }
    case 'farming':
    default: {
      // Sprout in soil: tray + soil disc + strong stem + two leaves + copper sensor probe
      parts.push(
        {
          geometry: new THREE.CylinderGeometry(0.095, 0.078, 0.056, 16),
          color: JOURNEY_TOKENS.surfaceLight,
          position: [0, -0.068, 0],
        },
        {
          geometry: new THREE.CylinderGeometry(0.086, 0.086, 0.018, 16),
          color: JOURNEY_TOKENS.soil,
          position: [0, -0.038, 0],
        },
        {
          geometry: new THREE.CylinderGeometry(0.015, 0.019, 0.14, 10),
          color: JOURNEY_TOKENS.greenDark,
          position: [0, 0.032, 0],
        },
        {
          geometry: new RoundedBoxGeometry(0.105, 0.018, 0.052, 1, 0.007),
          color: JOURNEY_TOKENS.green,
          position: [0.054, 0.095, 0],
          rotation: [0.22, 0.15, 0.42],
        },
        {
          geometry: new RoundedBoxGeometry(0.092, 0.018, 0.048, 1, 0.007),
          color: JOURNEY_TOKENS.green,
          position: [-0.048, 0.078, 0.012],
          rotation: [-0.18, -0.15, -0.46],
        },
        {
          geometry: new THREE.CylinderGeometry(0.009, 0.009, 0.095, 8),
          color: JOURNEY_TOKENS.copper,
          position: [0.055, -0.005, 0.038],
          rotation: [0.08, 0, -0.12],
        }
      );
      break;
    }
  }

  const merged = mergeColoredParts(parts);

  // Give the flat chip a natural tilt so its die and pins read cleanly from the oblique camera
  if (id === 'agents') {
    merged.rotateX(0.32);
  } else if (id === 'school') {
    merged.rotateX(0.24);
  }

  // Normalise longest dimension to 0.55 units and seat object cleanly on the ring plane
  merged.computeBoundingBox();
  const box = merged.boundingBox;
  if (box) {
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxDim = Math.max(size.x, size.y, size.z, 0.001);
    const scaleFactor = NODE_OBJECT_MAX_DIM / maxDim;

    merged.translate(-center.x, -center.y, -center.z);
    merged.scale(scaleFactor, scaleFactor, scaleFactor);

    // Seat object so its base sits neatly in/on the copper ring without floating above it
    merged.computeBoundingBox();
    if (merged.boundingBox) {
      const scaledSize = new THREE.Vector3();
      merged.boundingBox.getSize(scaledSize);
      const yLift = Math.max(-0.04, scaledSize.y * 0.22);
      merged.translate(0, yLift, 0);
    }
  }

  merged.computeBoundingBox();
  merged.computeBoundingSphere();
  return merged;
}

const RIBBON_CORE_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vViewNormal;
  varying vec3 vViewPos;

  void main() {
    vUv = uv;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPosition.xyz;
    vViewNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const RIBBON_CORE_FRAGMENT = /* glsl */ `
  uniform float uTime;

  varying vec2 vUv;
  varying vec3 vViewNormal;
  varying vec3 vViewPos;

  void main() {
    float t = vUv.x;

    vec3 coolGraphite = vec3(0.45, 0.55, 0.70);
    vec3 copper = vec3(0.84, 0.52, 0.30);
    vec3 green = vec3(0.28, 0.86, 0.56);

    // Colour migration: cool graphite -> warm copper -> emerald green by final segment
    float toCopper = smoothstep(0.22, 0.52, t);
    float toGreen = smoothstep(0.68, 0.83, t);

    vec3 baseColor = mix(coolGraphite, copper, toCopper);
    baseColor = mix(baseColor, green, toGreen);

    // Core emissive ~0.85: crisp line of light without blowing out to white-green
    float baseIntensity = mix(0.80, 0.86, toCopper);

    // Short travelling highlight band (~6% of the path)
    float pulseHead = fract(uTime * 0.14);
    float distPulse = abs(t - pulseHead);
    distPulse = min(distPulse, 1.0 - distPulse);
    float pulse = pow(smoothstep(0.03, 0.0, distPulse), 1.5);

    float ndotv = clamp(abs(dot(normalize(vViewNormal), normalize(vViewPos))), 0.0, 1.0);
    float rim = pow(1.0 - ndotv, 2.0);

    vec3 finalColor = baseColor * (baseIntensity + 0.08 * rim + 0.42 * pulse);
    vec3 sparkTint = mix(vec3(0.95, 0.72, 0.50), vec3(0.55, 0.94, 0.74), toGreen);
    finalColor += sparkTint * (pulse * 0.18);

    // Gentle fade only at far off-screen tips
    float tipFade = smoothstep(0.0, 0.02, t) * (1.0 - smoothstep(0.98, 1.0, t));
    gl_FragColor = vec4(finalColor * tipFade, 1.0);
  }
`;

const RIBBON_GLOW_FRAGMENT = /* glsl */ `
  uniform float uTime;

  varying vec2 vUv;
  varying vec3 vViewNormal;
  varying vec3 vViewPos;

  void main() {
    float t = vUv.x;

    vec3 coolGraphite = vec3(0.45, 0.55, 0.70);
    vec3 copper = vec3(0.84, 0.52, 0.30);
    vec3 green = vec3(0.28, 0.86, 0.56);

    float toCopper = smoothstep(0.22, 0.52, t);
    float toGreen = smoothstep(0.68, 0.83, t);

    vec3 glowColor = mix(coolGraphite, copper, toCopper);
    glowColor = mix(glowColor, green, toGreen);

    float pulseHead = fract(uTime * 0.14);
    float distPulse = abs(t - pulseHead);
    distPulse = min(distPulse, 1.0 - distPulse);
    float pulse = pow(smoothstep(0.032, 0.0, distPulse), 1.5);

    float ndotv = clamp(abs(dot(normalize(vViewNormal), normalize(vViewPos))), 0.0, 1.0);
    float softRadial = pow(ndotv, 1.45);
    float tipFade = smoothstep(0.0, 0.02, t) * (1.0 - smoothstep(0.98, 1.0, t));

    float alpha = (0.06 + 0.06 * pulse) * softRadial * tipFade;
    gl_FragColor = vec4(glowColor, alpha);
  }
`;

interface RibbonWorldProps {
  events: JourneyEvent[];
  scrollProgressRef: React.MutableRefObject<number>;
  isMobile: boolean;
  reducedMotion: boolean;
}

function RibbonWorld({
  events,
  scrollProgressRef,
  isMobile,
  reducedMotion,
}: RibbonWorldProps) {
  const nodeGroupRefs = useRef<Array<THREE.Group | null>>([]);
  const sculptureRefs = useRef<Array<THREE.Mesh | null>>([]);
  const coreMeshRef = useRef<THREE.Mesh>(null);
  const glowMeshRef = useRef<THREE.Mesh>(null);
  const motesPointsRef = useRef<THREE.Points>(null);
  const eraLightRef = useRef<THREE.PointLight>(null);

  const smoothState = useRef<{
    initialized: boolean;
    progress: number;
    camPos: THREE.Vector3;
    lookAt: THREE.Vector3;
    lastMobile: boolean;
  }>({
    initialized: false,
    progress: 0,
    camPos: new THREE.Vector3(),
    lookAt: new THREE.Vector3(),
    lastMobile: isMobile,
  });

  const framingDebugRef = useRef<JourneyFramingDebug>({
    activeIndex: 0,
    curveU: 0,
    canvasWidth: 0,
    canvasHeight: 0,
    nodeRect: {
      left: 0,
      top: 0,
      right: 0,
      bottom: 0,
      width: 0,
      height: 0,
      centerX: 0,
      centerY: 0,
      centerXPct: 0,
      centerYPct: 0,
    },
    ribbonBox: {
      minX: 0,
      maxX: 0,
      minY: 0,
      maxY: 0,
      sampleCount: 0,
    },
  });

  const { curve, coreGeo, glowGeo, nodeUs, ribbonSamples } = useMemo(() => {
    const pts = CURVE_CONTROL_POINTS.map(([x, y, z]) => new THREE.Vector3(x, y, z));
    const catmull = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.45);
    const core = new THREE.TubeGeometry(catmull, 280, 0.018, 6, false);
    const glow = new THREE.TubeGeometry(catmull, 280, 0.055, 6, false);

    const totalLength = catmull.getLength();
    const lastIdx = pts.length - 1;
    const us = events.map((_, idx) => findArcLengthUForT(catmull, totalLength, (idx + 1) / lastIdx));

    const samples: THREE.Vector3[] = [];
    const sampleTotal = 140;
    for (let i = 0; i <= sampleTotal; i++) {
      samples.push(catmull.getPointAt(i / sampleTotal));
    }

    return { curve: catmull, coreGeo: core, glowGeo: glow, nodeUs: us, ribbonSamples: samples };
  }, [events]);

  const coreMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: RIBBON_CORE_VERTEX,
        fragmentShader: RIBBON_CORE_FRAGMENT,
        uniforms: {
          uTime: { value: 0 },
        },
        toneMapped: true,
      }),
    []
  );

  const glowMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: RIBBON_CORE_VERTEX,
        fragmentShader: RIBBON_GLOW_FRAGMENT,
        uniforms: {
          uTime: { value: 0 },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: true,
      }),
    []
  );

  const ringGeo = useMemo(() => new THREE.TorusGeometry(NODE_RING_RADIUS, 0.011, 10, 48), []);
  const copperRingMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: JOURNEY_TOKENS.copper,
        emissive: JOURNEY_TOKENS.copper,
        emissiveIntensity: 0.42,
        roughness: 0.28,
        metalness: 0.78,
      }),
    []
  );

  const sculptureMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.42,
        metalness: 0.2,
      }),
    []
  );

  const nodeData = useMemo(() => {
    return events.map((event, idx) => {
      const u = nodeUs[idx] ?? idx / Math.max(1, events.length - 1);
      const point = curve.getPointAt(u);
      const sculptureGeo = buildNodeSculptureGeometry(event.id);
      return {
        event,
        idx,
        u,
        point,
        sculptureGeo,
      };
    });
  }, [events, curve, nodeUs]);

  // Subtle ambient dust motes distributed along the ribbon corridor
  const motesGeo = useMemo(() => {
    const count = 160;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const s1 = Math.sin(i * 12.9898) * 43758.5453;
      const s2 = Math.sin(i * 78.233) * 43758.5453;
      const s3 = Math.sin(i * 39.425) * 43758.5453;
      const rx = s1 - Math.floor(s1) - 0.5;
      const ry = s2 - Math.floor(s2) - 0.5;
      const rz = s3 - Math.floor(s3);
      const along = -10 + rz * 20;
      positions[i * 3] = along * 0.65 + rx * 7.5;
      positions[i * 3 + 1] = along * 0.15 + ry * 5.0;
      positions[i * 3 + 2] = -along + (rx * 4.0);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geo;
  }, []);

  const motesMat = useMemo(
    () =>
      new THREE.PointsMaterial({
        color: '#8A9BB8',
        size: 0.03,
        transparent: true,
        opacity: 0.3,
        depthWrite: false,
        sizeAttenuation: true,
      }),
    []
  );

  useEffect(() => {
    return () => {
      coreGeo.dispose();
      glowGeo.dispose();
    };
  }, [coreGeo, glowGeo]);

  useEffect(() => {
    return () => {
      nodeData.forEach((n) => {
        n.sculptureGeo.dispose();
      });
    };
  }, [nodeData]);

  useEffect(() => {
    return () => {
      coreMat.dispose();
      glowMat.dispose();
      ringGeo.dispose();
      copperRingMat.dispose();
      sculptureMat.dispose();
      motesGeo.dispose();
      motesMat.dispose();
    };
  }, [coreMat, glowMat, ringGeo, copperRingMat, sculptureMat, motesGeo, motesMat]);

  // Pre-allocated scratch structures for zero-GC useFrame
  const scratch = useMemo(
    () => ({
      up: new THREE.Vector3(0, 1, 0),
      pt: new THREE.Vector3(),
      nodeCenter: new THREE.Vector3(),
      tangent: new THREE.Vector3(),
      blendDir: new THREE.Vector3(),
      forward: new THREE.Vector3(),
      right: new THREE.Vector3(),
      camUp: new THREE.Vector3(),
      desiredCam: new THREE.Vector3(),
      desiredLook: new THREE.Vector3(),
      eraColor: new THREE.Color(),
      moteColor: new THREE.Color(),
      moteCool: new THREE.Color('#8A9BB8'),
      box: new THREE.Box3(),
      corner: new THREE.Vector3(),
      proj: new THREE.Vector3(),
    }),
    []
  );

  useFrame((state, delta) => {
    const { camera, size } = state;
    const dt = Math.min(delta, 0.12);
    const elapsed = state.clock.getElapsedTime();

    const perspCam = camera as THREE.PerspectiveCamera;
    const targetFov = isMobile ? 46 : 40;
    if (perspCam.fov !== targetFov) {
      perspCam.fov = targetFov;
      perspCam.updateProjectionMatrix();
    }

    const targetCurveU = mapScrollToCurveProgress(scrollProgressRef.current, nodeUs);

    if (!smoothState.current.initialized || smoothState.current.lastMobile !== isMobile) {
      smoothState.current.progress = targetCurveU;
      smoothState.current.lastMobile = isMobile;
    } else if (reducedMotion) {
      smoothState.current.progress = targetCurveU;
    } else {
      const progressAlpha = 1 - Math.exp(-6.5 * dt);
      smoothState.current.progress = THREE.MathUtils.lerp(
        smoothState.current.progress,
        targetCurveU,
        progressAlpha
      );
    }

    const u = THREE.MathUtils.clamp(smoothState.current.progress, nodeUs[0] ?? 0, nodeUs[nodeUs.length - 1] ?? 1);
    const shaderTime = reducedMotion ? 0.25 : elapsed;
    const coreShader = coreMeshRef.current?.material as THREE.ShaderMaterial | undefined;
    if (coreShader) {
      coreShader.uniforms.uTime.value = shaderTime;
    }
    const glowShader = glowMeshRef.current?.material as THREE.ShaderMaterial | undefined;
    if (glowShader) {
      glowShader.uniforms.uTime.value = shaderTime;
    }

    // Compute steady oblique camera basis so every node frames consistently:
    // Desktop: node centre at 62% width, 48% height; ribbon enters lower-left and exits right below 120px top margin.
    // Mobile: node centre at 50% width, 36% height (upper third above bottom card).
    curve.getPointAt(u, scratch.pt);
    curve.getTangentAt(u, scratch.tangent).normalize();
    scratch.blendDir.copy(CHORD_DIRECTION).lerp(scratch.tangent, 0.22).normalize();

    const obliqueRad = THREE.MathUtils.degToRad(isMobile ? 20 : 37);
    const cosA = Math.cos(obliqueRad);
    const sinA = Math.sin(obliqueRad);

    const bx = scratch.blendDir.x;
    const bz = scratch.blendDir.z;
    const hLen = Math.hypot(bx, bz) || 1;
    const nx = bx / hLen;
    const nz = bz / hLen;

    // Rotate horizontal forward left of curve direction so ribbon moves left-to-right across screen
    const fx = nx * cosA + nz * sinA;
    const fz = -nx * sinA + nz * cosA;
    const fy = isMobile ? -0.11 : -0.13;
    scratch.forward.set(fx, fy, fz).normalize();

    scratch.right.crossVectors(scratch.forward, scratch.up).normalize();
    scratch.camUp.crossVectors(scratch.right, scratch.forward).normalize();

    const halfTan = Math.tan(THREE.MathUtils.degToRad(perspCam.fov * 0.5));
    const aspect = size.width > 0 && size.height > 0 ? size.width / size.height : perspCam.aspect || 1.72;

    const dist = isMobile ? 3.25 : 2.85;
    const targetNdcX = isMobile ? 0.0 : 0.24;  // 0.24 => 62% width
    const targetNdcY = isMobile ? 0.28 : 0.04; // 0.04 => 48% canvas height, 0.28 => 36% mobile height

    const offsetR = targetNdcX * dist * halfTan * aspect;
    const offsetU = targetNdcY * dist * halfTan;

    scratch.nodeCenter.copy(scratch.pt).setY(scratch.pt.y + NODE_CENTER_Y);
    scratch.desiredLook
      .copy(scratch.nodeCenter)
      .addScaledVector(scratch.right, -offsetR)
      .addScaledVector(scratch.camUp, -offsetU);
    scratch.desiredCam.copy(scratch.desiredLook).addScaledVector(scratch.forward, -dist);

    if (!smoothState.current.initialized) {
      smoothState.current.camPos.copy(scratch.desiredCam);
      smoothState.current.lookAt.copy(scratch.desiredLook);
      smoothState.current.initialized = true;
    } else {
      const camAlpha = 1 - Math.exp(-5.4 * dt);
      const lookAlpha = 1 - Math.exp(-6.4 * dt);
      smoothState.current.camPos.lerp(scratch.desiredCam, camAlpha);
      smoothState.current.lookAt.lerp(scratch.desiredLook, lookAlpha);
    }

    camera.position.copy(smoothState.current.camPos);
    camera.lookAt(smoothState.current.lookAt);
    camera.updateMatrixWorld();

    // Era light & dust motes color migration
    getEraColor(u, scratch.eraColor);
    if (eraLightRef.current) {
      eraLightRef.current.position
        .copy(scratch.pt)
        .addScaledVector(scratch.up, 1.25)
        .addScaledVector(scratch.right, -0.45);
      eraLightRef.current.color.copy(scratch.eraColor);
    }

    scratch.moteColor.copy(scratch.moteCool).lerp(scratch.eraColor, 0.55);
    const pointsMat = motesPointsRef.current?.material as THREE.PointsMaterial | undefined;
    if (pointsMat) {
      pointsMat.color.copy(scratch.moteColor);
    }

    // Find closest node index and animate sculpture idle rotation
    let activeIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < nodeData.length; i++) {
      const d = Math.abs(u - nodeData[i].u);
      if (d < bestDist) {
        bestDist = d;
        activeIdx = i;
      }

      const sculpture = sculptureRefs.current[i];
      if (sculpture && !reducedMotion) {
        const isActive = d < 0.06;
        const speed = isActive ? 0.52 : 0.22;
        sculpture.rotation.y = elapsed * speed + i * 0.6;
        sculpture.position.y = NODE_CENTER_Y + Math.sin(elapsed * 1.3 + i) * 0.012;
      }
    }

    // Project active node bounding rect & visible ribbon bounding box for framing verification
    if (typeof window !== 'undefined' && size.width > 0 && size.height > 0) {
      const dbg = framingDebugRef.current;
      dbg.activeIndex = activeIdx;
      dbg.curveU = u;
      dbg.canvasWidth = size.width;
      dbg.canvasHeight = size.height;

      const activeGroup = nodeGroupRefs.current[activeIdx];
      if (activeGroup) {
        scratch.box.setFromObject(activeGroup);
        const min = scratch.box.min;
        const max = scratch.box.max;

        let left = Infinity;
        let top = Infinity;
        let right = -Infinity;
        let bottom = -Infinity;

        for (let ix = 0; ix < 2; ix++) {
          for (let iy = 0; iy < 2; iy++) {
            for (let iz = 0; iz < 2; iz++) {
              scratch.corner.set(
                ix === 0 ? min.x : max.x,
                iy === 0 ? min.y : max.y,
                iz === 0 ? min.z : max.z
              );
              scratch.corner.project(camera);
              const sx = (scratch.corner.x * 0.5 + 0.5) * size.width;
              const sy = (-scratch.corner.y * 0.5 + 0.5) * size.height;
              if (sx < left) left = sx;
              if (sx > right) right = sx;
              if (sy < top) top = sy;
              if (sy > bottom) bottom = sy;
            }
          }
        }

        const activePt = nodeData[activeIdx].point;
        scratch.proj.set(activePt.x, activePt.y + NODE_CENTER_Y, activePt.z).project(camera);
        const cx = (scratch.proj.x * 0.5 + 0.5) * size.width;
        const cy = (-scratch.proj.y * 0.5 + 0.5) * size.height;

        dbg.nodeRect.left = Math.round(left * 10) / 10;
        dbg.nodeRect.top = Math.round(top * 10) / 10;
        dbg.nodeRect.right = Math.round(right * 10) / 10;
        dbg.nodeRect.bottom = Math.round(bottom * 10) / 10;
        dbg.nodeRect.width = Math.round((right - left) * 10) / 10;
        dbg.nodeRect.height = Math.round((bottom - top) * 10) / 10;
        dbg.nodeRect.centerX = Math.round(cx * 10) / 10;
        dbg.nodeRect.centerY = Math.round(cy * 10) / 10;
        dbg.nodeRect.centerXPct = Math.round((cx / size.width) * 1000) / 10;
        dbg.nodeRect.centerYPct = Math.round((cy / size.height) * 1000) / 10;
      }

      let rMinX = Infinity;
      let rMaxX = -Infinity;
      let rMinY = Infinity;
      let rMaxY = -Infinity;
      let visibleSamples = 0;

      for (let i = 0; i < ribbonSamples.length; i++) {
        scratch.proj.copy(ribbonSamples[i]).project(camera);
        if (scratch.proj.z >= -1 && scratch.proj.z <= 1) {
          const sx = (scratch.proj.x * 0.5 + 0.5) * size.width;
          const sy = (-scratch.proj.y * 0.5 + 0.5) * size.height;
          if (sx >= 0 && sx <= size.width && sy >= 0 && sy <= size.height) {
            visibleSamples++;
            if (sx < rMinX) rMinX = sx;
            if (sx > rMaxX) rMaxX = sx;
            if (sy < rMinY) rMinY = sy;
            if (sy > rMaxY) rMaxY = sy;
          }
        }
      }

      dbg.ribbonBox.minX = visibleSamples > 0 ? Math.round(rMinX * 10) / 10 : 0;
      dbg.ribbonBox.maxX = visibleSamples > 0 ? Math.round(rMaxX * 10) / 10 : 0;
      dbg.ribbonBox.minY = visibleSamples > 0 ? Math.round(rMinY * 10) / 10 : 0;
      dbg.ribbonBox.maxY = visibleSamples > 0 ? Math.round(rMaxY * 10) / 10 : 0;
      dbg.ribbonBox.sampleCount = visibleSamples;

      window.__journeyFraming = dbg;
    }
  });

  return (
    <>
      <Environment resolution={64} frames={1} environmentIntensity={0.48}>
        <Lightformer
          form="rect"
          intensity={1.3}
          color="#9AB0D4"
          position={[-4, 3, -6]}
          scale={[5, 3, 1]}
          target={[0, 0, -4]}
        />
        <Lightformer
          form="rect"
          intensity={1.6}
          color="#FFD0A6"
          position={[3, 4, 2]}
          scale={[4, 3, 1]}
          target={[0, 1, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.4}
          color="#7CEFC0"
          position={[2, 4, 5]}
          scale={[4, 3, 1]}
          target={[0, 2, 2]}
        />
      </Environment>

      <ambientLight color="#B4BECB" intensity={0.62} />
      <directionalLight position={[-3.5, 4.5, 4.5]} intensity={1.35} color="#B8C7E0" />
      <directionalLight position={[4.0, 4.2, -2.5]} intensity={1.65} color="#FFE0C2" />
      <pointLight
        ref={eraLightRef}
        position={[0, 1.5, 0]}
        intensity={4.0}
        distance={8.0}
        decay={1.7}
        color={JOURNEY_TOKENS.copper}
      />

      {/* Thin continuous ribbon core & subtle additive halo */}
      <mesh ref={coreMeshRef} geometry={coreGeo} material={coreMat} />
      <mesh ref={glowMeshRef} geometry={glowGeo} material={glowMat} />

      {/* Subtle atmospheric dust motes */}
      <points ref={motesPointsRef} geometry={motesGeo} material={motesMat} />

      {/* Seven event nodes along the curve (copper ring + normalised sculpture only) */}
      {nodeData.map((node, i) => (
        <group
          key={node.event.id}
          ref={(el) => {
            nodeGroupRefs.current[i] = el;
          }}
          position={[node.point.x, node.point.y, node.point.z]}
        >
          <mesh
            geometry={ringGeo}
            material={copperRingMat}
            position={[0, NODE_CENTER_Y, 0]}
            rotation={[Math.PI / 2 - 0.3, 0, Math.sin(i * 1.1) * 0.12]}
          />

          <mesh
            ref={(el) => {
              sculptureRefs.current[i] = el;
            }}
            geometry={node.sculptureGeo}
            material={sculptureMat}
            position={[0, NODE_CENTER_Y, 0]}
          />
        </group>
      ))}
    </>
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

  useFrame(() => {
    frameCountRef.current += 1;
    if (frameCountRef.current === 1) {
      onFirstFrame();
      invalidate();
    } else if (frameCountRef.current === 2) {
      onDrawCalls(gl.info.render.calls);
    }
  });

  return null;
}

export interface JourneyRibbonSceneProps {
  events: JourneyEvent[];
  scrollProgressRef: React.MutableRefObject<number>;
  isMobile: boolean;
  paused: boolean;
  reducedMotion: boolean;
  onFirstFrame: () => void;
  onDrawCalls: (calls: number) => void;
  onError: () => void;
}

export default function JourneyRibbonScene({
  events,
  scrollProgressRef,
  isMobile,
  paused,
  reducedMotion,
  onFirstFrame,
  onDrawCalls,
  onError,
}: JourneyRibbonSceneProps) {
  return (
    <Canvas
      dpr={[1, 1.5]}
      frameloop={paused ? 'never' : 'always'}
      shadows={false}
      camera={{
        position: [-8.5, 0.2, 13.5],
        fov: isMobile ? 46 : 40,
        near: 0.1,
        far: 55,
      }}
      onCreated={({ gl, scene }) => {
        gl.setClearColor(0x0b0c0e, 1);
        gl.domElement.setAttribute('aria-hidden', 'true');
        gl.domElement.tabIndex = -1;
        scene.fog = new THREE.FogExp2('#0B0C0E', 0.036);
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
        toneMappingExposure: 1.1,
      }}
    >
      <RibbonWorld
        events={events}
        scrollProgressRef={scrollProgressRef}
        isMobile={isMobile}
        reducedMotion={reducedMotion}
      />
      <FirstFrameProbe onFirstFrame={onFirstFrame} onDrawCalls={onDrawCalls} />
    </Canvas>
  );
}
