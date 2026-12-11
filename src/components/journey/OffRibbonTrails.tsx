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
import { JourneyTrail } from '@/lib/journeyContent';
import type { TrailPropId } from './OffRibbonTrailsScene';

const OffRibbonTrailsScene = dynamic(() => import('./OffRibbonTrailsScene'), {
  ssr: false,
});

interface OffRibbonTrailsProps {
  trails: JourneyTrail[];
}

interface ErrorBoundaryProps {
  onError: () => void;
  children: ReactNode;
}

class TrailsErrorBoundary extends Component<
  ErrorBoundaryProps,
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

interface NavigatorWithSaveData extends Navigator {
  connection?: { saveData?: boolean };
}

let cachedWebGL2: boolean | null = null;

function detectWebGL2(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }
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

const PLATE_LABELS: Record<TrailPropId, string> = {
  photography: 'PHOTO',
  games: 'GAMES',
  trekking: 'TREK',
  farming: 'FARM',
};

function TrailGlyph({ id }: { id: string }) {
  switch (id) {
    case 'photography':
      return (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect x="3" y="7" width="18" height="13" stroke="#71767E" strokeWidth="1.25" />
          <path d="M8 7L9.5 4.5H14.5L16 7" stroke="#71767E" strokeWidth="1.25" />
          <circle cx="12" cy="13.5" r="3.5" stroke="#C97A46" strokeWidth="1.25" />
          <circle cx="17.5" cy="10" r="0.8" fill="#43D98B" />
        </svg>
      );
    case 'games':
      return (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect x="3" y="8" width="18" height="9" rx="4" stroke="#71767E" strokeWidth="1.25" />
          <path d="M8 10.5V14.5M6 12.5H10" stroke="#ECEDEF" strokeWidth="1.25" />
          <circle cx="15.5" cy="11.5" r="1" fill="#C97A46" />
          <circle cx="17.5" cy="13.5" r="1" fill="#43D98B" />
        </svg>
      );
    case 'trekking':
      return (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M3 19L9.5 7L14 14.5L16.5 11L21 19H3Z" stroke="#71767E" strokeWidth="1.25" />
          <path d="M7.5 10.7L9.5 11.8L11.3 10.3" stroke="#C97A46" strokeWidth="1.25" />
        </svg>
      );
    case 'farming':
    default:
      return (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M12 20V10" stroke="#71767E" strokeWidth="1.25" />
          <path d="M12 13C12 9 15.5 6 19 6C19 10 16 13 12 13Z" stroke="#43D98B" strokeWidth="1.25" />
          <path d="M12 15C12 11.5 8.5 9 5 9C5 12.5 8 15 12 15Z" stroke="#71767E" strokeWidth="1.25" />
          <line x1="7" y1="20" x2="17" y2="20" stroke="#C97A46" strokeWidth="1.25" />
        </svg>
      );
  }
}

function TrailsFallbackSvg() {
  return (
    <svg
      viewBox="0 0 460 460"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full h-full select-none"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="trailsCopperKey" cx="25%" cy="35%" r="60%">
          <stop offset="0%" stopColor="#C97A46" stopOpacity="0.2" />
          <stop offset="100%" stopColor="#0B0C0E" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="460" height="460" fill="url(#trailsCopperKey)" />
      {/* Low arc of 4 plinths */}
      <path
        d="M68 278 Q 230 228 392 278"
        stroke="#2A303B"
        strokeWidth="2"
        fill="none"
      />
      {[
        { cx: 68, cy: 278, accent: '#363E4D' },
        { cx: 176, cy: 252, accent: '#363E4D' },
        { cx: 284, cy: 252, accent: '#363E4D' },
        { cx: 392, cy: 278, accent: '#43D98B' },
      ].map((p, i) => (
        <g key={i}>
          <ellipse
            cx={p.cx}
            cy={p.cy + 14}
            rx="38"
            ry="11"
            fill="#14171D"
            stroke={p.accent}
            strokeWidth="1.25"
          />
          <ellipse cx={p.cx} cy={p.cy} rx="35" ry="10" fill="#242A34" />
        </g>
      ))}
    </svg>
  );
}

