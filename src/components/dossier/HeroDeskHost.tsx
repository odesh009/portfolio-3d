'use client';

import React, {
  Component,
  ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import dynamic from 'next/dynamic';
import { useDeviceTier } from '@/hooks/useDeviceTier';
import { DESK_HOTSPOTS } from './deskHotspots';

const HeroDeskScene = dynamic(() => import('./HeroDeskScene'), {
  ssr: false,
});

interface ErrorBoundaryProps {
  onError: () => void;
  children: ReactNode;
}

class DeskErrorBoundary extends Component<ErrorBoundaryProps, { hasError: boolean }> {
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

export function HeroDeskHost() {
  const containerRef = useRef<HTMLDivElement>(null);
  const tier = useDeviceTier();
  const canWebGL = tier !== 'none';
  const isStill = tier === 'still';
  const isHidden = useSyncExternalStore(subscribeDocHidden, getDocHidden, () => false);

  const [shouldMount, setShouldMount] = useState(false);
  const [hasFirstFrame, setHasFirstFrame] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [isInView, setIsInView] = useState(true);
  const [drawCalls, setDrawCalls] = useState<number>(0);
  const [activeSpot, setActiveSpot] = useState<string | null>(null);

  const activeSpotInfo = DESK_HOTSPOTS.find((s) => s.id === activeSpot) ?? null;

  // Pause rendering when hero desk is scrolled off-screen
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsInView(entry.isIntersecting);
      },
      { threshold: 0.05 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Mount Three.js desk immediately on client so the 3D scene appears without a 2D placeholder
  useEffect(() => {
    if (!canWebGL || hasError) return;
    setShouldMount(true);
  }, [canWebGL, hasError]);

  const handleFirstFrame = useCallback(() => {
    setHasFirstFrame(true);
  }, []);

  const handleError = useCallback(() => {
    setHasError(true);
  }, []);

  const show3D = canWebGL && !hasError;

  return (
    <div
      ref={containerRef}
      data-hero-calls={drawCalls}
      className="relative w-full aspect-[2.6/1] flex items-center justify-center overflow-hidden lg:aspect-auto lg:min-h-[320px] lg:flex-1"
    >
      {/* Single warm radial glow behind the hero object */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, rgba(201, 122, 70, 0.16) 0%, rgba(201, 122, 70, 0.05) 42%, transparent 70%)',
        }}
      />

      {/* Text alternative for assistive technologies */}
      <span className="sr-only">
        Isometric 3D workbench showing dual 27-inch monitors on a clamped arm with agent log and org graph telemetry, closed laptop, mechanical keyboard, camera, headphones on a stand, ceramic mug, desk lamp, and potted plants.
      </span>

      {/* Lazy-mounted 3D desk canvas */}
      {show3D && shouldMount && (
        <div
          className={`absolute inset-0 cursor-grab active:cursor-grabbing transition-opacity duration-500 ease-out ${
            hasFirstFrame ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <DeskErrorBoundary onError={handleError}>
            <HeroDeskScene
              paused={!isInView || isHidden}
              isStill={isStill}
              reducedMotion={isStill}
              activeSpot={activeSpot}
              onSelectSpot={setActiveSpot}
              onFirstFrame={handleFirstFrame}
              onDrawCalls={setDrawCalls}
              onError={handleError}
            />
          </DeskErrorBoundary>
        </div>
      )}

      {/* Interactive object readout / orbit hint */}
      {show3D && hasFirstFrame && (
        <div className="pointer-events-none absolute bottom-2 left-2 right-2 flex items-center justify-between gap-2">
          {activeSpotInfo ? (
            <div className="px-2.5 py-1.5 bg-[#0B0C0E]/90 backdrop-blur-md border border-[var(--copper)]/80 font-mono text-[10px] tracking-[0.12em]">
              <span className="text-[var(--copper)] uppercase">{activeSpotInfo.label}</span>
              <span className="text-[var(--ink-70)]"> — {activeSpotInfo.detail}</span>
            </div>
          ) : (
            <span className="ml-auto px-2 py-1 bg-[#0B0C0E]/75 border border-[var(--line)] font-mono text-[9.5px] uppercase tracking-[0.14em] text-[var(--ink-50)]">
              Drag to inspect · Hover desk items
            </span>
          )}
        </div>
      )}
    </div>
  );
}
