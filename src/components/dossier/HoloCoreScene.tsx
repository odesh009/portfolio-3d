'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';

export interface HoloCoreNode {
  id: string;
  label: string;
  spec: string;
  color: string;
  angle: number;
  radius: number;
  y: number;
}

export const HOLO_CORE_NODES: HoloCoreNode[] = [
  {
    id: 'salesforce',
    label: 'CLOUD // SALESFORCE',
    spec: '13 Certs · CPQ (1000+ SKUs) · Data Cloud · Application Architect',
    color: '#60A5FA',
    angle: 0.3,
    radius: 1.55,
    y: 0.36,
  },
  {
    id: 'aws',
    label: 'INFRA // AWS CLOUD',
    spec: '40% Cost Reduction · 99.9% Uptime · Terraform · Docker · OAuth2',
    color: '#38BDF8',
    angle: 1.55,
    radius: 1.62,
    y: -0.22,
  },
  {
    id: 'agents',
    label: 'AI // AGENTIC STACK',
    spec: 'Hermes + Claude Code · LangGraph · Eval Harnesses',
    color: '#22D3EE',
    angle: 2.8,
    radius: 1.52,
    y: 0.28,
  },
  {
    id: 'mcp',
    label: 'TOOLS // MCP SERVERS',
    spec: 'Bitbucket & Jira MCP · Autonomous PR Diff & Ticket Context',
    color: '#818CF8',
    angle: 4.1,
    radius: 1.58,
    y: -0.32,
  },
  {
    id: 'memory',
    label: 'MEMORY // HINDSIGHT',
    spec: 'Graph Memory Layer · Retention, Recall & Contradiction Repair',
    color: '#34D399',
    angle: 5.3,
    radius: 1.48,
    y: 0.14,
  },
];

export interface DeskZoomCommand {
  kind: 'in' | 'out' | 'reset';
  token: number;
}

