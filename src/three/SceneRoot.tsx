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
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer } from '@react-three/drei';
import { Bloom, EffectComposer, Noise, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import { useScene } from '@/context/SceneContext';
import { SeedObject } from './Seed/SeedObject';
import { Motes } from './Dust/Motes';
import { SectionCamera } from './SectionCamera';
import { PerfOverlay, PerfProbe, PerfSample, RenderStats } from './PerfOverlay';
import { CAMERA_KEYFRAMES } from './cameraKeyframes';

const HERO_KF = CAMERA_KEYFRAMES[0];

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
    grad.addColorStop(0.0, 'rgba(61, 220, 132, 0.22)');
    grad.addColorStop(0.32, 'rgba(61, 220, 132, 0.09)');
    grad.addColorStop(0.65, 'rgba(15, 26, 22, 0.14)');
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
  const { size } = useThree();
  const isMobile = size.width < 768;
  const floorSeedX = isMobile ? 0 : 0.56;
  const glowTexture = useMemo(() => createFloorGlowTexture(), []);

  useEffect(() => {
    return () => {
      glowTexture.dispose();
    };
  }, [glowTexture]);

  return (
    <group>
      {/* Dark studio floor with matte finish so rim lights never glare on the ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.08, 0]}>
        <planeGeometry args={[32, 32]} />
        <meshStandardMaterial
          color="#030506"
          roughness={0.96}
          metalness={0.0}
          envMapIntensity={0}
        />
      </mesh>

      {/* Soft green reflection pool directly under the Seed */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[floorSeedX, -1.077, 0]}>
        <planeGeometry args={[3.4, 3.4]} />
        <meshBasicMaterial
          map={glowTexture}
          transparent
          depthWrite={false}
          opacity={isMobile ? 0.65 : 0.9}
        />
      </mesh>

      {/* Static baked contact shadow directly on the black mirror */}
      <ContactShadows
        position={[floorSeedX, -1.075, 0]}
        opacity={0.72}
        scale={6.5}
        blur={2.2}
        far={2.4}
        resolution={isHighTier ? 512 : 256}
        frames={1}
        color="#010202"
      />
    </group>
  );
}

/**
 * Studio shape lighting:
 * - large soft key from front-upper-left (#fff4e6, ~2.2)
 * - narrow cool rim from behind-right (#7fdcc0, ~3.5, hits bevels)
 * - low warm bounce from below-right (#c98a4b, ~0.8)
 * - dim ambient (#0a1210, 0.6)
 */
