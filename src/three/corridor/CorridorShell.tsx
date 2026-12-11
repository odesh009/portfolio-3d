'use client';

import React, { Suspense, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { ColoredGeometryPart, mergeColoredParts } from '@/three/Studio/geometryHelpers';
import { photographyContent } from '@/lib/photographyContent';
import { PropModel } from '@/three/models/PropModel';
import { createCanvasTexture, PROP_TOKENS } from '@/three/props/shared';
import {
  BAY_SPECS,
  BAY_WIDTH,
  CORRIDOR_HALF_WIDTH,
  CORRIDOR_HEIGHT,
  CORRIDOR_WIDTH,
  CORRIDOR_Z_END,
  CORRIDOR_Z_START,
} from './corridorLayout';

interface WallSegment {
  side: 1 | -1;
  zStart: number;
  zEnd: number;
  photoCount: number;
}

const WALL_SEGMENTS: WallSegment[] = [
  // Right wall (-X): bays at 3.6, 13.6, 23.6, 33.6 (half-width 2.1)
  { side: -1, zStart: CORRIDOR_Z_START, zEnd: 1.5, photoCount: 4 },
  { side: -1, zStart: 5.7, zEnd: 11.5, photoCount: 5 },
  { side: -1, zStart: 15.7, zEnd: 21.5, photoCount: 5 },
  { side: -1, zStart: 25.7, zEnd: 31.5, photoCount: 5 },
  { side: -1, zStart: 35.7, zEnd: CORRIDOR_Z_END, photoCount: 3 },
  // Left wall (+X): bays at 8.6, 18.6, 28.6 (half-width 2.1) — different counts & offsets so walls do not mirror
  { side: 1, zStart: CORRIDOR_Z_START, zEnd: 6.5, photoCount: 6 },
  { side: 1, zStart: 10.7, zEnd: 16.5, photoCount: 4 },
  { side: 1, zStart: 20.7, zEnd: 26.5, photoCount: 4 },
  { side: 1, zStart: 30.7, zEnd: CORRIDOR_Z_END, photoCount: 6 },
];

const POOL_Z_POSITIONS = [-1.5, 2.5, 6.5, 10.5, 14.5, 18.5, 22.5, 26.5, 30.5, 34.5, 38.0];

function createFloorConcreteTexture(): THREE.CanvasTexture {
  const tex = createCanvasTexture(512, 1024, (ctx, w, h) => {
    ctx.fillStyle = '#0D0F13';
    ctx.fillRect(0, 0, w, h);

    // Slightly lighter centre band so corridor perspective reads cleanly
    const bandGrad = ctx.createLinearGradient(w * 0.20, 0, w * 0.80, 0);
    bandGrad.addColorStop(0, 'rgba(36, 44, 58, 0)');
    bandGrad.addColorStop(0.28, 'rgba(36, 44, 58, 0.72)');
    bandGrad.addColorStop(0.5, 'rgba(46, 56, 72, 0.92)');
    bandGrad.addColorStop(0.72, 'rgba(36, 44, 58, 0.72)');
    bandGrad.addColorStop(1, 'rgba(36, 44, 58, 0)');
    ctx.fillStyle = bandGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle concrete aggregate noise
    for (let i = 0; i < 4200; i++) {
      const s1 = Math.sin(i * 12.9898) * 43758.5453;
      const s2 = Math.sin(i * 78.233) * 43758.5453;
      const x = (s1 - Math.floor(s1)) * w;
      const y = (s2 - Math.floor(s2)) * h;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.22)';
      ctx.fillRect(x, y, 2, 2);
    }

    // Polished concrete slab expansion joints
    ctx.strokeStyle = 'rgba(42, 47, 56, 0.82)';
    ctx.lineWidth = 2;
    for (let y = 0; y < h; y += 128) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    for (const x of [w * 0.28, w * 0.72]) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }

    // Faint centre guide line running down the corridor
    ctx.fillStyle = 'rgba(149, 167, 196, 0.24)';
    ctx.fillRect(w * 0.5 - 2, 0, 4, h);
    ctx.fillStyle = 'rgba(201, 122, 70, 0.20)';
    ctx.fillRect(w * 0.5 - 1, 0, 2, h);
  });

  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 7);
  return tex;
}

