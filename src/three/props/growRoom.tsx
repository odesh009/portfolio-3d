'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ColoredGeometryPart, mergeColoredParts } from '@/three/Studio/geometryHelpers';
import { computeBayLightMultiplier } from '@/three/corridor/corridorLayout';
import { MergedPartsMesh, PROP_TOKENS, createCanvasTexture, rbox, transformParts } from './shared';

export interface GrowRoomDioramaProps {
  s: 1 | -1;
  camZ: number;
  currentCamZRef: React.MutableRefObject<number>;
  reducedMotion: boolean;
}

const RACK_W = 2.6;
const RACK_H = 3.0;
const RACK_D = 0.86;
const CHANNEL_LEN = 2.28;
const CHANNEL_W = 0.16;
const CHANNEL_H = 0.088;
const HOLE_XS = [-0.9, -0.54, -0.18, 0.18, 0.54, 0.9];

interface ChannelSpec {
  y: number;
  z: number;
  plantHoleIndices: number[];
}

// 7 white NFT channels distributed across the 4 tiers (2 + 2 + 2 + 1), 12 plants total
const CHANNEL_SPECS: ChannelSpec[] = [
  { y: 0.7, z: 0.2, plantHoleIndices: [1, 4] },
  { y: 0.7, z: -0.18, plantHoleIndices: [0, 3] },
  { y: 1.34, z: 0.2, plantHoleIndices: [2, 5] },
  { y: 1.34, z: -0.18, plantHoleIndices: [1] },
  { y: 1.98, z: 0.2, plantHoleIndices: [0, 3] },
  { y: 1.98, z: -0.18, plantHoleIndices: [4] },
  { y: 2.54, z: 0.02, plantHoleIndices: [1, 4] },
];

const LEAF_PALETTE = ['#3EC96F', '#52DA80', '#32AC5E', '#62E48E', '#48D278'];

function createNftLidGeo(length: number, width: number, holeXs: number[]): THREE.BufferGeometry {
  const hw = length * 0.5;
  const hd = width * 0.5;
  const ch = 0.014;
  const shape = new THREE.Shape();
  shape.moveTo(-hw + ch, -hd);
  shape.lineTo(hw - ch, -hd);
  shape.lineTo(hw, -hd + ch);
  shape.lineTo(hw, hd - ch);
  shape.lineTo(hw - ch, hd);
  shape.lineTo(-hw + ch, hd);
  shape.lineTo(-hw, hd - ch);
  shape.lineTo(-hw, -hd + ch);
  shape.closePath();

  for (const hx of holeXs) {
    const hole = new THREE.Path();
    hole.absarc(hx, 0, 0.036, 0, Math.PI * 2, true);
    shape.holes.push(hole);
  }

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.011,
    bevelEnabled: false,
    curveSegments: 10,
  });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

function createLeafBladeGeo(): THREE.BufferGeometry {
  // Broad arched 3D ovate leaf blade with subtle V-fold along midrib (8 triangles)
  const positions = new Float32Array([
    // Left half (base -> mid-left -> mid-center -> tip)
    0, 0, 0,
    -0.082, 0.024, 0.088,
    0, 0.036, 0.095,

    -0.082, 0.024, 0.088,
    -0.064, 0.016, 0.185,
    0, 0.036, 0.095,

    -0.064, 0.016, 0.185,
    0, -0.01, 0.245,
    0, 0.036, 0.095,

    // Right half (mirrored)
    0, 0, 0,
    0, 0.036, 0.095,
    0.082, 0.024, 0.088,

    0.082, 0.024, 0.088,
    0, 0.036, 0.095,
    0.064, 0.016, 0.185,

    0.064, 0.016, 0.185,
    0, 0.036, 0.095,
    0, -0.01, 0.245,
  ]);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

function createCondensationTexture(): THREE.CanvasTexture {
  return createCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);

    // Subtle frosted mist in upper headspace above water line
    const mist = ctx.createLinearGradient(0, 0, 0, h * 0.56);
    mist.addColorStop(0, 'rgba(232, 248, 255, 0.42)');
    mist.addColorStop(0.75, 'rgba(220, 242, 252, 0.24)');
    mist.addColorStop(1, 'rgba(210, 236, 246, 0.0)');
    ctx.fillStyle = mist;
    ctx.fillRect(0, 0, w, h * 0.56);

    // Condensation droplets on upper interior walls
    for (let i = 0; i < 240; i++) {
      const s1 = Math.sin(i * 19.31) * 43758.5453;
      const s2 = Math.sin(i * 73.17) * 43758.5453;
      const s3 = Math.sin(i * 41.89) * 43758.5453;
      const x = (s1 - Math.floor(s1)) * w;
      const y = (s2 - Math.floor(s2)) * (h * 0.5);
      const r = 1.4 + (s3 - Math.floor(s3)) * 2.8;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 255, 255, 0.78)' : 'rgba(200, 234, 248, 0.6)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Graduated liter gauge markings on right front
    ctx.strokeStyle = 'rgba(236, 237, 239, 0.65)';
    ctx.fillStyle = 'rgba(236, 237, 239, 0.78)';
    ctx.lineWidth = 2;
    ctx.font = '600 13px ui-monospace, monospace';
    const marks = [
      { y: h * 0.25, label: '30L' },
      { y: h * 0.45, label: '20L' },
      { y: h * 0.68, label: '10L' },
    ];
    for (const m of marks) {
      ctx.beginPath();
      ctx.moveTo(w - 48, m.y);
      ctx.lineTo(w - 30, m.y);
      ctx.stroke();
      ctx.fillText(m.label, w - 26, m.y + 4);
    }
  });
}

