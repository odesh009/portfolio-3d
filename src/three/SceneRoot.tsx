'use client';

import React, {
  Component,
  ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { useScene } from '@/context/SceneContext';
import { StillFrameTrigger } from '@/components/three/StillFrameTrigger';
import { StudioScene } from './Studio/StudioScene';
import { SectionCamera } from './SectionCamera';
import { PerfOverlay, PerfProbe, PerfSample, RenderStats } from './PerfOverlay';
import { CAMERA_KEYFRAMES, STUDIO_CAMERA_FOV } from './cameraKeyframes';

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

function StudioLightingRig() {
  return (
    <>
      <ambientLight color="#f7f1e6" intensity={0.68} />
      <hemisphereLight args={['#fbf6ec', '#cfc5b4', 0.45]} />
      {/* Large soft key from upper-left (warm white) */}
      <directionalLight
        position={[-4.5, 6.2, 4.6]}
        intensity={1.6}
        color="#fff5e6"
      />
      {/* Cool fill from right */}
      <directionalLight
        position={[5.2, 3.4, 2.8]}
        intensity={0.78}
        color="#dce8ff"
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
  const isStill = tier === 'still';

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
          frameloop={isHidden || isStill ? 'never' : 'always'}
          shadows={false}
          camera={{
            position: [...HERO_KF.position],
            fov: STUDIO_CAMERA_FOV,
            near: 0.1,
            far: 45,
          }}
          gl={{
            antialias: true,
            alpha: true,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: HERO_KF.exposure,
          }}
          onCreated={({ gl }) => {
            gl.setClearColor(0x000000, 0);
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
          {/* Offscreen studio reflection environment for copper & screen glass */}
          <Environment
            resolution={isHighTier ? 128 : 64}
            frames={1}
            environmentIntensity={0.42}
          >
            <Lightformer
              form="rect"
              intensity={1.8}
              color="#fff6ea"
              position={[-4, 5, 4]}
              scale={[5, 4, 1]}
              target={[0, 1, 0]}
            />
            <Lightformer
              form="rect"
              intensity={1.0}
              color="#dce8ff"
              position={[5, 3, 2]}
              scale={[4, 4, 1]}
              target={[0, 1, 0]}
            />
          </Environment>

          <StudioLightingRig />
          <SectionCamera />
          <StudioScene isHighTier={isHighTier} />

          <StillFrameTrigger active={isStill && !isHidden} />
          <FirstFrameReporter onFirstFrame={onFirstFrame} />
          <PerfProbe
            enabled={debugEnabled}
            statsRef={renderStatsRef}
            onSample={handlePerfSample}
          />
        </Canvas>

        <PerfOverlay enabled={debugEnabled} overlayRef={overlayRef} tier={tier} />
      </div>
    </SceneErrorBoundary>
  );
}