function createFloorRoughnessTexture(): THREE.CanvasTexture {
  const tex = createCanvasTexture(512, 1024, (ctx, w, h) => {
    // 2% roughness variation (240..255 -> 0.94..1.00 * roughness 0.35 = 0.329..0.350)
    ctx.fillStyle = 'rgb(252, 252, 252)';
    ctx.fillRect(0, 0, w, h);

    // Slightly smoother centre runner to catch ceiling strip & bay spills
    const bandGrad = ctx.createLinearGradient(w * 0.25, 0, w * 0.75, 0);
    bandGrad.addColorStop(0, 'rgb(252, 252, 252)');
    bandGrad.addColorStop(0.5, 'rgb(241, 241, 241)');
    bandGrad.addColorStop(1, 'rgb(252, 252, 252)');
    ctx.fillStyle = bandGrad;
    ctx.fillRect(w * 0.25, 0, w * 0.5, h);

    for (let i = 0; i < 3600; i++) {
      const s1 = Math.sin(i * 17.13) * 43758.5453;
      const s2 = Math.sin(i * 91.7) * 43758.5453;
      const x = (s1 - Math.floor(s1)) * w;
      const y = (s2 - Math.floor(s2)) * h;
      ctx.fillStyle = i % 2 === 0 ? 'rgb(255, 255, 255)' : 'rgb(240, 240, 240)';
      ctx.fillRect(x, y, 3, 3);
    }
  });
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 7);
  return tex;
}

