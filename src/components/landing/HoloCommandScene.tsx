'use client';

import React, { Component, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import {
  Environment,
  Grid,
  Lightformer,
  useAnimations,
  useGLTF,
} from '@react-three/drei';
import * as THREE from 'three';
import { getHoloDomains, type HoloDomainId } from './holoCommandData';

const AVATAR_URL = '/models/character/om-avatar-home.glb';
const LAND_CLIP = 'Land_Three_Point_RT';
const CLICK_CLIPS = ['Punch_Cross_RT', 'Bow_RT', 'Backflip_RT'] as const;
const STANDING_IDLE_CLIPS = ['Idle_FoldArms_RT', 'Idle_A_RT'] as const;
const IDLE_FALLBACK_CLIPS = ['Idle_A_RT', 'Idle_FoldArms_RT'] as const;

export interface HoloCommandSceneProps {
  essayCount: number;
  activeDomain: HoloDomainId;
  activeSectorIndex: number;
  pulseToken: number;
  interactToken: number;
  onAvatarClick?: () => void;
  onSelectDomain?: (domain: HoloDomainId) => void;
}

interface SpinControlState {
  isSpinning: boolean;
  targetYaw: number;
}

function normalizeAngle(rad: number): number {
  let a = (rad + Math.PI) % (Math.PI * 2);
  if (a < 0) a += Math.PI * 2;
  return a - Math.PI;
}

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

class SceneErrorBoundary extends Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full items-center justify-center bg-[#030712]">
          <div className="h-36 w-px bg-gradient-to-b from-cyan-400 via-sky-300 to-transparent opacity-60" />
        </div>
      );
    }
    return this.props.children;
  }
}

