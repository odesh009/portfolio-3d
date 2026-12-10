'use client';

import React, {
  Component,
  ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer } from '@react-three/drei';
import { Bloom, EffectComposer, Noise, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import { useScene } from '@/context/SceneContext';
import { SeedObject } from './Seed/SeedObject';
import { Motes } from './Dust/Motes';
import { SectionCamera } from './SectionCamera';
import { PerfOverlay, PerfProbe, PerfStats } from './PerfOverlay';

interface ErrorBoundaryProps {
  onError: () => void;
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class SceneErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(): void {
    this.props.onError();
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return null;
    }
    return this.props.children;
  }
}

function FirstFrameReporter({ onFirstFrame }: { onFirstFrame: () => void }) {
  const reportedRef = useRef(false);

  useFrame(() => {
    if (!reportedRef.current) {
      reportedRef.current = true;
      onFirstFrame();
    }
  });

  return null;
}

function createFloorGlowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const half = size / 2;
    const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0.0, 'rgba(61, 220, 132, 0.14)');
    grad.addColorStop(0.28, 'rgba(224, 164, 106, 0.08)');
    grad.addColorStop(0.6, 'rgba(15, 26, 22, 0.22)');
    grad.addColorStop(1.0, 'rgba(7, 9, 10, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function StudioFloor({ isHighTier }: { isHighTier: boolean }) {
  const glowTexture = useMemo(() => createFloorGlowTexture(), []);

  useEffect(() => {
    return () => {
      glowTexture.dispose();
    };
  }, [glowTexture]);

  return (
    <group>
      {/* Subtle dark mirror floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.1, 0]}>
        <planeGeometry args={[28, 28]} />
        <meshStandardMaterial
          color="#07090A"
          roughness={0.28}
          metalness={0.35}
          envMapIntensity={0.4}
        />
      </mesh>

      {/* Blurred soft reflection pool beneath the Seed */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.5, -1.097, 0]}>
        <planeGeometry args={[4.4, 4.4]} />
        <meshBasicMaterial
          map={glowTexture}
          transparent
          depthWrite={false}
          opacity={0.85}
        />
      </mesh>

      {/* Static baked contact shadow directly on the floor */}
      <ContactShadows
        position={[0.5, -1.095, 0]}
        opacity={0.65}
        scale={7.5}
        blur={2.4}
        far={2.6}
        resolution={isHighTier ? 512 : 256}
        frames={1}
        color="#020303"
      />
    </group>
  );
}

export interface SceneRootProps {
  onFirstFrame: () => void;
  onError: () => void;
}

export default function SceneRoot({ onFirstFrame, onError }: SceneRootProps) {
  const { tier } = useScene();
  const isHighTier = tier === 'high';

  const [isHidden, setIsHidden] = useState<boolean>(() =>
    typeof document !== 'undefined' ? document.hidden : false
  );
  const [debugEnabled] = useState<boolean>(() => {
    if (process.env.NODE_ENV === 'development') return true;
    if (typeof window !== 'undefined') {
      return new URLSearchParams(window.location.search).has('debug');
    }
    return false;
  });
  const [stats, setStats] = useState<PerfStats>({ fps: 0, calls: 0, triangles: 0 });

  useEffect(() => {
    const onVisibilityChange = () => {
      setIsHidden(document.hidden);
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  const handleStats = useCallback((next: PerfStats) => {
    setStats(next);
  }, []);

  return (
    <SceneErrorBoundary onError={onError}>
      <div className="relative h-full w-full">
        <Canvas
          dpr={isHighTier ? [1, 2] : [1, 1.5]}
          frameloop={isHidden ? 'never' : 'always'}
          shadows={false}
          camera={{ position: [0, 0.26, 4.45], fov: 36, near: 0.1, far: 35 }}
          gl={{
            antialias: true,
            alpha: false,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.05,
          }}
          onCreated={({ gl }) => {
            const canvas = gl.domElement;
            const handleContextLost = (e: Event) => {
              e.preventDefault();
              onError();
            };
            canvas.addEventListener('webglcontextlost', handleContextLost, false);
          }}
        >
          <color attach="background" args={['#07090A']} />
          <fog attach="fog" args={['#07090A', 6.5, 16]} />

          {/* Offline procedural studio environment via Lightformer (zero CDN fetches) */}
          <Environment resolution={isHighTier ? 256 : 128} frames={1}>
            <Lightformer
              form="rect"
              intensity={2.2}
              color="#EDEFEA"
              position={[-4, 4, 4]}
              scale={[5, 5, 1]}
              target={[0, 0, 0]}
            />
            <Lightformer
              form="rect"
              intensity={1.5}
              color="#2A6E62"
              position={[4.5, 1.8, -3.5]}
              scale={[4, 4, 1]}
              target={[0, 0, 0]}
            />
            <Lightformer
              form="rect"
              intensity={2.0}
              color="#E0A46A"
              position={[3.2, -1.8, -2.5]}
              scale={[3.5, 2.5, 1]}
              target={[0, 0, 0]}
            />
            <Lightformer
              form="ring"
              intensity={0.4}
              color="#0F1A16"
              position={[0, -4, 0]}
              rotation={[Math.PI / 2, 0, 0]}
              scale={6}
            />
          </Environment>

          {/* Studio 3-point lighting */}
          <ambientLight color="#0F1A16" intensity={0.38} />
          <directionalLight
            position={[-3.2, 4.4, 3.6]}
            intensity={2.3}
            color="#F3EFE8"
          />
          <directionalLight
            position={[3.4, 1.5, -3.0]}
            intensity={1.25}
            color="#2B7A6F"
          />
          <pointLight
            position={[2.3, -0.75, -1.6]}
            intensity={2.1}
            distance={9}
            decay={2}
            color="#E0A46A"
          />

          <SectionCamera />
          <SeedObject />
          <Motes />
          <StudioFloor isHighTier={isHighTier} />

          <FirstFrameReporter onFirstFrame={onFirstFrame} />
          <PerfProbe enabled={debugEnabled} onStats={handleStats} />

          <EffectComposer multisampling={isHighTier ? 4 : 0}>
            <Bloom
              mipmapBlur
              luminanceThreshold={0.85}
              luminanceSmoothing={0.25}
              intensity={isHighTier ? 0.5 : 0.36}
            />
            <Vignette eskil={false} offset={0.22} darkness={0.68} />
            <Noise opacity={0.025} />
          </EffectComposer>
        </Canvas>

        <PerfOverlay enabled={debugEnabled} stats={stats} tier={tier} />
      </div>
    </SceneErrorBoundary>
  );
}
