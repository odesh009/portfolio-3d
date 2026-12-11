'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { JourneyRoom, ROOM_ACCENT_HEX } from '@/lib/journeyContent';
import { ColoredGeometryPart, mergeColoredParts } from '@/three/Studio/geometryHelpers';
import { createCanvasTexture, PROP_TOKENS } from '@/three/props/shared';
import {
  BAY_DEPTH,
  BAY_HEIGHT,
  BAY_WIDTH,
  BaySpec,
  CORRIDOR_HALF_WIDTH,
  computeBayLightMultiplier,
} from './corridorLayout';
import { RoomDiorama } from './RoomDioramas';

export interface BayDebugRefs {
  spec: BaySpec;
  roomId: string;
  bayGroup: THREE.Group | null;
  subjectGroup: THREE.Group | null;
  numberPlate: THREE.Mesh | null;
  titlePlate: THREE.Mesh | null;
}

export interface RoomBayProps {
  spec: BaySpec;
  room: JourneyRoom;
  isHighTier: boolean;
  reducedMotion: boolean;
  currentCamZRef: React.MutableRefObject<number>;
  registerSubjectGroup: (index: number, group: THREE.Group | null) => void;
  registerBayDebug?: (index: number, refs: BayDebugRefs | null) => void;
}

function createNumberPlateTexture(indexText: string, accentHex: string): THREE.CanvasTexture {
  return createCanvasTexture(256, 160, (ctx, w, h) => {
    // Brushed dark brass plate with room accent numeral
    ctx.fillStyle = '#1D1914';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#B89558';
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, w - 12, h - 12);

    ctx.fillStyle = '#B89558';
    ctx.fillRect(20, 22, 42, 4);

    ctx.fillStyle = accentHex;
    ctx.font = '700 78px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(indexText, w * 0.5, h * 0.56);
    ctx.textAlign = 'left';
  });
}

function createTitlePlateTexture(titleText: string, accentHex: string): THREE.CanvasTexture {
  return createCanvasTexture(512, 128, (ctx, w, h) => {
    ctx.fillStyle = '#101216';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 5;
    ctx.strokeRect(4, 4, w - 8, h - 8);

    ctx.fillStyle = accentHex;
    ctx.fillRect(16, 20, 7, h - 40);

    ctx.fillStyle = '#ECEDEF';
    ctx.font = '600 38px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textBaseline = 'middle';
    ctx.fillText(titleText.toUpperCase(), 34, h * 0.52);
  });
}

