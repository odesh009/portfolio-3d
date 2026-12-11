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
import Link from 'next/link';
import { JourneyContent } from '@/lib/journeyContent';
import { JourneyTimelineFallback } from './JourneyTimelineFallback';
import { OffRibbonTrails } from './OffRibbonTrails';

const JourneyRibbonScene = dynamic(() => import('./JourneyRibbonScene'), {
  ssr: false,
});

interface ErrorBoundaryProps {
  onError: () => void;
  children: ReactNode;
}

class JourneyErrorBoundary extends Component<ErrorBoundaryProps, { hasError: boolean }> {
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

function detectWebGL2(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    const supported = Boolean(gl);
    if (gl) {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
    return supported;
  } catch {
    return false;
  }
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

function getIsMobile(): boolean {
  if (typeof window === 'undefined') return false;
  return window.innerWidth < 768;
}

function subscribeResize(cb: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener('resize', cb, { passive: true });
  return () => window.removeEventListener('resize', cb);
}

const subscribeNoop = () => () => {};

interface JourneyExperienceProps {
  content: JourneyContent;
}

export function JourneyExperience({ content }: JourneyExperienceProps) {
  const { meta, events, trails } = content;

  const stageRef = useRef<HTMLElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const mobileBarRef = useRef<HTMLDivElement>(null);
  const desktopRailBarRef = useRef<HTMLDivElement>(null);
  const nodeCardRef = useRef<HTMLDivElement>(null);
  const railButtonRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const scrollProgressRef = useRef(0);

  const canWebGL = useSyncExternalStore(subscribeNoop, getCanWebGL, () => false);
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotion,
    () => false
  );
  const isHidden = useSyncExternalStore(subscribeDocHidden, getDocHidden, () => false);
  const isMobile = useSyncExternalStore(subscribeResize, getIsMobile, () => false);

  const [shouldMount, setShouldMount] = useState(false);
  const [hasFirstFrame, setHasFirstFrame] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [isInView, setIsInView] = useState(true);
  const [drawCalls, setDrawCalls] = useState(0);

  const [activeIndex, setActiveIndex] = useState(0);
  const [prevIndex, setPrevIndex] = useState<number | null>(null);
  const [showEndCard, setShowEndCard] = useState(false);

  const use3D = canWebGL && !reducedMotion && !hasError;

  // Pause rendering when the 700vh ribbon stage is scrolled completely out of view
  useEffect(() => {
    if (!use3D) return;
    const el = stageRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsInView(entry.isIntersecting);
      },
      { threshold: 0.01 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [use3D]);

  // Mount Three.js canvas after first paint so kicker, rail, and card are immediately readable
  useEffect(() => {
    if (!use3D) return;
    type WindowWithIdle = Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    const win = window as WindowWithIdle;
    let idleId: number | undefined;
    let timeoutId: ReturnType<typeof setTimeout> | undefined;

    if (typeof win.requestIdleCallback === 'function') {
      idleId = win.requestIdleCallback(() => setShouldMount(true), { timeout: 220 });
    } else {
      timeoutId = setTimeout(() => setShouldMount(true), 60);
    }

    return () => {
      if (idleId !== undefined && typeof win.cancelIdleCallback === 'function') {
        win.cancelIdleCallback(idleId);
      }
      if (timeoutId !== undefined) clearTimeout(timeoutId);
    };
  }, [use3D]);

  // Clear cross-fade outgoing layer after 200ms
  useEffect(() => {
    if (prevIndex === null) return;
    const timer = setTimeout(() => setPrevIndex(null), 200);
    return () => clearTimeout(timer);
  }, [prevIndex]);

  // Sync scroll position -> progress ref, active node index, and mobile progress line
  useEffect(() => {
    if (!use3D) return;
    let rafId = 0;

    const updateProgress = () => {
      rafId = 0;
      const stageEl = stageRef.current;
      const stickyEl = stickyRef.current;
      if (!stageEl || !stickyEl) return;

      const stageRect = stageEl.getBoundingClientRect();
      const headerHeight = 64;
      const scrollable = Math.max(1, stageEl.offsetHeight - stickyEl.offsetHeight);
      const scrolled = -(stageRect.top - headerHeight);
      const raw = Math.min(1, Math.max(0, scrolled / scrollable));

      scrollProgressRef.current = raw;

      if (mobileBarRef.current) {
        const visualScale = Math.max(0.04, raw);
        mobileBarRef.current.style.transform = `scaleX(${visualScale})`;
      }

      if (desktopRailBarRef.current) {
        desktopRailBarRef.current.style.transform = `scaleY(${raw})`;
      }

      if (nodeCardRef.current) {
        // Fade node card out from 0.94 to 0.96 so it never overlaps the end card
        const cardOpacity = raw <= 0.94 ? 1 : Math.max(0, 1 - (raw - 0.94) / 0.02);
        nodeCardRef.current.style.opacity = String(cardOpacity);
        nodeCardRef.current.style.pointerEvents = cardOpacity <= 0.02 ? 'none' : 'auto';
      }

      const nextIndex = Math.min(events.length - 1, Math.max(0, Math.round(raw * 6)));
      setActiveIndex((current) => {
        if (current !== nextIndex) {
          setPrevIndex(current);
          return nextIndex;
        }
        return current;
      });

      const nextEnd = raw > 0.96;
      setShowEndCard((prev) => (prev === nextEnd ? prev : nextEnd));
    };

    const onScrollOrResize = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateProgress);
      }
    };

    updateProgress();
    window.addEventListener('scroll', onScrollOrResize, { passive: true });
    window.addEventListener('resize', onScrollOrResize, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScrollOrResize);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, [use3D, events.length]);