/* ========================================================================= */
/* 1. DEEP SPACE STARFIELD & DRIFTING HOLOGRAM TELEMETRY MOTES               */
/* ========================================================================= */
function HoloStarfield({ accentHex }: { accentHex: string }) {
  const pointsRef = useRef<THREE.Points>(null);

  const { positions, colors } = useMemo(() => {
    const rand = seededRandom(202604);
    const count = 820;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const cyan = new THREE.Color('#22D3EE');
    const ice = new THREE.Color('#BAE6FD');
    const blue = new THREE.Color('#60A5FA');
    const tmp = new THREE.Color();

    for (let i = 0; i < count; i++) {
      const radius = 4.2 + rand() * 14.5;
      const theta = rand() * Math.PI * 2;
      const y = -0.6 + rand() * 8.5;
      pos[i * 3] = Math.cos(theta) * radius;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = Math.sin(theta) * radius - 2.2;

      const pick = rand();
      if (pick < 0.45) tmp.copy(ice);
      else if (pick < 0.8) tmp.copy(cyan);
      else tmp.copy(blue);
      const brightness = 0.45 + rand() * 0.55;
      col[i * 3] = tmp.r * brightness;
      col[i * 3 + 1] = tmp.g * brightness;
      col[i * 3 + 2] = tmp.b * brightness;
    }
    return { positions: pos, colors: col };
  }, []);

  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return g;
  }, [positions, colors]);

  useEffect(() => {
    return () => geometry.dispose();
  }, [geometry]);

  useFrame((_, delta) => {
    if (pointsRef.current) {
      pointsRef.current.rotation.y += Math.min(delta, 0.05) * 0.022;
    }
  });

  return (
    <points ref={pointsRef} geometry={geometry}>
      <pointsMaterial
        size={0.042}
        vertexColors
        color={accentHex}
        transparent
        opacity={0.78}
        sizeAttenuation
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

/* ========================================================================= */
/* 2. TRON / J.A.R.V.I.S. HOLOGRAPHIC EMITTER PLATFORM & PULSE WAVE          */
/* ========================================================================= */
function HoloEmitterPad({
  accentHex,
  secondaryHex,
  pulseToken,
}: {
  accentHex: string;
  secondaryHex: string;
  pulseToken: number;
}) {
  const outerRingRef = useRef<THREE.Group>(null);
  const midRingRef = useRef<THREE.Group>(null);
  const innerRingRef = useRef<THREE.Group>(null);
  const pulseRingRef = useRef<THREE.Mesh>(null);
  const pulseMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const pulseStartRef = useRef<number>(0);

  useEffect(() => {
    pulseStartRef.current = performance.now();
  }, [pulseToken]);

  const tickAngles = useMemo(() => {
    const arr: number[] = [];
    const total = 36;
    for (let i = 0; i < total; i++) {
      arr.push((i / total) * Math.PI * 2);
    }
    return arr;
  }, []);

  // Smooth vertical-fading holographic projection cone shader (eliminates hard top cutoff)
  const beamUniforms = useMemo(
    () => ({
      uColor: { value: new THREE.Color(accentHex) },
      uTime: { value: 0 },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  useEffect(() => {
    beamUniforms.uColor.value.set(accentHex);
  }, [accentHex, beamUniforms]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    beamUniforms.uTime.value = state.clock.elapsedTime;
    if (outerRingRef.current) outerRingRef.current.rotation.z += dt * 0.14;
    if (midRingRef.current) midRingRef.current.rotation.z -= dt * 0.28;
    if (innerRingRef.current) innerRingRef.current.rotation.z += dt * 0.42;

    if (pulseRingRef.current && pulseMatRef.current) {
      const elapsed = (performance.now() - pulseStartRef.current) / 1000;
      const duration = 1.15;
      if (elapsed >= 0 && elapsed < duration) {
        const t = elapsed / duration;
        const ease = 1 - Math.pow(1 - t, 3);
        const scale = 0.55 + ease * 3.4;
        pulseRingRef.current.scale.set(scale, scale, 1);
        pulseMatRef.current.opacity = (1 - t) * 0.55;
        pulseRingRef.current.visible = true;
      } else {
        pulseRingRef.current.visible = false;
      }
    }
  });

  return (
    <group position={[0, 0.004, 0]}>
      {/* Outer segmented telemetry arc ring */}
      <group ref={outerRingRef} rotation={[-Math.PI / 2, 0, 0]}>
        {[0, Math.PI * 0.5, Math.PI, Math.PI * 1.5].map((start, idx) => (
          <mesh key={idx}>
            <ringGeometry args={[0.96, 1.0, 48, 1, start, Math.PI * 0.34]} />
            <meshBasicMaterial
              color={accentHex}
              transparent
              opacity={0.48}
              side={THREE.DoubleSide}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        ))}

        {/* Radial compass ticks */}
        {tickAngles.map((angle, idx) => {
          const isMajor = idx % 3 === 0;
          const r = 1.09;
          return (
            <mesh
              key={`t-${idx}`}
              position={[Math.cos(angle) * r, Math.sin(angle) * r, 0]}
              rotation={[0, 0, angle]}
            >
              <planeGeometry args={[isMajor ? 0.075 : 0.036, isMajor ? 0.012 : 0.007]} />
              <meshBasicMaterial
                color={isMajor ? accentHex : secondaryHex}
                transparent
                opacity={isMajor ? 0.6 : 0.28}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </mesh>
          );
        })}
      </group>

      {/* Mid counter-rotating ring */}
      <group ref={midRingRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.003, 0]}>
        {[0, Math.PI * 0.66, Math.PI * 1.33].map((start, idx) => (
          <mesh key={idx}>
            <ringGeometry args={[0.68, 0.71, 48, 1, start, Math.PI * 0.45]} />
            <meshBasicMaterial
              color={secondaryHex}
              transparent
              opacity={0.55}
              side={THREE.DoubleSide}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        ))}
      </group>

      {/* Inner footing ring */}
      <group ref={innerRingRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}>
        <mesh>
          <ringGeometry args={[0.45, 0.475, 64]} />
          <meshBasicMaterial
            color={accentHex}
            transparent
            opacity={0.68}
            side={THREE.DoubleSide}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
        <mesh>
          <circleGeometry args={[0.45, 48]} />
          <meshBasicMaterial
            color="#07192E"
            transparent
            opacity={0.45}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* Smooth vertical-fading holographic upward projection beam */}
      <mesh position={[0, 0.88, 0]}>
        <cylinderGeometry args={[0.66, 0.44, 1.76, 48, 1, true]} />
        <shaderMaterial
          transparent
          depthWrite={false}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
          uniforms={beamUniforms}
          vertexShader={`
            varying vec2 vUv;
            varying vec3 vNormalView;
            varying vec3 vViewDir;
            void main() {
              vUv = uv;
              vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
              vNormalView = normalize(normalMatrix * normal);
              vViewDir = normalize(-mvPos.xyz);
              gl_Position = projectionMatrix * mvPos;
            }
          `}
          fragmentShader={`
            uniform vec3 uColor;
            uniform float uTime;
            varying vec2 vUv;
            varying vec3 vNormalView;
            varying vec3 vViewDir;
            void main() {
              // Strongest right above emitter pad, fading seamlessly to 0 at top
              float verticalFade = pow(1.0 - vUv.y, 2.35) * smoothstep(0.0, 0.08, vUv.y);
              // Soften silhouette edges so it reads as volumetric light rather than a hard tube
              float edgeSoft = pow(abs(dot(normalize(vNormalView), normalize(vViewDir))), 0.85);
              // Subtle upward-moving holographic light ribs
              float ribs = 0.86 + 0.14 * sin(vUv.y * 42.0 - uTime * 2.4);
              float alpha = verticalFade * edgeSoft * ribs * 0.18;
              gl_FragColor = vec4(uColor, alpha);
            }
          `}
        />
      </mesh>

      {/* Expanding pulse wave on interaction / channel switch */}
      <mesh
        ref={pulseRingRef}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.01, 0]}
        visible={false}
      >
        <ringGeometry args={[0.46, 0.51, 64]} />
        <meshBasicMaterial
          ref={pulseMatRef}
          color={accentHex}
          transparent
          opacity={0}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

/* ========================================================================= */
/* 3. GYROSCOPIC 3D ORBITAL HUD RINGS & DATA SATELLITES BEHIND OM            */
/* ========================================================================= */
function HoloOrbitalRings({
  accentHex,
  secondaryHex,
  activeSectorIndex,
  pulseToken,
  activeDomain,
  onSelectDomain,
}: {
  accentHex: string;
  secondaryHex: string;
  activeSectorIndex: number;
  pulseToken: number;
  activeDomain: HoloDomainId;
  onSelectDomain?: (domain: HoloDomainId) => void;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const ring1Ref = useRef<THREE.Group>(null);
  const ring2Ref = useRef<THREE.Group>(null);
  const ring3Ref = useRef<THREE.Group>(null);
  const boostRef = useRef<number>(0);

  useEffect(() => {
    boostRef.current = 1.65;
  }, [pulseToken]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    boostRef.current = THREE.MathUtils.lerp(boostRef.current, 0, dt * 2.4);
    const speedMult = 1 + boostRef.current;

    if (groupRef.current) {
      const targetRotY = (activeSectorIndex - 1.5) * 0.14;
      groupRef.current.rotation.y = THREE.MathUtils.lerp(
        groupRef.current.rotation.y,
        targetRotY,
        dt * 2.5,
      );
    }

    if (ring1Ref.current) {
      ring1Ref.current.rotation.z += dt * 0.16 * speedMult;
      ring1Ref.current.rotation.x = 0.26 + Math.sin(state.clock.elapsedTime * 0.35) * 0.05;
    }
    if (ring2Ref.current) {
      ring2Ref.current.rotation.z -= dt * 0.22 * speedMult;
      ring2Ref.current.rotation.y = -0.34 + Math.cos(state.clock.elapsedTime * 0.28) * 0.06;
    }
    if (ring3Ref.current) {
      ring3Ref.current.rotation.z += dt * 0.1 * speedMult;
    }
  });

  return (
    <group ref={groupRef} position={[0, 1.02, -0.22]}>
      {/* Primary equatorial holo halo (tighter orbit framing Om) */}
      <group ref={ring1Ref} rotation={[0.26, 0.18, 0]}>
        <mesh>
          <torusGeometry args={[1.02, 0.0052, 12, 128]} />
          <meshBasicMaterial
            color={accentHex}
            transparent
            opacity={0.44}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
        {/* Segmented bright arc */}
        <mesh>
          <torusGeometry args={[1.07, 0.0085, 10, 64, Math.PI * 0.42]} />
          <meshBasicMaterial
            color={accentHex}
            transparent
            opacity={0.74}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
        <mesh rotation={[0, 0, Math.PI]}>
          <torusGeometry args={[1.07, 0.0085, 10, 64, Math.PI * 0.35]} />
          <meshBasicMaterial
            color={secondaryHex}
            transparent
            opacity={0.62}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
        {/* Orbiting Compact PBR Code Relic (Tesseract) on Ring 1 */}
        <GeometricCodeRelic
          position={[Math.cos(2.62) * 1.02, Math.sin(2.62) * 1.02, 0]}
          isActive={activeDomain === 'code'}
          onClick={() => onSelectDomain?.('code')}
        />
        {/* Orbiting Compact PBR Cloud Relic (Faceted Icosahedron) on Ring 1 */}
        <GeometricCloudRelic
          position={[Math.cos(0.42) * 1.02, Math.sin(0.42) * 1.02, 0]}
          isActive={activeDomain === 'cloud'}
          onClick={() => onSelectDomain?.('cloud')}
        />
      </group>

      {/* Secondary inclined gyroscopic ring (tighter orbit) */}
      <group ref={ring2Ref} rotation={[-0.42, -0.34, 0.5]}>
        <mesh>
          <torusGeometry args={[1.24, 0.0044, 10, 128]} />
          <meshBasicMaterial
            color={secondaryHex}
            transparent
            opacity={0.32}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
        <mesh>
          <torusGeometry args={[1.24, 0.009, 10, 48, Math.PI * 0.28]} />
          <meshBasicMaterial
            color={accentHex}
            transparent
            opacity={0.7}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
        {/* Orbiting Compact PBR Agentic AI Relic (Torus Knot) on Ring 2 */}
        <GeometricAiRelic
          position={[Math.cos(-0.62) * 1.24, Math.sin(-0.62) * 1.24, 0]}
          isActive={activeDomain === 'ai'}
          onClick={() => onSelectDomain?.('ai')}
        />
      </group>

      {/* Outer subtle telemetry arc ring (kept within frame) */}
      <group ref={ring3Ref} rotation={[0.12, -0.1, 0]}>
        {[0, Math.PI * 0.5, Math.PI, Math.PI * 1.5].map((rot, idx) => (
          <mesh key={idx} rotation={[0, 0, rot]}>
            <torusGeometry args={[1.46, 0.0038, 8, 48, Math.PI * 0.22]} />
            <meshBasicMaterial
              color={accentHex}
              transparent
              opacity={0.28}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/* ========================================================================= */
/* 4. REALISTIC PBR SCULPTURAL GEOMETRIC ARTIFACTS (CODE / CLOUD / AI)       */
/* ========================================================================= */

/** Shared compact orbital relic shell mounted directly on an orbital ring path */
function FloatingRelicShell({
  position,
  accent,
  isActive,
  onClick,
  children,
}: {
  position: [number, number, number];
  accent: string;
  isActive: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const scaleScratch = useRef(new THREE.Vector3(0.54, 0.54, 0.54));
  const [hovered, setHovered] = useState(false);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (!groupRef.current) return;

    const targetScale = isActive ? 0.72 : hovered ? 0.65 : 0.54;
    scaleScratch.current.set(targetScale, targetScale, targetScale);
    groupRef.current.scale.lerp(scaleScratch.current, dt * 6);
  });

  return (
    <group
      ref={groupRef}
      position={position}
      scale={0.54}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = '';
      }}
    >
      {children}

      {/* Subtle glowing orbital socket halo around the node */}
      <mesh>
        <ringGeometry args={[0.21, 0.226, 36]} />
        <meshBasicMaterial
          color={accent}
          transparent
          opacity={isActive || hovered ? 0.72 : 0.22}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

/** 4A. CODE — Machined Brushed-Titanium & Crystal Glass Tesseract Core */
function GeometricCodeRelic({
  position,
  isActive,
  onClick,
}: {
  position: [number, number, number];
  isActive: boolean;
  onClick: () => void;
}) {
  const outerRef = useRef<THREE.Group>(null);
  const innerRef = useRef<THREE.Group>(null);

  const edgeStruts = useMemo(() => {
    const s = 0.11;
    const len = s * 2;
    const struts: Array<{ pos: [number, number, number]; rot: [number, number, number] }> = [];
    // 4 vertical edges
    for (const x of [-s, s]) {
      for (const z of [-s, s]) {
        struts.push({ pos: [x, 0, z], rot: [0, 0, 0] });
      }
    }
    // 4 X-axis edges
    for (const y of [-s, s]) {
      for (const z of [-s, s]) {
        struts.push({ pos: [0, y, z], rot: [0, 0, Math.PI / 2] });
      }
    }
    // 4 Z-axis edges
    for (const x of [-s, s]) {
      for (const y of [-s, s]) {
        struts.push({ pos: [x, y, 0], rot: [Math.PI / 2, 0, 0] });
      }
    }
    return { struts, len, corner: s };
  }, []);

  const corners = useMemo(() => {
    const s = edgeStruts.corner;
    const pts: Array<[number, number, number]> = [];
    for (const x of [-s, s]) {
      for (const y of [-s, s]) {
        for (const z of [-s, s]) {
          pts.push([x, y, z]);
        }
      }
    }
    return pts;
  }, [edgeStruts.corner]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const speed = isActive ? 1.5 : 0.85;
    if (outerRef.current) {
      outerRef.current.rotation.y += dt * 0.42 * speed;
      outerRef.current.rotation.x += dt * 0.24 * speed;
    }
    if (innerRef.current) {
      innerRef.current.rotation.y -= dt * 0.78 * speed;
      innerRef.current.rotation.z += dt * 0.36 * speed;
    }
  });

  return (
    <FloatingRelicShell
      position={position}
      accent="#22D3EE"
      isActive={isActive}
      onClick={onClick}
    >
      <group ref={outerRef} rotation={[0.45, 0.55, 0.2]}>
        {/* Precision-machined titanium cube edge frame */}
        {edgeStruts.struts.map((st, idx) => (
          <mesh key={idx} position={st.pos} rotation={st.rot}>
            <cylinderGeometry args={[0.0085, 0.0085, edgeStruts.len, 10]} />
            <meshStandardMaterial
              color="#476385"
              metalness={0.95}
              roughness={0.16}
            />
          </mesh>
        ))}

        {/* Chamfered chrome corner nodes */}
        {corners.map((pos, idx) => (
          <mesh key={`c-${idx}`} position={pos}>
            <octahedronGeometry args={[0.017, 0]} />
            <meshStandardMaterial
              color="#8FAFD1"
              metalness={0.96}
              roughness={0.12}
            />
          </mesh>
        ))}

        {/* Polished smoked-glass crystal cube shell */}
        <mesh>
          <boxGeometry args={[0.205, 0.205, 0.205]} />
          <meshPhysicalMaterial
            color="#BAE6FD"
            transparent
            opacity={0.22}
            roughness={0.06}
            metalness={0.08}
            clearcoat={1}
            clearcoatRoughness={0.05}
            reflectivity={1}
            depthWrite={false}
          />
        </mesh>

        {/* Inner counter-rotating dark obsidian octahedron + glowing cyan core */}
        <group ref={innerRef}>
          <mesh>
            <octahedronGeometry args={[0.078, 0]} />
            <meshPhysicalMaterial
              color="#0B1E36"
              metalness={0.88}
              roughness={0.15}
              clearcoat={1}
              emissive="#0891B2"
              emissiveIntensity={isActive ? 0.95 : 0.45}
            />
          </mesh>
          <mesh>
            <octahedronGeometry args={[0.042, 0]} />
            <meshStandardMaterial
              color="#67E8F9"
              emissive="#22D3EE"
              emissiveIntensity={isActive ? 2.6 : 1.7}
              toneMapped={false}
            />
          </mesh>
        </group>
      </group>
    </FloatingRelicShell>
  );
}

/** 4B. CLOUD — Faceted Metallic-Sapphire Polyhedron & Equatorial Machined Ring */
function GeometricCloudRelic({
  position,
  isActive,
  onClick,
}: {
  position: [number, number, number];
  isActive: boolean;
  onClick: () => void;
}) {
  const crystalRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const speed = isActive ? 1.55 : 0.85;
    if (crystalRef.current) {
      crystalRef.current.rotation.y -= dt * 0.46 * speed;
      crystalRef.current.rotation.x += dt * 0.18 * speed;
    }
    if (ringRef.current) {
      ringRef.current.rotation.z += dt * 0.55 * speed;
      ringRef.current.rotation.y += dt * 0.22 * speed;
    }
  });

  return (
    <FloatingRelicShell
      position={position}
      accent="#60A5FA"
      isActive={isActive}
      onClick={onClick}
    >
      <group>
        {/* Solid sculpted dark-titanium faceted icosahedron core */}
        <group ref={crystalRef}>
          <mesh>
            <icosahedronGeometry args={[0.108, 0]} />
            <meshPhysicalMaterial
              color="#1A3252"
              metalness={0.92}
              roughness={0.14}
              clearcoat={1}
              clearcoatRoughness={0.08}
              flatShading
              emissive="#1D4ED8"
              emissiveIntensity={isActive ? 0.7 : 0.35}
            />
          </mesh>

          {/* Outer faceted translucent sapphire crystal sheath */}
          <mesh scale={1.24}>
            <icosahedronGeometry args={[0.108, 0]} />
            <meshPhysicalMaterial
              color="#93C5FD"
              transparent
              opacity={0.22}
              roughness={0.05}
              metalness={0.12}
              clearcoat={1}
              flatShading
              depthWrite={false}
            />
          </mesh>

          {/* Glowing inner sapphire energy heart */}
          <mesh>
            <dodecahedronGeometry args={[0.058, 0]} />
            <meshStandardMaterial
              color="#93C5FD"
              emissive="#60A5FA"
              emissiveIntensity={isActive ? 2.4 : 1.5}
              toneMapped={false}
            />
          </mesh>
        </group>

        {/* Precision-machined tilted gimbal ring with 4 metallic clamp studs */}
        <group ref={ringRef} rotation={[1.05, 0.35, 0]}>
          <mesh>
            <torusGeometry args={[0.172, 0.011, 16, 64]} />
            <meshStandardMaterial
              color="#527298"
              metalness={0.95}
              roughness={0.16}
            />
          </mesh>
          <mesh>
            <torusGeometry args={[0.156, 0.004, 12, 64]} />
            <meshBasicMaterial
              color="#60A5FA"
              transparent
              opacity={isActive ? 0.95 : 0.55}
              toneMapped={false}
            />
          </mesh>
          {[0, Math.PI * 0.5, Math.PI, Math.PI * 1.5].map((ang, i) => (
            <mesh
              key={i}
              position={[Math.cos(ang) * 0.172, Math.sin(ang) * 0.172, 0]}
              rotation={[0, 0, ang]}
            >
              <boxGeometry args={[0.026, 0.016, 0.026]} />
              <meshStandardMaterial
                color="#9DBCE0"
                metalness={0.96}
                roughness={0.12}
              />
            </mesh>
          ))}
        </group>
      </group>
    </FloatingRelicShell>
  );
}

/** 4C. AGENTIC AI — Sculpted Mirror-Titanium Torus Knot & Glass Containment Halo */
function GeometricAiRelic({
  position,
  isActive,
  onClick,
}: {
  position: [number, number, number];
  isActive: boolean;
  onClick: () => void;
}) {
  const knotRef = useRef<THREE.Mesh>(null);
  const outerRingRef = useRef<THREE.Mesh>(null);
  const orbRef = useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const speed = isActive ? 1.65 : 0.9;
    if (knotRef.current) {
      knotRef.current.rotation.y += dt * 0.52 * speed;
      knotRef.current.rotation.x += dt * 0.28 * speed;
    }
    if (outerRingRef.current) {
      outerRingRef.current.rotation.z -= dt * 0.4 * speed;
      outerRingRef.current.rotation.y += dt * 0.3 * speed;
    }
    if (orbRef.current) {
      const pulse = 1 + Math.sin(state.clock.elapsedTime * 3.4) * 0.08;
      orbRef.current.scale.setScalar(pulse);
    }
  });

  return (
    <FloatingRelicShell
      position={position}
      accent="#38BDF8"
      isActive={isActive}
      onClick={onClick}
    >
      <group>
        {/* High-res liquid-titanium sculpted torus knot in cyan/sapphire theme */}
        <mesh ref={knotRef}>
          <torusKnotGeometry args={[0.088, 0.024, 128, 24, 2, 3]} />
          <meshPhysicalMaterial
            color="#153554"
            metalness={0.95}
            roughness={0.11}
            clearcoat={1}
            clearcoatRoughness={0.05}
            emissive="#0284C7"
            emissiveIntensity={isActive ? 0.9 : 0.42}
          />
        </mesh>

        {/* Central glowing cyan plasma sphere */}
        <mesh ref={orbRef}>
          <sphereGeometry args={[0.044, 24, 24]} />
          <meshStandardMaterial
            color="#BAE6FD"
            emissive="#22D3EE"
            emissiveIntensity={isActive ? 2.6 : 1.75}
            toneMapped={false}
          />
        </mesh>

        {/* Sleek glass containment shell */}
        <mesh>
          <sphereGeometry args={[0.142, 32, 32]} />
          <meshPhysicalMaterial
            color="#BAE6FD"
            transparent
            opacity={0.18}
            roughness={0.05}
            metalness={0.08}
            clearcoat={1}
            depthWrite={false}
          />
        </mesh>

        {/* Machined orbital ring */}
        <mesh ref={outerRingRef} rotation={[0.7, 0.4, 0]}>
          <torusGeometry args={[0.168, 0.0085, 16, 64]} />
          <meshStandardMaterial
            color="#4C779E"
            metalness={0.94}
            roughness={0.16}
          />
        </mesh>
      </group>
    </FloatingRelicShell>
  );
}