export function RoomBay({
  spec,
  room,
  isHighTier,
  reducedMotion,
  currentCamZRef,
  registerSubjectGroup,
  registerBayDebug,
}: RoomBayProps) {
  const lightRef = useRef<THREE.PointLight>(null);
  const bayGroupRef = useRef<THREE.Group>(null);
  const subjectRef = useRef<THREE.Group>(null);
  const numberPlateRef = useRef<THREE.Mesh>(null);
  const titlePlateRef = useRef<THREE.Mesh>(null);
  const accentHex = ROOM_ACCENT_HEX[room.accent] ?? '#C97A46';

  useEffect(() => {
    registerSubjectGroup(spec.index, subjectRef.current);
    registerBayDebug?.(spec.index, {
      spec,
      roomId: room.id,
      bayGroup: bayGroupRef.current,
      subjectGroup: subjectRef.current,
      numberPlate: numberPlateRef.current,
      titlePlate: titlePlateRef.current,
    });
    return () => {
      registerSubjectGroup(spec.index, null);
      registerBayDebug?.(spec.index, null);
    };
  }, [registerSubjectGroup, registerBayDebug, spec, room.id]);

  // Bay recess architecture: floor, back wall, side walls, threshold strip, ceiling beam (1 draw call)
  const bayShellGeo = useMemo(() => {
    const hw = BAY_WIDTH * 0.5;
    const thick = 0.14;
    const floorColor =
      room.accent === 'green' ? '#131816' : room.accent === 'copper' ? '#141316' : '#12151B';
    const wallColor =
      room.accent === 'green' ? '#151B18' : room.accent === 'copper' ? '#181619' : '#15181E';

    const parts: ColoredGeometryPart[] = [
      // Bay floor
      {
        geometry: new THREE.BoxGeometry(BAY_WIDTH, 0.08, BAY_DEPTH),
        color: floorColor,
        position: [0, -0.04, -BAY_DEPTH * 0.5],
      },
      // Back wall
      {
        geometry: new THREE.BoxGeometry(BAY_WIDTH + thick * 2, BAY_HEIGHT, thick),
        color: wallColor,
        position: [0, BAY_HEIGHT * 0.5, -BAY_DEPTH - thick * 0.5],
      },
      // Left & right side walls
      {
        geometry: new THREE.BoxGeometry(thick, BAY_HEIGHT, BAY_DEPTH),
        color: PROP_TOKENS.surface,
        position: [-hw - thick * 0.5, BAY_HEIGHT * 0.5, -BAY_DEPTH * 0.5],
      },
      {
        geometry: new THREE.BoxGeometry(thick, BAY_HEIGHT, BAY_DEPTH),
        color: PROP_TOKENS.surface,
        position: [hw + thick * 0.5, BAY_HEIGHT * 0.5, -BAY_DEPTH * 0.5],
      },
      // Top frame lintel + subtle baseboard
      {
        geometry: new THREE.BoxGeometry(BAY_WIDTH, 0.12, 0.18),
        color: PROP_TOKENS.chassis,
        position: [0, BAY_HEIGHT - 0.06, -0.09],
      },
      {
        geometry: new THREE.BoxGeometry(BAY_WIDTH - 0.1, 0.016, 0.04),
        color: accentHex,
        position: [0, 0.008, -0.02],
      },
    ];
    return mergeColoredParts(parts);
  }, [room.accent, accentHex]);

  const numberPlateTex = useMemo(
    () => createNumberPlateTexture(room.index, accentHex),
    [room.index, accentHex]
  );
  const titlePlateTex = useMemo(
    () => createTitlePlateTexture(room.title, accentHex),
    [room.title, accentHex]
  );

  useEffect(() => {
    return () => {
      bayShellGeo.dispose();
      numberPlateTex.dispose();
      titlePlateTex.dispose();
    };
  }, [bayShellGeo, numberPlateTex, titlePlateTex]);

  // Smoothly ramp bay accent light intensity 0 -> full over 0.25 of room's span
  useFrame(() => {
    const light = lightRef.current;
    if (!light) return;
    const mult = computeBayLightMultiplier(spec.camZ, currentCamZRef.current);
    light.intensity = spec.lightIntensity * mult;
  });

  // Rotate local -Z outward into the bay recess: Right wall (side=-1) -> +PI/2; Left wall (side=+1) -> -PI/2
  const bayRotY = spec.side === -1 ? Math.PI / 2 : -Math.PI / 2;
  // Incoming camera arrives from local X = -spec.side * ...
  const plateX = -spec.side * (BAY_WIDTH * 0.5 + 0.14);

  return (
    <group
      ref={bayGroupRef}
      position={[spec.side * CORRIDOR_HALF_WIDTH, 0, spec.bayZ]}
      rotation={[0, bayRotY, 0]}
    >
      {/* Bay recess shell */}
      <mesh geometry={bayShellGeo}>
        <meshStandardMaterial vertexColors roughness={0.78} metalness={0.1} />
      </mesh>

      {/* Brass number plate (01..07) and cut-in title plate scaled to 55% inside safe margin */}
      <mesh ref={numberPlateRef} position={[plateX, 1.54, 0.02]}>
        <planeGeometry args={[0.12, 0.08]} />
        <meshStandardMaterial
          map={numberPlateTex}
          emissiveMap={numberPlateTex}
          emissive="#FFFFFF"
          emissiveIntensity={0.48}
          roughness={0.35}
          metalness={0.45}
        />
      </mesh>
      <mesh ref={titlePlateRef} position={[plateX, 1.44, 0.02]}>
        <planeGeometry args={[0.22, 0.055]} />
        <meshStandardMaterial
          map={titlePlateTex}
          emissiveMap={titlePlateTex}
          emissive="#FFFFFF"
          emissiveIntensity={0.42}
          roughness={0.4}
          metalness={0.25}
        />
      </mesh>

      {/* Room key light positioned forward-high so both bench tops and front prop faces read */}
      <pointLight
        ref={lightRef}
        position={[0, 2.52, -0.42]}
        color={spec.lightColor}
        intensity={0}
        distance={12.0}
        decay={1.25}
      />

      {/* Dense diorama subject group */}
      <group ref={subjectRef}>
        <RoomDiorama
          roomId={room.id}
          side={spec.side}
          camZ={spec.camZ}
          currentCamZRef={currentCamZRef}
          isHighTier={isHighTier}
          reducedMotion={reducedMotion}
        />
      </group>
    </group>
  );
}
