'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  BusLine,
  CostBoardScreen,
  CrtScreen,
  DualMonitorScreens,
  EvalBoardScreen,
  FloatingRack,
  KeyboardGlb,
  LogWallScreen,
  MugGlb,
  OscilloscopeScreen,
  PROP_TOKENS,
  PlatesScreens,
  Rack,
  SeedlingTray,
  Stickies,
  TerminalScreen,
  WhiteboardSurface,
  createCanvasTexture,
  getBooksParts,
  getCableBinParts,
  getCableSpoolParts,
  getCableTrayParts,
  getCassetteParts,
  getCertFrameParts,
  getCoffeeCupParts,
  getCostBoardParts,
  getCrimpToolParts,
  getCrtParts,
  getDeskParts,
  getDroneParts,
  getDualMonitorsParts,
  getEvalBoardParts,
  getFloorCableRunParts,
  getFloorFanParts,
  getGeometryBoxParts,
  getGreenhouseFrameParts,
  getHeadphonesParts,
  getKeyboardProceduralParts,
  getLogWallParts,
  getMemoryGraphParts,
  getMugProceduralParts,
  getOscilloscopeParts,
  getPatchPanelParts,
  getPendantLampParts,
  getPlantParts,
  getPlanterParts,
  getPlatesParts,
  getPrintoutStackParts,
  getProjectBoardParts,
  getRackLedWashBarParts,
  getSchoolBagParts,
  getSecondMugParts,
  getSensorBoxParts,
  getSoilProbeParts,
  getSoilSackParts,
  getSpareDrivesBoxParts,
  getStripLightFixtureParts,
  getTerminalParts,
  getUpsParts,
  getWaterBottleParts,
  getWateringCanParts,
  getWeatherMastParts,
  getWhiteboardParts,
  getTaskChairParts,
  rbox,
  transformParts,
} from '@/three/props';
import { MergedPartsMesh } from '@/three/props/shared';
import { ColoredGeometryPart } from '@/three/Studio/geometryHelpers';
import { computeBayLightMultiplier } from './corridorLayout';

export interface RoomDioramaProps {
  roomId: string;
  side: 1 | -1;
  camZ: number;
  currentCamZRef: React.MutableRefObject<number>;
  isHighTier: boolean;
  reducedMotion: boolean;
}

