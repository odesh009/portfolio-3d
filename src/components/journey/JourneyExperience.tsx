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
import { JourneyContent, JourneyRoomAccent } from '@/lib/journeyContent';
import { useDeviceTier } from '@/hooks/useDeviceTier';
import { getPrintStopS } from '@/three/gallery/galleryLayout';
import { JourneyTimelineFallback } from './JourneyTimelineFallback';

const GalleryWallScene = dynamic(() => import('@/three/gallery/GalleryWallScene'), {
  ssr: false,
});

interface ErrorBoundaryProps {
  onError: () => void;
  children: ReactNode;
}

class GalleryErrorBoundary extends Component<ErrorBoundaryProps, { hasError: boolean }> {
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

function getAccentCssVar(accent: JourneyRoomAccent): string {
  switch (accent) {
    case 'green':
      return 'var(--green)';
    case 'graphite':
      return 'var(--ink-70)';
    case 'copper':
    default:
      return 'var(--copper)';
  }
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

interface JourneyExperienceProps {
  content: JourneyContent;
}

export function JourneyExperience({ content }: JourneyExperienceProps) {
  const { meta, rooms } = content;

  const stageRef = useRef<HTMLElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const tickRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const targetSRef = useRef(0);
  const currentSRef = useRef(0);

  const tier = useDeviceTier();
  const isHidden = useSyncExternalStore(subscribeDocHidden, getDocHidden, () => false);
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotion,
    () => false
  );
  const isMobile = useSyncExternalStore(subscribeResize, getIsMobile, () => false);

  const [shouldMount, setShouldMount] = useState(false);
  const [hasFirstFrame, setHasFirstFrame] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [isInView, setIsInView] = useState(true);
  const [drawCalls, setDrawCalls] = useState(0);

  const [activeIndex, setActiveIndex] = useState(0);
  const [focusedPrintIndex, setFocusedPrintIndex] = useState<number | null>(null);
  const [keyboardFocusVisible, setKeyboardFocusVisible] = useState(false);
  const [isPanelOpen, setIsPanelOpen] = useState(true);
  const [isPanelExpanded, setIsPanelExpanded] = useState(false);

  const use3D = tier !== 'none' && !hasError;
  const isStill = tier === 'still' || reducedMotion;
  const isHighTier = !isStill && (tier === 'high' || (tier === 'low' && !isMobile));

  // Pause rendering when scrolled off-screen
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

  // Mount WebGL canvas cleanly after first paint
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
      idleId = win.requestIdleCallback(() => setShouldMount(true), { timeout: 140 });
    } else {
      timeoutId = setTimeout(() => setShouldMount(true), 30);
    }