function createTimerFaceTexture(): THREE.CanvasTexture {
  return createCanvasTexture(256, 320, (ctx, w, h) => {
    ctx.fillStyle = '#151920';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#333840';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, w - 16, h - 16);

    // Header label
    ctx.fillStyle = '#8D939E';
    ctx.font = '700 18px ui-monospace, monospace';
    ctx.fillText('HYDRO TIMER', 24, 40);

    // LCD readout screen
    ctx.fillStyle = '#0D1714';
    ctx.fillRect(24, 58, w - 48, 86);
    ctx.strokeStyle = '#2B3A33';
    ctx.lineWidth = 3;
    ctx.strokeRect(24, 58, w - 48, 86);

    ctx.fillStyle = '#43D98B';
    ctx.font = '700 32px ui-monospace, monospace';
    ctx.fillText('16h : 00', 38, 102);
    ctx.fillStyle = '#95A7C4';
    ctx.font = '600 15px ui-monospace, monospace';
    ctx.fillText('PH 6.1   EC 1.8', 38, 130);

    // Channel labels beside physical LEDs
    ctx.fillStyle = '#C8CCD4';
    ctx.font = '600 16px ui-monospace, monospace';
    ctx.fillText('PUMP', 66, 198);
    ctx.fillText('GROW', 66, 240);

    // Manual override breaker dial
    ctx.strokeStyle = '#6C798E';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(w * 0.5, 282, 16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#C97A46';
    ctx.fillRect(w * 0.5 - 2, 266, 4, 16);
  });
}

function createGrowPlateTexture(): THREE.CanvasTexture {
  return createCanvasTexture(512, 144, (ctx, w, h) => {
    ctx.fillStyle = '#101318';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#333840';
    ctx.lineWidth = 5;
    ctx.strokeRect(5, 5, w - 10, h - 10);

    ctx.fillStyle = '#43D98B';
    ctx.fillRect(20, 24, 6, h - 48);

    // Small magenta accent dot
    ctx.fillStyle = '#FF4DA8';
    ctx.beginPath();
    ctx.arc(w - 36, h * 0.5, 9, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ECEDEF';
    ctx.font = '600 42px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textBaseline = 'middle';
    ctx.fillText('GROW · 16h', 46, h * 0.53);
  });
}

function createFloorPinkReflectionTexture(): THREE.CanvasTexture {
  return createCanvasTexture(256, 128, (ctx, w, h) => {
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, 6, w * 0.5, h * 0.5, w * 0.48);
    grad.addColorStop(0, 'rgba(255, 72, 168, 0.58)');
    grad.addColorStop(0.45, 'rgba(255, 72, 168, 0.24)');
    grad.addColorStop(1, 'rgba(255, 72, 168, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  });
}

export function GrowRoomDiorama({
  s,
  camZ,
  currentCamZRef,
  reducedMotion,
}: GrowRoomDioramaProps) {
  // Rack shifted slightly -s so wall column (GROW · 16h, fan, timer) on +s stays 100% clear of rack upright
  const rackPos = useMemo<[number, number, number]>(() => [-s * 0.32, 0, -1.68], [s]);
  const wallColX = s * 1.72;
  const drainX = s * 1.17;
  const supplyX = -s * 1.21;
  const resLocalX = s * 0.56;

  const cubeMeshRef = useRef<THREE.InstancedMesh>(null);
  const stemMeshRef = useRef<THREE.InstancedMesh>(null);
  const leafMeshRef = useRef<THREE.InstancedMesh>(null);
  const floatRef = useRef<THREE.Group>(null);
  const fanHeadRef = useRef<THREE.Group>(null);
  const fanBladesRef = useRef<THREE.Group>(null);
  const workLightRef = useRef<THREE.PointLight>(null);
  const pinkAccentLightRef = useRef<THREE.PointLight>(null);

  // Build static structural geometry (steel rack, pump, pipes, grow bar housings, probes + cables, timer housing, fan bracket, work light housing)
  const staticParts = useMemo<ColoredGeometryPart[]>(() => {
    const rackParts: ColoredGeometryPart[] = [];
    const steelDark = '#1C2128';
    const steelBracket = '#2D3440';
    const hw = RACK_W * 0.5;
    const hd = RACK_D * 0.5;

    // 4 dark powder-coated uprights + leveling feet
    for (const ux of [-hw + 0.024, hw - 0.024]) {
      for (const uz of [-hd + 0.024, hd - 0.024]) {
        rackParts.push(
          {
            geometry: rbox(0.048, RACK_H, 0.048, 0.004),
            color: steelDark,
            position: [ux, RACK_H * 0.5, uz],
          },
          {
            geometry: rbox(0.088, 0.016, 0.088, 0.003),
            color: steelBracket,
            position: [ux, 0.008, uz],
          }
        );
      }
    }

    // 4 shelf tier frames + top cap frame
    const tierYs = [0.66, 1.3, 1.94, 2.5, 2.98];
    for (const ty of tierYs) {
      // Front & rear horizontal beams
      rackParts.push(
        {
          geometry: rbox(RACK_W, 0.036, 0.034, 0.003),
          color: steelDark,
          position: [0, ty, hd - 0.024],
        },
        {
          geometry: rbox(RACK_W, 0.036, 0.034, 0.003),
          color: steelDark,
          position: [0, ty, -hd + 0.024],
        }
      );
      // Side & center crossbars
      for (const cx of [-hw + 0.024, 0, hw - 0.024]) {
        rackParts.push({
          geometry: rbox(0.03, 0.03, RACK_D - 0.04, 0.002),
          color: steelBracket,
          position: [cx, ty, 0],
        });
      }
    }

    // 3 grow bar aluminum housings + suspension hanger rods
    const growBarSpecs = [
      { y: 1.22, z: 0.02, hangTo: 1.3 },
      { y: 1.86, z: 0.02, hangTo: 1.94 },
      { y: 2.9, z: 0.02, hangTo: 2.98 },
    ];
    for (const gb of growBarSpecs) {
      rackParts.push({
        geometry: rbox(2.32, 0.03, 0.068, 0.005),
        color: PROP_TOKENS.metal,
        position: [0, gb.y, gb.z],
      });
      const drop = Math.max(0.04, gb.hangTo - gb.y);
      for (const hx of [-0.92, 0.92]) {
        rackParts.push({
          geometry: new THREE.CylinderGeometry(0.005, 0.005, drop, 6),
          color: PROP_TOKENS.graphite,
          position: [hx, gb.y + drop * 0.5, gb.z],
        });
      }
    }

    // Reservoir skid base + top collar rim (around translucent tank at resLocalX)
    rackParts.push(
      {
        geometry: rbox(0.94, 0.022, 0.56, 0.004),
        color: PROP_TOKENS.chassis,
        position: [resLocalX, 0.011, 0],
      },
      // Partial dark lid on back half of tank so interior water level stays open to view
      {
        geometry: rbox(0.90, 0.022, 0.24, 0.004),
        color: PROP_TOKENS.chassis,
        position: [resLocalX, 0.445, -0.14],
      },
      // Tank rim frame
      {
        geometry: rbox(0.91, 0.02, 0.53, 0.004),
        color: PROP_TOKENS.chassisLight,
        position: [resLocalX, 0.442, 0],
        scale: [1, 1, 0.08],
      }
    );

    // Pump at rack base next to reservoir
    const pumpX = -s * 0.26;
    rackParts.push(
      {
        geometry: rbox(0.24, 0.022, 0.18, 0.004),
        color: PROP_TOKENS.chassis,
        position: [pumpX, 0.011, 0.06],
      },
      {
        geometry: new THREE.CylinderGeometry(0.062, 0.062, 0.16, 14),
        color: PROP_TOKENS.chassisLight,
        position: [pumpX - s * 0.02, 0.095, 0.06],
        rotation: [0, 0, Math.PI / 2],
      },
      {
        geometry: new THREE.CylinderGeometry(0.068, 0.068, 0.055, 14),
        color: PROP_TOKENS.copper,
        position: [pumpX + s * 0.075, 0.095, 0.06],
        rotation: [0, 0, Math.PI / 2],
      },
      // Intake pipe from reservoir into pump
      {
        geometry: new THREE.CylinderGeometry(0.016, 0.016, 0.3, 8),
        color: '#2B323C',
        position: [-s * 0.02, 0.095, 0.06],
        rotation: [0, 0, Math.PI / 2],
      },
      // Brass outlet union on top of pump
      {
        geometry: new THREE.CylinderGeometry(0.022, 0.022, 0.04, 10),
        color: PROP_TOKENS.brass,
        position: [pumpX + s * 0.06, 0.175, 0.06],
      }
    );

    // Rising supply pipe from pump to supply upright, up to Tier 4, with horizontal feed branches
    const supplyCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(pumpX + s * 0.06, 0.19, 0.06),
      new THREE.Vector3(pumpX + s * 0.02, 0.36, -0.14),
      new THREE.Vector3(supplyX, 0.42, -0.22),
      new THREE.Vector3(supplyX, 2.66, -0.22),
      new THREE.Vector3(supplyX + s * 0.18, 2.62, 0.02),
    ]);
    rackParts.push({
      geometry: new THREE.TubeGeometry(supplyCurve, 24, 0.015, 8, false),
      color: '#272D36',
    });

    // Feed manifold branches into Tiers 1, 2, 3
    for (const fy of [0.78, 1.42, 2.06]) {
      rackParts.push({
        geometry: new THREE.CylinderGeometry(0.011, 0.011, 0.44, 8),
        color: '#272D36',
        position: [supplyX + s * 0.04, fy, 0.01],
        rotation: [Math.PI / 2, 0, 0],
      });
    }

    // Returning drain pipe down the +s side of the rack into the reservoir tank
    const drainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(drainX, 2.54, 0.02),
      new THREE.Vector3(drainX, 1.32, 0.02),
      new THREE.Vector3(drainX, 0.56, 0.02),
      new THREE.Vector3(resLocalX + s * 0.3, 0.46, -0.08),
      new THREE.Vector3(resLocalX + s * 0.3, 0.34, -0.08),
    ]);
    rackParts.push(
      {
        geometry: new THREE.TubeGeometry(drainCurve, 22, 0.026, 10, false),
        color: PROP_TOKENS.graphite,
      },
      // Drain pipe collar where it enters reservoir lid
      {
        geometry: new THREE.CylinderGeometry(0.038, 0.038, 0.03, 12),
        color: PROP_TOKENS.chassisLight,
        position: [resLocalX + s * 0.3, 0.45, -0.08],
      }
    );

    // pH probe & EC meter clipped to reservoir rim
    const phX = resLocalX - s * 0.24;
    const ecX = resLocalX - s * 0.04;
    rackParts.push(
      // pH probe clip + body + submerged glass wand
      {
        geometry: rbox(0.036, 0.048, 0.042, 0.004),
        color: PROP_TOKENS.chassisLight,
        position: [phX, 0.445, 0.22],
      },
      {
        geometry: new THREE.CylinderGeometry(0.014, 0.014, 0.075, 10),
        color: PROP_TOKENS.blue,
        position: [phX, 0.48, 0.20],
      },
      {
        geometry: new THREE.CylinderGeometry(0.007, 0.005, 0.26, 8),
        color: '#D5E5EE',
        position: [phX, 0.32, 0.20],
      },
      // EC meter clip + body + submerged probe
      {
        geometry: rbox(0.044, 0.052, 0.044, 0.004),
        color: PROP_TOKENS.chassisLight,
        position: [ecX, 0.445, 0.22],
      },
      {
        geometry: rbox(0.046, 0.078, 0.026, 0.004),
        color: PROP_TOKENS.copper,
        position: [ecX, 0.49, 0.20],
      },
      {
        geometry: new THREE.CylinderGeometry(0.007, 0.006, 0.25, 8),
        color: PROP_TOKENS.metal,
        position: [ecX, 0.32, 0.20],
      }
    );

    const out: ColoredGeometryPart[] = [...transformParts(rackParts, rackPos)];

    // Probe cables sweeping from reservoir probes to wall timer box
    const timerWorldX = wallColX;
    const timerWorldY = 1.44;
    const timerWorldZ = -2.86;
    const phWorldX = rackPos[0] + phX;
    const ecWorldX = rackPos[0] + ecX;

    const phCable = new THREE.CatmullRomCurve3([
      new THREE.Vector3(phWorldX, 0.51, rackPos[2] + 0.2),
      new THREE.Vector3(phWorldX + s * 0.25, 0.48, rackPos[2] - 0.38),
      new THREE.Vector3(rackPos[0] + resLocalX + s * 0.48, 0.58, -2.56),
      new THREE.Vector3(timerWorldX - s * 0.04, 1.02, timerWorldZ + 0.02),
      new THREE.Vector3(timerWorldX - s * 0.04, timerWorldY - 0.16, timerWorldZ),
    ]);
    const ecCable = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ecWorldX, 0.52, rackPos[2] + 0.2),
      new THREE.Vector3(ecWorldX + s * 0.2, 0.46, rackPos[2] - 0.34),
      new THREE.Vector3(rackPos[0] + resLocalX + s * 0.54, 0.62, -2.62),
      new THREE.Vector3(timerWorldX + s * 0.04, 1.04, timerWorldZ + 0.02),
      new THREE.Vector3(timerWorldX + s * 0.04, timerWorldY - 0.16, timerWorldZ),
    ]);
    out.push(
      { geometry: new THREE.TubeGeometry(phCable, 18, 0.007, 6, false), color: PROP_TOKENS.blue },
      { geometry: new THREE.TubeGeometry(ecCable, 18, 0.007, 6, false), color: PROP_TOKENS.greenDark }
    );

    // Timer box enclosure on back wall
    out.push(
      {
        geometry: rbox(0.28, 0.36, 0.1, 0.008),
        color: PROP_TOKENS.chassisLight,
        position: [wallColX, timerWorldY, -2.9],
      },
      {
        geometry: rbox(0.03, 0.04, 0.03, 0.003),
        color: PROP_TOKENS.metal,
        position: [wallColX - s * 0.04, timerWorldY - 0.18, -2.89],
      },
      {
        geometry: rbox(0.03, 0.04, 0.03, 0.003),
        color: PROP_TOKENS.metal,
        position: [wallColX + s * 0.04, timerWorldY - 0.18, -2.89],
      }
    );

    // Wall bracket for oscillating fan
    out.push(
      {
        geometry: rbox(0.14, 0.18, 0.024, 0.004),
        color: PROP_TOKENS.chassis,
        position: [wallColX, 2.04, -2.93],
      },
      {
        geometry: rbox(0.032, 0.032, 0.2, 0.004),
        color: PROP_TOKENS.metal,
        position: [wallColX, 2.04, -2.83],
      }
    );

    // Cold white work light fixture housing mounted high on back wall
    out.push({
      geometry: rbox(1.16, 0.06, 0.085, 0.006),
      color: PROP_TOKENS.chassisLight,
      position: [rackPos[0], 3.16, -2.9],
    });

    return out;
  }, [rackPos, s, wallColX, drainX, supplyX, resLocalX]);

  // 7 White NFT Channels (chamfered troughs + 6 circular holes on extruded top + drain spouts)
  const channelsGeo = useMemo(() => {
    const parts: ColoredGeometryPart[] = [];
    const white = '#E8ECF0';
    const collar = '#C7CFD8';

    for (const ch of CHANNEL_SPECS) {
      const chParts: ColoredGeometryPart[] = [
        // Extruded top cover with 6 circular plant holes
        {
          geometry: createNftLidGeo(CHANNEL_LEN, CHANNEL_W, HOLE_XS),
          color: white,
          position: [0, CHANNEL_H - 0.011, 0],
        },
        // Bottom trough plate
        {
          geometry: new THREE.BoxGeometry(CHANNEL_LEN, 0.01, CHANNEL_W - 0.036),
          color: white,
          position: [0, 0.005, 0],
        },
        // Lower chamfered bevels
        {
          geometry: new THREE.BoxGeometry(CHANNEL_LEN, 0.022, 0.01),
          color: '#D5DCE4',
          position: [0, 0.014, CHANNEL_W * 0.5 - 0.012],
          rotation: [0.78, 0, 0],
        },
        {
          geometry: new THREE.BoxGeometry(CHANNEL_LEN, 0.022, 0.01),
          color: '#D5DCE4',
          position: [0, 0.014, -CHANNEL_W * 0.5 + 0.012],
          rotation: [-0.78, 0, 0],
        },
        // Back wall full height
        {
          geometry: new THREE.BoxGeometry(CHANNEL_LEN, CHANNEL_H - 0.022, 0.01),
          color: white,
          position: [0, 0.05, -CHANNEL_W * 0.5 + 0.005],
        },
        // Front wall lower half + top lip, leaving a clean horizontal sight-line revealing water inside
        {
          geometry: new THREE.BoxGeometry(CHANNEL_LEN, 0.022, 0.01),
          color: white,
          position: [0, 0.024, CHANNEL_W * 0.5 - 0.005],
        },
        // End caps
        {
          geometry: new THREE.BoxGeometry(0.012, CHANNEL_H - 0.01, CHANNEL_W - 0.016),
          color: '#DCE2E8',
          position: [-CHANNEL_LEN * 0.5 + 0.006, CHANNEL_H * 0.5, 0],
        },
        {
          geometry: new THREE.BoxGeometry(0.012, CHANNEL_H - 0.01, CHANNEL_W - 0.016),
          color: '#DCE2E8',
          position: [CHANNEL_LEN * 0.5 - 0.006, CHANNEL_H * 0.5, 0],
        },
        // Drain spout at low (+s) end connecting to vertical drain pipe
        {
          geometry: new THREE.CylinderGeometry(0.015, 0.015, 0.08, 10),
          color: PROP_TOKENS.graphite,
          position: [s * (CHANNEL_LEN * 0.5 + 0.03), 0.022, 0],
          rotation: [0, 0, Math.PI / 2],
        },
      ];

      // Subtle collar rings around each circular plant hole
      for (const hx of HOLE_XS) {
        chParts.push({
          geometry: new THREE.TorusGeometry(0.037, 0.0038, 6, 12),
          color: collar,
          position: [hx, CHANNEL_H + 0.001, 0],
          rotation: [Math.PI / 2, 0, 0],
        });
      }

      const slopeZ = -s * 0.016;
      parts.push(...transformParts(chParts, [0, ch.y, ch.z], [0, 0, slopeZ]));
    }

    return mergeColoredParts(parts);
  }, [s]);

  // Visible water line inside all 7 NFT channels (1 draw call)
  const channelWaterGeo = useMemo(() => {
    const parts: ColoredGeometryPart[] = [];
    for (const ch of CHANNEL_SPECS) {
      const slopeZ = -s * 0.016;
      parts.push(
        ...transformParts(
          [
            {
              geometry: new THREE.BoxGeometry(CHANNEL_LEN - 0.04, 0.024, CHANNEL_W - 0.026),
              color: '#46C8EC',
              position: [0, 0.044, 0],
            },
          ],
          [0, ch.y, ch.z],
          [0, 0, slopeZ]
        )
      );
    }
    return mergeColoredParts(parts);
  }, [s]);

  // Merged emissives: 3 magenta-pink grow bar LED strips + cold white work light + timer 2 LEDs + pump LED (1 draw call!)
  const emissiveGeo = useMemo(() => {
    const parts: ColoredGeometryPart[] = [
      // 3 magenta-pink grow bar strips under aluminum housings
      ...transformParts(
        [
          { geometry: new THREE.BoxGeometry(2.26, 0.014, 0.034), color: '#FF46A6', position: [0, 1.202, 0.02] },
          { geometry: new THREE.BoxGeometry(2.26, 0.014, 0.034), color: '#FF46A6', position: [0, 1.842, 0.02] },
          { geometry: new THREE.BoxGeometry(2.26, 0.014, 0.034), color: '#FF46A6', position: [0, 2.882, 0.02] },
          // Pump green status LED
          { geometry: new THREE.BoxGeometry(0.018, 0.014, 0.014), color: '#43D98B', position: [-s * 0.26, 0.145, 0.135] },
          // EC meter green readout dot
          { geometry: new THREE.BoxGeometry(0.024, 0.014, 0.01), color: '#43D98B', position: [resLocalX - s * 0.04, 0.505, 0.218] },
        ],
        rackPos
      ),
      // Cold white work light LED diffuser
      {
        geometry: new THREE.BoxGeometry(1.1, 0.022, 0.056),
        color: '#ECF4FF',
        position: [rackPos[0], 3.13, -2.89],
      },
      // Timer box 2 LEDs (green PUMP, magenta-pink GROW)
      {
        geometry: new THREE.SphereGeometry(0.012, 8, 8),
        color: '#43D98B',
        position: [wallColX - s * 0.075, 1.445, -2.845],
      },
      {
        geometry: new THREE.SphereGeometry(0.012, 8, 8),
        color: '#FF46A6',
        position: [wallColX - s * 0.075, 1.403, -2.845],
      },
    ];
    return mergeColoredParts(parts);
  }, [rackPos, s, wallColX, resLocalX]);

  // Oscillating fan head housing + spinning blades
  const fanShroudGeo = useMemo(() => {
    const parts: ColoredGeometryPart[] = [
      {
        geometry: new THREE.CylinderGeometry(0.042, 0.048, 0.09, 12),
        color: PROP_TOKENS.chassis,
        position: [0, 0, -0.02],
        rotation: [Math.PI / 2, 0, 0],
      },
      {
        geometry: new THREE.TorusGeometry(0.16, 0.012, 8, 22),
        color: PROP_TOKENS.chassisLight,
        position: [0, 0, 0.03],
      },
      {
        geometry: new THREE.TorusGeometry(0.095, 0.005, 6, 18),
        color: PROP_TOKENS.metal,
        position: [0, 0, 0.04],
      },
      {
        geometry: new THREE.CylinderGeometry(0.028, 0.028, 0.025, 10),
        color: PROP_TOKENS.copper,
        position: [0, 0, 0.048],
        rotation: [Math.PI / 2, 0, 0],
      },
    ];
    return mergeColoredParts(parts);
  }, []);

  const fanBladesGeo = useMemo(() => {
    const parts: ColoredGeometryPart[] = [];
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      parts.push({
        geometry: rbox(0.044, 0.12, 0.006, 0.002),
        color: PROP_TOKENS.graphiteCool,
        position: [Math.cos(a) * 0.074, Math.sin(a) * 0.074, 0.026],
        rotation: [0.22, 0.28, a + Math.PI / 2],
      });
    }
    return mergeColoredParts(parts);
  }, []);

  // Instanced plants: 12 rockwool cubes + 12 short stems + 60 leaf planes
  const plantPlacements = useMemo(() => {
    const list: Array<{ x: number; y: number; z: number; seed: number }> = [];
    CHANNEL_SPECS.forEach((ch, cIdx) => {
      const slopeZ = -s * 0.016;
      for (const hIdx of ch.plantHoleIndices) {
        const lx = HOLE_XS[hIdx];
        const ly = ch.y + CHANNEL_H + Math.tan(slopeZ) * lx;
        list.push({
          x: rackPos[0] + lx,
          y: ly,
          z: rackPos[2] + ch.z,
          seed: cIdx * 7 + hIdx * 3,
        });
      }
    });
    return list;
  }, [rackPos, s]);

  const plantCount = plantPlacements.length;
  const leavesPerPlant = 5;
  const totalLeaves = plantCount * leavesPerPlant;

  const cubeGeo = useMemo(() => rbox(0.056, 0.05, 0.056, 0.004), []);
  const stemGeo = useMemo(() => new THREE.CylinderGeometry(0.008, 0.011, 0.075, 7), []);
  const leafGeo = useMemo(() => createLeafBladeGeo(), []);

  useEffect(() => {
    const cubeMesh = cubeMeshRef.current;
    const stemMesh = stemMeshRef.current;
    const leafMesh = leafMeshRef.current;
    if (!cubeMesh || !stemMesh || !leafMesh) return;

    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    let leafIdx = 0;

    plantPlacements.forEach((p, pIdx) => {
      // Rockwool cube seated in circular NFT hole, protruding slightly
      dummy.position.set(p.x, p.y + 0.01, p.z);
      dummy.rotation.set(0, (p.seed % 5) * 0.25, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      cubeMesh.setMatrixAt(pIdx, dummy.matrix);

      // Short green stem rising from rockwool cube
      dummy.position.set(p.x, p.y + 0.06, p.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      stemMesh.setMatrixAt(pIdx, dummy.matrix);

      // 5 lush arched leaves fanned out in a full canopy rosette
      for (let l = 0; l < leavesPerPlant; l++) {
        const yaw = (l / leavesPerPlant) * Math.PI * 2 + (p.seed % 7) * 0.45;
        const isInner = l >= 3;
        const pitch = isInner ? -0.42 : -0.06;
        const sc = isInner ? 1.15 : 1.48 + (pIdx % 3) * 0.1;

        dummy.position.set(p.x, p.y + (isInner ? 0.105 : 0.088), p.z);
        dummy.rotation.set(0, yaw, 0);
        dummy.rotateX(pitch);
        dummy.scale.set(sc, sc, sc);
        dummy.updateMatrix();
        leafMesh.setMatrixAt(leafIdx, dummy.matrix);

        color.set(LEAF_PALETTE[(pIdx + l) % LEAF_PALETTE.length]);
        leafMesh.setColorAt(leafIdx, color);
        leafIdx++;
      }
    });

    cubeMesh.instanceMatrix.needsUpdate = true;
    stemMesh.instanceMatrix.needsUpdate = true;
    leafMesh.instanceMatrix.needsUpdate = true;
    if (leafMesh.instanceColor) leafMesh.instanceColor.needsUpdate = true;
  }, [plantPlacements, leavesPerPlant]);

  const floatParts = useMemo<ColoredGeometryPart[]>(
    () => [
      {
        geometry: new THREE.CylinderGeometry(0.036, 0.036, 0.03, 12),
        color: '#E59C68',
        position: [0, 0, 0],
      },
      {
        geometry: new THREE.CylinderGeometry(0.005, 0.005, 0.22, 8),
        color: '#9BA2AC',
        position: [0, 0.11, 0],
      },
      {
        geometry: new THREE.CylinderGeometry(0.018, 0.018, 0.024, 10),
        color: PROP_TOKENS.green,
        position: [0, 0.225, 0],
      },
    ],
    []
  );

  const condensationTex = useMemo(() => createCondensationTexture(), []);
  const timerFaceTex = useMemo(() => createTimerFaceTexture(), []);
  const growPlateTex = useMemo(() => createGrowPlateTexture(), []);
  const floorPinkTex = useMemo(() => createFloorPinkReflectionTexture(), []);

  useEffect(() => {
    return () => {
      channelsGeo.dispose();
      channelWaterGeo.dispose();
      emissiveGeo.dispose();
      fanShroudGeo.dispose();
      fanBladesGeo.dispose();
      cubeGeo.dispose();
      stemGeo.dispose();
      leafGeo.dispose();
      condensationTex.dispose();
      timerFaceTex.dispose();
      growPlateTex.dispose();
      floorPinkTex.dispose();
    };
  }, [
    channelsGeo,
    channelWaterGeo,
    emissiveGeo,
    fanShroudGeo,
    fanBladesGeo,
    cubeGeo,
    stemGeo,
    leafGeo,
    condensationTex,
    timerFaceTex,
    growPlateTex,
    floorPinkTex,
  ]);

  useFrame((state, delta) => {
    const mult = computeBayLightMultiplier(camZ, currentCamZRef.current);
    if (workLightRef.current) {
      workLightRef.current.intensity = 14.0 * mult;
    }
    if (pinkAccentLightRef.current) {
      pinkAccentLightRef.current.intensity = 3.2 * mult;
    }
    if (reducedMotion) return;
    const t = state.clock.elapsedTime;
    if (floatRef.current) {
      floatRef.current.position.y = 0.295 + Math.sin(t * 1.5) * 0.005;
    }
    if (fanHeadRef.current) {
      fanHeadRef.current.rotation.y = -s * 0.34 + Math.sin(t * 0.65) * 0.42;
    }
    if (fanBladesRef.current) {
      fanBladesRef.current.rotation.z -= Math.min(delta, 0.1) * 7.0;
    }
  });

  const resWorldX = rackPos[0] + resLocalX;
  const resWorldZ = rackPos[2];

  return (
    <group>
      {/* Static rack, pipes, pump, probes, cables, timer housing, wall brackets */}
      <MergedPartsMesh parts={staticParts} roughness={0.46} metalness={0.44} />

      {/* 7 chamfered white NFT channels with 6 circular holes & drain spouts */}
      <group position={rackPos}>
        <mesh geometry={channelsGeo}>
          <meshStandardMaterial vertexColors roughness={0.34} metalness={0.08} />
        </mesh>
        {/* Visible water line inside every NFT channel */}
        <mesh geometry={channelWaterGeo}>
          <meshStandardMaterial
            vertexColors
            emissive="#19728F"
            emissiveIntensity={0.62}
            roughness={0.1}
            metalness={0.18}
          />
        </mesh>
      </group>

      {/* Instanced plants: rockwool cubes, stems, arched leaves */}
      <instancedMesh ref={cubeMeshRef} args={[cubeGeo, undefined, plantCount]}>
        <meshStandardMaterial color="#B5A472" roughness={0.86} metalness={0.04} />
      </instancedMesh>
      <instancedMesh ref={stemMeshRef} args={[stemGeo, undefined, plantCount]}>
        <meshStandardMaterial color="#3AA85E" roughness={0.55} metalness={0.04} />
      </instancedMesh>
      <instancedMesh ref={leafMeshRef} args={[leafGeo, undefined, totalLeaves]}>
        <meshStandardMaterial
          emissive="#0C361C"
          emissiveIntensity={0.24}
          roughness={0.46}
          metalness={0.04}
          side={THREE.DoubleSide}
        />
      </instancedMesh>

      {/* Translucent reservoir tank + readable water level + floating indicator */}
      <group position={[resWorldX, 0.02, resWorldZ]}>
        {/* Water volume inside reservoir */}
        <mesh position={[0, 0.145, 0]}>
          <boxGeometry args={[0.82, 0.27, 0.44]} />
          <meshStandardMaterial
            color="#268BAE"
            emissive="#0F4D66"
            emissiveIntensity={0.48}
            transparent
            opacity={0.78}
            roughness={0.12}
            metalness={0.12}
          />
        </mesh>
        {/* Floating level indicator (orange float puck + stainless rod + green marker) */}
        <group ref={floatRef} position={[-s * 0.14, 0.295, 0.12]}>
          <MergedPartsMesh parts={floatParts} roughness={0.32} metalness={0.35} />
        </group>
        {/* Outer translucent reservoir wall with condensation & liter gauge */}
        <mesh position={[0, 0.215, 0]}>
          <boxGeometry args={[0.88, 0.43, 0.5]} />
          <meshStandardMaterial
            map={condensationTex}
            color="#DDF0F6"
            transparent
            opacity={0.44}
            roughness={0.24}
            metalness={0.08}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* Merged emissives: 3 pink grow bar strips, cold white work light, timer 2 LEDs, pump LED */}
      <mesh geometry={emissiveGeo}>
        <meshBasicMaterial vertexColors toneMapped={false} />
      </mesh>

      {/* Timer box LCD faceplate */}
      <mesh position={[wallColX, 1.44, -2.848]}>
        <planeGeometry args={[0.24, 0.31]} />
        <meshStandardMaterial map={timerFaceTex} emissiveMap={timerFaceTex} emissive="#FFFFFF" emissiveIntensity={0.35} roughness={0.35} />
      </mesh>

      {/* Oscillating fan head on wall bracket */}
      <group ref={fanHeadRef} position={[wallColX, 2.04, -2.73]} rotation={[0, -s * 0.34, 0]}>
        <mesh geometry={fanShroudGeo}>
          <meshStandardMaterial vertexColors roughness={0.42} metalness={0.45} />
        </mesh>
        <group ref={fanBladesRef}>
          <mesh geometry={fanBladesGeo}>
            <meshStandardMaterial vertexColors roughness={0.36} metalness={0.35} />
          </mesh>
        </group>
      </group>

      {/* Mono plate GROW · 16h on wall */}
      <mesh position={[wallColX, 2.58, -2.92]}>
        <planeGeometry args={[0.58, 0.16]} />
        <meshStandardMaterial
          map={growPlateTex}
          emissiveMap={growPlateTex}
          emissive="#FFFFFF"
          emissiveIntensity={0.42}
          roughness={0.35}
          metalness={0.25}
        />
      </mesh>

      {/* Faint pink reflection on floor under rack */}
      <mesh position={[rackPos[0], 0.006, -1.26]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.9, 1.8]} />
        <meshBasicMaterial
          map={floorPinkTex}
          transparent
          opacity={0.44}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Cold white work light keeping leaves rich green */}
      <pointLight
        ref={workLightRef}
        position={[rackPos[0], 2.95, -2.2]}
        color="#E6F2FF"
        intensity={0}
        distance={6.8}
        decay={1.25}
      />

      {/* Localized magenta-pink grow-bar accent light (kept subtle so leaves stay green) */}
      <pointLight
        ref={pinkAccentLightRef}
        position={[rackPos[0], 2.0, -1.05]}
        color="#FF5CB0"
        intensity={0}
        distance={3.6}
        decay={1.65}
      />
    </group>
  );
}
