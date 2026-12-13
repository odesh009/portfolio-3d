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
import { PhotographyFrame } from '@/lib/photographyContent';
import { useDeviceTier } from '@/hooks/useDeviceTier';
import {
  clampWalk,
  getPrintWalkForIndex,
  PHOTO_HANGS,
  POSTER_PITCH,
} from '@/three/gallery/galleryLayout';
import { GalleryStaticWall } from './GalleryStaticWall';

const HUNG_PHOTO_IDS = new Set(PHOTO_HANGS.map((hang) => hang.frameId));

const GalleryWallScene = dynamic(() => import('@/three/gallery/GalleryWallScene'), {
  ssr: false,
});

/**
 * Idle auto-walk: 1.2 s without a drag, wheel or key and targetWalk creeps
 * forward at 0.09 station units/s. One station unit is the 3.6 m poster pitch,
 * so the camera moves ≈0.324 m/s and a piece passes the overlay title about
 * every 11 s. Any pointer-down, wheel or keydown stamps lastInputAtRef through
 * registerInput, so the walk stops instantly and the timer restarts on the
 * next input. An open chapter card still suspends it; a focused print is not
 * input and no longer gates the walk.
 */
const AUTO_WALK_IDLE_MS = 1200;
const AUTO_WALK_UNITS_PER_SECOND = 0.09;
const AUTO_WALK_SPEED = AUTO_WALK_UNITS_PER_SECOND * POSTER_PITCH;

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
  photos: PhotographyFrame[];
}