    return () => {
      if (idleId !== undefined && typeof win.cancelIdleCallback === 'function') {
        win.cancelIdleCallback(idleId);
      }
      if (timeoutId !== undefined) clearTimeout(timeoutId);
    };
  }, [use3D]);

  const focusChapter = useCallback(
    (index: number, fromKeyboard: boolean) => {
      const clamped = Math.min(rooms.length - 1, Math.max(0, index));
      targetSRef.current = getPrintStopS(clamped);
      setActiveIndex(clamped);
      setFocusedPrintIndex(clamped);
      setKeyboardFocusVisible(fromKeyboard);
    },
    [rooms.length]
  );

  const handlePrintClick = useCallback(
    (index: number) => {
      setKeyboardFocusVisible(false);
      if (focusedPrintIndex === index) {
        setIsPanelOpen(true);
        setIsPanelExpanded(true);
        panelRef.current?.focus({ preventScroll: true });
        return;
      }
      focusChapter(index, false);
    },
    [focusedPrintIndex, focusChapter]
  );

  const handlePointerInteract = useCallback(() => {
    setKeyboardFocusVisible(false);
  }, []);

  const handleMotionInput = useCallback(() => {
    setFocusedPrintIndex((prev) => (prev === null ? prev : null));
  }, []);

  const handleActiveIndexChange = useCallback((index: number) => {
    setActiveIndex(index);
  }, []);

  // Keyboard navigation: ArrowLeft/ArrowRight step one print; Home/End jump to first/last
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

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        focusChapter(Math.min(rooms.length - 1, activeIndex + 1), true);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        focusChapter(Math.max(0, activeIndex - 1), true);
      } else if (e.key === 'Home') {
        e.preventDefault();
        focusChapter(0, true);
      } else if (e.key === 'End') {
        e.preventDefault();
        focusChapter(rooms.length - 1, true);
      } else if (e.key === 'Escape') {
        setKeyboardFocusVisible(false);
        setIsPanelExpanded(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [use3D, activeIndex, rooms.length, focusChapter]);

  const handleFirstFrame = useCallback(() => {
    setHasFirstFrame(true);
  }, []);

  const handleError = useCallback(() => {
    setHasError(true);
  }, []);

  const activeRoom = rooms[activeIndex] ?? rooms[0];
  const activeAccent = getAccentCssVar(activeRoom.accent);

  if (!use3D) {
    return (
      <div className="relative min-h-screen bg-[var(--ground)] text-[var(--ink)]">
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[1] dossier-grain" />
        <div className="relative z-[2]">
          <JourneyTimelineFallback content={content} mode="wall" />
        </div>
      </div>
    );
  }

  return (
    <div className="relative bg-[var(--ground)] text-[var(--ink)]">
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[1] dossier-grain" />

      <section
        ref={stageRef}
        aria-label="The journey gallery wall"
        data-journey-calls={drawCalls}
        className="relative z-[2] h-[calc(100vh-4rem)] h-[calc(100dvh-4rem)] w-full overflow-hidden bg-[var(--ground)]"
      >
        <h1 className="sr-only">{meta.title}</h1>
        <p className="sr-only">
          Curved dark gallery wall displaying seven framed chapter prints from School and College through Hardware, Coding, Cloud, Agents, and Rooftop Farming. Drag horizontally, scroll over the wall, click a print, or use Left and Right arrow keys to walk along the wall.
        </p>

        {/* Immediate subtle ambient backdrop before first WebGL frame */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 64% 52% at 44% 48%, var(--copper-dim) 0%, transparent 72%)',
          }}
        />

        {/* Slim progress bar directly under the nav: seven clickable ticks, active in copper */}
        <div className="relative z-20 border-b border-[var(--line)] bg-[var(--ground)]/85 backdrop-blur-md">
          <div className="dossier-container h-10 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 shrink-0">
              <span className="dossier-mono-label text-[var(--copper)]">THE JOURNEY</span>
              <span className="dossier-mono-label text-[var(--ink-50)] tabular-nums">
                {activeRoom.index} / {String(rooms.length).padStart(2, '0')}
              </span>
            </div>

            <nav
              aria-label="Gallery chapters"
              className="flex-1 max-w-[420px] flex items-center gap-1.5"
            >
              {rooms.map((room, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={room.id}
                    ref={(el) => {
                      tickRefs.current[idx] = el;
                    }}
                    type="button"
                    onClick={() => focusChapter(idx, false)}
                    aria-current={isActive ? 'step' : undefined}
                    aria-label={`Chapter ${room.index}: ${room.title}`}
                    title={`${room.index} · ${room.title}`}
                    className="group flex-1 py-2.5 flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ground)]"
                  >
                    <span
                      className={`block w-full transition-all duration-200 ${
                        isActive
                          ? 'h-[3px] bg-[var(--copper)]'
                          : 'h-[2px] bg-[var(--line-strong)] group-hover:bg-[var(--ink-50)]'
                      }`}
                    />
                  </button>
                );
              })}
            </nav>

            <span className="hidden md:inline dossier-mono-label text-[var(--ink-50)] shrink-0">
              {isStill ? 'SELECT CHAPTER' : 'DRAG OR SCROLL'}
            </span>
          </div>
        </div>

        {/* 3D Gallery Wall Canvas */}
        <div
          role="region"
          aria-roledescription="interactive 3D gallery wall"
          aria-label="Curved gallery wall"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setIsPanelOpen(true);
              setIsPanelExpanded((prev) => !prev);
            }
          }}
          className="absolute inset-x-0 top-10 bottom-0 focus-visible:outline-none"
        >
          {shouldMount && (
            <div
              className={`h-full w-full transition-opacity duration-300 ease-out ${
                hasFirstFrame || isStill ? 'opacity-100' : 'opacity-0'
              }`}
            >
              <GalleryErrorBoundary onError={handleError}>
                <GalleryWallScene
                  rooms={rooms}
                  targetSRef={targetSRef}
                  currentSRef={currentSRef}
                  activeIndex={activeIndex}
                  focusedPrintIndex={focusedPrintIndex}
                  keyboardFocusVisible={keyboardFocusVisible}
                  isMobile={isMobile}
                  isHighTier={isHighTier}
                  isStill={isStill}
                  paused={!isInView || isHidden}
                  reducedMotion={isStill}
                  onActiveIndexChange={handleActiveIndexChange}
                  onMotionInput={handleMotionInput}
                  onPrintClick={handlePrintClick}
                  onPointerInteract={handlePointerInteract}
                  onFirstFrame={handleFirstFrame}
                  onDrawCalls={setDrawCalls}
                  onError={handleError}
                />
              </GalleryErrorBoundary>
            </div>
          )}
        </div>

        {/* Right-hand DOM copy panel (collapsible on mobile, open by default on desktop) */}
        <div className="pointer-events-none absolute inset-x-0 top-10 bottom-0 z-20 flex items-end md:items-center justify-end p-3 md:p-6">
          {!isPanelOpen ? (
            <button
              type="button"
              onClick={() => setIsPanelOpen(true)}
              className="pointer-events-auto inline-flex items-center gap-3 px-4 py-2.5 bg-[var(--surface)]/92 backdrop-blur-md border border-[var(--line)] border-t-2 border-t-[var(--copper)] font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--ink)] hover:border-[var(--line-strong)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)]"
            >
              <span style={{ color: activeAccent }}>{activeRoom.index}</span>
              <span>{activeRoom.title}</span>
              <span className="text-[var(--copper)]">READ →</span>
            </button>
          ) : (
            <aside
              ref={panelRef}
              tabIndex={-1}
              aria-live="polite"
              aria-label={`Chapter ${activeRoom.index}: ${activeRoom.title}`}
              className="pointer-events-auto w-full md:w-[356px] lg:w-[392px] max-h-[58vh] md:max-h-[calc(100%-1rem)] overflow-y-auto record-scroll bg-[var(--surface)]/92 backdrop-blur-md border border-[var(--line)] border-t-2 border-t-[var(--copper)] px-4 py-4 md:px-5 md:py-5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)]"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="dossier-mono-label" style={{ color: activeAccent }}>
                    CHAPTER {activeRoom.index} / {activeRoom.place.toUpperCase()}
                  </span>
                  <span aria-hidden="true" className="text-[var(--line-strong)] font-mono text-[11px]">
                    ·
                  </span>
                  <span className="dossier-mono-label text-[var(--ink-50)]">
                    {activeRoom.year}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsPanelExpanded((prev) => !prev)}
                    aria-expanded={isPanelExpanded}
                    className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--ink-50)] hover:text-[var(--ink)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)]"
                  >
                    {isPanelExpanded ? 'LESS' : 'MORE'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsPanelOpen(false)}
                    aria-label="Hide chapter panel"
                    className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--ink-50)] hover:text-[var(--ink)] px-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)]"
                  >
                    ×
                  </button>
                </div>
              </div>

              <h2 className="mt-2 text-[24px] md:text-[28px] leading-[1.12] font-medium tracking-[-0.02em] text-[var(--ink)]">
                {activeRoom.title}
              </h2>

              <p className="mt-1 font-serif italic text-[17px] md:text-[18px] leading-[1.3] text-[var(--ink-70)]">
                {activeRoom.subtitle}
              </p>

              {activeRoom.guide && (
                <p className="mt-3 border-l-2 border-[var(--copper)] pl-3 font-serif italic text-[17px] leading-[1.34] text-[var(--ink)]">
                  ON THE WALL — &quot;{activeRoom.guide}&quot;
                </p>
              )}

              <div className="mt-3 space-y-2.5 text-[14.5px] md:text-[15px] leading-[1.6] text-[var(--ink-70)]">
                {activeRoom.body.map((paragraph, pIdx) => (
                  <p key={pIdx}>{paragraph}</p>
                ))}
              </div>

              {isPanelExpanded && (
                <div className="mt-4 pt-3 border-t border-[var(--line)] space-y-2.5">
                  <div className="flex items-baseline gap-3">
                    <span
                      className="text-[24px] leading-none font-medium tabular-nums shrink-0"
                      style={{ color: activeAccent }}
                    >
                      {activeRoom.stat.value}
                    </span>
                    <span className="font-mono text-[10.5px] leading-[1.35] uppercase tracking-[0.12em] text-[var(--ink-70)]">
                      {activeRoom.stat.label}
                    </span>
                  </div>

                  <p className="font-mono text-[10px] leading-[1.5] uppercase tracking-[0.1em] text-[var(--ink-50)]">
                    ON THE WALL — {activeRoom.objects.join(' · ')}
                  </p>
                </div>
              )}

              <div className="mt-4 pt-3 border-t border-[var(--line)] flex flex-wrap items-center justify-between gap-3">
                <Link
                  href="/journey/v2"
                  className="inline-flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.14em] text-[var(--ink-50)] hover:text-[var(--copper)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)]"
                >
                  v2 — the room walk-through →
                </Link>

                {activeIndex === rooms.length - 1 && (
                  <Link
                    href={meta.end.href}
                    className="inline-flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.14em] text-[var(--copper)] hover:text-[var(--ink)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)]"
                  >
                    {meta.end.label} →
                  </Link>
                )}
              </div>
            </aside>
          )}
        </div>
      </section>
    </div>
  );
}
