'use client';

import React, {
  Component,
  ReactNode,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { useDeviceTier } from '@/hooks/useDeviceTier';

interface StageErrorBoundaryProps {
  onError: () => void;
  children: ReactNode;
}

class StageErrorBoundary extends Component<
  StageErrorBoundaryProps,
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

function getDocHidden(): boolean {
  if (typeof document === 'undefined') return false;
  return document.hidden;
}

function subscribeDocHidden(cb: () => void): () => void {
  if (typeof document === 'undefined') return () => {};
  document.addEventListener('visibilitychange', cb);
  return () => document.removeEventListener('visibilitychange', cb);
}

function FrameLoopGuard({ paused }: { paused: boolean }) {
  const { set, invalidate } = useThree();
  useEffect(() => {
    set({ frameloop: paused ? 'demand' : 'always' });
    if (!paused) invalidate();
  }, [paused, set, invalidate]);
  return null;
}

function FirstFrameReporter({ onReady }: { onReady: () => void }) {
  const fired = useRef(false);
  useFrame(() => {
    if (!fired.current) {
      fired.current = true;
      onReady();
    }
  });
  return null;
}

export interface StudioRigProps {
  enableOrbit?: boolean;
  enableZoom?: boolean;
  autoRotate?: boolean;
  autoRotateSpeed?: number;
  minPolarAngle?: number;
  maxPolarAngle?: number;
  target?: [number, number, number];
  showFloorShadow?: boolean;
  shadowY?: number;
  accentLightColor?: string;
}

function StudioRig({
  enableOrbit = true,
  enableZoom = false,
  autoRotate = false,
  autoRotateSpeed = 0.45,
  minPolarAngle = Math.PI * 0.18,
  maxPolarAngle = Math.PI * 0.56,
  target = [0, 0, 0],
  showFloorShadow = true,
  shadowY = -0.5,
  accentLightColor = '#22D3EE',
}: StudioRigProps) {
  return (
    <>
      <ambientLight intensity={0.42} color="#E6E9F2" />
      <directionalLight position={[4.5, 6.2, 4.5]} intensity={1.55} color="#FFF3E6" />
      <directionalLight position={[-4.5, 3.2, -3.5]} intensity={0.65} color="#8BA6E6" />
      <pointLight
        position={[0.6, 2.2, 2.0]}
        intensity={1.1}
        distance={9}
        decay={2}
        color={accentLightColor}
      />

      <Environment resolution={128} frames={1}>
        <Lightformer
          form="rect"
          intensity={1.8}
          color="#FFF2E2"
          scale={[6, 3, 1]}
          position={[3, 4, 3]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.1}
          color="#7D9CE8"
          scale={[5, 3, 1]}
          position={[-4, 2, -2]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="ring"
          intensity={0.9}
          color={accentLightColor}
          scale={3}
          position={[0, 5, 0]}
          rotation={[Math.PI / 2, 0, 0]}
        />
      </Environment>

      {showFloorShadow && (
        <ContactShadows
          position={[0, shadowY, 0]}
          opacity={0.48}
          scale={7.5}
          blur={2.4}
          far={3.8}
          resolution={256}
          frames={1}
          color="#050608"
        />
      )}

      {enableOrbit && (
        <OrbitControls
          makeDefault
          enablePan={false}
          enableZoom={enableZoom}
          enableDamping
          dampingFactor={0.07}
          autoRotate={autoRotate}
          autoRotateSpeed={autoRotateSpeed}
          minPolarAngle={minPolarAngle}
          maxPolarAngle={maxPolarAngle}
          target={target}
        />
      )}
    </>
  );
}

export interface InteractiveStageProps extends StudioRigProps {
  children: ReactNode;
  className?: string;
  cameraPosition?: [number, number, number];
  fov?: number;
  ariaLabel: string;
  fallback?: ReactNode;
  glowColor?: string;
  hint?: string;
  interactive?: boolean;
}

export function InteractiveStage({
  children,
  className = 'w-full h-full',
  cameraPosition = [0, 1.4, 4.4],
  fov = 34,
  ariaLabel,
  fallback,
  glowColor = 'rgba(201, 122, 70, 0.16)',
  hint,
  interactive = true,
  enableOrbit = true,
  enableZoom = false,
  autoRotate = false,
  autoRotateSpeed = 0.45,
  minPolarAngle,
  maxPolarAngle,
  target,
  showFloorShadow = true,
  shadowY = -0.5,
  accentLightColor = '#22D3EE',
}: InteractiveStageProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const tier = useDeviceTier();
  const canWebGL = tier !== 'none';
  const isStill = tier === 'still';
  const isHidden = useSyncExternalStore(subscribeDocHidden, getDocHidden, () => false);

  const [isInView, setIsInView] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => setIsInView(entry.isIntersecting),
      { threshold: 0.04 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const handleError = useCallback(() => setHasError(true), []);
  const handleReady = useCallback(() => setReady(true), []);

  const show3D = canWebGL && !hasError;
  const paused = !isInView || isHidden;
  const dpr: [number, number] = tier === 'high' ? [1, 2] : [1, 1.5];

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label={ariaLabel}
      className={`relative overflow-hidden select-none ${
        interactive && enableOrbit ? 'cursor-grab active:cursor-grabbing' : ''
      } ${className}`}
    >
      {/* Subtle studio ambient radial glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(circle at 50% 52%, ${glowColor} 0%, transparent 68%)`,
        }}
      />

      {/* Fallback while loading or without WebGL */}
      {fallback && (
        <div
          aria-hidden="true"
          className={`absolute inset-0 transition-opacity duration-500 ${
            show3D && ready ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
        >
          {fallback}
        </div>
      )}

      {show3D && (
        <div
          className={`absolute inset-0 transition-opacity duration-500 ${
            ready ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <StageErrorBoundary onError={handleError}>
            <Canvas
              dpr={dpr}
              camera={{ position: cameraPosition, fov, near: 0.1, far: 80 }}
              gl={{
                antialias: true,
                alpha: true,
                powerPreference: 'high-performance',
                toneMapping: THREE.ACESFilmicToneMapping,
                toneMappingExposure: 1.08,
              }}
              onCreated={({ gl }) => {
                gl.setClearColor(0x000000, 0);
                gl.domElement.addEventListener(
                  'webglcontextlost',
                  (e) => {
                    e.preventDefault();
                    handleError();
                  },
                  false
                );
              }}
            >
              <FrameLoopGuard paused={paused} />
              <FirstFrameReporter onReady={handleReady} />
              <StudioRig
                enableOrbit={enableOrbit && interactive}
                enableZoom={enableZoom}
                autoRotate={autoRotate && !isStill}
                autoRotateSpeed={autoRotateSpeed}
                minPolarAngle={minPolarAngle}
                maxPolarAngle={maxPolarAngle}
                target={target}
                showFloorShadow={showFloorShadow}
                shadowY={shadowY}
                accentLightColor={accentLightColor}
              />
              <Suspense fallback={null}>{children}</Suspense>
            </Canvas>
          </StageErrorBoundary>
        </div>
      )}

      {hint && show3D && ready && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-3 right-3 px-2.5 py-1 bg-[#0B0C0E]/75 backdrop-blur-sm border border-[#23262B] font-mono text-[10px] uppercase tracking-[0.14em] text-[#A8ACB3]"
        >
          {hint}
        </div>
      )}
    </div>
  );
}
