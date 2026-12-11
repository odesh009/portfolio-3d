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

const DESKTOP_CONTROL_POINTS: [number, number, number][] = [
  [-4.8, -1.6, -9.2], // 0: School (low and far)
  [-2.6, -1.0, -7.2], // 1: College
  [-1.6, -0.3, -5.0], // 2: Hardware and networking
  [0.2, 0.35, -3.0],  // 3: Coding
  [-0.7, 1.0, -1.0],  // 4: Cloud
  [1.1, 1.65, 1.1],   // 5: Agents
  [0.3, 2.35, 3.2],   // 6: Modern farming (higher and closer)
];

const MOBILE_CONTROL_POINTS: [number, number, number][] = [
  [-0.75, -2.1, -10.8], // 0: School
  [0.65, -1.25, -9.0],  // 1: College
  [-0.65, -0.4, -7.2],  // 2: Hardware
  [0.7, 0.45, -5.4],    // 3: Coding
  [-0.6, 1.3, -3.6],    // 4: Cloud
  [0.7, 2.15, -1.8],    // 5: Agents
  [0.0, 3.0, 0.0],      // 6: Modern farming
];

/**
 * Maps linear scroll progress (0..1) through a smooth sinusoidal plateau at each
 * of the 7 nodes (t = i/6) so the camera lingers gently when passing each beat.
 */
export function mapScrollToCurveProgress(raw: number): number {
  const clamped = Math.min(1, Math.max(0, raw));
  const segments = 6;
  const scaled = clamped * segments;
  const idx = Math.min(segments - 1, Math.floor(scaled));
  const u = scaled - idx;
  const dwell = 0.72;
  const mappedU = u - (dwell / (Math.PI * 2)) * Math.sin(Math.PI * 2 * u);
  return (idx + mappedU) / segments;
}

function getEraColor(t: number, target: THREE.Color): THREE.Color {
  const cool = new THREE.Color(JOURNEY_TOKENS.graphiteCool);
  const copper = new THREE.Color(JOURNEY_TOKENS.copper);
  const green = new THREE.Color(JOURNEY_TOKENS.green);

  if (t <= 0.45) {
    return target.copy(cool).lerp(copper, THREE.MathUtils.smoothstep(t, 0.25, 0.45) * 0.45);
  }
  if (t <= 0.84) {
    return target.copy(cool).lerp(copper, 0.45 + THREE.MathUtils.smoothstep(t, 0.45, 0.78) * 0.55);
  }
  return target.copy(copper).lerp(green, THREE.MathUtils.smoothstep(t, 0.84, 0.98));
}

function createNodeLabelTexture(event: JourneyEvent, index: number): THREE.CanvasTexture {
  const width = 512;
  const height = 148;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const isPast = index <= 2;
    const isFuture = index === 6;
    const accent = isFuture ? '#43D98B' : isPast ? '#8A9BB8' : '#C97A46';

    ctx.clearRect(0, 0, width, height);

    // Translucent dark instrument plate
    ctx.fillStyle = 'rgba(11, 12, 14, 0.86)';
    ctx.beginPath();
    ctx.roundRect(4, 4, width - 8, height - 8, 8);
    ctx.fill();

    // Subtle hairline border
    ctx.strokeStyle = 'rgba(51, 56, 64, 0.95)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Left accent bar
    ctx.fillStyle = accent;
    ctx.fillRect(16, 22, 4, height - 44);

    // Kicker row: index + year from content/journey.json
    const yearLabel = event.year === '—' ? '—' : event.year.toUpperCase();
    ctx.fillStyle = accent;
    ctx.font = '600 22px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(`0${index + 1} · ${yearLabel}`, 36, 52);

    // Primary label: title · place
    ctx.fillStyle = '#ECEDEF';
    ctx.font = '500 28px ui-monospace, SFMono-Regular, Menlo, monospace';
    const line = `${event.title} · ${event.place}`;
    ctx.fillText(line, 36, 104, width - 56);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Builds each stage's procedural studio-kit sculpture (<= 6 source primitives merged
 * into 1 vertex-colored draw call).
 */