export function OffRibbonTrails({ trails }: OffRibbonTrailsProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const canWebGL = useSyncExternalStore(subscribeNoop, getCanWebGL, () => false);
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotion,
    () => false
  );
  const isHidden = useSyncExternalStore(
    subscribeDocHidden,
    getDocHidden,
    () => false
  );

  const [hasEnteredView, setHasEnteredView] = useState(false);
  const [isInView, setIsInView] = useState(false);
  const [hasFirstFrame, setHasFirstFrame] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [drawCalls, setDrawCalls] = useState(0);
  const [hoveredTrailId, setHoveredTrailId] = useState<TrailPropId | null>(null);

  // Lazy-mount ONLY when scrolled into view, and pause rendering whenever off-screen
  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;

    const mountObserver = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setHasEnteredView(true);
          mountObserver.disconnect();
        }
      },
      { rootMargin: '160px 0px', threshold: 0.01 }
    );
    mountObserver.observe(el);

    const activeObserver = new IntersectionObserver(
      ([entry]) => {
        setIsInView(entry.isIntersecting);
      },
      { threshold: 0.01 }
    );
    activeObserver.observe(el);

    return () => {
      mountObserver.disconnect();
      activeObserver.disconnect();
    };
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.body.style.cursor = hoveredTrailId ? 'pointer' : '';
    return () => {
      document.body.style.cursor = '';
    };
  }, [hoveredTrailId]);

  const handleFirstFrame = useCallback(() => {
    setHasFirstFrame(true);
  }, []);

  const handleError = useCallback(() => {
    setHasError(true);
  }, []);

  const show3D = canWebGL && !hasError;

  return (
    <section
      id="off-the-ribbon"
      aria-labelledby="off-ribbon-heading"
      className="relative bg-[#0B0C0E] border-t border-[#23262B] dossier-section"
    >
      <div className="dossier-container">
        <div className="max-w-[48ch]">
          <p className="dossier-mono-label text-[#C97A46]">
            OFF THE RIBBON / FOUR TRAILS
          </p>
          <h2
            id="off-ribbon-heading"
            className="dossier-display mt-3 text-[36px] sm:text-[48px] leading-[1.06] font-medium text-[#ECEDEF]"
          >
            Off the ribbon
          </h2>
        </div>

        {/* Two-column layout: editorial trails on the left, ~460x460 3D plinth arc on the right */}
        <div className="mt-10 grid grid-cols-1 lg:grid-cols-[1fr_460px] gap-8 lg:gap-10 items-start">
          {/* Left column: 4 trail cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {trails.map((trail, idx) => {
              const propId = trail.id as TrailPropId;
              const isFarming = propId === 'farming';
              const isActive = hoveredTrailId === propId;
              const isDimmed = hoveredTrailId !== null && !isActive;
              const accentStroke = isFarming ? '#43D98B' : '#C97A46';

              return (
                <article
                  key={trail.id}
                  onMouseEnter={() => setHoveredTrailId(propId)}
                  onMouseLeave={() => setHoveredTrailId(null)}
                  className={`relative flex flex-col justify-between border bg-[#121417] p-5 transition-all duration-200 ${
                    isActive
                      ? isFarming
                        ? 'border-[#43D98B]/70'
                        : 'border-[#C97A46]/70'
                      : 'border-[#23262B] hover:border-[#333840]'
                  } ${isDimmed ? 'opacity-65' : 'opacity-100'}`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <svg
                          width="28"
                          height="16"
                          viewBox="0 0 28 16"
                          fill="none"
                          aria-hidden="true"
                        >
                          <path
                            d="M1 1 C 1 10, 11 12, 22 12"
                            stroke={accentStroke}
                            strokeWidth="1.25"
                          />
                          <circle cx="24" cy="12" r="2.2" fill={accentStroke} />
                        </svg>
                        <span
                          className={`dossier-mono-label ${
                            isFarming ? 'text-[#43D98B]' : 'text-[#C97A46]'
                          }`}
                        >
                          TRAIL 0{idx + 1}
                        </span>
                      </div>
                      <TrailGlyph id={trail.id} />
                    </div>

                    <h3 className="mt-4 text-[22px] leading-[1.2] font-medium tracking-[-0.015em] text-[#ECEDEF]">
                      {trail.title}
                    </h3>

                    <p className="mt-2.5 text-[15px] leading-[1.6] text-[#A8ACB3]">
                      {trail.body}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Right column: ~460x460 3D plinth arc canvas + DOM mono label plates below */}
          <div
            ref={stageRef}
            data-trails-calls={drawCalls}
            className="w-full max-w-[460px] mx-auto lg:mx-0 lg:w-[460px]"
          >
            <div className="relative w-full aspect-square lg:w-[460px] lg:h-[460px] border border-[#23262B] bg-[#0F1115] overflow-hidden">
              {/* Warm copper key glow from the left + subtle green farming corner */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'radial-gradient(circle at 20% 42%, rgba(201, 122, 70, 0.16) 0%, rgba(201, 122, 70, 0.04) 44%, transparent 70%), radial-gradient(circle at 84% 76%, rgba(67, 217, 139, 0.09) 0%, transparent 45%)',
                }}
              />

              {/* Corner reticle ticks */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-3 left-3 z-20 w-2 h-2 border-t border-l border-[#333840]"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-3 right-3 z-20 w-2 h-2 border-t border-r border-[#333840]"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-3 left-3 z-20 w-2 h-2 border-b border-l border-[#333840]"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-3 right-3 z-20 w-2 h-2 border-b border-r border-[#333840]"
              />

              <span className="sr-only">
                Interactive 3D specimen arc of four dark plinths displaying props for Photography, Video games, Trekking, and Modern farming.
              </span>

              {/* Fallback visible before mount or if WebGL is unavailable */}
              <div
                aria-hidden="true"
                className={`absolute inset-0 transition-opacity duration-500 ease-out ${
                  show3D && hasFirstFrame
                    ? 'opacity-0 pointer-events-none'
                    : 'opacity-100'
                }`}
              >
                <TrailsFallbackSvg />
              </div>

              {/* Lazy-mounted 3D scene (only after scrolled into view) */}
              {show3D && hasEnteredView && (
                <div
                  aria-hidden="true"
                  className={`absolute inset-0 transition-opacity duration-500 ease-out ${
                    hasFirstFrame ? 'opacity-100' : 'opacity-0'
                  }`}
                >
                  <TrailsErrorBoundary onError={handleError}>
                    <OffRibbonTrailsScene
                      paused={!isInView || isHidden}
                      reducedMotion={reducedMotion}
                      hoveredId={hoveredTrailId}
                      onHover={setHoveredTrailId}
                      onFirstFrame={handleFirstFrame}
                      onDrawCalls={setDrawCalls}
                      onError={handleError}
                    />
                  </TrailsErrorBoundary>
                </div>
              )}
            </div>

            {/* Mono label plates below the plinths in the DOM (not in 3D) */}
            <div className="mt-2.5 grid grid-cols-4 gap-2">
              {trails.map((trail, idx) => {
                const propId = trail.id as TrailPropId;
                const isFarming = propId === 'farming';
                const isActive = hoveredTrailId === propId;
                const isDimmed = hoveredTrailId !== null && !isActive;
                const label = PLATE_LABELS[propId] ?? trail.title.toUpperCase();

                return (
                  <button
                    key={trail.id}
                    type="button"
                    onMouseEnter={() => setHoveredTrailId(propId)}
                    onMouseLeave={() => setHoveredTrailId(null)}
                    onFocus={() => setHoveredTrailId(propId)}
                    onBlur={() => setHoveredTrailId(null)}
                    aria-label={`${trail.title} specimen plinth`}
                    className={`border px-2 py-1.5 text-left transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C97A46] ${
                      isActive
                        ? isFarming
                          ? 'border-[#43D98B] bg-[#141A18]'
                          : 'border-[#C97A46] bg-[#191512]'
                        : isFarming
                          ? 'border-[#267E53]/60 bg-[#121417]'
                          : 'border-[#23262B] bg-[#121417]'
                    } ${isDimmed ? 'opacity-50' : 'opacity-100'}`}
                  >
                    <span
                      className={`block font-mono text-[10px] tracking-[0.14em] uppercase ${
                        isFarming ? 'text-[#43D98B]' : 'text-[#C97A46]'
                      }`}
                    >
                      0{idx + 1}
                    </span>
                    <span className="block font-mono text-[10.5px] tracking-[0.12em] uppercase text-[#ECEDEF] truncate">
                      {label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
