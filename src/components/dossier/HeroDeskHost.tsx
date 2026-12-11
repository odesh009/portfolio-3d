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
import { HeroDeskFallbackSvg } from './HeroDeskFallbackSvg';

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

interface NavigatorWithSaveData extends Navigator {
  connection?: { saveData?: boolean };
}

let cachedWebGL2: boolean | null = null;

function detectWebGL2(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  if (cachedWebGL2 !== null) return cachedWebGL2;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    cachedWebGL2 = Boolean(gl);
    if (gl) {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
  } catch {
    cachedWebGL2 = false;
  }
  return cachedWebGL2;
}

function getCanWebGL(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = navigator as NavigatorWithSaveData;
  if (nav.connection?.saveData === true) return false;
  return detectWebGL2();
}

function getReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function subscribeReducedMotion(cb: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  mq.addEventListener('change', cb);
  return () => mq.removeEventListener('change', cb);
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

const subscribeNoop = () => () => {};

export function HeroDeskHost() {
  const containerRef = useRef<HTMLDivElement>(null);
  const canWebGL = useSyncExternalStore(subscribeNoop, getCanWebGL, () => false);
  const reducedMotion = useSyncExternalStore(subscribeReducedMotion, getReducedMotion, () => false);
  const isHidden = useSyncExternalStore(subscribeDocHidden, getDocHidden, () => false);

  const [shouldMount, setShouldMount] = useState(false);
  const [hasFirstFrame, setHasFirstFrame] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [isInView, setIsInView] = useState(true);
  const [drawCalls, setDrawCalls] = useState<number>(0);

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

  // Lazy-mount Three.js after first paint so it never blocks LCP or enters initial HTML
  useEffect(() => {
    if (!canWebGL || hasError) return;

    type WindowWithIdle = Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    const win = window as WindowWithIdle;
    let idleId: number | undefined;
    let timeoutId: ReturnType<typeof setTimeout> | undefined;

    if (typeof win.requestIdleCallback === 'function') {
      idleId = win.requestIdleCallback(() => setShouldMount(true), { timeout: 300 });
    } else {
      timeoutId = setTimeout(() => setShouldMount(true), 80);
    }

    return () => {
      if (idleId !== undefined && typeof win.cancelIdleCallback === 'function') {
        win.cancelIdleCallback(idleId);
      }
      if (timeoutId !== undefined) clearTimeout(timeoutId);
    };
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
      className="relative w-full aspect-[13/11] min-h-[300px] max-h-[440px] flex items-center justify-center"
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

      {/* Designed SVG isometric fallback (visible immediately & permanently if no WebGL) */}
      <div
        aria-hidden="true"
        className={`absolute inset-0 transition-opacity duration-500 ease-out ${
          show3D && hasFirstFrame ? 'opacity-0 pointer-events-none' : 'opacity-100'
        }`}
      >
        <HeroDeskFallbackSvg />
      </div>

      {/* Lazy-mounted 3D desk canvas */}
      {show3D && shouldMount && (
        <div
          aria-hidden="true"
          className={`absolute inset-0 transition-opacity duration-500 ease-out ${
            hasFirstFrame ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <DeskErrorBoundary onError={handleError}>
            <HeroDeskScene
              paused={!isInView || isHidden}
              reducedMotion={reducedMotion}
              onFirstFrame={handleFirstFrame}
              onDrawCalls={setDrawCalls}
              onError={handleError}
            />
          </DeskErrorBoundary>
        </div>
      )}
    </div>
  );
}