function buildNodeSculptureGeometry(id: string): THREE.BufferGeometry {
  const parts: ColoredGeometryPart[] = [];

  switch (id) {
    case 'school': {
      // Open book: angled left & right covers + page blocks + copper bookmark
      parts.push(
        {
          geometry: new RoundedBoxGeometry(0.14, 0.016, 0.2, 1, 0.004),
          color: JOURNEY_TOKENS.graphite,
          position: [-0.072, 0.028, 0],
          rotation: [0, 0, 0.42],
        },
        {
          geometry: new RoundedBoxGeometry(0.14, 0.016, 0.2, 1, 0.004),
          color: JOURNEY_TOKENS.graphite,
          position: [0.072, 0.028, 0],
          rotation: [0, 0, -0.42],
        },
        {
          geometry: new RoundedBoxGeometry(0.128, 0.018, 0.184, 1, 0.003),
          color: JOURNEY_TOKENS.paper,
          position: [-0.066, 0.042, 0],
          rotation: [0, 0, 0.38],
        },
        {
          geometry: new RoundedBoxGeometry(0.128, 0.018, 0.184, 1, 0.003),
          color: JOURNEY_TOKENS.paper,
          position: [0.066, 0.042, 0],
          rotation: [0, 0, -0.38],
        },
        {
          geometry: new THREE.CylinderGeometry(0.01, 0.01, 0.2, 10),
          color: JOURNEY_TOKENS.graphiteCool,
          position: [0, 0.006, 0],
          rotation: [Math.PI / 2, 0, 0],
        },
        {
          geometry: new THREE.BoxGeometry(0.016, 0.006, 0.21),
          color: JOURNEY_TOKENS.copper,
          position: [0.03, 0.056, 0.01],
          rotation: [0, 0.08, -0.36],
        }
      );
      break;
    }
    case 'college': {
      // Gear: outer ring + hub + 6 radial teeth
      parts.push(
        {
          geometry: new THREE.TorusGeometry(0.095, 0.024, 10, 24),
          color: JOURNEY_TOKENS.graphiteCool,
          position: [0, 0, 0],
        },
        {
          geometry: new THREE.CylinderGeometry(0.045, 0.045, 0.044, 16),
          color: JOURNEY_TOKENS.copper,
          position: [0, 0, 0],
          rotation: [Math.PI / 2, 0, 0],
        }
      );
      const teeth = 6;
      for (let t = 0; t < teeth; t++) {
        const angle = (t / teeth) * Math.PI * 2;
        parts.push({
          geometry: new RoundedBoxGeometry(0.036, 0.046, 0.042, 1, 0.006),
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
        geometry: new THREE.BoxGeometry(0.012, 0.21, 0.008),
        color: JOURNEY_TOKENS.graphiteCool,
        position: [-0.065, 0, 0.078],
      });
      break;
    }
    case 'code': {
      // Code bracket pair < / >
      parts.push(
        // Left '<'
        {
          geometry: new RoundedBoxGeometry(0.105, 0.022, 0.026, 1, 0.005),
          color: JOURNEY_TOKENS.paper,
          position: [-0.09, 0.036, 0],
          rotation: [0, 0, 0.62],
        },
        {
          geometry: new RoundedBoxGeometry(0.105, 0.022, 0.026, 1, 0.005),
          color: JOURNEY_TOKENS.paper,
          position: [-0.09, -0.036, 0],
          rotation: [0, 0, -0.62],
        },
        // Center '/'
        {
          geometry: new RoundedBoxGeometry(0.02, 0.19, 0.024, 1, 0.005),
          color: JOURNEY_TOKENS.copper,
          position: [0, 0, 0],
          rotation: [0, 0, -0.3],
        },
        // Right '>'
        {
          geometry: new RoundedBoxGeometry(0.105, 0.022, 0.026, 1, 0.005),
          color: JOURNEY_TOKENS.paper,
          position: [0.09, 0.036, 0],
          rotation: [0, 0, -0.62],
        },
        {
          geometry: new RoundedBoxGeometry(0.105, 0.022, 0.026, 1, 0.005),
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
      // Microchip: dark package + raised copper die + 4 metallic pin rails
      parts.push(
        {
          geometry: new RoundedBoxGeometry(0.17, 0.028, 0.17, 1, 0.008),
          color: JOURNEY_TOKENS.surface,
          position: [0, 0, 0],
        },
        {
          geometry: new RoundedBoxGeometry(0.082, 0.022, 0.082, 1, 0.005),
          color: JOURNEY_TOKENS.copper,
          position: [0, 0.022, 0],
        },
        // 4 pin rails (east, west, north, south)
        {
          geometry: new RoundedBoxGeometry(0.026, 0.01, 0.13, 1, 0.003),
          color: JOURNEY_TOKENS.copperBright,
          position: [0.096, -0.004, 0],
        },
        {
          geometry: new RoundedBoxGeometry(0.026, 0.01, 0.13, 1, 0.003),
          color: JOURNEY_TOKENS.copperBright,
          position: [-0.096, -0.004, 0],
        },
        {
          geometry: new RoundedBoxGeometry(0.13, 0.01, 0.026, 1, 0.003),
          color: JOURNEY_TOKENS.copperBright,
          position: [0, -0.004, 0.096],
        },
        {
          geometry: new RoundedBoxGeometry(0.13, 0.01, 0.026, 1, 0.003),
          color: JOURNEY_TOKENS.copperBright,
          position: [0, -0.004, -0.096],
        }
      );
      break;
    }
    case 'farming':
    default: {
      // Sprout in soil: tray + soil disc + stem + two leaves + copper sensor probe
      parts.push(
        {
          geometry: new THREE.CylinderGeometry(0.105, 0.09, 0.045, 16),
          color: JOURNEY_TOKENS.surfaceLight,
          position: [0, -0.06, 0],
        },
        {
          geometry: new THREE.CylinderGeometry(0.096, 0.096, 0.016, 16),
          color: JOURNEY_TOKENS.soil,
          position: [0, -0.036, 0],
        },
        {
          geometry: new THREE.CylinderGeometry(0.011, 0.014, 0.125, 10),
          color: JOURNEY_TOKENS.greenDark,
          position: [0, 0.025, 0],
        },
        {
          geometry: new RoundedBoxGeometry(0.088, 0.014, 0.044, 1, 0.006),
          color: JOURNEY_TOKENS.green,
          position: [0.045, 0.078, 0],
          rotation: [0.22, 0.15, 0.42],
        },
        {
          geometry: new RoundedBoxGeometry(0.076, 0.014, 0.04, 1, 0.006),
          color: JOURNEY_TOKENS.green,
          position: [-0.042, 0.062, 0.01],
          rotation: [-0.18, -0.15, -0.46],
        },
        // Copper soil probe pin
        {
          geometry: new THREE.CylinderGeometry(0.007, 0.007, 0.085, 8),
          color: JOURNEY_TOKENS.copper,
          position: [0.056, -0.008, 0.042],
          rotation: [0.08, 0, -0.12],
        }
      );
      break;
    }
  }

  return mergeColoredParts(parts);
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
  uniform float uProgress;

  varying vec2 vUv;
  varying vec3 vViewNormal;
  varying vec3 vViewPos;

  void main() {
    float t = vUv.x;

    vec3 coolGraphite = vec3(0.36, 0.44, 0.56);
    vec3 copper = vec3(0.788, 0.455, 0.235);
    vec3 green = vec3(0.20, 0.80, 0.48);

    // Colour migration: cool graphite -> warm copper -> green at the end segment
    float toCopper = smoothstep(0.18, 0.54, t);
    float toGreen = smoothstep(0.80, 0.95, t);

    vec3 baseColor = mix(coolGraphite, copper, toCopper);
    baseColor = mix(baseColor, green, toGreen);

    // Controlled brightness so copper stays rich copper and green stays emerald
    float baseIntensity = mix(0.88, 1.14, toCopper);

    // Travelling highlight driven by uTime
    float pulseHead = fract(uTime * 0.13);
    float distPulse = abs(t - pulseHead);
    distPulse = min(distPulse, 1.0 - distPulse);
    float pulse = exp(-distPulse * distPulse * 140.0);

    // Subtle focus boost near current scroll progress
    float distFocus = abs(t - uProgress);
    float focusGlow = exp(-distFocus * distFocus * 90.0);

    // Rim sheen
    float ndotv = clamp(abs(dot(normalize(vViewNormal), normalize(vViewPos))), 0.0, 1.0);
    float rim = pow(1.0 - ndotv, 2.0);

    vec3 finalColor = baseColor * (baseIntensity + 0.25 * rim + 0.55 * pulse + 0.22 * focusGlow);
    vec3 sparkTint = mix(vec3(0.95, 0.68, 0.45), vec3(0.55, 0.96, 0.72), toGreen);
    finalColor += sparkTint * (pulse * 0.35);

    gl_FragColor = vec4(finalColor, 1.0);
  }
`;

const RIBBON_GLOW_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uProgress;

  varying vec2 vUv;
  varying vec3 vViewNormal;
  varying vec3 vViewPos;

  void main() {
    float t = vUv.x;

    vec3 coolGraphite = vec3(0.38, 0.47, 0.60);
    vec3 copper = vec3(0.788, 0.478, 0.275);
    vec3 green = vec3(0.263, 0.851, 0.545);

    float toCopper = smoothstep(0.18, 0.54, t);
    float toGreen = smoothstep(0.80, 0.95, t);

    vec3 glowColor = mix(coolGraphite, copper, toCopper);
    glowColor = mix(glowColor, green, toGreen);

    float pulseHead = fract(uTime * 0.13);
    float distPulse = abs(t - pulseHead);
    distPulse = min(distPulse, 1.0 - distPulse);
    float pulse = exp(-distPulse * distPulse * 95.0);

    float distFocus = abs(t - uProgress);
    float focusGlow = exp(-distFocus * distFocus * 65.0);

    float ndotv = clamp(abs(dot(normalize(vViewNormal), normalize(vViewPos))), 0.0, 1.0);
    float softRadial = pow(ndotv, 1.65);

    float alpha = (0.13 + 0.10 * pulse + 0.06 * focusGlow) * softRadial;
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
  const { camera } = useThree();

  const nodeGroupRefs = useRef<Array<THREE.Group | null>>([]);
  const sculptureRefs = useRef<Array<THREE.Mesh | null>>([]);
  const labelRefs = useRef<Array<THREE.Mesh | null>>([]);
  const coreMeshRef = useRef<THREE.Mesh>(null);
  const glowMeshRef = useRef<THREE.Mesh>(null);
  const motesPointsRef = useRef<THREE.Points>(null);
  const eraLightRef = useRef<THREE.PointLight>(null);

  // Smoothed camera & progress state (exponentially damped, no snap/bounce)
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

  const { curve, coreGeo, glowGeo } = useMemo(() => {
    const pts = (isMobile ? MOBILE_CONTROL_POINTS : DESKTOP_CONTROL_POINTS).map(
      ([x, y, z]) => new THREE.Vector3(x, y, z)
    );
    const catmull = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.48);
    const core = new THREE.TubeGeometry(catmull, 220, 0.035, 8, false);
    const glow = new THREE.TubeGeometry(catmull, 220, 0.1, 8, false);
    return { curve: catmull, coreGeo: core, glowGeo: glow };
  }, [isMobile]);

  const coreMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: RIBBON_CORE_VERTEX,
        fragmentShader: RIBBON_CORE_FRAGMENT,
        uniforms: {
          uTime: { value: 0 },
          uProgress: { value: 0 },
        },
        toneMapped: false,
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
          uProgress: { value: 0 },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
    []
  );

  const ringGeo = useMemo(() => new THREE.TorusGeometry(0.28, 0.009, 10, 44), []);
  const copperRingMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: JOURNEY_TOKENS.copper,
        emissive: JOURNEY_TOKENS.copper,
        emissiveIntensity: 0.45,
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

  const labelPlaneGeo = useMemo(() => new THREE.PlaneGeometry(0.76, 0.22), []);

  const nodeData = useMemo(() => {
    const count = Math.max(1, events.length - 1);
    return events.map((event, idx) => {
      const t = idx / count;
      const point = curve.getPointAt(t);
      const sculptureGeo = buildNodeSculptureGeometry(event.id);
      const labelTex = createNodeLabelTexture(event, idx);
      return {
        event,
        idx,
        t,
        point,
        sculptureGeo,
        labelTex,
      };
    });
  }, [events, curve]);

  // Subtle ambient dust motes in the dark field (1 draw call)
  const motesGeo = useMemo(() => {
    const count = 160;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      // Deterministic pseudo-random distribution around the ribbon corridor
      const s1 = Math.sin(i * 12.9898) * 43758.5453;
      const s2 = Math.sin(i * 78.233) * 43758.5453;
      const s3 = Math.sin(i * 39.425) * 43758.5453;
      const rx = s1 - Math.floor(s1) - 0.5;
      const ry = s2 - Math.floor(s2) - 0.5;
      const rz = s3 - Math.floor(s3);
      positions[i * 3] = rx * 14;
      positions[i * 3 + 1] = ry * 7.5 + 0.4;
      positions[i * 3 + 2] = -12 + rz * 17;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geo;
  }, []);

  const motesMat = useMemo(
    () =>
      new THREE.PointsMaterial({
        color: '#8A9BB8',
        size: 0.032,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
        sizeAttenuation: true,
      }),
    []
  );

  // Dispose geometries, materials, and textures cleanly on unmount or curve swap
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
        n.labelTex.dispose();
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
      labelPlaneGeo.dispose();
      motesGeo.dispose();
      motesMat.dispose();
    };
  }, [
    coreMat,
    glowMat,
    ringGeo,
    copperRingMat,
    sculptureMat,
    labelPlaneGeo,
    motesGeo,
    motesMat,
  ]);

  // Pre-allocated scratch vectors for zero-GC useFrame
  const scratch = useMemo(
    () => ({
      up: new THREE.Vector3(0, 1, 0),
      pt: new THREE.Vector3(),
      tangent: new THREE.Vector3(),
      right: new THREE.Vector3(),
      desiredCam: new THREE.Vector3(),
      desiredLook: new THREE.Vector3(),
      eraColor: new THREE.Color(),
      moteColor: new THREE.Color(),
      moteCool: new THREE.Color('#8A9BB8'),
    }),
    []
  );

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const elapsed = state.clock.getElapsedTime();

    const targetCurveProgress = mapScrollToCurveProgress(scrollProgressRef.current);

    if (!smoothState.current.initialized || smoothState.current.lastMobile !== isMobile) {
      smoothState.current.progress = targetCurveProgress;
      smoothState.current.lastMobile = isMobile;
    } else if (reducedMotion) {
      smoothState.current.progress = targetCurveProgress;
    } else {
      const progressAlpha = 1 - Math.exp(-6.5 * dt);
      smoothState.current.progress = THREE.MathUtils.lerp(
        smoothState.current.progress,
        targetCurveProgress,
        progressAlpha
      );
    }

    const t = THREE.MathUtils.clamp(smoothState.current.progress, 0, 1);
    const shaderTime = reducedMotion ? 0.25 : elapsed;
    const coreShader = coreMeshRef.current?.material as THREE.ShaderMaterial | undefined;
    if (coreShader) {
      coreShader.uniforms.uTime.value = shaderTime;
      coreShader.uniforms.uProgress.value = t;
    }
    const glowShader = glowMeshRef.current?.material as THREE.ShaderMaterial | undefined;
    if (glowShader) {
      glowShader.uniforms.uTime.value = shaderTime;
      glowShader.uniforms.uProgress.value = t;
    }

    // Camera placement: ahead/alongside node, slightly above ribbon, lateral offset
    // so ribbon leads into frame from the left third and looks at node + next stretch.
    curve.getPointAt(t, scratch.pt);
    curve.getTangentAt(t, scratch.tangent).normalize();
    scratch.right.crossVectors(scratch.tangent, scratch.up);
    if (scratch.right.lengthSq() < 0.0001) {
      scratch.right.set(1, 0, 0);
    } else {
      scratch.right.normalize();
    }

    if (isMobile) {
      scratch.desiredCam
        .copy(scratch.pt)
        .addScaledVector(scratch.tangent, -2.55)
        .addScaledVector(scratch.right, 0.85)
        .addScaledVector(scratch.up, 1.38);

      scratch.desiredLook
        .copy(scratch.pt)
        .addScaledVector(scratch.tangent, 0.48)
        .addScaledVector(scratch.right, -0.2)
        .addScaledVector(scratch.up, 0.16);
    } else {
      // Distance ~3.1 units, height ~1.4 above ribbon, lateral offset ~1.1
      scratch.desiredCam
        .copy(scratch.pt)
        .addScaledVector(scratch.tangent, -2.42)
        .addScaledVector(scratch.right, 1.05)
        .addScaledVector(scratch.up, 1.38);

      scratch.desiredLook
        .copy(scratch.pt)
        .addScaledVector(scratch.tangent, 0.62)
        .addScaledVector(scratch.right, -0.34)
        .addScaledVector(scratch.up, 0.22);
    }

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

    // Color migration for era light & subtle ambient motes
    getEraColor(t, scratch.eraColor);
    if (eraLightRef.current) {
      eraLightRef.current.position
        .copy(scratch.pt)
        .addScaledVector(scratch.up, 1.15)
        .addScaledVector(scratch.right, 0.65);
      eraLightRef.current.color.copy(scratch.eraColor);
    }

    scratch.moteColor.copy(scratch.moteCool).lerp(scratch.eraColor, 0.55);
    const pointsMat = motesPointsRef.current?.material as THREE.PointsMaterial | undefined;
    if (pointsMat) {
      pointsMat.color.copy(scratch.moteColor);
    }

    // Subtle idle rotation on sculptures + camera-facing billboard on mono label plates
    for (let i = 0; i < nodeData.length; i++) {
      const sculpture = sculptureRefs.current[i];
      if (sculpture && !reducedMotion) {
        const isActive = Math.abs(t - nodeData[i].t) < 0.085;
        const speed = isActive ? 0.52 : 0.22;
        sculpture.rotation.y = elapsed * speed + i * 0.6;
        sculpture.position.y = 0.28 + Math.sin(elapsed * 1.3 + i) * 0.015;
      }

      const labelMesh = labelRefs.current[i];
      if (labelMesh) {
        labelMesh.quaternion.copy(camera.quaternion);
        const dtNode = nodeData[i].t - t;
        // Fade out passed nodes (behind camera / near bottom-left card) and very distant future nodes
        const passedAlpha = THREE.MathUtils.smoothstep(dtNode, -0.11, -0.02);
        const futureLimit = isMobile ? 0.22 : 0.55;
        const futureAlpha = 1 - THREE.MathUtils.smoothstep(dtNode, futureLimit - 0.12, futureLimit);
        const labelAlpha = Math.max(0, Math.min(1, passedAlpha * futureAlpha));
        const labelMat = labelMesh.material as THREE.MeshBasicMaterial | undefined;
        if (labelMat) {
          labelMat.opacity = labelAlpha;
        }
        labelMesh.visible = labelAlpha > 0.02;
      }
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

      {/* Base illumination: cooler graphite fill + warm copper key + migrating point light */}
      <ambientLight color="#B4BECB" intensity={0.62} />
      <directionalLight position={[-3.5, 4.5, -2.5]} intensity={1.35} color="#B8C7E0" />
      <directionalLight position={[3.0, 4.2, 4.5]} intensity={1.65} color="#FFE0C2" />
      <pointLight
        ref={eraLightRef}
        position={[0, 1.5, 0]}
        intensity={4.2}
        distance={8.0}
        decay={1.7}
        color={JOURNEY_TOKENS.copper}
      />

      {/* Continuous ribbon core & additive outer glow */}
      <mesh ref={coreMeshRef} geometry={coreGeo} material={coreMat} />
      <mesh ref={glowMeshRef} geometry={glowGeo} material={glowMat} />

      {/* Subtle atmospheric dust motes */}
      <points ref={motesPointsRef} geometry={motesGeo} material={motesMat} />

      {/* Seven event nodes along the curve */}
      {nodeData.map((node, i) => (
        <group
          key={node.event.id}
          ref={(el) => {
            nodeGroupRefs.current[i] = el;
          }}
          position={[node.point.x, node.point.y, node.point.z]}
        >
          {/* Thin copper ring encircling the stage object */}
          <mesh
            geometry={ringGeo}
            material={copperRingMat}
            position={[0, 0.28, 0]}
            rotation={[Math.PI / 2 - 0.34, 0, Math.sin(i * 1.1) * 0.16]}
          />

          {/* Procedural stage sculpture (<= 6 primitives merged into 1 draw call) */}
          <mesh
            ref={(el) => {
              sculptureRefs.current[i] = el;
            }}
            geometry={node.sculptureGeo}
            material={sculptureMat}
            position={[0, 0.28, 0]}
            scale={1.32}
          />

          {/* Camera-facing mono label plate */}
          <mesh
            ref={(el) => {
              labelRefs.current[i] = el;
            }}
            geometry={labelPlaneGeo}
            position={[isMobile ? 0.0 : 0.42, isMobile ? 0.68 : 0.72, 0]}
            scale={isMobile ? 0.8 : 1}
          >
            <meshBasicMaterial
              map={node.labelTex}
              transparent
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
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
        position: [-3.5, 0.0, -11.5],
        fov: isMobile ? 50 : 40,
        near: 0.1,
        far: 45,
      }}
      onCreated={({ gl, scene }) => {
        gl.setClearColor(0x0b0c0e, 1);
        scene.fog = new THREE.FogExp2('#0B0C0E', 0.042);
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
        toneMappingExposure: 1.15,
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