function PracticalPointLight({
  camZ,
  currentCamZRef,
  position,
  color,
  intensity,
  distance = 4.0,
  decay = 1.4,
}: {
  camZ: number;
  currentCamZRef: React.MutableRefObject<number>;
  position: [number, number, number];
  color: string;
  intensity: number;
  distance?: number;
  decay?: number;
}) {
  const lightRef = useRef<THREE.PointLight>(null);

  useFrame(() => {
    const light = lightRef.current;
    if (!light) return;
    light.intensity = intensity * computeBayLightMultiplier(camZ, currentCamZRef.current);
  });

  return (
    <pointLight
      ref={lightRef}
      position={position}
      color={color}
      intensity={0}
      distance={distance}
      decay={decay}
    />
  );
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

function SchoolWindowPane() {
  const windowTex = useMemo(
    () =>
      createCanvasTexture(256, 256, (ctx, w, h) => {
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, '#9EC0E6');
        grad.addColorStop(0.65, '#6C8BB2');
        grad.addColorStop(1, '#3B4D66');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);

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
    <mesh position={[-2.04, 1.72, -1.55]} rotation={[0, Math.PI / 2, 0]}>
      <planeGeometry args={[1.45, 1.28]} />
      <meshBasicMaterial map={windowTex} toneMapped={false} />
    </mesh>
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

  useEffect(
    () => () => {
      tex.dispose();
      shadowTex.dispose();
    },
    [tex, shadowTex]
  );

  return (
    <group position={position} rotation={rotation}>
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

function EvalResultsWhiteboard({
  position,
  rotation,
}: {
  position: [number, number, number];
  rotation?: [number, number, number];
}) {
  const tex = useMemo(
    () =>
      createCanvasTexture(384, 288, (ctx, w, h) => {
        ctx.fillStyle = '#EAE6DD';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#1E232B';
        ctx.font = '700 18px ui-monospace, monospace';
        ctx.fillText('EVAL RESULTS // RUN #48', 22, 38);

        const bars = [
          { label: 'TOOL_GUARD', pct: 0.98, color: '#267E53' },
          { label: 'MEMORY_HIT', pct: 0.94, color: '#267E53' },
          { label: 'FALLBACK', pct: 0.91, color: '#C97A46' },
        ];
        ctx.font = '600 14px ui-monospace, monospace';
        bars.forEach((b, i) => {
          const y = 84 + i * 62;
          ctx.fillStyle = '#242A34';
          ctx.fillText(b.label, 22, y);
          ctx.fillStyle = '#D0CBC0';
          ctx.fillRect(22, y + 10, w - 44, 18);
          ctx.fillStyle = b.color;
          ctx.fillRect(22, y + 10, Math.round((w - 44) * b.pct), 18);
          ctx.fillStyle = '#1E232B';
          ctx.fillText(`${Math.round(b.pct * 100)}%`, w - 66, y);
        });
      }),
    []
  );

  useEffect(() => () => tex.dispose(), [tex]);

  return (
    <mesh position={position} rotation={rotation}>
      <planeGeometry args={[0.78, 0.56]} />
      <meshStandardMaterial map={tex} roughness={0.38} metalness={0.05} />
    </mesh>
  );
}

function SchoolDiorama({
  s,
  deskYaw,
  camZ,
  currentCamZRef,
}: {
  s: 1 | -1;
  deskYaw: number;
  camZ: number;
  currentCamZRef: React.MutableRefObject<number>;
}) {
  const deskPos = useMemo<[number, number, number]>(() => [-s * 0.36, 0, -1.26], [s]);
  const deskRot = useMemo<[number, number, number]>(() => [0, deskYaw, 0], [deskYaw]);

  const staticParts = useMemo<ColoredGeometryPart[]>(() => {
    const deskBundle = [
      ...getDeskParts({
        variant: 'school',
        width: 1.45,
        height: 0.74,
        depth: 0.72,
        withLamp: true,
        lampAccent: '#B8CEF0',
        withNotebook: true,
      }),
      ...transformParts(getCrtParts(), [-0.18, 0.74, -0.12], [0, 0.12, 0]),
      ...transformParts(getBooksParts('textbooks'), [0.48, 0.74, -0.14]),
      ...transformParts(getCassetteParts(), [-0.08, 0.74, 0.18], [0, -0.18, 0]),
      ...transformParts(getGeometryBoxParts(), [-0.44, 0.74, 0.18], [0, 0.2, 0]),
      ...transformParts(getWaterBottleParts(), [0.56, 0.74, 0.21]),
    ];

    return [
      ...transformParts(deskBundle, deskPos, deskRot),
      // Extra life prop: school bag resting on floor beside desk
      ...transformParts(getSchoolBagParts(), [-s * 1.32, 0, -1.04], [0, s * 0.36, 0]),
      // Wooden cabinet on back-left floor + window sill
      {
        geometry: rbox(0.42, 0.92, 0.34, 0.01),
        color: PROP_TOKENS.woodDark,
        position: [-s * 1.56, 0.46, -1.96],
      },
      {
        geometry: rbox(0.12, 0.04, 1.52, 0.004),
        color: '#2A303B',
        position: [-1.99, 1.06, -1.55],
      },
    ];
  }, [s, deskPos, deskRot]);

  return (
    <group>
      <MergedPartsMesh parts={staticParts} roughness={0.58} metalness={0.18} />
      <SchoolWindowPane />
      <SchoolWallChart position={[-s * 0.88, 1.84, -2.92]} />
      <group position={deskPos} rotation={deskRot}>
        <CrtScreen position={[-0.18, 0.74, -0.12]} rotation={[0, 0.12, 0]} accent="#95A7C4" />
        {/* Desk lamp glowing bulb */}
        <mesh position={[-0.43, 1.05, -0.08]}>
          <sphereGeometry args={[0.028, 10, 10]} />
          <meshBasicMaterial color="#FFE2B8" toneMapped={false} />
        </mesh>
        <PracticalPointLight
          camZ={camZ}
          currentCamZRef={currentCamZRef}
          position={[-0.40, 1.06, -0.05]}
          color="#FFE2B8"
          intensity={5.2}
          distance={3.4}
        />
      </group>
    </group>
  );
}

function CollegeDiorama({
  s,
  deskYaw,
  camZ,
  currentCamZRef,
}: {
  s: 1 | -1;
  deskYaw: number;
  camZ: number;
  currentCamZRef: React.MutableRefObject<number>;
}) {
  const deskPos = useMemo<[number, number, number]>(() => [-s * 0.30, 0, -1.28], [s]);
  const deskRot = useMemo<[number, number, number]>(() => [0, deskYaw, 0], [deskYaw]);
  const wbPos = useMemo<[number, number, number]>(() => [-s * 0.80, 1.86, -2.92], [s]);

  const staticParts = useMemo<ColoredGeometryPart[]>(() => {
    const deskBundle = [
      ...getDeskParts({ variant: 'lab', width: 1.75, height: 0.78, depth: 0.76 }),
      ...transformParts(getOscilloscopeParts(), [-0.54, 0.78, -0.08], [0, 0.14, 0]),
      ...transformParts(getPatchPanelParts(), [0.06, 0.78, -0.14]),
      ...transformParts(getPrintoutStackParts(), [0.62, 0.78, -0.10], [0, -0.12, 0]),
      ...transformParts(getCrimpToolParts(), [-0.24, 0.78, 0.22], [0, 0.4, 0]),
      ...transformParts(getProjectBoardParts(), [0.12, 0.78, 0.20]),
      ...transformParts(getCoffeeCupParts(), [0.48, 0.78, 0.22]),
    ];

    return [
      ...transformParts(deskBundle, deskPos, deskRot),
      ...transformParts(getCableBinParts(), [-s * 1.52, 0, -1.08], [0, -s * 0.22, 0]),
      ...transformParts(getCableSpoolParts(), [s * 0.90, 0, -1.02]),
      ...transformParts(getWhiteboardParts(1.35, 0.85), wbPos),
      ...transformParts(getStripLightFixtureParts(1.65, 0.78), [-s * 0.30, 2.62, -1.28]),
    ];
  }, [s, deskPos, deskRot, wbPos]);

  return (
    <group>
      <MergedPartsMesh parts={staticParts} roughness={0.52} metalness={0.22} />
      {/* Practical overhead fluorescent strip light over the lab bench */}
      <mesh position={[-s * 0.30, 2.60, -1.28]}>
        <boxGeometry args={[1.58, 0.024, 0.09]} />
        <meshBasicMaterial color="#D4F2E0" toneMapped={false} />
      </mesh>
      <PracticalPointLight
        camZ={camZ}
        currentCamZRef={currentCamZRef}
        position={[-s * 0.30, 2.50, -1.24]}
        color="#CBEAD8"
        intensity={6.8}
        distance={4.4}
      />
      <WhiteboardSurface variant="subnet" position={wbPos} />
      <group position={deskPos} rotation={deskRot}>
        <OscilloscopeScreen position={[-0.54, 0.78, -0.08]} rotation={[0, 0.14, 0]} />
      </group>
    </group>
  );
}

function HardwareDiorama({
  s,
  deskYaw,
  camZ,
  currentCamZRef,
  reducedMotion,
}: {
  s: 1 | -1;
  deskYaw: number;
  camZ: number;
  currentCamZRef: React.MutableRefObject<number>;
  reducedMotion: boolean;
}) {
  const deskPos = useMemo<[number, number, number]>(() => [-s * 0.04, 0, -1.22], [s]);
  const deskRot = useMemo<[number, number, number]>(() => [0, deskYaw, 0], [deskYaw]);

  const staticParts = useMemo<ColoredGeometryPart[]>(() => {
    const deskBundle = [
      ...getDeskParts({
        variant: 'workbench',
        width: 1.44,
        height: 0.76,
        depth: 0.68,
        withMat: true,
        withLamp: true,
        lampAccent: '#E59C68',
      }),
      ...transformParts(getPatchPanelParts(), [-0.18, 0.76, -0.14], [0, 0.14, 0], [0.84, 0.84, 0.84]),
      ...transformParts(getTerminalParts('server'), [0.32, 0.76, -0.12], [0, -0.12, 0]),
      ...transformParts(getSpareDrivesBoxParts(), [0.48, 0.76, 0.18], [0, -0.22, 0]),
    ];

    return [
      ...transformParts(deskBundle, deskPos, deskRot),
      ...transformParts(getUpsParts(), [s * 0.96, 0, -1.16], [0, -s * 0.22, 0]),
      ...transformParts(getCableTrayParts(2.5), [-s * 0.25, 2.24, -1.72]),
      ...transformParts(getFloorFanParts(), [-s * 1.28, 0, -0.86], [0, s * 0.35, 0]),
      ...transformParts(getRackLedWashBarParts(0.64), [-s * 1.22, 1.82, -1.48], [0, s * 0.32, 0]),
      // Patch cable bundle rising from rack to overhead cable tray
      {
        geometry: new THREE.CylinderGeometry(0.022, 0.022, 0.56, 8),
        color: PROP_TOKENS.copper,
        position: [-s * 1.26, 2.02, -1.72],
      },
      {
        geometry: new THREE.CylinderGeometry(0.022, 0.022, 0.56, 8),
        color: PROP_TOKENS.blue,
        position: [-s * 1.18, 2.02, -1.72],
      },
    ];
  }, [s, deskPos, deskRot]);

  return (
    <group>
      <MergedPartsMesh parts={staticParts} roughness={0.5} metalness={0.28} />
      <Rack
        variant="server"
        height={1.82}
        position={[-s * 1.32, 0, -1.78]}
        rotation={[0, s * 0.32, 0]}
        reducedMotion={reducedMotion}
      />
      {/* Practical rack LED wash bar + light */}
      <mesh position={[-s * 1.21, 1.80, -1.46]} rotation={[0, s * 0.32, 0]}>
        <boxGeometry args={[0.58, 0.016, 0.032]} />
        <meshBasicMaterial color="#82B0FF" toneMapped={false} />
      </mesh>
      <PracticalPointLight
        camZ={camZ}
        currentCamZRef={currentCamZRef}
        position={[-s * 1.08, 1.62, -1.16]}
        color="#82B0FF"
        intensity={9.0}
        distance={4.2}
      />
      <group position={deskPos} rotation={deskRot}>
        <TerminalScreen variant="server" position={[0.32, 0.76, -0.12]} rotation={[0, -0.12, 0]} />
      </group>
    </group>
  );
}

function CodingDiorama({
  s,
  deskYaw,
  camZ,
  currentCamZRef,
  isHighTier,
}: {
  s: 1 | -1;
  deskYaw: number;
  camZ: number;
  currentCamZRef: React.MutableRefObject<number>;
  isHighTier: boolean;
}) {
  const deskPos = useMemo<[number, number, number]>(() => [-s * 0.30, 0, -1.24], [s]);
  const deskRot = useMemo<[number, number, number]>(() => [0, deskYaw, 0], [deskYaw]);
  const wbPos = useMemo<[number, number, number]>(() => [-s * 0.88, 1.85, -2.92], [s]);

  const staticParts = useMemo<ColoredGeometryPart[]>(() => {
    const deskBundle = [
      ...getDeskParts({
        variant: 'studio',
        width: 1.84,
        height: 0.74,
        depth: 0.76,
        withLamp: true,
        lampAccent: '#E59C68',
      }),
      ...transformParts(getDualMonitorsParts(), [0, 0.74, -0.16]),
      ...transformParts(getBooksParts('java'), [0.70, 0.74, -0.08]),
      ...transformParts(getPlantParts(), [-0.70, 0.74, -0.10]),
      ...transformParts(getHeadphonesParts(), [-0.64, 0.74, 0.18], [0, 0.3, 0]),
      ...transformParts(getSecondMugParts(), [0.56, 0.74, 0.21]),
    ];

    if (!isHighTier) {
      deskBundle.push(
        ...transformParts(getKeyboardProceduralParts(), [-0.04, 0.74, 0.14]),
        ...transformParts(getMugProceduralParts(), [0.28, 0.74, 0.18])
      );
    }

    return [
      ...transformParts(deskBundle, deskPos, deskRot),
      ...transformParts(getWhiteboardParts(1.35, 0.85), wbPos),
      ...transformParts(
        getTaskChairParts(PROP_TOKENS.copper),
        [-s * 0.20, 0, -0.68],
        [0, Math.PI + deskYaw - s * 0.24, 0]
      ),
      // Slim desktop workstation tower beside desk
      {
        geometry: rbox(0.22, 0.44, 0.44, 0.012),
        color: PROP_TOKENS.chassis,
        position: [-s * 1.48, 0.22, -1.36],
      },
      {
        geometry: rbox(0.014, 0.28, 0.012, 0.002),
        color: PROP_TOKENS.copper,
        position: [-s * 1.48 + s * 0.07, 0.24, -1.135],
      },
    ];
  }, [s, deskYaw, isHighTier, deskPos, deskRot, wbPos]);

  return (
    <group>
      <MergedPartsMesh parts={staticParts} roughness={0.5} metalness={0.22} />
      <WhiteboardSurface variant="design" position={wbPos} />
      <Stickies position={[s * 0.14, 1.72, -2.91]} />
      <group position={deskPos} rotation={deskRot}>
        <DualMonitorScreens position={[0, 0.74, -0.16]} />
        {isHighTier && (
          <>
            <KeyboardGlb position={[-0.04, 0.74, 0.14]} />
            <MugGlb position={[0.28, 0.74, 0.18]} useGlb />
          </>
        )}
        {/* Desk lamp glowing bulb + screen glow practical */}
        <mesh position={[-0.58, 1.05, -0.09]}>
          <sphereGeometry args={[0.028, 10, 10]} />
          <meshBasicMaterial color="#FFE0BA" toneMapped={false} />
        </mesh>
        <PracticalPointLight
          camZ={camZ}
          currentCamZRef={currentCamZRef}
          position={[0.0, 1.04, 0.20]}
          color="#B4D0F4"
          intensity={5.8}
          distance={3.4}
        />
      </group>
    </group>
  );
}

function CloudDiorama({
  s,
  deskYaw,
  camZ,
  currentCamZRef,
  reducedMotion,
}: {
  s: 1 | -1;
  deskYaw: number;
  camZ: number;
  currentCamZRef: React.MutableRefObject<number>;
  reducedMotion: boolean;
}) {
  const clusterPos = useMemo<[number, number, number]>(() => [-s * 0.34, 0.15, -1.52], [s]);
  const clusterRot = useMemo<[number, number, number]>(() => [0, deskYaw, 0], [deskYaw]);
  const consolePos = useMemo<[number, number, number]>(() => [-s * 1.54, 0, -1.12], [s]);
  const consoleRot = useMemo<[number, number, number]>(() => [0, s * 0.32, 0], [s]);

  const staticParts = useMemo<ColoredGeometryPart[]>(() => {
    const consoleBundle = [
      ...getDeskParts({ variant: 'console', width: 0.80, height: 0.74, depth: 0.50 }),
      ...transformParts(getTerminalParts('server'), [0, 0.74, -0.05], [0, 0, 0], [0.76, 0.76, 0.76]),
    ];

    return [
      ...transformParts(consoleBundle, consolePos, consoleRot),
      ...transformParts(getTaskChairParts(PROP_TOKENS.teal), [-s * 1.48, 0, -0.66], [0, Math.PI + s * 0.45, 0]),
      ...transformParts(getFloorCableRunParts(0.95), [-s * 0.98, 0, -1.30], [0, -s * 0.24, 0]),
      ...transformParts(getCostBoardParts(), [-s * 0.96, 1.92, -2.92]),
      ...transformParts(getCertFrameParts(), [-s * 2.02, 1.78, -1.88], [0, s * (Math.PI / 2), 0]),
      ...transformParts(transformParts(getPlatesParts(), [0, -0.15, 0.48]), clusterPos, clusterRot),
      ...transformParts(getPendantLampParts(1.02), [-s * 0.34, 2.38, -1.48]),
    ];
  }, [s, clusterPos, clusterRot, consolePos, consoleRot]);

  return (
    <group>
      <MergedPartsMesh parts={staticParts} roughness={0.46} metalness={0.3} />
      <CostBoardScreen position={[-s * 0.96, 1.92, -2.92]} />
      {/* Reflective under-glow pad under floating rack towers */}
      <mesh position={[-s * 0.34, 0.02, -1.52]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.65, 1.15]} />
        <meshBasicMaterial color="#1F5957" transparent opacity={0.62} />
      </mesh>
      <group position={clusterPos} rotation={clusterRot}>
        <FloatingRack reducedMotion={reducedMotion} />
        <BusLine />
        <PlatesScreens position={[0, -0.15, 0.48]} />
      </group>
      <group position={consolePos} rotation={consoleRot}>
        <TerminalScreen variant="server" position={[0, 0.74, -0.05]} scale={0.76} />
      </group>
      {/* Hanging pendant glowing diffuser + copper highlight light */}
      <mesh position={[-s * 0.34, 2.35, -1.48]}>
        <sphereGeometry args={[0.055, 12, 12]} />
        <meshBasicMaterial color="#FFE0BC" toneMapped={false} />
      </mesh>
      <PracticalPointLight
        camZ={camZ}
        currentCamZRef={currentCamZRef}
        position={[-s * 0.34, 2.24, -1.48]}
        color="#E59C68"
        intensity={9.0}
        distance={5.4}
      />
    </group>
  );
}

function AgentsDiorama({
  s,
  deskYaw,
  camZ,
  currentCamZRef,
  reducedMotion,
}: {
  s: 1 | -1;
  deskYaw: number;
  camZ: number;
  currentCamZRef: React.MutableRefObject<number>;
  reducedMotion: boolean;
}) {
  const deskPos = useMemo<[number, number, number]>(() => [-s * 0.24, 0, -1.24], [s]);
  const deskRot = useMemo<[number, number, number]>(() => [0, deskYaw, 0], [deskYaw]);
  const evalEasePos = useMemo<[number, number, number]>(() => [s * 0.96, 0, -1.86], [s]);
  const evalEaseRot = useMemo<[number, number, number]>(() => [0, -s * 0.48, 0], [s]);

  const staticParts = useMemo<ColoredGeometryPart[]>(() => {
    const deskBundle = [
      ...getDeskParts({ variant: 'studio', width: 1.54, height: 0.74, depth: 0.74 }),
      ...transformParts(getTerminalParts('agent'), [-0.14, 0.74, -0.14], [0, 0, 0], [1.06, 1.06, 1.06]),
      ...transformParts(getMemoryGraphParts(), [0.42, 0.74, -0.02]),
      ...transformParts(getMugProceduralParts(), [0.20, 0.74, 0.20]),
      ...transformParts(getTaskChairParts(PROP_TOKENS.copper), [0.0, 0, 0.48], [0, Math.PI - s * 0.32, 0]),
    ];

    const easelFrame: ColoredGeometryPart[] = [
      { geometry: rbox(0.84, 0.62, 0.03, 0.006), color: PROP_TOKENS.chassisLight, position: [0, 1.18, -0.016] },
      { geometry: rbox(0.04, 1.38, 0.04, 0.004), color: PROP_TOKENS.chassis, position: [-0.34, 0.69, -0.04], rotation: [-0.08, 0, 0.06] },
      { geometry: rbox(0.04, 1.38, 0.04, 0.004), color: PROP_TOKENS.chassis, position: [0.34, 0.69, -0.04], rotation: [-0.08, 0, -0.06] },
    ];

    return [
      ...transformParts(deskBundle, deskPos, deskRot),
      ...transformParts(getLogWallParts(), [-s * 0.92, 1.88, -2.92]),
      ...transformParts(getEvalBoardParts(), [s * 0.18, 1.82, -2.90]),
      ...transformParts(getCableBinParts(), [s * 0.76, 0, -1.14]),
      ...transformParts(getFloorCableRunParts(0.95), [-s * 0.92, 0, -1.42], [0, -s * 0.18, 0]),
      ...transformParts(easelFrame, evalEasePos, evalEaseRot),
    ];
  }, [s, deskPos, deskRot, evalEasePos, evalEaseRot]);

  return (
    <group>
      <MergedPartsMesh parts={staticParts} roughness={0.48} metalness={0.25} />
      <LogWallScreen position={[-s * 0.92, 1.88, -2.92]} />
      <EvalBoardScreen position={[s * 0.18, 1.82, -2.90]} />
      <group position={evalEasePos} rotation={evalEaseRot}>
        <EvalResultsWhiteboard position={[0, 1.18, 0.004]} />
      </group>
      <Rack
        variant="mcp"
        height={1.26}
        position={[-s * 1.42, 0, -1.56]}
        rotation={[0, s * 0.30, 0]}
        reducedMotion={reducedMotion}
      />
      <group position={deskPos} rotation={deskRot}>
        <TerminalScreen variant="agent" position={[-0.14, 0.74, -0.14]} scale={1.06} />
        <AgentsCharacterSprite position={[0.0, 0, 0.46]} rotation={[0, -s * 0.35, 0]} />
      </group>
      {/* Practical monitor glow over desk, character & memory graph */}
      <PracticalPointLight
        camZ={camZ}
        currentCamZRef={currentCamZRef}
        position={[-s * 0.24, 1.06, -0.94]}
        color="#7BE8AB"
        intensity={5.8}
        distance={3.4}
      />
    </group>
  );
}

function FarmingDiorama({
  s,
  deskYaw,
  camZ,
  currentCamZRef,
}: {
  s: 1 | -1;
  deskYaw: number;
  camZ: number;
  currentCamZRef: React.MutableRefObject<number>;
}) {
  const planterPos = useMemo<[number, number, number]>(() => [-s * 0.42, 0, -1.32], [s]);
  const ghPos = useMemo<[number, number, number]>(() => [-s * 0.42, 0, -1.40], [s]);
  const rot = useMemo<[number, number, number]>(() => [0, deskYaw, 0], [deskYaw]);

  const staticParts = useMemo<ColoredGeometryPart[]>(() => {
    const planterBundle = [
      ...getPlanterParts(),
      ...transformParts(getSoilProbeParts(), [-0.22, 0.56, 0.08]),
      ...transformParts(getSoilProbeParts(), [0.24, 0.56, -0.04]),
      ...transformParts(getSensorBoxParts(), [0.52, 0.64, 0.24], [0, -0.25, 0]),
    ];

    return [
      ...transformParts(getGreenhouseFrameParts(), ghPos, rot),
      ...transformParts(planterBundle, planterPos, rot),
      // Drone + slim landing pad on floor front-left
      {
        geometry: rbox(0.54, 0.016, 0.54, 0.005),
        color: PROP_TOKENS.chassis,
        position: [-s * 1.38, 0.008, -0.84],
        rotation: [0, s * 0.38, 0],
      },
      ...transformParts(getDroneParts(), [-s * 1.38, 0.018, -0.84], [0, s * 0.38, 0]),
      ...transformParts(getWeatherMastParts(), [-s * 1.48, 0, -2.14]),
      // Extra life props: watering can & sack of soil on floor front-right
      ...transformParts(getWateringCanParts(), [s * 0.56, 0, -0.98], [0, -s * 0.45, 0]),
      ...transformParts(getSoilSackParts(), [s * 0.68, 0, -1.56], [0, -s * 0.30, 0]),
    ];
  }, [s, ghPos, planterPos, rot]);

  return (
    <group>
      <MergedPartsMesh parts={staticParts} roughness={0.58} metalness={0.22} />
      {/* Translucent greenhouse roof & back panels catching warm dawn light */}
      <group position={ghPos} rotation={rot}>
        <mesh position={[0, 1.77, -0.34]} rotation={[0.92, 0, 0]}>
          <planeGeometry args={[1.88, 0.80]} />
          <meshStandardMaterial
            color="#FFE2BA"
            emissive="#F4B886"
            emissiveIntensity={0.22}
            transparent
            opacity={0.16}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
        <mesh position={[0, 0.85, -0.68]}>
          <planeGeometry args={[1.88, 1.36]} />
          <meshStandardMaterial
            color="#FFE2BA"
            emissive="#F4B886"
            emissiveIntensity={0.18}
            transparent
            opacity={0.12}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      </group>
      <group position={planterPos} rotation={rot}>
        <SeedlingTray position={[-0.28, 0.64, 0.06]} />
        <SeedlingTray position={[0.18, 0.64, 0.04]} />
      </group>
      {/* Practical: warm dawn sunlight shining through the greenhouse panels */}
      <PracticalPointLight
        camZ={camZ}
        currentCamZRef={currentCamZRef}
        position={[-s * 1.60, 2.02, -2.28]}
        color="#F7C58E"
        intensity={10.0}
        distance={6.2}
      />
    </group>
  );
}

export function RoomDiorama({
  roomId,
  side,
  camZ,
  currentCamZRef,
  isHighTier,
  reducedMotion,
}: RoomDioramaProps) {
  // Incoming camera is at -side in local X for both bays after +/-90deg rotation.
  const s: 1 | -1 = side === -1 ? 1 : -1;
  const deskYaw = s * 0.24;

  switch (roomId) {
    case 'school':
      return <SchoolDiorama s={s} deskYaw={deskYaw} camZ={camZ} currentCamZRef={currentCamZRef} />;
    case 'college':
      return <CollegeDiorama s={s} deskYaw={deskYaw} camZ={camZ} currentCamZRef={currentCamZRef} />;
    case 'hardware':
      return (
        <HardwareDiorama
          s={s}
          deskYaw={deskYaw}
          camZ={camZ}
          currentCamZRef={currentCamZRef}
          reducedMotion={reducedMotion}
        />
      );
    case 'coding':
      return (
        <CodingDiorama
          s={s}
          deskYaw={deskYaw}
          camZ={camZ}
          currentCamZRef={currentCamZRef}
          isHighTier={isHighTier}
        />
      );
    case 'cloud':
      return (
        <CloudDiorama
          s={s}
          deskYaw={deskYaw}
          camZ={camZ}
          currentCamZRef={currentCamZRef}
          reducedMotion={reducedMotion}
        />
      );
    case 'agents':
      return (
        <AgentsDiorama
          s={s}
          deskYaw={deskYaw}
          camZ={camZ}
          currentCamZRef={currentCamZRef}
          reducedMotion={reducedMotion}
        />
      );
    case 'farming':
    default:
      return <FarmingDiorama s={s} deskYaw={deskYaw} camZ={camZ} currentCamZRef={currentCamZRef} />;
  }
}