  const scrollToStage = useCallback(
    (index: number) => {
      const clamped = Math.min(events.length - 1, Math.max(0, index));
      const stageEl = stageRef.current;
      const stickyEl = stickyRef.current;
      if (!stageEl || !stickyEl) return;

      const headerHeight = 64;
      const stageTopDoc = stageEl.getBoundingClientRect().top + window.scrollY - headerHeight;
      const scrollable = Math.max(1, stageEl.offsetHeight - stickyEl.offsetHeight);
      const targetY = stageTopDoc + (clamped / Math.max(1, events.length - 1)) * scrollable;

      window.scrollTo({
        top: Math.max(0, targetY),
        behavior: reducedMotion ? 'auto' : 'smooth',
      });
    },
    [events.length, reducedMotion]
  );

  // Global keyboard navigation when the ribbon stage is in view
  useEffect(() => {
    if (!use3D) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      const stageEl = stageRef.current;
      if (!stageEl) return;
      const rect = stageEl.getBoundingClientRect();
      const stageInViewport = rect.top <= 96 && rect.bottom >= window.innerHeight * 0.45;
      if (!stageInViewport) return;

      if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'PageDown') {
        if (activeIndex < events.length - 1) {
          e.preventDefault();
          scrollToStage(activeIndex + 1);
        }
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'PageUp') {
        if (activeIndex > 0) {
          e.preventDefault();
          scrollToStage(activeIndex - 1);
        }
      } else if (e.key === 'Home') {
        e.preventDefault();
        scrollToStage(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        scrollToStage(events.length - 1);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [use3D, activeIndex, events.length, scrollToStage]);

  const handleFirstFrame = useCallback(() => {
    setHasFirstFrame(true);
  }, []);

  const handleError = useCallback(() => {
    setHasError(true);
  }, []);

  const activeEvent = events[activeIndex] ?? events[0];
  const prevEvent = prevIndex !== null ? events[prevIndex] : null;
  const isFinalStage = activeIndex === events.length - 1;

  const normalizeMeta = (val?: string) => {
    const trimmed = val?.trim() ?? '';
    return trimmed && trimmed !== '—' ? trimmed : null;
  };
  const activeYear = normalizeMeta(activeEvent.year);
  const activePlace = normalizeMeta(activeEvent.place);
  const prevYear = prevEvent ? normalizeMeta(prevEvent.year) : null;
  const prevPlace = prevEvent ? normalizeMeta(prevEvent.place) : null;

  return (
    <div className="relative min-h-screen bg-[#0B0C0E] text-[#ECEDEF]">
      {/* Subtle 3% grain matching the dossier home */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[1] dossier-grain"
      />

      <div className="relative z-[2]">
        {use3D ? (
          <section
            ref={stageRef}
            aria-label="The journey 3D ribbon"
            data-journey-calls={drawCalls}
            className="relative h-[700vh] bg-[#0B0C0E]"
          >
            <div
              ref={stickyRef}
              className="sticky top-16 h-[calc(100vh-4rem)] w-full overflow-hidden bg-[#0B0C0E]"
            >
              {/* Immediate ambient backdrop visible prior to first WebGL frame */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'radial-gradient(ellipse 68% 58% at 64% 46%, rgba(201, 122, 70, 0.12) 0%, rgba(138, 155, 184, 0.05) 45%, rgba(11, 12, 14, 0) 76%)',
                }}
              />

              {/* Text alternative for assistive technologies */}
              <p className="sr-only">
                Interactive 3D timeline ribbon tracing seven career turns from School through Hardware, Coding, Cloud, Agents, and Modern farming.
              </p>

              {/* Lazy-mounted 3D WebGL ribbon */}
              {shouldMount && (
                <div
                  aria-hidden="true"
                  className={`absolute inset-0 transition-opacity duration-500 ease-out ${
                    hasFirstFrame ? 'opacity-100' : 'opacity-0'
                  }`}
                >
                  <JourneyErrorBoundary onError={handleError}>
                    <JourneyRibbonScene
                      events={events}
                      scrollProgressRef={scrollProgressRef}
                      isMobile={isMobile}
                      paused={!isInView || isHidden}
                      reducedMotion={reducedMotion}
                      onFirstFrame={handleFirstFrame}
                      onDrawCalls={setDrawCalls}
                      onError={handleError}
                    />
                  </JourneyErrorBoundary>
                </div>
              )}

              {/* DOM Overlay */}
              <div className="pointer-events-none relative z-10 h-full w-full">
                {/* Fixed top-left kicker + standfirst (max 44ch) */}
                <header data-journey-header className="px-4 pt-3.5 md:px-8 md:pt-7 max-w-[44ch]">
                  <p className="dossier-mono-label text-[#C97A46]">
                    THE JOURNEY / SEVEN TURNS
                  </p>
                  <h1 className="sr-only">{meta.title}</h1>
                  <p className="mt-1.5 md:mt-2 text-[13.5px] md:text-[15px] leading-[1.45] md:leading-[1.5] text-[#A8ACB3]">
                    {meta.standfirst}
                  </p>

                  {/* Mobile collapsed progress line + current stage label */}
                  <div className="md:hidden mt-3 pointer-events-auto">
                    <div className="flex items-center justify-between gap-3">
                      <span
                        className={`dossier-mono-label ${
                          isFinalStage ? 'text-[#43D98B]' : 'text-[#C97A46]'
                        }`}
                      >
                        0{activeIndex + 1} / 0{events.length} · {activeEvent.title}
                      </span>
                      {activeYear && (
                        <span className="dossier-mono-label text-[var(--ink-50)]">
                          {activeYear.toUpperCase()}
                        </span>
                      )}
                    </div>
                    <div className="mt-1.5 h-[2px] w-full bg-[#23262B] overflow-hidden">
                      <div
                        ref={mobileBarRef}
                        className="h-full w-full origin-left transition-colors duration-300"
                        style={{
                          transform: 'scaleX(0.04)',
                          background:
                            'linear-gradient(90deg, #8A9BB8 0%, #C97A46 55%, #43D98B 100%)',
                        }}
                      />
                    </div>
                  </div>
                </header>

                {/* Desktop Left Rail: seven dots with labels and thin progress hairline */}
                <nav
                  aria-label="Journey stages"
                  className="pointer-events-auto hidden md:block absolute left-6 lg:left-8 top-1/2 -translate-y-1/2"
                >
                  <div className="relative flex flex-col gap-3">
                    {/* Vertical hairline progress fill connecting dots (grows with scroll, not a full line) */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute left-[4.5px] top-[11px] bottom-[11px] w-px"
                    >
                      <div
                        ref={desktopRailBarRef}
                        className="w-full h-full origin-top bg-[#C97A46]/75"
                        style={{ transform: 'scaleY(0)' }}
                      />
                    </div>

                    {events.map((event, idx) => {
                      const isActive = idx === activeIndex;
                      const isCompleted = idx < activeIndex;
                      return (
                        <button
                          key={event.id}
                          ref={(el) => {
                            railButtonRefs.current[idx] = el;
                          }}
                          type="button"
                          onClick={() => scrollToStage(idx)}
                          onKeyDown={(e) => {
                            if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
                              e.preventDefault();
                              const next = Math.min(events.length - 1, idx + 1);
                              railButtonRefs.current[next]?.focus();
                              scrollToStage(next);
                            } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
                              e.preventDefault();
                              const prev = Math.max(0, idx - 1);
                              railButtonRefs.current[prev]?.focus();
                              scrollToStage(prev);
                            }
                          }}
                          aria-current={isActive ? 'step' : undefined}
                          aria-label={`Stage 0${idx + 1}: ${event.title}`}
                          className="relative z-10 group flex items-center gap-3 py-0.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C97A46] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0C0E]"
                        >
                          <span
                            aria-hidden="true"
                            className={`w-2.5 h-2.5 rounded-full transition-colors duration-200 ${
                              isActive
                                ? 'bg-[#C97A46] ring-2 ring-[#C97A46]/30'
                                : isCompleted
                                  ? 'bg-[var(--ink-50)] border border-[var(--ink-50)]'
                                  : 'border border-[#4B5058] bg-[#0B0C0E] group-hover:border-[#A8ACB3]'
                            }`}
                          />
                          <span
                            className={`font-mono text-[10.5px] uppercase tracking-[0.14em] transition-colors duration-200 ${
                              isActive
                                ? 'text-[#ECEDEF]'
                                : isCompleted
                                  ? 'text-[var(--ink-50)] group-hover:text-[#A8ACB3]'
                                  : 'text-[var(--ink-50)] group-hover:text-[#A8ACB3]'
                            }`}
                          >
                            {event.title}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </nav>

                {/* Fixed Bottom-Left Card (Mobile: bottom sheet with auto height, faded out from 0.94..0.96) */}
                <div
                  ref={nodeCardRef}
                  aria-live="polite"
                  aria-hidden={showEndCard}
                  data-journey-card
                  className="pointer-events-auto absolute bottom-4 left-4 right-4 md:right-auto md:bottom-7 md:left-8 md:w-[420px] md:max-w-[420px]"
                >
                  <div
                    className="relative h-auto border border-[#23262B] bg-[#0B0C0E]/86 backdrop-blur-md px-4 pt-4 md:px-6 md:pt-6"
                    style={{ paddingBottom: 'max(32px, env(safe-area-inset-bottom))' }}
                  >
                    {/* Outgoing cross-fade layer (200ms opacity only, zero position change) */}
                    {prevEvent && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 px-4 pt-4 md:px-6 md:pt-6 animate-[journeyFadeOut_200ms_ease-out_forwards]"
                        style={{ paddingBottom: 'max(32px, env(safe-area-inset-bottom))' }}
                      >
                        <div className="flex items-center justify-between gap-4">
                          <span className="dossier-mono-label text-[#C97A46]">
                            0{(prevIndex ?? 0) + 1}
                            {prevYear ? ` · ${prevYear}` : ''}
                          </span>
                          {prevPlace && (
                            <span className="dossier-mono-label text-[var(--ink-50)]">
                              {prevPlace}
                            </span>
                          )}
                        </div>
                        <p className="mt-2 md:mt-2.5 text-[24px] md:text-[34px] leading-[1.12] font-medium tracking-[-0.02em] text-[#ECEDEF]">
                          {prevEvent.title}
                        </p>
                        <p className="mt-2 md:mt-2.5 text-[15px] md:text-[17px] leading-[1.55] md:leading-[1.6] text-[#A8ACB3]">
                          {prevEvent.body}
                        </p>
                      </div>
                    )}

                    {/* Active event content */}
                    <div
                      key={activeEvent.id}
                      className="animate-[journeyFadeIn_200ms_ease-out]"
                    >
                      <div className="flex items-center justify-between gap-4">
                        <span
                          className={`dossier-mono-label ${
                            isFinalStage ? 'text-[#43D98B]' : 'text-[#C97A46]'
                          }`}
                        >
                          0{activeIndex + 1}
                          {activeYear ? ` · ${activeYear}` : ''}
                        </span>
                        {activePlace && (
                          <span className="dossier-mono-label text-[var(--ink-50)]">
                            {activePlace}
                          </span>
                        )}
                      </div>

                      <h2 className="mt-2 md:mt-2.5 text-[24px] md:text-[34px] leading-[1.12] font-medium tracking-[-0.02em] text-[#ECEDEF]">
                        {activeEvent.title}
                      </h2>

                      <p
                        data-journey-card-body
                        className="mt-2 md:mt-2.5 text-[15px] md:text-[17px] leading-[1.55] md:leading-[1.6] text-[#A8ACB3]"
                      >
                        {activeEvent.body}
                      </p>
                    </div>
                  </div>
                </div>

                {/* End Card shown ONLY when progress > 0.96 (mobile bottom slot + desktop bottom-right) */}
                <div
                  data-journey-end-card
                  className={`pointer-events-auto absolute bottom-4 left-4 right-4 md:left-auto md:bottom-7 md:right-6 lg:right-8 md:w-[340px] md:max-w-[360px] transition-opacity duration-200 ${
                    showEndCard ? 'opacity-100' : 'opacity-0 pointer-events-none'
                  }`}
                  aria-hidden={!showEndCard}
                >
                  <div
                    className="border border-[#23262B] border-l-2 border-l-[#43D98B] bg-[#0B0C0E]/90 backdrop-blur-md px-4 pt-4 md:px-5 md:pt-5"
                    style={{ paddingBottom: 'max(32px, env(safe-area-inset-bottom))' }}
                  >
                    <p className="dossier-mono-label text-[#43D98B]">
                      {meta.end.title} — Modern farming
                    </p>
                    <p className="mt-2 text-[15px] leading-[1.55] text-[#A8ACB3]">
                      {meta.end.body}
                    </p>
                    <div className="mt-4">
                      <Link
                        href={meta.end.href}
                        tabIndex={showEndCard ? 0 : -1}
                        className="group inline-flex items-center gap-2 px-3.5 py-2 border border-[#C97A46] font-mono text-[11px] uppercase tracking-[0.16em] text-[#ECEDEF] hover:bg-[#C97A46] hover:text-[#0B0C0E] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C97A46] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0C0E]"
                      >
                        <span>{meta.end.label}</span>
                        <span
                          aria-hidden="true"
                          className="transition-transform duration-200 group-hover:translate-x-0.5"
                        >
                          →
                        </span>
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        ) : (
          <JourneyTimelineFallback content={content} />
        )}

        {/* Section 4: The four trails */}
        <OffRibbonTrails trails={trails} />
      </div>
    </div>
  );
}