/* ========================================================================= */
/* 5. OM'S ANIMATED 3D HOLOGRAPHIC AVATAR RIG (SUSPENDS ONLY FOR GLB)        */
/* ========================================================================= */
function HoloAvatarRig({
  essayCount,
  activeDomain,
  interactToken,
  spinRef,
  onReady,
}: {
  essayCount: number;
  activeDomain: HoloDomainId;
  interactToken: number;
  spinRef: React.MutableRefObject<SpinControlState>;
  onReady?: () => void;
}) {
  const rootRef = useRef<THREE.Group>(null);
  const modelRef = useRef<THREE.Group>(null);
  const { scene, animations } = useGLTF(AVATAR_URL);
  const { actions } = useAnimations(animations, modelRef);

  useEffect(() => {
    onReady?.();
  }, [onReady]);

  const activeClipRef = useRef<string | null>(null);
  const oneShotEndAtRef = useRef<number>(0);
  const nextIdleSwitchAtRef = useRef<number>(0);
  const prevInteractTokenRef = useRef<number>(interactToken);
  const hasPlayedIntroRef = useRef<boolean>(false);
  const currentSpinYawRef = useRef<number>(0);
  const baseBodyYawRef = useRef<number>(0);

  // Cached bones & scratch math objects for zero-GC gaze tracking
  const headBoneRef = useRef<THREE.Object3D | null>(null);
  const neckBoneRef = useRef<THREE.Object3D | null>(null);
  const lookDummyRef = useRef<THREE.Object3D>(new THREE.Object3D());
  const headWorldPosRef = useRef<THREE.Vector3>(new THREE.Vector3());
  const lookTargetRef = useRef<THREE.Vector3>(new THREE.Vector3());
  const parentWorldQuatRef = useRef<THREE.Quaternion>(new THREE.Quaternion());
  const desiredLocalQuatRef = useRef<THREE.Quaternion>(new THREE.Quaternion());
  const gazeWeightRef = useRef<number>(1);
  const cameraLookYRef = useRef<number>(0.96);

  const domainCfg = getHoloDomains(essayCount)[activeDomain];

  // Shared hologram shader uniforms updated per-frame with zero allocations
  const holoUniformsRef = useRef({
    uHoloTime: { value: 0 },
    uHoloAccent: { value: new THREE.Color('#22D3EE') },
    uHoloSecondary: { value: new THREE.Color('#60A5FA') },
  });
  const targetAccentColorRef = useRef(new THREE.Color('#22D3EE'));
  const targetSecondaryColorRef = useRef(new THREE.Color('#60A5FA'));

  useEffect(() => {
    headBoneRef.current = scene.getObjectByName('Head') ?? null;
    neckBoneRef.current = scene.getObjectByName('Neck') ?? null;

    const sharedUniforms = holoUniformsRef.current;

    scene.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = false;
        mesh.receiveShadow = false;
        mesh.frustumCulled = false;

        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((mat) => {
          if (!mat) return;
          const std = mat as THREE.MeshStandardMaterial;

          // Keep glasses lens crisp translucent cyan sheen without occluding eyes
          if (std.name === 'avaturn_glasses_1_material') {
            std.transparent = true;
            std.opacity = 0.16;
            std.depthWrite = false;
            std.color.set('#7DD3FC');
            std.emissive.set('#22D3EE');
            std.emissiveIntensity = 0.28;
            std.envMapIntensity = 0.35;
            std.needsUpdate = true;
            return;
          }

          const isBodyOrFace =
            std.name === 'avaturn_body_material' ||
            std.name.toLowerCase().includes('head') ||
            std.name.toLowerCase().includes('skin') ||
            std.name.toLowerCase().includes('eye');

          std.transparent = true;
          std.depthWrite = true;
          std.envMapIntensity = isBodyOrFace ? 0.55 : 0.72;

          if (!std.userData.holoHookApplied) {
            std.userData.holoHookApplied = true;
            const skinBoost = isBodyOrFace ? 1.0 : 0.0;
            std.customProgramCacheKey = () =>
              isBodyOrFace ? 'om-holo-avatar-face-v2' : 'om-holo-avatar-suit-v2';

            std.onBeforeCompile = (shader) => {
              shader.uniforms.uHoloTime = sharedUniforms.uHoloTime;
              shader.uniforms.uHoloAccent = sharedUniforms.uHoloAccent;
              shader.uniforms.uHoloSecondary = sharedUniforms.uHoloSecondary;
              shader.uniforms.uHoloSkinBoost = { value: skinBoost };

              shader.vertexShader = shader.vertexShader
                .replace(
                  '#include <common>',
                  `#include <common>
varying vec3 vHoloWorldPos;`,
                )
                .replace(
                  '#include <project_vertex>',
                  `#include <project_vertex>
vHoloWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`,
                );

              shader.fragmentShader = shader.fragmentShader
                .replace(
                  '#include <common>',
                  `#include <common>
uniform float uHoloTime;
uniform vec3 uHoloAccent;
uniform vec3 uHoloSecondary;
uniform float uHoloSkinBoost;
varying vec3 vHoloWorldPos;`,
                )
                .replace(
                  '#include <opaque_fragment>',
                  `vec3 holoViewDir = normalize(vViewPosition);
float holoNdotV = clamp(abs(dot(normalize(normal), holoViewDir)), 0.0, 1.0);
float holoFresnel = pow(1.0 - holoNdotV, 2.6);

// Preserve natural shading & dark contrast, blended 50% into holographic cyan
float holoLuma = dot(outgoingLight, vec3(0.299, 0.587, 0.114));
float holoDetail = pow(clamp(holoLuma * 1.05 + 0.03, 0.0, 1.35), 0.92);

vec3 holoDeep = vec3(0.015, 0.08, 0.16);
vec3 holoMid = mix(vec3(0.10, 0.64, 0.84), uHoloAccent, 0.28);
vec3 holoBright = vec3(0.68, 0.92, 1.0);

vec3 holoColor = mix(holoDeep, holoMid, smoothstep(0.05, 0.52, holoDetail));
holoColor = mix(holoColor, holoBright, smoothstep(0.52, 1.08, holoDetail));

// 50% balanced blend between cool-tinted natural 3D shading and hologram color
vec3 naturalCool = outgoingLight * vec3(0.84, 0.96, 1.06);
vec3 blendedHolo = mix(naturalCool, holoColor, mix(0.46, 0.42, uHoloSkinBoost));

// Subtle horizontal hologram scanlines + gentle rising scan shimmer
float scanLines = 0.955 + 0.045 * sin(vHoloWorldPos.y * 138.0 - uHoloTime * 3.0);
float sweepY = mod(uHoloTime * 0.52, 2.6) - 0.25;
float scanSweep = exp(-pow((vHoloWorldPos.y - sweepY) * 7.8, 2.0)) * 0.18;
float holoFlicker = 0.988 + 0.012 * sin(uHoloTime * 16.0 + sin(uHoloTime * 5.1));
float emitterLift = smoothstep(0.45, 0.0, vHoloWorldPos.y) * 0.11;

vec3 holoRimColor = mix(uHoloAccent, vec3(0.65, 0.94, 1.0), 0.35);
outgoingLight = blendedHolo * scanLines * holoFlicker + holoRimColor * (holoFresnel * 0.55 + scanSweep + emitterLift);

// Subtle holographic translucency while keeping crisp solid presence
diffuseColor.a = clamp(0.89 + holoFresnel * 0.11 + scanSweep * 0.06, 0.88, 0.99);

#include <opaque_fragment>`,
                );
            };
          }

          std.needsUpdate = true;
        });
      }
    });
  }, [scene]);

  const transitionTo = (clipName: string, loop: boolean, timeScale = 1, forceRestart = false) => {
    const next = actions[clipName];
    if (!next) return;
    if (!forceRestart && activeClipRef.current === clipName && loop) return;

    Object.entries(actions).forEach(([name, act]) => {
      if (act && name !== clipName && act.isRunning()) {
        act.fadeOut(0.28);
      }
    });

    next.reset();
    next.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1);
    next.clampWhenFinished = false;
    next.setEffectiveTimeScale(timeScale);
    next.setEffectiveWeight(1);
    next.fadeIn(0.24).play();
    activeClipRef.current = clipName;
  };

  const pickRandomClip = (candidates: readonly string[]): string => {
    const available = candidates.filter((name) => Boolean(actions[name]));
    if (available.length > 0) {
      return available[Math.floor(Math.random() * available.length)];
    }
    for (const fallback of IDLE_FALLBACK_CLIPS) {
      if (actions[fallback]) return fallback;
    }
    return Object.keys(actions)[0] ?? '';
  };

  const scheduleNextIdleRoll = (now: number) => {
    nextIdleSwitchAtRef.current = now + 3000 + Math.random() * 2400;
  };

  const enterRandomStandingIdle = (now = performance.now()) => {
    const desired = pickRandomClip(STANDING_IDLE_CLIPS);
    if (desired) {
      transitionTo(desired, true, 0.95);
    }
    scheduleNextIdleRoll(now);
  };

  const playOneShotClip = (clipName: string, maxDurationMs?: number, baseTimeScale = 1.0) => {
    const act = actions[clipName];
    if (!act) return false;
    const rawDurationSec = act.getClip().duration || 1.5;
    const maxSec = maxDurationMs ? maxDurationMs / 1000 : Infinity;
    const timeScale =
      rawDurationSec / baseTimeScale > maxSec ? rawDurationSec / maxSec : baseTimeScale;
    const activeWindowMs = Math.max(700, (rawDurationSec / timeScale - 0.14) * 1000);
    oneShotEndAtRef.current =
      performance.now() +
      (maxDurationMs ? Math.min(maxDurationMs, activeWindowMs) : activeWindowMs);
    nextIdleSwitchAtRef.current = 0;
    transitionTo(clipName, false, timeScale, true);
    return true;
  };

  // Heroic three-point landing on initial arrival
  useEffect(() => {
    if (hasPlayedIntroRef.current) return;
    if (actions[LAND_CLIP]) {
      hasPlayedIntroRef.current = true;
      playOneShotClip(LAND_CLIP, undefined, 0.74);
    } else if (Object.keys(actions).length > 0) {
      hasPlayedIntroRef.current = true;
      enterRandomStandingIdle();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actions]);

  // Direct click reaction clips (punch, bow, backflip)
  useEffect(() => {
    if (interactToken !== prevInteractTokenRef.current) {
      prevInteractTokenRef.current = interactToken;
      const chosen = pickRandomClip(CLICK_CLIPS);
      if (chosen) {
        playOneShotClip(chosen, 2900);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [interactToken, actions]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const now = performance.now();

    if (oneShotEndAtRef.current > 0 && now >= oneShotEndAtRef.current) {
      oneShotEndAtRef.current = 0;
      enterRandomStandingIdle(now);
    } else if (
      oneShotEndAtRef.current === 0 &&
      nextIdleSwitchAtRef.current > 0 &&
      now >= nextIdleSwitchAtRef.current
    ) {
      enterRandomStandingIdle(now);
    }

    // Subtle body angle response to active domain
    const targetBaseYaw =
      activeDomain === 'code'
        ? -0.14
        : activeDomain === 'cloud'
          ? 0.14
          : activeDomain === 'ai'
            ? -0.06
            : 0;
    baseBodyYawRef.current = THREE.MathUtils.lerp(
      baseBodyYawRef.current,
      targetBaseYaw,
      dt * 4.5,
    );

    const spinState = spinRef.current;
    if (spinState.isSpinning) {
      currentSpinYawRef.current = THREE.MathUtils.damp(
        currentSpinYawRef.current,
        spinState.targetYaw,
        18,
        dt,
      );
    } else {
      currentSpinYawRef.current = normalizeAngle(currentSpinYawRef.current);
      currentSpinYawRef.current = THREE.MathUtils.damp(currentSpinYawRef.current, 0, 7.5, dt);
      if (Math.abs(currentSpinYawRef.current) < 0.002) {
        currentSpinYawRef.current = 0;
      }
    }

    if (rootRef.current) {
      rootRef.current.rotation.y = baseBodyYawRef.current + currentSpinYawRef.current;
    }

    // Gentle pointer parallax + backflip vertical framing safety
    const isBackflipping =
      activeClipRef.current === 'Backflip_RT' && oneShotEndAtRef.current > 0;
    const camSpeed = isBackflipping ? 7.5 : 4.2;
    const parallaxX = isBackflipping ? 0 : state.pointer.x * 0.18;
    const parallaxY = isBackflipping ? 0 : state.pointer.y * 0.08;

    state.camera.position.x = THREE.MathUtils.lerp(
      state.camera.position.x,
      parallaxX,
      Math.min(1, dt * 3.5),
    );
    state.camera.position.y = THREE.MathUtils.lerp(
      state.camera.position.y,
      (isBackflipping ? 1.84 : 1.08) + parallaxY,
      Math.min(1, dt * camSpeed),
    );
    state.camera.position.z = THREE.MathUtils.lerp(
      state.camera.position.z,
      isBackflipping ? 4.85 : 3.78,
      Math.min(1, dt * camSpeed),
    );
    cameraLookYRef.current = THREE.MathUtils.lerp(
      cameraLookYRef.current,
      isBackflipping ? 1.56 : 0.96,
      Math.min(1, dt * camSpeed),
    );
    state.camera.lookAt(0, cameraLookYRef.current, 0);

    // Smooth eye contact during standing idle
    const isPlayingAction =
      oneShotEndAtRef.current > 0 ||
      activeClipRef.current === LAND_CLIP ||
      activeClipRef.current === 'Punch_Cross_RT' ||
      activeClipRef.current === 'Bow_RT' ||
      activeClipRef.current === 'Backflip_RT';
    const isTurnedByUser =
      spinState.isSpinning || Math.abs(currentSpinYawRef.current) > 0.14;
    gazeWeightRef.current = THREE.MathUtils.lerp(
      gazeWeightRef.current,
      isTurnedByUser || isPlayingAction ? 0 : 1,
      Math.min(1, dt * 6),
    );

    const head = headBoneRef.current;
    const neck = neckBoneRef.current;
    const gazeWeight = gazeWeightRef.current;
    if (head && head.parent && gazeWeight > 0.01) {
      scene.updateMatrixWorld(true);
      lookTargetRef.current.set(state.pointer.x * 0.7, 1.52 + state.pointer.y * 0.25, 3.5);

      const dummy = lookDummyRef.current;
      const headWorldPos = headWorldPosRef.current;
      const parentWorldQuat = parentWorldQuatRef.current;
      const desiredLocalQuat = desiredLocalQuatRef.current;

      if (neck && neck.parent) {
        neck.getWorldPosition(headWorldPos);
        dummy.position.copy(headWorldPos);
        dummy.up.set(0, 1, 0);
        dummy.lookAt(lookTargetRef.current);
        neck.parent.getWorldQuaternion(parentWorldQuat);
        desiredLocalQuat.copy(parentWorldQuat).invert().multiply(dummy.quaternion);
        neck.quaternion.slerp(desiredLocalQuat, 0.24 * gazeWeight);
        neck.updateMatrixWorld(true);
      }

      head.getWorldPosition(headWorldPos);
      dummy.position.copy(headWorldPos);
      dummy.up.set(0, 1, 0);
      dummy.lookAt(lookTargetRef.current);
      head.parent.getWorldQuaternion(parentWorldQuat);
      desiredLocalQuat.copy(parentWorldQuat).invert().multiply(dummy.quaternion);
      head.quaternion.slerp(desiredLocalQuat, 0.8 * gazeWeight);
    }

    // Dynamic holographic shader color blending
    holoUniformsRef.current.uHoloTime.value = state.clock.elapsedTime;
    targetAccentColorRef.current.set(domainCfg.accent);
    targetSecondaryColorRef.current.set(domainCfg.secondaryAccent);
    holoUniformsRef.current.uHoloAccent.value.lerp(targetAccentColorRef.current, dt * 4);
    holoUniformsRef.current.uHoloSecondary.value.lerp(targetSecondaryColorRef.current, dt * 4);
  });

  return (
    <group ref={rootRef} position={[0, 0, 0]}>
      <group ref={modelRef}>
        <primitive object={scene} />
      </group>
    </group>
  );
}

/* ========================================================================= */
/* 5B. 3D HOLOGRAPHIC MATERIALIZATION LOADER (SHOWN WHILE GLB STREAMS IN)    */
/* ========================================================================= */
function HoloAvatarLoader({ accentHex }: { accentHex: string }) {
  const ringARef = useRef<THREE.Mesh>(null);
  const ringBRef = useRef<THREE.Mesh>(null);
  const ringCRef = useRef<THREE.Mesh>(null);
  const coreRef = useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const dt = Math.min(delta, 0.05);
    const rings = [ringARef.current, ringBRef.current, ringCRef.current];
    rings.forEach((mesh, idx) => {
      if (!mesh) return;
      const phase = (t * 0.65 + idx / 3) % 1;
      mesh.position.y = 0.1 + phase * 1.65;
      const radiusScale = 0.85 + Math.sin(phase * Math.PI) * 0.25;
      mesh.scale.set(radiusScale, radiusScale, 1);
      const mat = mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.sin(phase * Math.PI) * 0.75;
    });
    if (coreRef.current) {
      coreRef.current.rotation.y += dt * 1.6;
      coreRef.current.rotation.x += dt * 0.9;
    }
  });

  return (
    <group position={[0, 0, 0]}>
      {/* Three rising holographic scan rings */}
      <mesh ref={ringARef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.3, 0]}>
        <ringGeometry args={[0.32, 0.355, 48]} />
        <meshBasicMaterial
          color={accentHex}
          transparent
          opacity={0.6}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      <mesh ref={ringBRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.8, 0]}>
        <ringGeometry args={[0.32, 0.355, 48]} />
        <meshBasicMaterial
          color={accentHex}
          transparent
          opacity={0.6}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      <mesh ref={ringCRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 1.3, 0]}>
        <ringGeometry args={[0.32, 0.355, 48]} />
        <meshBasicMaterial
          color={accentHex}
          transparent
          opacity={0.6}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      {/* Rotating wireframe crystal core */}
      <mesh ref={coreRef} position={[0, 1.0, 0]}>
        <octahedronGeometry args={[0.16, 0]} />
        <meshBasicMaterial
          color={accentHex}
          wireframe
          transparent
          opacity={0.8}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

