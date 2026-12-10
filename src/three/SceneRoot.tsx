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
import { PerfOverlay, PerfProbe, PerfSample } from './PerfOverlay';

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
    // Pure soft living-green reflection pool under the Seed (zero orange wash)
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
      {/* Black mirror floor with very low envMap reflection to avoid skybox blobs */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.08, 0]}>
        <planeGeometry args={[32, 32]} />
        <meshStandardMaterial
          color="#030506"
          roughness={0.14}
          metalness={0.72}
          envMapIntensity={0.07}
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
 * Studio 3-point lighting that gently dims external key/fill lights during the
 * `signal` macro section so the under-glass etched traces read as the strongest light.
 */
function StudioLightingRig() {
  const { metricsRef } = useScene();
  const ambientRef = useRef<THREE.AmbientLight>(null);
  const keyRef = useRef<THREE.DirectionalLight>(null);
  const rimTealRef = useRef<THREE.DirectionalLight>(null);
  const rimCopperRef = useRef<THREE.DirectionalLight>(null);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const tSignal = metricsRef.current.transitions.heroToSignal;
    const tSystems = metricsRef.current.transitions.signalToSystems;
    const signalFocus = tSignal * (1 - tSystems);
    const dim = 1 - signalFocus * 0.72;

    if (ambientRef.current) {
      ambientRef.current.intensity = THREE.MathUtils.damp(
        ambientRef.current.intensity,
        0.34 * dim,
        6,
        dt
      );
    }
    if (keyRef.current) {
      keyRef.current.intensity = THREE.MathUtils.damp(
        keyRef.current.intensity,
        2.1 * dim,
        6,
        dt
      );
    }
    if (rimTealRef.current) {
      rimTealRef.current.intensity = THREE.MathUtils.damp(
        rimTealRef.current.intensity,
        1.15 * (1 - signalFocus * 0.55),
        6,
        dt
      );
    }
    if (rimCopperRef.current) {
      rimCopperRef.current.intensity = THREE.MathUtils.damp(
        rimCopperRef.current.intensity,
        0.55 * (1 - signalFocus * 0.6),
        6,
        dt
      );
    }
  });

  return (
    <>
      <ambientLight ref={ambientRef} color="#0F1A16" intensity={0.34} />
      <directionalLight
        ref={keyRef}
        position={[-3.2, 4.8, 3.6]}
        intensity={2.1}
        color="#F3EFE8"
      />
      <directionalLight
        ref={rimTealRef}
        position={[3.6, 2.6, -3.2]}
        intensity={1.15}
        color="#2B7A6F"
      />
      <directionalLight
        ref={rimCopperRef}
        position={[3.0, 2.8, -3.5]}
        intensity={0.55}
        color="#E0A46A"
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
          camera={{ position: [0, 0.72, 4.65], fov: 36, near: 0.1, far: 35 }}
          gl={{
            antialias: true,
            alpha: false,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.02,
          }}
          onCreated={({ gl }) => {
            if (debugEnabled) {
              gl.info.autoReset = false;
              gl.info.reset();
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
          <fog attach="fog" args={['#07090A', 6.8, 16.5]} />

          {/* Offline procedural studio environment via elevated Lightformers (zero floor glare) */}
          <Environment resolution={isHighTier ? 256 : 128} frames={1}>
            <Lightformer
              form="rect"
              intensity={1.65}
              color="#EDEFEA"
              position={[-4, 4.5, 3.5]}
              scale={[4.5, 4.5, 1]}
              target={[0, 0, 0]}
            />
            <Lightformer
              form="rect"
              intensity={1.15}
              color="#2A6E62"
              position={[4.5, 2.5, -3.5]}
              scale={[3.5, 3.5, 1]}
              target={[0, 0, 0]}
            />
            <Lightformer
              form="rect"
              intensity={0.95}
              color="#E0A46A"
              position={[3.0, 2.4, -4.0]}
              scale={[1.4, 1.8, 1]}
              target={[0, 0, 0]}
            />
            <Lightformer
              form="ring"
              intensity={0.25}
              color="#0F1A16"
              position={[0, -4, 0]}
              rotation={[Math.PI / 2, 0, 0]}
              scale={6}
            />
          </Environment>

          <StudioLightingRig />
          <SectionCamera />
          <SeedObject />
          <Motes />
          <StudioFloor isHighTier={isHighTier} />

          <FirstFrameReporter onFirstFrame={onFirstFrame} />
          <PerfProbe enabled={debugEnabled} onSample={handlePerfSample} />

          <EffectComposer multisampling={isHighTier ? 4 : 0}>
            <Bloom
              mipmapBlur
              luminanceThreshold={0.9}
              luminanceSmoothing={0.25}
              intensity={isHighTier ? 0.38 : 0.28}
            />
            <Vignette eskil={false} offset={0.22} darkness={0.68} />
            <Noise opacity={0.022} />
          </EffectComposer>
        </Canvas>

        <PerfOverlay enabled={debugEnabled} overlayRef={overlayRef} tier={tier} />
      </div>
    </SceneErrorBoundary>
  );
}