function StudioLightingRig() {
  const { metricsRef } = useScene();
  const ambientRef = useRef<THREE.AmbientLight>(null);
  const keyRef = useRef<THREE.DirectionalLight>(null);
  const rimRef = useRef<THREE.DirectionalLight>(null);
  const bounceRef = useRef<THREE.DirectionalLight>(null);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const tSignal = metricsRef.current.transitions.heroToSignal;
    const tSystems = metricsRef.current.transitions.signalToSystems;
    const signalFocus = tSignal * (1 - tSystems);
    const dim = 1 - signalFocus * 0.22;

    if (ambientRef.current) {
      ambientRef.current.intensity = THREE.MathUtils.damp(
        ambientRef.current.intensity,
        0.6 * dim,
        6,
        dt
      );
    }
    if (keyRef.current) {
      keyRef.current.intensity = THREE.MathUtils.damp(
        keyRef.current.intensity,
        2.2 * dim,
        6,
        dt
      );
    }
    if (rimRef.current) {
      rimRef.current.intensity = THREE.MathUtils.damp(
        rimRef.current.intensity,
        3.5 * (1 - signalFocus * 0.12),
        6,
        dt
      );
    }
    if (bounceRef.current) {
      bounceRef.current.intensity = THREE.MathUtils.damp(
        bounceRef.current.intensity,
        0.8 * dim,
        6,
        dt
      );
    }
  });

  return (
    <>
      <ambientLight ref={ambientRef} color="#0a1210" intensity={0.6} />
      {/* Large soft key from front-upper-left */}
      <directionalLight
        ref={keyRef}
        position={[-3.5, 4.2, 4.0]}
        intensity={2.2}
        color="#fff4e6"
      />
      {/* Narrow cool rim from behind-right hitting bevels */}
      <directionalLight
        ref={rimRef}
        position={[3.8, 2.2, -3.2]}
        intensity={3.5}
        color="#7fdcc0"
      />
      {/* Low warm bounce from below-right */}
      <directionalLight
        ref={bounceRef}
        position={[2.8, -2.4, 2.0]}
        intensity={0.8}
        color="#c98a4b"
      />
    </>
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

  const overlayRef = useRef<HTMLDivElement | null>(null);
  const renderStatsRef = useRef<RenderStats>({ calls: 0, triangles: 0 });

  const handlePerfSample = useCallback((sample: PerfSample) => {
    const container = overlayRef.current;
    if (!container) return;
    const fpsEl = container.querySelector('[data-perf="fps"]');
    const callsEl = container.querySelector('[data-perf="calls"]');
    const trisEl = container.querySelector('[data-perf="tris"]');
    if (fpsEl) fpsEl.textContent = String(sample.fps);
    if (callsEl) callsEl.textContent = String(sample.calls);
    if (trisEl) trisEl.textContent = sample.triangles.toLocaleString();
  }, []);

  useEffect(() => {
    const onVisibilityChange = () => {
      setIsHidden(document.hidden);
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  return (
    <SceneErrorBoundary onError={onError}>
      <div className="relative h-full w-full">
        <Canvas
          dpr={isHighTier ? [1, 2] : [1, 1.5]}
          frameloop={isHidden ? 'never' : 'always'}
          shadows={false}
          camera={{ position: [...HERO_KF.position], fov: 35, near: 0.1, far: 35 }}
          gl={{
            antialias: true,
            alpha: false,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: HERO_KF.exposure,
          }}
          onCreated={({ gl }) => {
            if (debugEnabled) {
              gl.info.autoReset = false;
              gl.info.reset();
              const origRender = gl.render.bind(gl);
              gl.render = ((...args: Parameters<typeof gl.render>) => {
                origRender(...args);
                renderStatsRef.current.calls = gl.info.render.calls;
                renderStatsRef.current.triangles = gl.info.render.triangles;
              }) as typeof gl.render;
            }
            const canvas = gl.domElement;
            const handleContextLost = (e: Event) => {
              e.preventDefault();
              onError();
            };
            canvas.addEventListener('webglcontextlost', handleContextLost, false);
          }}
        >
          <color attach="background" args={['#07090A']} />
          <fog attach="fog" args={['#07090A', 7.5, 18.0]} />

          {/* Procedural studio Lightformer rig (frames=2 ensures portal Lightformer effects commit before capture) */}
          <Environment
            resolution={isHighTier ? 256 : 128}
            frames={2}
            environmentIntensity={0.62}
          >
            {/* Front-upper-left soft key card */}
            <Lightformer
              form="rect"
              intensity={2.2}
              color="#fff4e6"
              position={[-4.5, 4.2, 4.8]}
              scale={[3.4, 3.2, 1]}
              target={[0, 0, 0]}
            />
            {/* Behind-right narrow cool rim strip for bevel & silhouette separation */}
            <Lightformer
              form="rect"
              intensity={3.2}
              color="#7fdcc0"
              position={[4.8, 2.2, -3.8]}
              scale={[0.8, 4.8, 1]}
              target={[0, 0, 0]}
            />
            {/* Overhead narrow crown strip to catch top 45-deg bevels */}
            <Lightformer
              form="rect"
              intensity={1.8}
              color="#f2f7f4"
              position={[0.4, 6.4, 1.0]}
              scale={[4.0, 1.1, 1]}
              target={[0, 0, 0]}
            />
            {/* Low warm bounce from below-right */}
            <Lightformer
              form="rect"
              intensity={1.1}
              color="#c98a4b"
              position={[3.2, -3.8, 2.2]}
              scale={[2.8, 1.6, 1]}
              target={[0, 0, 0]}
            />
          </Environment>

          <StudioLightingRig />
          <SectionCamera />
          <SeedObject />
          <Motes />
          <StudioFloor isHighTier={isHighTier} />

          <FirstFrameReporter onFirstFrame={onFirstFrame} />
          <PerfProbe
            enabled={debugEnabled}
            statsRef={renderStatsRef}
            onSample={handlePerfSample}
          />

          <EffectComposer multisampling={isHighTier ? 4 : 0}>
            <Bloom
              mipmapBlur
              luminanceThreshold={0.85}
              luminanceSmoothing={0.22}
              intensity={0.55}
              radius={0.4}
            />
            <Vignette eskil={false} offset={0.26} darkness={0.52} />
            <Noise opacity={0.018} />
          </EffectComposer>
        </Canvas>

        <PerfOverlay enabled={debugEnabled} overlayRef={overlayRef} tier={tier} />
      </div>
    </SceneErrorBoundary>
  );
}