/* ========================================================================= */
/* 6. INSTANT HOLOGRAPHIC STAGE (RENDERS IMMEDIATELY WHILE AVATAR STREAMS)   */
/* ========================================================================= */
function HoloCommandStage({
  essayCount,
  activeDomain,
  activeSectorIndex,
  pulseToken,
  onSelectDomain,
}: Pick<
  HoloCommandSceneProps,
  | 'essayCount'
  | 'activeDomain'
  | 'activeSectorIndex'
  | 'pulseToken'
  | 'onSelectDomain'
>) {
  const leftRimRef = useRef<THREE.PointLight>(null);
  const rightRimRef = useRef<THREE.PointLight>(null);
  const targetAccentRef = useRef(new THREE.Color('#22D3EE'));
  const targetSecondaryRef = useRef(new THREE.Color('#60A5FA'));
  const domainCfg = getHoloDomains(essayCount)[activeDomain];

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    targetAccentRef.current.set(domainCfg.accent);
    targetSecondaryRef.current.set(domainCfg.secondaryAccent);
    if (leftRimRef.current) {
      leftRimRef.current.color.lerp(targetAccentRef.current, dt * 4);
    }
    if (rightRimRef.current) {
      rightRimRef.current.color.lerp(targetSecondaryRef.current, dt * 4);
    }
  });

  return (
    <>
      <color attach="background" args={['#030712']} />
      <fog attach="fog" args={['#030712', 5.5, 16.5]} />

      {/* Cool cyan holographic emitter lighting */}
      <hemisphereLight args={['#BAE6FD', '#041428', 1.1]} />
      <directionalLight position={[0.35, 2.3, 3.8]} intensity={1.75} color="#E0F7FF" />
      <directionalLight position={[-0.8, 1.5, 2.6]} intensity={0.75} color="#7DD3FC" />
      <pointLight position={[0, 1.68, 1.9]} intensity={1.25} distance={5} decay={2} color="#BAE6FD" />
      <pointLight position={[0, 0.22, 0.45]} intensity={1.05} distance={3.2} decay={2} color={domainCfg.accent} />

      {/* Twin holographic cyan & sapphire rim lights behind Om */}
      <pointLight
        ref={leftRimRef}
        position={[-2.1, 1.75, -0.85]}
        intensity={4.2}
        distance={8}
        decay={2}
        color={domainCfg.accent}
      />
      <pointLight
        ref={rightRimRef}
        position={[2.1, 1.75, -0.85]}
        intensity={3.8}
        distance={8}
        decay={2}
        color={domainCfg.secondaryAccent}
      />

      <Environment resolution={64} frames={1}>
        <Lightformer
          form="rect"
          intensity={1.45}
          color="#FFFFFF"
          scale={[5, 3, 1]}
          position={[0, 2.5, 4]}
        />
        <Lightformer
          form="rect"
          intensity={1.6}
          color="#38BDF8"
          scale={[3, 4, 1]}
          position={[-4, 1.8, -0.6]}
          rotation={[0, Math.PI / 2, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.5}
          color="#60A5FA"
          scale={[3, 4, 1]}
          position={[4, 1.8, -0.6]}
          rotation={[0, -Math.PI / 2, 0]}
        />
      </Environment>

      {/* Deep Space Starfield */}
      <HoloStarfield accentHex={domainCfg.accent} />

      {/* Infinite Tron Perspective Grid */}
      <Grid
        position={[0, -0.002, 0]}
        args={[24, 24]}
        cellSize={0.65}
        cellThickness={0.55}
        cellColor="#0B2E4E"
        sectionSize={2.6}
        sectionThickness={1.0}
        sectionColor="#165C82"
        fadeDistance={13}
        fadeStrength={1.6}
        infiniteGrid
      />

      {/* Holographic Emitter Pad & Gyroscopic Orbital Rings */}
      <HoloEmitterPad
        accentHex={domainCfg.accent}
        secondaryHex={domainCfg.secondaryAccent}
        pulseToken={pulseToken}
      />
      <HoloOrbitalRings
        accentHex={domainCfg.accent}
        secondaryHex={domainCfg.secondaryAccent}
        activeSectorIndex={activeSectorIndex}
        pulseToken={pulseToken}
        activeDomain={activeDomain}
        onSelectDomain={onSelectDomain}
      />
    </>
  );
}