function createFloorLightPoolTexture(): THREE.CanvasTexture {
  return createCanvasTexture(128, 128, (ctx, w, h) => {
    const cx = w * 0.5;
    const cy = h * 0.5;
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, w * 0.5);
    grad.addColorStop(0, 'rgba(229, 156, 104, 0.62)');
    grad.addColorStop(0.45, 'rgba(201, 122, 70, 0.24)');
    grad.addColorStop(1, 'rgba(201, 122, 70, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  });
}

function createPhotoAtlasTexture(): THREE.CanvasTexture {
  const cols = 3;
  const rows = 2;
  const cellW = 512;
  const cellH = 512;
  const canvas = document.createElement('canvas');
  canvas.width = cols * cellW;
  canvas.height = rows * cellH;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#12151B';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    for (let i = 0; i < 6; i++) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      ctx.fillStyle = '#191D25';
      ctx.fillRect(col * cellW + 18, row * cellH + 18, cellW - 36, cellH - 36);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.generateMipmaps = false;
  texture.minFilter = THREE.LinearFilter;
  texture.anisotropy = 4;
  texture.needsUpdate = true;

  if (typeof Image !== 'undefined') {
    const frames = photographyContent.meta.frames.slice(0, 6);
    frames.forEach((frame, idx) => {
      const img = new Image();
      img.onload = () => {
        if (!ctx) return;
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const x0 = col * cellW;
        const y0 = row * cellH;
        // Subtle warm paper/charcoal mat inside thin gallery frame
        ctx.fillStyle = '#181B22';
        ctx.fillRect(x0, y0, cellW, cellH);

        const pad = 22;
        const maxW = cellW - pad * 2;
        const maxH = cellH - pad * 2;
        const scale = Math.min(maxW / img.width, maxH / img.height);
        const dw = img.width * scale;
        const dh = img.height * scale;
        const dx = x0 + (cellW - dw) * 0.5;
        const dy = y0 + (cellH - dh) * 0.5;
        ctx.drawImage(img, dx, dy, dw, dh);
        texture.needsUpdate = true;
      };
      img.src = frame.src;
    });
  }

  return texture;
}

function getSegmentFrameLayout(seg: WallSegment) {
  const safeStart = seg.zStart + (seg.side === 1 ? 0.36 : 0.28);
  const safeEnd = seg.zEnd - (seg.side === 1 ? 0.8 : 0.72);
  const len = Math.max(0.8, safeEnd - safeStart);
  const pw = seg.side === 1 ? 0.80 : 0.76;
  return { safeStart, len, pw };
}

function buildPhotoWallQuads(): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const cols = 3;
  const rows = 2;

  let photoIdx = 0;
  let vertOffset = 0;

  for (const seg of WALL_SEGMENTS) {
    const { safeStart, len, pw } = getSegmentFrameLayout(seg);
    const count = seg.photoCount;
    const xPlane = seg.side * (CORRIDOR_HALF_WIDTH - 0.055);
    const nx = -seg.side; // faces inward into corridor

    for (let i = 0; i < count; i++) {
      const zCenter = safeStart + ((i + 0.5) / count) * len;
      const slot = (photoIdx + (seg.side === 1 ? 3 : 0)) % 6;
      const col = slot % cols;
      const row = Math.floor(slot / cols);
      // CanvasTexture flipY = true: row 0 is top of canvas -> v in [0.5, 1.0], row 1 -> [0.0, 0.5]
      const u0 = col / cols + 0.012;
      const u1 = (col + 1) / cols - 0.012;
      const vTop = 1.0 - row / rows - 0.012;
      const vBot = 1.0 - (row + 1) / rows + 0.012;

      const ph = pw;
      const yCenter = 1.56 + ((i + (seg.side === 1 ? 1 : 0)) % 2 === 0 ? 0.05 : -0.05);
      const y0 = yCenter - ph * 0.5;
      const y1 = yCenter + ph * 0.5;
      const z0 = zCenter - pw * 0.5;
      const z1 = zCenter + pw * 0.5;

      if (seg.side === -1) {
        // Right wall (-X), normal +X facing into corridor
        positions.push(
          xPlane, y0, z1,
          xPlane, y0, z0,
          xPlane, y1, z0,
          xPlane, y1, z1
        );
      } else {
        // Left wall (+X), normal -X facing into corridor
        positions.push(
          xPlane, y0, z0,
          xPlane, y0, z1,
          xPlane, y1, z1,
          xPlane, y1, z0
        );
      }

      for (let k = 0; k < 4; k++) {
        normals.push(nx, 0, 0);
      }
      uvs.push(u0, vBot, u1, vBot, u1, vTop, u0, vTop);
      indices.push(vertOffset, vertOffset + 1, vertOffset + 2, vertOffset, vertOffset + 2, vertOffset + 3);
      vertOffset += 4;
      photoIdx++;
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeBoundingSphere();
  return geo;
}

function buildPhotoFramesGeometry(): THREE.BufferGeometry {
  const parts: ColoredGeometryPart[] = [];
  for (const seg of WALL_SEGMENTS) {
    const { safeStart, len, pw } = getSegmentFrameLayout(seg);
    const count = seg.photoCount;
    const xFrame = seg.side * (CORRIDOR_HALF_WIDTH - 0.036);
    const frameOuter = pw + 0.09;

    for (let i = 0; i < count; i++) {
      const zCenter = safeStart + ((i + 0.5) / count) * len;
      const yCenter = 1.56 + ((i + (seg.side === 1 ? 1 : 0)) % 2 === 0 ? 0.05 : -0.05);
      // Thin dark anodized outer frame behind print
      parts.push({
        geometry: new THREE.BoxGeometry(0.028, frameOuter, frameOuter),
        color: '#343C4A',
        position: [xFrame, yCenter, zCenter],
      });
      // Warm copper gallery picture-light bar above frame
      parts.push({
        geometry: new THREE.BoxGeometry(0.06, 0.022, 0.44),
        color: '#C97A46',
        position: [xFrame - seg.side * 0.035, yCenter + frameOuter * 0.5 + 0.05, zCenter],
      });
    }
  }
  return mergeColoredParts(parts);
}

export function CorridorShell({
  isHighTier,
  showPhotoWalls = isHighTier,
}: {
  isHighTier: boolean;
  showPhotoWalls?: boolean;
}) {
  const length = CORRIDOR_Z_END - CORRIDOR_Z_START;
  const zMid = (CORRIDOR_Z_START + CORRIDOR_Z_END) * 0.5;
  const poolMeshRef = useRef<THREE.InstancedMesh>(null);

  const floorTex = useMemo(() => createFloorConcreteTexture(), []);
  const floorRoughTex = useMemo(() => createFloorRoughnessTexture(), []);
  const floorPoolTex = useMemo(() => createFloorLightPoolTexture(), []);
  const poolPlaneGeo = useMemo(() => new THREE.PlaneGeometry(2.8, 2.8), []);
  const photoAtlasTex = useMemo(() => (showPhotoWalls ? createPhotoAtlasTexture() : null), [showPhotoWalls]);

  useEffect(() => {
    const mesh = poolMeshRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    POOL_Z_POSITIONS.forEach((pz, idx) => {
      dummy.position.set(0, 0.004, pz);
      dummy.rotation.set(-Math.PI / 2, 0, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(idx, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, []);

  // Merged corridor walls (surface / surface-2 alternating panels + hairline panel mullions + ceiling light channel)
  const wallsGeo = useMemo(() => {
    const parts: ColoredGeometryPart[] = [];
    const wallThick = 0.16;

    for (const seg of WALL_SEGMENTS) {
      const segLen = seg.zEnd - seg.zStart;
      const segMidZ = (seg.zStart + seg.zEnd) * 0.5;
      const panelCount = Math.max(1, Math.round(segLen / 1.9));
      const panelLen = segLen / panelCount;

      for (let p = 0; p < panelCount; p++) {
        const pz = seg.zStart + (p + 0.5) * panelLen;
        parts.push({
          geometry: new THREE.BoxGeometry(wallThick, CORRIDOR_HEIGHT, panelLen - 0.03),
          color: p % 2 === 0 ? '#151920' : '#1B2028',
          position: [seg.side * (CORRIDOR_HALF_WIDTH + wallThick * 0.5), CORRIDOR_HEIGHT * 0.5, pz],
        });
        // Hairline vertical panel reveal
        parts.push({
          geometry: new THREE.BoxGeometry(0.03, CORRIDOR_HEIGHT, 0.03),
          color: '#2B313C',
          position: [seg.side * CORRIDOR_HALF_WIDTH, CORRIDOR_HEIGHT * 0.5, pz - panelLen * 0.5],
        });
      }

      // Baseboard trim
      parts.push({
        geometry: new THREE.BoxGeometry(0.05, 0.10, segLen),
        color: '#1C2027',
        position: [seg.side * (CORRIDOR_HALF_WIDTH - 0.02), 0.05, segMidZ],
      });
    }

    // Header lintels above the 7 bay openings (bay height 3.4 -> wall height 4.0)
    for (const bay of BAY_SPECS) {
      const lintelH = CORRIDOR_HEIGHT - 3.4;
      parts.push({
        geometry: new THREE.BoxGeometry(wallThick, lintelH, BAY_WIDTH),
        color: PROP_TOKENS.surface2,
        position: [bay.side * (CORRIDOR_HALF_WIDTH + wallThick * 0.5), 3.4 + lintelH * 0.5, bay.bayZ],
      });
    }

    // Far end closing wall & subtle dark threshold portal
    parts.push({
      geometry: new THREE.BoxGeometry(CORRIDOR_WIDTH + 0.32, CORRIDOR_HEIGHT, 0.2),
      color: PROP_TOKENS.surface,
      position: [0, CORRIDOR_HEIGHT * 0.5, CORRIDOR_Z_END],
    });

    // Ceiling light strip housing channel at y = 3.22
    parts.push({
      geometry: new THREE.BoxGeometry(0.095, 0.024, length),
      color: '#1A1E26',
      position: [0, 3.22, zMid],
    });

    // Corridor hook near college (Bay 02 at z = 8.6, near jamb z = 6.5)
    parts.push({
      geometry: new THREE.BoxGeometry(0.08, 0.05, 0.05),
      color: PROP_TOKENS.copper,
      position: [CORRIDOR_HALF_WIDTH - 0.04, 1.32, 6.0],
    });

    return mergeColoredParts(parts);
  }, [length, zMid]);

  // Low corridor baseboard strip glow
  const stripGlowGeo = useMemo(() => {
    const parts: ColoredGeometryPart[] = [
      {
        geometry: new THREE.BoxGeometry(0.025, 0.025, length),
        color: '#344156',
        position: [-CORRIDOR_HALF_WIDTH + 0.06, 0.016, zMid],
      },
      {
        geometry: new THREE.BoxGeometry(0.025, 0.025, length),
        color: '#344156',
        position: [CORRIDOR_HALF_WIDTH - 0.06, 0.016, zMid],
      },
      // Faint green threshold accent bar at end of hall
      {
        geometry: new THREE.BoxGeometry(1.4, 0.02, 0.04),
        color: PROP_TOKENS.green,
        position: [0, 0.016, CORRIDOR_Z_END - 0.3],
      },
    ];
    return mergeColoredParts(parts);
  }, [length, zMid]);

  const photoQuadsGeo = useMemo(() => (showPhotoWalls ? buildPhotoWallQuads() : null), [showPhotoWalls]);
  const photoFramesGeo = useMemo(() => (showPhotoWalls ? buildPhotoFramesGeometry() : null), [showPhotoWalls]);

  useEffect(() => {
    return () => {
      floorTex.dispose();
      floorRoughTex.dispose();
      floorPoolTex.dispose();
      poolPlaneGeo.dispose();
      wallsGeo.dispose();
      stripGlowGeo.dispose();
      photoAtlasTex?.dispose();
      photoQuadsGeo?.dispose();
      photoFramesGeo?.dispose();
    };
  }, [
    floorTex,
    floorRoughTex,
    floorPoolTex,
    poolPlaneGeo,
    wallsGeo,
    stripGlowGeo,
    photoAtlasTex,
    photoQuadsGeo,
    photoFramesGeo,
  ]);

  return (
    <group>
      {/* Polished dark concrete corridor floor with lighter centre band and 2% roughness variation */}
      <mesh position={[0, 0, zMid]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[CORRIDOR_WIDTH, length]} />
        <meshStandardMaterial
          map={floorTex}
          roughnessMap={floorRoughTex}
          roughness={0.35}
          metalness={0.14}
        />
      </mesh>

      {/* Instanced soft floor light pools under the ceiling strip every 4 units */}
      <instancedMesh ref={poolMeshRef} args={[poolPlaneGeo, undefined, POOL_Z_POSITIONS.length]}>
        <meshBasicMaterial
          map={floorPoolTex}
          transparent
          opacity={1.0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </instancedMesh>

      {/* Corridor walls + lintels + hairline panels + ceiling strip channel */}
      <mesh geometry={wallsGeo}>
        <meshStandardMaterial vertexColors roughness={0.82} metalness={0.08} />
      </mesh>

      {/* Thin warm ceiling light strip at y = 3.2 (#C97A46 at 0.6 intensity) */}
      <mesh position={[0, 3.2, zMid]}>
        <boxGeometry args={[0.045, 0.016, length]} />
        <meshStandardMaterial
          color="#2B1C12"
          emissive="#C97A46"
          emissiveIntensity={0.6}
          roughness={0.35}
        />
      </mesh>

      {/* Low corridor strip glow */}
      <mesh geometry={stripGlowGeo}>
        <meshBasicMaterial vertexColors toneMapped={false} />
      </mesh>

      {/* Framed photography walls (high tier and >= 1100px only) */}
      {showPhotoWalls && photoFramesGeo && photoQuadsGeo && photoAtlasTex && (
        <group>
          <mesh geometry={photoFramesGeo}>
            <meshStandardMaterial vertexColors roughness={0.5} metalness={0.3} />
          </mesh>
          <mesh geometry={photoQuadsGeo}>
            <meshBasicMaterial
              map={photoAtlasTex}
              color="#CED6E2"
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      )}

      {/* Backpack GLB hanging on corridor hook near college (Bay 02) */}
      {isHighTier && (
        <group position={[CORRIDOR_HALF_WIDTH - 0.18, 0.88, 6.0]} rotation={[0, -Math.PI / 2, 0]}>
          <Suspense fallback={null}>
            <PropModel name="backpack" size={0.46} />
          </Suspense>
        </group>
      )}
    </group>
  );
}