export function JourneyExperience({ content, photos }: JourneyExperienceProps) {
  const { meta, rooms } = content;

  const stageRef = useRef<HTMLElement>(null);
  const targetWalkRef = useRef(0);
  const currentWalkRef = useRef(0);
  /** Timestamp of the last drag, wheel, pointer-down or key. */
  const lastInputAtRef = useRef(0);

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

  // No-WebGL and reduced-motion both keep the designed static DOM hang.
  const use3D = tier !== 'none' && !hasError && !reducedMotion;
  const isStill = tier === 'still';
  const isHighTier = !isStill && (tier === 'high' || (tier === 'low' && !isMobile));

  /** Stamp the idle timer; the auto-walk loop reads this ref every frame. */
  const registerInput = useCallback(() => {
    lastInputAtRef.current = performance.now();
  }, []);

  // Pause rendering when the gallery is scrolled off-screen.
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

  // Idle auto-walk. Only the walk ref is written per frame; the scene's
  // active-index callback moves the overlay title as pieces are passed.
  useEffect(() => {
    if (
      !use3D ||
      isStill ||
      reducedMotion ||
      isPanelOpen ||
      !isInView ||
      isHidden
    ) {
      return;
    }

    if (lastInputAtRef.current === 0) {
      lastInputAtRef.current = performance.now();
    }

    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      if (now - lastInputAtRef.current >= AUTO_WALK_IDLE_MS) {
        targetWalkRef.current = clampWalk(
          targetWalkRef.current + AUTO_WALK_SPEED * dt
        );
      }
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [
    use3D,
    isStill,
    reducedMotion,
    isPanelOpen,
    isInView,
    isHidden,
  ]);

  const moveToChapter = useCallback(
    (index: number, fromKeyboard: boolean) => {
      registerInput();
      const clamped = Math.min(rooms.length - 1, Math.max(0, index));
      targetWalkRef.current = getPrintWalkForIndex(clamped);
      setActiveIndex(clamped);
      setFocusedPrintIndex(clamped);
      setKeyboardFocusVisible(fromKeyboard);
    },
    [rooms.length, registerInput]
  );

  const stepChapter = useCallback(
    (delta: number, fromKeyboard = false) => {
      const current = focusedPrintIndex ?? activeIndex;
      moveToChapter(current + delta, fromKeyboard);
    },
    [activeIndex, focusedPrintIndex, moveToChapter]
  );

  const handlePrintClick = useCallback(
    (index: number) => {
      registerInput();
      const clamped = Math.min(rooms.length - 1, Math.max(0, index));
      targetWalkRef.current = getPrintWalkForIndex(clamped);
      setActiveIndex(clamped);
      setKeyboardFocusVisible(false);

      const isClosing = isPanelOpen && focusedPrintIndex === clamped;
      if (isClosing) {
        // Return to the station at the print, not to wherever the walk happened
        // to be when the card was opened; the camera eases out of the focus.
        currentWalkRef.current = getPrintWalkForIndex(clamped);
        setIsPanelOpen(false);
        setFocusedPrintIndex(null);
        return;
      }

      setFocusedPrintIndex(clamped);
      setIsPanelOpen(true);
    },
    [rooms.length, isPanelOpen, focusedPrintIndex, registerInput]
  );

  const handlePointerInteract = useCallback(() => {
    registerInput();
    setKeyboardFocusVisible(false);
  }, [registerInput]);

  // Any walking gesture returns from a clicked print to the corridor.
  const handleMotionInput = useCallback(() => {
    registerInput();
    setKeyboardFocusVisible(false);
    setIsPanelOpen(false);
    setFocusedPrintIndex(null);
  }, [registerInput]);

  const handleActiveIndexChange = useCallback((index: number) => {
    setActiveIndex(index);
  }, []);

  const handleClosePanel = useCallback(() => {
    registerInput();
    if (focusedPrintIndex !== null) {
      currentWalkRef.current = getPrintWalkForIndex(focusedPrintIndex);
    }
    setIsPanelOpen(false);
    setFocusedPrintIndex(null);
  }, [focusedPrintIndex, registerInput]);

  // Keyboard navigation: arrows step print to print; Home/End jump.
  useEffect(() => {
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

      // Any key is input: it stops the idle walk immediately.
      registerInput();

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
  }, [rooms.length, moveToChapter, stepChapter, handleClosePanel, registerInput]);

  const handleFirstFrame = useCallback(() => {
    setHasFirstFrame(true);
  }, []);

  const handleError = useCallback(() => {
    setHasError(true);
  }, []);

  const activeRoom = rooms[activeIndex] ?? rooms[0];
  const activeAccent = getAccentCssVar(activeRoom.accent);
  const isLastChapter = activeIndex === rooms.length - 1;
  const chromeIndex = focusedPrintIndex ?? activeIndex;

  return (
    <div className="relative bg-[var(--gallery-wall)] text-[var(--gallery-ink)]">
      <section
        ref={stageRef}
        aria-label="The journey two-wall gallery walk"
        data-journey-calls={drawCalls}
        className="relative h-[calc(100vh-4rem)] h-[calc(100dvh-4rem)] w-full overflow-hidden bg-[var(--gallery-wall)]"
      >
        <h1 className="sr-only">{meta.title}</h1>
        <p className="sr-only">
          A daylit corridor with seven chapter posters alternating on two curved walls and
          photographs on the opposite wall at each station. Swipe or drag to walk, click a
          print to look closer, or use the Left and Right arrow keys.
        </p>

        <div
          role="region"
          aria-roledescription="interactive 3D gallery walk"
          aria-label="Two-wall gallery corridor"
          tabIndex={0}
          onPointerDown={registerInput}
          onWheel={registerInput}
          className="absolute inset-0 focus-visible:outline-none"
        >
          {/* Light plaster wash before the canvas's first frame. */}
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
                    photos={photos}
                    targetWalkRef={targetWalkRef}
                    currentWalkRef={currentWalkRef}
                    activeIndex={activeIndex}
                    focusedPrintIndex={focusedPrintIndex}
                    keyboardFocusVisible={keyboardFocusVisible}
                    isMobile={isMobile}
                    isHighTier={isHighTier}
                    isStill={isStill}
                    paused={!isInView || isHidden}
                    reducedMotion={reducedMotion}
                    onActiveIndexChange={handleActiveIndexChange}
                    onMotionInput={handleMotionInput}
                    onPointerInteract={handlePointerInteract}
                    onPrintClick={handlePrintClick}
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

          {/* Bottom-centre collection chrome: kicker, live title, link. */}
          <div className="pointer-events-none absolute bottom-[6%] left-1/2 z-30 w-[min(92vw,640px)] -translate-x-1/2 text-center">
            <p className="font-mono text-[11px] uppercase leading-none tracking-[0.16em] text-[var(--gallery-ink-50)]">
              YOU ARE WALKING PAST
            </p>
            <h2
              aria-live="polite"
              className="mt-1 font-serif text-[40px] font-bold leading-[1.02] tracking-[-0.02em] text-[var(--gallery-ink)]"
            >
              {activeRoom.title}
            </h2>
            <button
              type="button"
              onClick={() => handlePrintClick(chromeIndex)}
              className="pointer-events-auto mt-2 inline-block border-b border-[var(--line)] pb-0.5 font-mono text-[11px] uppercase leading-none tracking-[0.14em] text-[var(--gallery-ink-50)] transition-colors hover:text-[var(--gallery-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)]"
            >
              LOOK CLOSER →
            </button>
          </div>

          {/* Prev/next: right edge, 44 px circles, near the bottom. */}
          <div className="absolute bottom-[13%] right-[6%] z-30 flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => stepChapter(-1)}
              disabled={chromeIndex <= 0}
              aria-label="Previous print"
              className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full border border-[var(--line)] font-mono text-[15px] leading-none text-[var(--gallery-ink-50)] transition-colors hover:bg-[var(--gallery-card)] hover:text-[var(--gallery-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] disabled:cursor-default disabled:opacity-30 disabled:hover:bg-transparent"
            >
              ←
            </button>
            <button
              type="button"
              onClick={() => stepChapter(1)}
              disabled={chromeIndex >= rooms.length - 1}
              aria-label="Next print"
              className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full border border-[var(--line)] font-mono text-[15px] leading-none text-[var(--gallery-ink-50)] transition-colors hover:bg-[var(--gallery-card)] hover:text-[var(--gallery-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] disabled:cursor-default disabled:opacity-30 disabled:hover:bg-transparent"
            >
              →
            </button>
          </div>

          {/* Hint: two right-aligned mono lines, bottom-right. */}
          <p className="pointer-events-none absolute bottom-[4%] right-[6%] z-30 text-right font-mono text-[11px] uppercase leading-[1.6] tracking-[0.14em] text-[var(--gallery-ink-50)]">
            <span className="block">SWIPE TO WALK ROUND</span>
            <span className="block">CLICK A PRINT TO LOOK CLOSER</span>
          </p>

          {/* Chapter card only after a print has been clicked. */}
          {isPanelOpen && focusedPrintIndex !== null && (
            <aside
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
          {photos.length > 0 && (
            <section aria-label="Photographs on the corridor walls">
              {photos
                .filter((photo) => HUNG_PHOTO_IDS.has(photo.id))
                .map((photo) => (
                  <p key={photo.id}>{photo.alt}</p>
                ))}
            </section>
          )}
        </div>
      </section>
    </div>
  );
}
