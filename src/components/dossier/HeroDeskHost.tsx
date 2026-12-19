'use client';

import React, {
  Component,
  ReactNode,
  useCallback,
  useRef,
  useState,
} from 'react';
import dynamic from 'next/dynamic';
import { Minus, Plus, RotateCcw } from 'lucide-react';
import { useDeviceTier } from '@/hooks/useDeviceTier';
import { HOLO_CORE_NODES, type DeskZoomCommand } from './HoloCoreScene';

const HoloCoreScene = dynamic(() => import('./HoloCoreScene'), {
  ssr: false,
});

interface ErrorBoundaryProps {
  onError: () => void;
  children: ReactNode;
}

class CoreErrorBoundary extends Component<ErrorBoundaryProps, { hasError: boolean }> {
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

export function HeroDeskHost() {
  const containerRef = useRef<HTMLDivElement>(null);
  const tier = useDeviceTier();
  const canWebGL = tier !== 'none';

  const [hasError, setHasError] = useState(false);
  const [activeSpot, setActiveSpot] = useState<string | null>('agents');
  const [zoomCommand, setZoomCommand] = useState<DeskZoomCommand | null>(null);

  const triggerZoom = useCallback((kind: DeskZoomCommand['kind']) => {
    setZoomCommand((prev) => ({ kind, token: (prev?.token ?? 0) + 1 }));
  }, []);

  const activeSpotInfo = HOLO_CORE_NODES.find((s) => s.id === activeSpot) ?? null;

  const handleError = useCallback(() => {
    setHasError(true);
  }, []);

  const show3D = canWebGL && !hasError;

  return (
    <div
      ref={containerRef}
      className="relative w-full aspect-[1.25/1] flex items-center justify-center overflow-hidden border border-cyan-400/20 bg-[#050D1D]/70 lg:aspect-auto lg:min-h-[340px] lg:flex-1"
    >
      {/* Holographic cyan radial glow behind the 3D core */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, rgba(34, 211, 238, 0.16) 0%, rgba(96, 165, 250, 0.06) 44%, transparent 72%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 holo-grid-bg opacity-35"
      />

      {/* Corner HUD ticks */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 h-3 w-3 border-t-2 border-l-2 border-cyan-400/80 z-10"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-0 right-0 h-3 w-3 border-t-2 border-r-2 border-cyan-400/80 z-10"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-0 h-3 w-3 border-b-2 border-l-2 border-cyan-400/80 z-10"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 right-0 h-3 w-3 border-b-2 border-r-2 border-cyan-400/80 z-10"
      />

      {/* Live interactive 3D Holographic Architecture Core */}
      {show3D && (
        <CoreErrorBoundary onError={handleError}>
          <div className="absolute inset-0">
            <HoloCoreScene
              activeSpot={activeSpot}
              onSelectSpot={setActiveSpot}
              zoomCommand={zoomCommand}
            />
          </div>
        </CoreErrorBoundary>
      )}

      {/* Bottom HUD readout & zoom controls */}
      <div className="pointer-events-none absolute inset-x-3 bottom-3 z-20 flex items-end justify-between gap-2">
        {activeSpotInfo ? (
          <div className="px-2.5 py-1.5 bg-[#030712]/90 backdrop-blur-md border border-cyan-400/50 font-mono text-[10px] tracking-[0.12em]">
            <div className="text-cyan-300 uppercase">{activeSpotInfo.label}</div>
            <div className="text-[9.5px] text-[var(--ink-70)] mt-0.5">{activeSpotInfo.spec}</div>
          </div>
        ) : (
          <span className="hidden sm:inline-block px-2 py-1 bg-[#030712]/75 border border-[var(--line)] font-mono text-[9.5px] uppercase tracking-[0.14em] text-[var(--ink-50)]">
            Drag to orbit · Click any node
          </span>
        )}

        <div
          className="pointer-events-auto ml-auto inline-flex items-center border border-[var(--line-strong)] bg-[#030712]/85 backdrop-blur-md"
          role="group"
          aria-label="Holographic core camera controls"
        >
          <button
            type="button"
            onClick={() => triggerZoom('in')}
            aria-label="Zoom in"
            title="Zoom in"
            className="p-1.5 text-[var(--ink-70)] hover:text-cyan-300 hover:bg-cyan-400/10 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => triggerZoom('out')}
            aria-label="Zoom out"
            title="Zoom out"
            className="p-1.5 border-l border-[var(--line)] text-[var(--ink-70)] hover:text-cyan-300 hover:bg-cyan-400/10 transition-colors cursor-pointer"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveSpot(null);
              triggerZoom('reset');
            }}
            aria-label="Reset view"
            title="Reset view"
            className="p-1.5 border-l border-[var(--line)] text-[var(--ink-70)] hover:text-cyan-300 hover:bg-cyan-400/10 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