function CoreAssembly({
  activeId,
  onSelectNode,
  zoomCommand,
  onFirstFrame,
}: {
  activeId: string | null;
  onSelectNode: (id: string | null) => void;
  zoomCommand: DeskZoomCommand | null;
  onFirstFrame?: () => void;
}) {
  const coreRef = useRef<THREE.Group>(null);
  const ringARef = useRef<THREE.Mesh>(null);
  const ringBRef = useRef<THREE.Mesh>(null);
  const ringCRef = useRef<THREE.Mesh>(null);
  const orbitGroupRef = useRef<THREE.Group>(null);
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const reportedRef = useRef(false);
  const { camera } = useThree();

  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const particlesGeo = useMemo(() => {
    const count = 140;
    const pos = new Float32Array(count * 3);
    let seed = 918273;
    const nextRand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < count; i++) {
      const r = 1.9 + nextRand() * 1.4;
      const t = nextRand() * Math.PI * 2;
      const p = (nextRand() - 0.5) * Math.PI;
      pos[i * 3] = Math.cos(t) * Math.cos(p) * r;
      pos[i * 3 + 1] = Math.sin(p) * r * 0.7;
      pos[i * 3 + 2] = Math.sin(t) * Math.cos(p) * r;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return g;
  }, []);

  useEffect(() => {
    return () => particlesGeo.dispose();
  }, [particlesGeo]);

  useEffect(() => {
    if (!zoomCommand || !controlsRef.current) return;
    if (zoomCommand.kind === 'reset') {
      camera.position.set(0, 0.85, 4.35);
      controlsRef.current.target.set(0, 0, 0);
      controlsRef.current.update();
      return;
    }
    const factor = zoomCommand.kind === 'in' ? 0.84 : 1.18;
    const nextDist = THREE.MathUtils.clamp(camera.position.length() * factor, 2.7, 6.2);
    camera.position.setLength(nextDist);
    controlsRef.current.update();
  }, [zoomCommand, camera]);

  useFrame((_, delta) => {
    if (!reportedRef.current) {
      reportedRef.current = true;
      onFirstFrame?.();
    }
    const dt = Math.min(delta, 0.05);
    if (coreRef.current) {
      coreRef.current.rotation.y += dt * 0.35;
      coreRef.current.rotation.x += dt * 0.14;
    }
    if (ringARef.current) ringARef.current.rotation.z += dt * 0.24;
    if (ringBRef.current) ringBRef.current.rotation.z -= dt * 0.32;
    if (ringCRef.current) ringCRef.current.rotation.z += dt * 0.16;
    if (orbitGroupRef.current) orbitGroupRef.current.rotation.y += dt * 0.14;
  });

  return (
    <>
      <ambientLight intensity={0.6} color="#93C5FD" />
      <pointLight position={[2.5, 2.5, 2.5]} intensity={3.2} color="#22D3EE" />
      <pointLight position={[-2.5, -1.5, 2]} intensity={2.2} color="#60A5FA" />

      {/* Central Neural / Cloud Polyhedron Core */}
      <group ref={coreRef}>
        <mesh>
          <icosahedronGeometry args={[0.66, 1]} />
          <meshBasicMaterial
            color="#22D3EE"
            wireframe
            transparent
            opacity={0.55}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
        <mesh>
          <octahedronGeometry args={[0.38, 0]} />
          <meshStandardMaterial
            color="#0B2A4A"
            emissive="#22D3EE"
            emissiveIntensity={0.85}
            roughness={0.2}
            metalness={0.85}
          />
        </mesh>
      </group>

      {/* Three Gyroscopic Holographic Rings */}
      <mesh ref={ringARef} rotation={[Math.PI / 2.2, 0.2, 0]}>
        <torusGeometry args={[1.18, 0.01, 12, 96]} />
        <meshBasicMaterial
          color="#22D3EE"
          transparent
          opacity={0.65}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      <mesh ref={ringBRef} rotation={[-0.65, 0.45, 0]}>
        <torusGeometry args={[1.48, 0.008, 12, 96]} />
        <meshBasicMaterial
          color="#60A5FA"
          transparent
          opacity={0.45}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      <mesh ref={ringCRef} rotation={[0.45, -0.55, 0]}>
        <torusGeometry args={[1.76, 0.006, 10, 96]} />
        <meshBasicMaterial
          color="#818CF8"
          transparent
          opacity={0.32}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Orbiting Interactive Domain Nodes */}
      <group ref={orbitGroupRef}>
        {HOLO_CORE_NODES.map((node) => {
          const x = Math.cos(node.angle) * node.radius;
          const z = Math.sin(node.angle) * node.radius;
          const isSelected = activeId === node.id;
          const isHover = hoveredId === node.id;
          const scale = isSelected ? 1.45 : isHover ? 1.25 : 1;

          return (
            <group
              key={node.id}
              position={[x, node.y, z]}
              scale={scale}
              onClick={(e) => {
                e.stopPropagation();
                onSelectNode(isSelected ? null : node.id);
              }}
              onPointerOver={(e) => {
                e.stopPropagation();
                setHoveredId(node.id);
                document.body.style.cursor = 'pointer';
              }}
              onPointerOut={() => {
                setHoveredId(null);
                document.body.style.cursor = '';
              }}
            >
              <mesh>
                <octahedronGeometry args={[0.11, 0]} />
                <meshBasicMaterial
                  color={node.color}
                  wireframe
                  transparent
                  opacity={isSelected || isHover ? 1 : 0.72}
                  blending={THREE.AdditiveBlending}
                />
              </mesh>
              <mesh>
                <sphereGeometry args={[0.045, 12, 12]} />
                <meshBasicMaterial
                  color={isSelected || isHover ? '#E6F4FF' : node.color}
                  toneMapped={false}
                />
              </mesh>
            </group>
          );
        })}
      </group>

      {/* Ambient Telemetry Particle Field */}
      <points geometry={particlesGeo}>
        <pointsMaterial
          size={0.032}
          color="#7DD3FC"
          transparent
          opacity={0.55}
          sizeAttenuation
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      <OrbitControls
        ref={controlsRef}
        enablePan={false}
        enableZoom={false}
        autoRotate
        autoRotateSpeed={0.5}
        minPolarAngle={Math.PI / 4}
        maxPolarAngle={(3 * Math.PI) / 4}
      />
    </>
  );
}

export default function HoloCoreScene({
  activeSpot,
  onSelectSpot,
  zoomCommand,
  onFirstFrame,
}: {
  activeSpot: string | null;
  onSelectSpot: (id: string | null) => void;
  zoomCommand: DeskZoomCommand | null;
  onFirstFrame?: () => void;
}) {
  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ position: [0, 0.85, 4.35], fov: 38, near: 0.1, far: 30 }}
      gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
      style={{ background: 'transparent' }}
      onPointerMissed={() => onSelectSpot(null)}
    >
      <CoreAssembly
        activeId={activeSpot}
        onSelectNode={onSelectSpot}
        zoomCommand={zoomCommand}
        onFirstFrame={onFirstFrame}
      />
    </Canvas>
  );
}