useGLTF.preload(AVATAR_URL);

export default function HoloCommandScene(props: HoloCommandSceneProps) {
  const [spinning, setSpinning] = useState(false);
  const [avatarReady, setAvatarReady] = useState(false);
  const spinRef = useRef<SpinControlState>({ isSpinning: false, targetYaw: 0 });
  const handleAvatarReady = React.useCallback(() => setAvatarReady(true), []);
  const lastXRef = useRef<number>(0);
  const dragTravelRef = useRef<number>(0);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    lastXRef.current = e.clientX;
    dragTravelRef.current = 0;
    spinRef.current.isSpinning = true;
    spinRef.current.targetYaw = 0;
    setSpinning(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!spinRef.current.isSpinning) return;
    const dx = e.clientX - lastXRef.current;
    lastXRef.current = e.clientX;
    dragTravelRef.current += Math.abs(dx);
    spinRef.current.targetYaw += dx * 0.015;
  };

  const handlePointerRelease = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!spinRef.current.isSpinning) return;
    spinRef.current.isSpinning = false;
    spinRef.current.targetYaw = 0;
    setSpinning(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (dragTravelRef.current < 6) {
      props.onAvatarClick?.();
    }
  };

  return (
    <SceneErrorBoundary>
      <div className="relative h-full w-full select-none">
        <Canvas
          dpr={[1, 1.5]}
          camera={{ position: [0, 1.08, 3.78], fov: 40, near: 0.1, far: 40 }}
          gl={{
            antialias: true,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.12,
          }}
          onCreated={({ camera }) => {
            camera.lookAt(0, 0.96, 0);
          }}
        >
          <HoloCommandStage
            essayCount={props.essayCount}
            activeDomain={props.activeDomain}
            activeSectorIndex={props.activeSectorIndex}
            pulseToken={props.pulseToken}
            onSelectDomain={props.onSelectDomain}
          />
          <Suspense fallback={<HoloAvatarLoader accentHex={getHoloDomains(props.essayCount)[props.activeDomain].accent} />}>
            <HoloAvatarRig
              essayCount={props.essayCount}
              activeDomain={props.activeDomain}
              interactToken={props.interactToken}
              spinRef={spinRef}
              onReady={handleAvatarReady}
            />
          </Suspense>
        </Canvas>

        {/* Crisp HUD loading badge visible while the 3D hologram streams in */}
        {!avatarReady && (
          <>
            {/* Static poster fallback while the GLB avatar streams in */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/portrait/om-2026-cut.webp"
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-1/2 z-10 h-[82%] max-h-[540px] -translate-x-1/2 -translate-y-1/2 object-contain opacity-80"
            />
          <div
            role="status"
            aria-live="polite"
            className="pointer-events-none absolute left-1/2 top-1/2 z-20 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-2"
          >
            <div className="inline-flex items-center gap-2 border border-cyan-400/40 bg-[#040B18]/85 px-3 py-1.5 backdrop-blur-md shadow-[0_0_24px_rgba(34,211,238,0.18)]">
              <span className="h-2 w-2 rounded-full bg-cyan-300 animate-ping" />
              <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-cyan-200">
                Projecting Hologram…
              </span>
            </div>
          </div>
          </>
        )}

        {/* Centered drag-to-orbit / click-to-interact hit zone directly over Om */}
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerRelease}
          onPointerCancel={handlePointerRelease}
          className={`absolute inset-y-0 left-1/2 z-10 w-[230px] -translate-x-1/2 touch-pan-y sm:w-[290px] xl:w-[340px] ${
            spinning ? 'cursor-grabbing' : 'cursor-grab'
          }`}
          aria-label="Interactive 3D holographic avatar of Om Deshmukh — drag to rotate or click to interact"
        />
      </div>
    </SceneErrorBoundary>
  );
}
