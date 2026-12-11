'use client';

import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import {
  Books,
  BusLine,
  CableBin,
  CableSpool,
  CableTray,
  Cassette,
  CertFrame,
  CostBoard,
  CrimpTool,
  Crt,
  Desk,
  Drone,
  DualMonitors,
  EvalBoard,
  FloatingRack,
  GeometryBox,
  GreenhouseFrame,
  Headphones,
  KeyboardGlb,
  LogWall,
  MemoryGraph,
  MugGlb,
  Oscilloscope,
  PatchPanel,
  Planter,
  Plant,
  Plates,
  ProjectBoard,
  PROP_TOKENS,
  Rack,
  SeedlingTray,
  SensorBox,
  SoilProbe,
  Stickies,
  Terminal,
  Ups,
  WeatherMast,
  Whiteboard,
  createCanvasTexture,
  rbox,
} from '@/three/props';
import { MergedPartsMesh } from '@/three/props/shared';
import { ColoredGeometryPart } from '@/three/Studio/geometryHelpers';

export interface RoomDioramaProps {
  roomId: string;
  side: 1 | -1;
  isHighTier: boolean;
  reducedMotion: boolean;
}

function SchoolWallChart({ position }: { position: [number, number, number] }) {
  const tex = useMemo(
    () =>
      createCanvasTexture(384, 288, (ctx, w, h) => {
        ctx.fillStyle = '#DFDBD2';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#242A34';
        ctx.lineWidth = 4;
        ctx.strokeRect(10, 10, w - 20, h - 20);
        ctx.fillStyle = '#242A34';
        ctx.font = '700 18px ui-monospace, monospace';
        ctx.fillText('OHM / DC CIRCUITS', 24, 42);
        // Simple circuit schematic
        ctx.strokeStyle = '#6C798E';
        ctx.lineWidth = 3;
        ctx.strokeRect(48, 78, 288, 154);
        ctx.fillStyle = '#C97A46';
        ctx.fillRect(154, 66, 76, 24);
        ctx.fillStyle = '#242A34';
        ctx.font = '600 16px ui-monospace, monospace';
        ctx.fillText('V = I * R', 148, 162);
      }),
    []
  );

  useEffect(() => () => tex.dispose(), [tex]);

  return (
    <mesh position={position}>
      <planeGeometry args={[0.92, 0.68]} />
      <meshStandardMaterial map={tex} roughness={0.6} />
    </mesh>
  );
}

function SchoolWindowPane({ side }: { side: 1 | -1 }) {
  // Cold daylight from a window on the left side of the bay, with dark mullions & sill
  const windowTex = useMemo(
    () =>
      createCanvasTexture(256, 256, (ctx, w, h) => {
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, '#9EC0E6');
        grad.addColorStop(0.65, '#6C8BB2');
        grad.addColorStop(1, '#3B4D66');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);

        // Dark outer frame + 2x2 window mullions
        ctx.strokeStyle = '#1D222B';
        ctx.lineWidth = 14;
        ctx.strokeRect(7, 7, w - 14, h - 14);
        ctx.fillStyle = '#1D222B';
        ctx.fillRect(w * 0.5 - 4, 0, 8, h);
        ctx.fillRect(0, h * 0.52 - 4, w, 8);
      }),
    []
  );

  useEffect(() => () => windowTex.dispose(), [windowTex]);

  return (
    <group position={[-2.04, 1.72, -1.55]} rotation={[0, Math.PI / 2, 0]}>
      <mesh>
        <planeGeometry args={[1.45, 1.28]} />
        <meshBasicMaterial map={windowTex} toneMapped={false} />
      </mesh>
      <mesh position={[0, -0.66, 0.05]}>
        <boxGeometry args={[1.52, 0.04, 0.12]} />
        <meshStandardMaterial color={side === -1 ? '#2A303B' : '#303642'} roughness={0.6} />
      </mesh>
    </group>
  );
}

