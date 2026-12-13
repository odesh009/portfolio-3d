'use client';

import {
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
import { GalleryStaticWall } from './GalleryStaticWall';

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
      return 'var(--gallery-poster-green)';
    case 'graphite':
      return 'var(--gallery-ink-70)';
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
  const regionRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const captionBlockRef = useRef<HTMLDivElement>(null);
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
  const [isPanelOpen, setIsPanelOpen] = useState(false);

  const use3D = tier !== 'none' && !hasError;
  const isStill = tier === 'still' || reducedMotion;
  const isHighTier = !isStill && (tier === 'high' || (tier === 'low' && !isMobile));

  // Pause rendering when scrolled off-screen.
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

  // Mount WebGL after first paint.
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

  const moveToChapter = useCallback(
    (index: number, fromKeyboard: boolean) => {
      const clamped = Math.min(rooms.length - 1, Math.max(0, index));
      targetSRef.current = getPrintStopS(clamped, rooms.length);
      setActiveIndex(clamped);
      setFocusedPrintIndex(clamped);
      setKeyboardFocusVisible(fromKeyboard);
    },
    [rooms.length]
  );

  const stepChapter = useCallback(
    (delta: number, fromKeyboard = false) => {
      moveToChapter(activeIndex + delta, fromKeyboard);
    },
    [activeIndex, moveToChapter]
  );

  const handlePrintClick = useCallback(
    (index: number) => {
      const clamped = Math.min(rooms.length - 1, Math.max(0, index));
      targetSRef.current = getPrintStopS(clamped, rooms.length);
      setActiveIndex(clamped);
      setFocusedPrintIndex(clamped);
      setKeyboardFocusVisible(false);
      setIsPanelOpen(true);
    },
    [rooms.length]
  );

  const handlePointerInteract = useCallback(() => {
    setKeyboardFocusVisible(false);
  }, []);

  const handleMotionInput = useCallback(() => {
    setKeyboardFocusVisible(false);
  }, []);

  const handleActiveIndexChange = useCallback(
    (index: number) => {
      setActiveIndex(index);
    },
    []
  );

  const handleClosePanel = useCallback(() => {
    setIsPanelOpen(false);
    setFocusedPrintIndex(null);
  }, []);

  // Keyboard navigation: ArrowLeft/ArrowRight step one print; Home/End jump.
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
        stepChapter(1, true);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepChapter(-1, true);
      } else if (e.key === 'Home') {
        e.preventDefault();
        moveToChapter(0, true);
      } else if (e.key === 'End') {
        e.preventDefault();
        moveToChapter(rooms.length - 1, true);
      } else if (e.key === 'Escape') {
        setKeyboardFocusVisible(false);
        handleClosePanel();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [use3D, rooms.length, moveToChapter, stepChapter, handleClosePanel]);

  const handleFirstFrame = useCallback(() => {
    setHasFirstFrame(true);
  }, []);

  // The scene reports the lowest print edge crossing the caption band. Write
  // it straight to the region's custom properties: no React render per frame.
  const handlePrintBottomChange = useCallback((bottomCssPx: number) => {
    regionRef.current?.style.setProperty(
      '--gallery-print-bottom',
      `${Math.round(bottomCssPx)}px`
    );
  }, []);

  // Keep the caption's measured height available to the clamp formula.
  useEffect(() => {
    const block = captionBlockRef.current;
    const region = regionRef.current;
    if (!block || !region) return;

    const sync = () => {
      region.style.setProperty('--gallery-caption-height', `${block.offsetHeight}px`);
    };

    sync();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', sync, { passive: true });
      return () => window.removeEventListener('resize', sync);
    }
    const observer = new ResizeObserver(sync);
    observer.observe(block);
    return () => observer.disconnect();
  }, []);

  const handleError = useCallback(() => {
    setHasError(true);
  }, []);

  const activeRoom = rooms[activeIndex] ?? rooms[0];
  const activeAccent = getAccentCssVar(activeRoom.accent);
  const isFirstChapter = activeIndex === 0;
  const isLastChapter = activeIndex === rooms.length - 1;

  return (
    <div className="relative bg-[var(--gallery-wall)] text-[var(--gallery-ink)]">
      <section
        ref={stageRef}
        aria-label="The journey gallery wall"
        data-journey-calls={drawCalls}
        className="relative h-[calc(100vh-4rem)] h-[calc(100dvh-4rem)] w-full overflow-hidden bg-[var(--gallery-wall)]"
      >
        <h1 className="sr-only">{meta.title}</h1>
        <p className="sr-only">
          A curved, daylit gallery wall with seven printed chapters from School and
          College through Hardware, Coding, Cloud, Agents and Rooftop Farming. Swipe or
          drag to walk along the wall, click a print to read its copy, or use the Left and
          Right arrow keys.
        </p>

        {/* Chapter strip, kept dark so the site nav flows into it. */}
        <div className="relative z-20 border-b border-[var(--line)] bg-[var(--ground)]">
          <div className="dossier-container flex h-10 items-center justify-between gap-4">
            <div className="flex shrink-0 items-center gap-3">
              <span className="dossier-mono-label text-[var(--copper)]">THE JOURNEY</span>
              <span className="dossier-mono-label tabular-nums text-[var(--ink-50)]">
                {activeRoom.index} / {String(rooms.length).padStart(2, '0')}
              </span>
            </div>

            <nav
              aria-label="Gallery chapters"
              className="flex max-w-[420px] flex-1 items-center gap-1.5"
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
                    onClick={() => moveToChapter(idx, false)}
                    aria-current={isActive ? 'step' : undefined}
                    aria-label={`Chapter ${room.index}: ${room.title}`}
                    title={`${room.index} · ${room.title}`}
                    className="group flex flex-1 items-center py-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ground)]"
                  >
                    <span
                      className={`block w-full transition-all duration-200 ${
                        isActive
                          ? 'h-[3px] bg-[var(--copper)]'
                          : 'h-[2px] bg-[var(--ink-30)] group-hover:bg-[var(--ink-50)]'
                      }`}
                    />
                  </button>
                );
              })}
            </nav>

            <span className="dossier-mono-label hidden shrink-0 text-[var(--ink-50)] md:inline">
              {isStill ? 'SELECT A PRINT' : 'DRAG OR SWIPE'}
            </span>
          </div>
        </div>

        <div
          ref={regionRef}
          role="region"
          aria-roledescription="interactive 3D gallery wall"
          aria-label="Curved gallery wall"
          tabIndex={0}
          className="absolute inset-x-0 bottom-0 top-10 focus-visible:outline-none"
        >
          {/* Light plaster backdrop before the canvas's first frame. */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 80% 65% at 50% 38%, var(--gallery-card) 0%, var(--gallery-wall) 58%, var(--gallery-floor) 100%)',
            }}
          />

          {use3D ? (
            shouldMount && (
              <div
                className={`absolute inset-0 transition-opacity duration-300 ease-out ${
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
                    onPrintBottomChange={handlePrintBottomChange}
                    onFirstFrame={handleFirstFrame}
                    onDrawCalls={setDrawCalls}
                    onError={handleError}
                  />
                </GalleryErrorBoundary>
              </div>
            )
          ) : (
            <GalleryStaticWall
              rooms={rooms}
              activeIndex={activeIndex}
              onSelect={handlePrintClick}
            />
          )}

          {/* Always-on caption, moved off the poster into the bare left third:
              kicker, title and hint left-aligned at 6% and 300 px wide. The
              column is centred at 90% of the stage height, in the floor band,
              and nothing is drawn on the right. */}
          <div className="pointer-events-none absolute left-[6%] top-[90%] z-30 w-[300px] max-w-[88%] -translate-y-1/2">
            <div
              ref={captionBlockRef}
              className="relative flex w-full flex-col items-start text-left"
            >
              <p className="relative font-mono text-[11px] uppercase leading-none tracking-[0.16em] text-[var(--copper)]">
                CHAPTER {activeRoom.index} · {activeRoom.place.toUpperCase()}
              </p>
              <h2
                aria-live="polite"
                className="relative mt-[3px] font-serif text-[clamp(34px,2.8vw,40px)] italic leading-[1.02] tracking-[-0.01em] text-[var(--gallery-ink)]"
              >
                {activeRoom.title}
              </h2>
              <p className="relative mt-[3px] font-mono text-[11px] uppercase leading-none tracking-[0.14em] text-[var(--gallery-ink-50)]">
                SWIPE TO WALK ROUND · CLICK A PRINT TO LOOK CLOSER
              </p>

              <div className="pointer-events-none relative mt-3 flex items-center justify-start gap-3">
                <button
                  type="button"
                  onClick={() => stepChapter(-1)}
                  disabled={isFirstChapter}
                  aria-label="Previous chapter"
                  className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full border border-[var(--gallery-ink-30)] text-[var(--gallery-ink)] transition-colors hover:border-[var(--copper)] hover:text-[var(--copper)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--gallery-wall)] disabled:cursor-default disabled:opacity-30 disabled:hover:border-[var(--gallery-ink-30)] disabled:hover:text-[var(--gallery-ink)]"
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M10 3.5L5.5 8L10 12.5"
                      stroke="currentColor"
                      strokeWidth="1.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
                <button
                  type="button"
                  onClick={() => stepChapter(1)}
                  disabled={isLastChapter}
                  aria-label="Next chapter"
                  className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full border border-[var(--gallery-ink-30)] text-[var(--gallery-ink)] transition-colors hover:border-[var(--copper)] hover:text-[var(--copper)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--gallery-wall)] disabled:cursor-default disabled:opacity-30 disabled:hover:border-[var(--gallery-ink-30)] disabled:hover:text-[var(--gallery-ink)]"
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M6 3.5L10.5 8L6 12.5"
                      stroke="currentColor"
                      strokeWidth="1.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
              </div>
            </div>
          </div>

          {/* Chapter card only after a print has been clicked. */}
          {isPanelOpen && focusedPrintIndex !== null && (
            <aside
              ref={panelRef}
              aria-live="polite"
              aria-label={`Chapter ${activeRoom.index}: ${activeRoom.title}`}
              className="absolute bottom-6 right-6 z-40 max-h-[calc(100%-3rem)] w-[calc(100vw-3rem)] max-w-[46ch] overflow-y-auto rounded-[18px] border border-[var(--gallery-line)] border-t-2 border-t-[var(--copper)] bg-[var(--gallery-card)] p-5 text-[var(--gallery-ink)] shadow-xl"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="dossier-mono-label" style={{ color: activeAccent }}>
                    CHAPTER {activeRoom.index} / {activeRoom.place.toUpperCase()}
                  </span>
                  <span aria-hidden="true" className="font-mono text-[11px] text-[var(--gallery-line)]">
                    ·
                  </span>
                  <span className="dossier-mono-label text-[var(--gallery-ink-50)]">
                    {activeRoom.year}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleClosePanel}
                  aria-label="Close chapter card"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-mono text-[16px] leading-none text-[var(--gallery-ink-50)] transition-colors hover:bg-[var(--gallery-line)] hover:text-[var(--gallery-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)]"
                >
                  ×
                </button>
              </div>

              <h2 className="mt-2 text-[24px] leading-[1.1] tracking-[-0.02em] text-[var(--gallery-ink)] md:text-[27px]">
                {activeRoom.title}
              </h2>

              <p className="mt-1 font-serif text-[18px] italic leading-[1.3] text-[var(--gallery-ink-70)]">
                {activeRoom.subtitle}
              </p>

              {activeRoom.guide && (
                <p className="mt-3 border-l-2 border-[var(--copper)] pl-3 font-serif text-[17px] italic leading-[1.34] text-[var(--gallery-ink)]">
                  ON THE WALL — &quot;{activeRoom.guide}&quot;
                </p>
              )}

              <div className="mt-3 space-y-2.5 text-[14.5px] leading-[1.6] text-[var(--gallery-ink-70)]">
                {activeRoom.body.map((paragraph, pIdx) => (
                  <p key={pIdx}>{paragraph}</p>
                ))}
              </div>

              <div className="mt-4 border-t border-[var(--gallery-line)] pt-3">
                <div className="flex items-baseline gap-3">
                  <span
                    className="shrink-0 text-[24px] font-medium leading-none tabular-nums"
                    style={{ color: activeAccent }}
                  >
                    {activeRoom.stat.value}
                  </span>
                  <span className="font-mono text-[10.5px] uppercase leading-[1.35] tracking-[0.12em] text-[var(--gallery-ink-70)]">
                    {activeRoom.stat.label}
                  </span>
                </div>
                <p className="mt-2 font-mono text-[10px] uppercase leading-[1.5] tracking-[0.1em] text-[var(--gallery-ink-50)]">
                  ON THE WALL — {activeRoom.objects.join(' · ')}
                </p>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--gallery-line)] pt-3">
                <Link
                  href="/journey/v2"
                  className="inline-flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.14em] text-[var(--gallery-ink-50)] transition-colors hover:text-[var(--copper)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)]"
                >
                  v2 — the room walk-through →
                </Link>

                {isLastChapter && (
                  <Link
                    href={meta.end.href}
                    className="inline-flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.14em] text-[var(--copper)] transition-colors hover:text-[var(--gallery-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)]"
                  >
                    {meta.end.label} →
                  </Link>
                )}
              </div>
            </aside>
          )}

          {/* Screen-reader route to the same look-closer action as a print. */}
          <div className="sr-only">
            {rooms.map((room, idx) => (
              <button
                key={room.id}
                type="button"
                data-gallery-open={idx}
                onClick={() => handlePrintClick(idx)}
              >
                Look closer at chapter {room.index}: {room.title}
              </button>
            ))}
          </div>
        </div>

        {/* Crawler-readable copy for every chapter, independent of the canvas. */}
        <div className="sr-only">
          <h2>{meta.title} — chapters</h2>
          <p>{meta.standfirst}</p>
          {rooms.map((room) => (
            <article key={room.id}>
              <h3>
                Chapter {room.index}: {room.title}
              </h3>
              <p>{room.subtitle}</p>
              {room.guide && <p>On the wall — &quot;{room.guide}&quot;</p>}
              {room.body.map((paragraph, pIdx) => (
                <p key={pIdx}>{paragraph}</p>
              ))}
              <p>
                {room.stat.value} — {room.stat.label}
              </p>
              <p>On the wall — {room.objects.join(', ')}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