function AgentsCharacterSprite({
  position,
  rotation,
}: {
  position: [number, number, number];
  rotation?: [number, number, number];
}) {
  const spriteH = 1.18;
  const spriteW = spriteH * (471 / 937);

  const tex = useMemo(() => {
    const t = new THREE.TextureLoader().load('/images/character/om-seated-typing.png');
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }, []);

  const shadowTex = useMemo(
    () =>
      createCanvasTexture(128, 128, (ctx, w, h) => {
        const half = w / 2;
        const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
        grad.addColorStop(0, 'rgba(11, 12, 14, 0.55)');
        grad.addColorStop(1, 'rgba(11, 12, 14, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      }),
    []
  );

  // Simple task chair silhouette behind Om so he sits cleanly at the desk
  const chairParts = useMemo<ColoredGeometryPart[]>(
    () => [
      { geometry: new THREE.CylinderGeometry(0.18, 0.22, 0.04, 12), color: PROP_TOKENS.chassis, position: [0, 0.02, 0.04] },
      { geometry: new THREE.CylinderGeometry(0.028, 0.028, 0.44, 10), color: PROP_TOKENS.metal, position: [0, 0.24, 0.04] },
      { geometry: rbox(0.40, 0.05, 0.38, 0.01), color: PROP_TOKENS.surface2, position: [0, 0.46, 0.04] },
      { geometry: rbox(0.38, 0.42, 0.05, 0.012), color: PROP_TOKENS.chassis, position: [0, 0.72, 0.22] },
    ],
    []
  );

  useEffect(
    () => () => {
      tex.dispose();
      shadowTex.dispose();
    },
    [tex, shadowTex]
  );

  return (
    <group position={position} rotation={rotation}>
      <MergedPartsMesh parts={chairParts} roughness={0.55} metalness={0.25} />
      <mesh position={[0, 0.008, 0.02]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.72, 0.56]} />
        <meshBasicMaterial map={shadowTex} transparent depthWrite={false} />
      </mesh>
      <mesh position={[0, spriteH * 0.5, 0]}>
        <planeGeometry args={[spriteW, spriteH]} />
        <meshBasicMaterial map={tex} transparent alphaTest={0.35} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
    </group>
  );
}

export function RoomDiorama({ roomId, side, isHighTier, reducedMotion }: RoomDioramaProps) {
  // Incoming camera is at -side in local X for both bays after +/-90deg rotation.
  const s: 1 | -1 = side === -1 ? 1 : -1;
  const deskYaw = s * 0.24;

  switch (roomId) {
    case 'school':
      return (
        <group>
          <SchoolWindowPane side={s} />
          <SchoolWallChart position={[-s * 0.92, 1.84, -2.92]} />
          <group position={[-s * 0.42, 0, -1.28]} rotation={[0, deskYaw, 0]}>
            <Desk variant="school" width={1.45} height={0.74} depth={0.72} withLamp lampAccent="#B8CEF0" withNotebook={isHighTier} />
            <Crt position={[-0.20, 0.74, -0.10]} rotation={[0, 0.12, 0]} accent="#95A7C4" />
            <Cassette position={[0.20, 0.74, 0.14]} rotation={[0, -0.18, 0]} />
            <Books variant="textbooks" position={[0.46, 0.74, -0.12]} />
            {isHighTier && <GeometryBox position={[-0.36, 0.74, 0.18]} rotation={[0, 0.2, 0]} />}
          </group>
          {isHighTier && (
            <mesh position={[-s * 1.48, 0.46, -1.55]}>
              <boxGeometry args={[0.42, 0.92, 0.34]} />
              <meshStandardMaterial color={PROP_TOKENS.woodDark} roughness={0.7} />
            </mesh>
          )}
        </group>
      );

    case 'college':
      return (
        <group>
          {/* Fluorescent ceiling strip glow */}
          <mesh position={[-s * 0.35, 3.22, -1.45]}>
            <boxGeometry args={[1.65, 0.04, 0.12]} />
            <meshBasicMaterial color="#D4F2E0" toneMapped={false} />
          </mesh>
          <Whiteboard variant="subnet" position={[-s * 0.85, 1.85, -2.92]} />
          <group position={[-s * 0.34, 0, -1.28]} rotation={[0, deskYaw, 0]}>
            <Desk variant="lab" width={1.75} height={0.78} depth={0.76} />
            <Oscilloscope position={[-0.48, 0.78, -0.08]} rotation={[0, 0.14, 0]} />
            <PatchPanel position={[0.14, 0.78, -0.12]} />
            <ProjectBoard position={[0.16, 0.78, 0.18]} />
            <CrimpTool position={[-0.18, 0.78, 0.22]} rotation={[0, 0.4, 0]} />
            {isHighTier && <CableSpool position={[0.64, 0.78, 0.04]} />}
          </group>
          <CableBin position={[-s * 1.46, 0, -1.04]} rotation={[0, -s * 0.22, 0]} />
        </group>
      );

    case 'hardware':
      return (
        <group>
          <Rack variant="server" height={1.8} position={[-s * 1.36, 0, -1.54]} rotation={[0, s * 0.28, 0]} reducedMotion={reducedMotion} />
          <Ups position={[-s * 0.82, 0, -1.72]} rotation={[0, s * 0.16, 0]} />
          <CableTray length={2.5} position={[-s * 0.25, 2.24, -1.68]} />
          <group position={[-s * 0.04, 0, -1.16]} rotation={[0, deskYaw, 0]}>
            <Desk variant="workbench" width={1.26} height={0.76} depth={0.68} withMat withLamp lampAccent="#E59C68" />
            <Terminal variant="server" position={[0.14, 0.76, -0.1]} rotation={[0, -0.12, 0]} />
            {isHighTier && <PatchPanel position={[-0.28, 0.76, -0.12]} rotation={[0, 0.18, 0]} />}
          </group>
        </group>
      );

    case 'coding':
      return (
        <group>
          <Whiteboard variant="design" position={[-s * 0.88, 1.85, -2.92]} />
          {isHighTier && <Stickies position={[s * 0.08, 1.72, -2.91]} />}
          <group position={[-s * 0.36, 0, -1.24]} rotation={[0, deskYaw, 0]}>
            <Desk variant="studio" width={1.68} height={0.74} depth={0.76} withLamp lampAccent="#E59C68" />
            <DualMonitors position={[0, 0.74, -0.16]} />
            <KeyboardGlb position={[-0.04, 0.74, 0.13]} />
            <MugGlb position={[0.32, 0.74, 0.16]} useGlb={isHighTier} />
            <Books variant="java" position={[0.56, 0.74, -0.06]} />
            <Plant position={[-0.6, 0.74, -0.12]} />
            {isHighTier && <Headphones position={[-0.52, 0.74, 0.16]} rotation={[0, 0.3, 0]} />}
          </group>
        </group>
      );

    case 'cloud':
      return (
        <group>
          <CostBoard position={[-s * 0.96, 1.92, -2.92]} />
          {isHighTier && <CertFrame position={[s * 0.05, 1.78, -2.9]} />}
          {/* Reflective under-glow pad under floating rack towers */}
          <mesh position={[-s * 0.48, 0.02, -1.52]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.65, 1.15]} />
            <meshBasicMaterial color="#1F5957" transparent opacity={0.62} />
          </mesh>
          <group position={[-s * 0.48, 0.15, -1.52]} rotation={[0, deskYaw, 0]}>
            <FloatingRack reducedMotion={reducedMotion} />
            <BusLine />
            <Plates position={[0, -0.15, 0.45]} />
          </group>
          {isHighTier && (
            <group position={[-s * 1.44, 0, -0.98]} rotation={[0, s * 0.28, 0]}>
              <Desk variant="console" width={0.86} height={0.74} depth={0.5} />
              <Terminal variant="server" position={[0, 0.74, -0.05]} scale={0.75} />
            </group>
          )}
        </group>
      );

    case 'agents':
      return (
        <group>
          <LogWall position={[-s * 0.88, 1.88, -2.92]} />
          {isHighTier && <EvalBoard position={[s * 0.18, 1.78, -2.9]} />}
          <Rack variant="mcp" height={1.26} position={[-s * 1.38, 0, -1.52]} rotation={[0, s * 0.26, 0]} reducedMotion={reducedMotion} />
          <group position={[-s * 0.26, 0, -1.22]} rotation={[0, deskYaw, 0]}>
            <Desk variant="studio" width={1.54} height={0.74} depth={0.74} />
            <Terminal variant="agent" position={[-0.14, 0.74, -0.14]} scale={1.06} />
            <MemoryGraph position={[0.42, 0.74, -0.04]} />
            <MugGlb position={[0.18, 0.74, 0.18]} useGlb={false} />
            {/* One instance only: Om seated typing at the agents desk */}
            <AgentsCharacterSprite position={[0.02, 0, 0.44]} rotation={[0, -s * 0.35, 0]} />
          </group>
          {isHighTier && <CableBin position={[s * 0.32, 0, -1.48]} />}
        </group>
      );

    case 'farming':
    default:
      return (
        <group>
          <GreenhouseFrame position={[-s * 0.42, 0, -1.48]} rotation={[0, deskYaw, 0]} />
          <group position={[-s * 0.42, 0, -1.32]} rotation={[0, deskYaw, 0]}>
            <Planter />
            <SoilProbe position={[-0.22, 0.56, 0.08]} />
            <SoilProbe position={[0.24, 0.56, -0.04]} />
            <SensorBox position={[0.48, 0.64, 0.24]} rotation={[0, -0.25, 0]} />
            <SeedlingTray position={[-0.25, 0.64, 0.08]} />
            {isHighTier && <SeedlingTray position={[0.24, 0.64, 0.08]} />}
          </group>
          <Drone position={[-s * 1.36, 0.01, -0.92]} rotation={[0, s * 0.38, 0]} />
          <WeatherMast position={[-s * 1.46, 0, -2.08]} />
        </group>
      );
  }
}
