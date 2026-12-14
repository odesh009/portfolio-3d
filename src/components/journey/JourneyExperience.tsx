'use client';

import {
  Component,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import type { ReactNode } from 'react';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import Link from 'next/link';
import {
  JourneyContent,
  ROOM_ACCENT_HEX,
} from '@/lib/journeyContent';
import { getPhotoDimensions } from '@/lib/photographyContent';
import type { PhotographyFrame } from '@/lib/photographyContent';
import { useDeviceTier } from '@/hooks/useDeviceTier';
import {
  buildGalleryPieces,
  getPieceAriaLabel,
  IDLE_CRAWL_SPEED,
  IDLE_DELAY_MS,
  nearestEquivalentAngle,
  STATION_START_ANGLE,
  type GalleryPiece,
} from '@/three/gallery/galleryLayout';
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
  if (typeof window === 'undefined') return false;
  return document.hidden;
}

function subscribeDocHidden(cb: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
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

/** The ring's progress: a 40 px dial, one 2 px tick per station. */
function TickRing({ total, active }: { total: number; active: number }) {
  if (total <= 0) return null;
  const activeIndex = ((active % total) + total) % total;

  return (
    <div className="flex shrink-0 items-center gap-1.5">
      <svg
        width="40"
        height="40"
        viewBox="0 0 40 40"
        role="img"
        aria-label={`Station ${activeIndex + 1} of ${total}`}
        className="shrink-0"
      >
        <circle
          cx="20"
          cy="20"
          r="18.5"
          fill="none"
          stroke="var(--line)"
          strokeWidth="1"
        />
        {Array.from({ length: total }, (_, index) => {
          const isActive = index === activeIndex;
          return (
            <line
              key={index}
              x1="20"
              y1="1.5"
              x2="20"
              y2="4.5"
              transform={`rotate(${(index / total) * 360} 20 20)`}
              stroke={isActive ? 'var(--copper)' : 'var(--line)'}
              strokeWidth="2"
              strokeLinecap="butt"
            />
          );
        })}
      </svg>
      <span
        aria-hidden="true"
        className="font-mono text-[10px] leading-none tabular-nums text-[var(--ink-50)]"
      >
        {String(activeIndex + 1).padStart(2, '0')}
      </span>
    </div>
  );
}

export function JourneyExperience({ content, photos }: JourneyExperienceProps) {
  const { meta, rooms } = content;

  const stageRef = useRef<HTMLElement>(null);
  /** Radians along the ring: input writes the target, the scene damps it. */
  const targetWalkRef = useRef(STATION_START_ANGLE);
  const currentWalkRef = useRef(STATION_START_ANGLE);
  const lastInputAtRef = useRef(0);

  const tier = useDeviceTier();
  const isHidden = useSyncExternalStore(subscribeDocHidden, getDocHidden, () => false);
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotion,
    () => false
  );
  const isMobile = useSyncExternalStore(subscribeResize, getIsMobile, () => false);

  const pieces = useMemo(() => buildGalleryPieces(rooms, photos), [rooms, photos]);

  const [shouldMount, setShouldMount] = useState(false);
  const [hasFirstFrame, setHasFirstFrame] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [isInView, setIsInView] = useState(true);
  const [drawCalls, setDrawCalls] = useState(0);

  const [activeIndex, setActiveIndex] = useState(0);
  const [focusedPieceIndex, setFocusedPieceIndex] = useState<number | null>(null);

  const use3D = tier !== 'none' && !hasError && !reducedMotion;
  const isStill = tier === 'still';
  const isHighTier = !isStill && (tier === 'high' || (tier === 'low' && !isMobile));

  /** Stamp the idle timer; any drag, wheel, key or click restarts the pause. */
  const registerInput = useCallback(() => {
    lastInputAtRef.current = performance.now();
  }, []);

  // Pause rendering when the ring is scrolled off-screen.
  useEffect(() => {
    if (!use3D) return;
    const element = stageRef.current;
    if (!element || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsInView(entry.isIntersecting);
      },
      { threshold: 0.01 }
    );
    observer.observe(element);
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

  // Idle crawl: 0.0016 rad/s after 1.2 s of quiet, paused while a card is open
  // or the ring is off-screen. Any keydown, pointerdown or wheel restarts it.
  useEffect(() => {
    if (
      !use3D ||
      isStill ||
      reducedMotion ||
      focusedPieceIndex !== null ||
      !isInView ||
      isHidden ||
      pieces.length === 0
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
      if (now - lastInputAtRef.current >= IDLE_DELAY_MS) {
        targetWalkRef.current += IDLE_CRAWL_SPEED * dt;
      }
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [
    use3D,
    isStill,
    reducedMotion,
    focusedPieceIndex,
    isInView,
    isHidden,
    pieces.length,
  ]);

  const activePiece: GalleryPiece | undefined = pieces[activeIndex] ?? pieces[0];
  const focusedPiece =
    focusedPieceIndex !== null ? pieces[focusedPieceIndex] : undefined;

  const focusPiece = useCallback(
    (index: number) => {
      registerInput();
      const piece = pieces[index];
      if (!piece) return;

      if (focusedPieceIndex === index) {
        setFocusedPieceIndex(null);
        return;
      }

      targetWalkRef.current = nearestEquivalentAngle(
        piece.angle,
        targetWalkRef.current
      );
      setActiveIndex(index);
      setFocusedPieceIndex(index);
    },
    [pieces, focusedPieceIndex, registerInput]
  );

  const closeFocus = useCallback(() => {
    registerInput();
    setFocusedPieceIndex(null);
  }, [registerInput]);

  const stepPiece = useCallback(
    (delta: number) => {
      registerInput();
      const count = pieces.length;
      if (count === 0) return;

      const base = focusedPieceIndex ?? activeIndex;
      const next = ((base + delta) % count + count) % count;
      const piece = pieces[next];
      targetWalkRef.current = nearestEquivalentAngle(
        piece.angle,
        targetWalkRef.current
      );
      setActiveIndex(next);
      if (focusedPieceIndex !== null) setFocusedPieceIndex(next);
    },
    [pieces, focusedPieceIndex, activeIndex, registerInput]
  );

  const jumpToPiece = useCallback(
    (index: number) => {
      registerInput();
      const count = pieces.length;
      if (count === 0) return;
      const next = ((index % count) + count) % count;
      const piece = pieces[next];
      targetWalkRef.current = nearestEquivalentAngle(
        piece.angle,
        targetWalkRef.current
      );
      setActiveIndex(next);
      if (focusedPieceIndex !== null) setFocusedPieceIndex(next);
    },
    [pieces, focusedPieceIndex, registerInput]
  );

  const handleActiveIndexChange = useCallback((index: number) => {
    if (index >= 0) setActiveIndex(index);
  }, []);

  // Any walking gesture returns from a clicked piece to the ring.
  const handleMotionInput = useCallback(() => {
    registerInput();
    setFocusedPieceIndex(null);
  }, [registerInput]);

  // Keyboard: arrows step station to station, Home/End jump, Escape closes.
  // Every keydown also cancels the idle crawl, even a key that does nothing.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      registerInput();

      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (event.key === 'ArrowRight') {
        event.preventDefault();
        stepPiece(1);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        stepPiece(-1);
      } else if (event.key === 'Home') {
        event.preventDefault();
        jumpToPiece(0);
      } else if (event.key === 'End') {
        event.preventDefault();
        jumpToPiece(pieces.length - 1);
      } else if (event.key === 'Escape') {
        setFocusedPieceIndex(null);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pieces.length, stepPiece, jumpToPiece, registerInput]);

  const handleFirstFrame = useCallback(() => {
    setHasFirstFrame(true);
  }, []);

  const handleError = useCallback(() => {
    setHasError(true);
  }, []);

  const stageClass =
    'relative h-[calc(100vh-4rem)] h-[calc(100dvh-4rem)] w-full overflow-hidden bg-[#0B0C0E]';

  return (
    <div className="relative bg-[var(--ground)] text-[var(--ink)]">
      <section
        ref={stageRef}
        aria-label="The night ring gallery walk"
        data-journey-calls={drawCalls}
        data-journey-pieces={pieces.length}
        className={stageClass}
      >
        <h1 className="sr-only">{meta.title}</h1>
        <p className="sr-only">
          An endless ring of chapter posters and photographs inside a dark room,
          lit by pooled copper light. Scroll, swipe or drag to drift around the
          ring; click a piece to face it and open its card. The walk never ends.
        </p>

        <div
          role="region"
          aria-roledescription="interactive 3D gallery ring"
          aria-label="The night ring"
          tabIndex={0}
          onPointerDown={registerInput}
          onWheel={registerInput}
          className="absolute inset-0 focus-visible:outline-none"
        >
          <div aria-hidden="true" className="absolute inset-0 bg-[#0B0C0E]" />

          {use3D ? (
            shouldMount && (
              <div
                className={`absolute inset-0 transition-opacity duration-300 ease-out ${
                  hasFirstFrame || isStill ? 'opacity-100' : 'opacity-0'
                }`}
              >
                <GalleryErrorBoundary onError={handleError}>
                  <GalleryWallScene
                    pieces={pieces}
                    targetWalkRef={targetWalkRef}
                    currentWalkRef={currentWalkRef}
                    activeIndex={activeIndex}
                    focusedPieceIndex={focusedPieceIndex}
                    isHighTier={isHighTier}
                    isStill={isStill}
                    paused={!isInView || isHidden}
                    reducedMotion={reducedMotion}
                    onActiveIndexChange={handleActiveIndexChange}
                    onMotionInput={handleMotionInput}
                    onPointerInteract={registerInput}
                    onPieceClick={focusPiece}
                    onFirstFrame={handleFirstFrame}
                    onDrawCalls={setDrawCalls}
                    onError={handleError}
                  />
                </GalleryErrorBoundary>
              </div>
            )
          ) : (
            <GalleryStaticWall
              pieces={pieces}
              activeIndex={activeIndex}
              onSelect={focusPiece}
            />
          )}

          {/* Bottom-left: the ring's own names, in the site's language. */}
          <div className="pointer-events-none absolute bottom-[5.625rem] left-4 right-4 z-30 md:bottom-[2.375rem] md:left-8 md:right-auto md:w-[32rem]">
            {focusedPiece ? (
              <aside
                aria-label={
                  focusedPiece.kind === 'chapter'
                    ? `Chapter ${focusedPiece.room.index}: ${focusedPiece.room.title}`
                    : `Photograph: ${focusedPiece.frame.caption}`
                }
                className="pointer-events-auto max-h-[calc(100dvh-13rem)] overflow-y-auto border-t border-[var(--line)] bg-[var(--ground)]/95 px-4 py-4 backdrop-blur-md md:px-5 md:py-5"
              >
                <div className="flex items-start justify-between gap-4">
                  <p className="dossier-mono-label text-[var(--copper)]">
                    {focusedPiece.kicker}
                  </p>
                  <button
                    type="button"
                    onClick={closeFocus}
                    aria-label={
                      focusedPiece.kind === 'chapter'
                        ? 'Close chapter card'
                        : 'Close photograph card'
                    }
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[var(--line)] font-mono text-[13px] leading-none text-[var(--ink-50)] transition-colors hover:border-[var(--line-strong)] hover:text-[var(--ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)]"
                  >
                    ×
                  </button>
                </div>

                <h2
                  aria-live="polite"
                  className="mt-2 font-serif italic text-[34px] leading-[1.02] tracking-[-0.01em] text-[var(--ink)]"
                >
                  {focusedPiece.title}
                </h2>

                {focusedPiece.kind === 'chapter' ? (
                  <ChapterPieceCard piece={focusedPiece} />
                ) : (
                  <PhotoPieceCard piece={focusedPiece} />
                )}
              </aside>
            ) : (
              <div>
                <p className="dossier-mono-label mb-1 text-[var(--copper)]">
                  {activePiece?.kicker ?? 'THE JOURNEY'}
                </p>
                <h2
                  aria-live="polite"
                  className="mb-1.5 font-serif italic text-[34px] leading-[1.02] tracking-[-0.01em] text-[var(--ink)]"
                >
                  {activePiece?.title ?? meta.title}
                </h2>
                <p className="mb-2 font-mono text-[10px] uppercase leading-[1.5] tracking-[0.14em] text-[var(--ink-50)]">
                  DRAG OR SCROLL — THE RING DOES NOT END
                </p>
              </div>
            )}
          </div>

          {/* Bottom-right: two 44 px circles and the tick ring. */}
          <div className="absolute bottom-5 right-4 z-40 flex items-center gap-3 md:bottom-7 md:right-8">
            <button
              type="button"
              onClick={() => stepPiece(-1)}
              aria-label="Previous piece"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--line)] font-mono text-[15px] leading-none text-[var(--ink-70)] transition-colors hover:border-[var(--line-strong)] hover:text-[var(--ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ground)]"
            >
              ←
            </button>
            <button
              type="button"
              onClick={() => stepPiece(1)}
              aria-label="Next piece"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--line)] font-mono text-[15px] leading-none text-[var(--ink-70)] transition-colors hover:border-[var(--line-strong)] hover:text-[var(--ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ground)]"
            >
              →
            </button>
            <TickRing total={pieces.length} active={activeIndex} />
          </div>

          {/* Screen-reader route to the same look-closer action as a piece. */}
          <div className="sr-only">
            {pieces.map((piece, index) => (
              <button
                key={piece.id}
                type="button"
                data-gallery-open={index}
                onClick={() => focusPiece(index)}
              >
                Look closer at {getPieceAriaLabel(piece)}
              </button>
            ))}
          </div>
        </div>

        {/* Crawler-readable copy for every chapter and photograph. */}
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
            <section aria-label="Photographs on the wall">
              {photos.map((photo) => (
                <p key={photo.id}>{photo.alt}</p>
              ))}
            </section>
          )}
        </div>
      </section>
    </div>
  );
}

function ChapterPieceCard({
  piece,
}: {
  piece: Extract<GalleryPiece, { kind: 'chapter' }>;
}) {
  const accent = ROOM_ACCENT_HEX[piece.room.accent] ?? 'var(--copper)';

  return (
    <>
      <p className="mt-1 font-serif italic text-[17px] leading-[1.3] text-[var(--ink-70)]">
        {piece.room.subtitle}
      </p>

      {piece.room.guide && (
        <p className="mt-3 border-l-2 border-[var(--copper)] pl-3 font-serif italic text-[16px] leading-[1.35] text-[var(--ink-70)]">
          ON THE WALL — &quot;{piece.room.guide}&quot;
        </p>
      )}

      <div className="mt-3 space-y-2 text-[14px] leading-[1.6] text-[var(--ink-70)]">
        {piece.room.body.map((paragraph, index) => (
          <p key={index}>{paragraph}</p>
        ))}
      </div>

      <div className="mt-4 border-t border-[var(--line)] pt-3">
        <div className="flex items-baseline gap-3">
          <span
            className="shrink-0 text-[24px] font-medium leading-none tabular-nums"
            style={{ color: accent }}
          >
            {piece.room.stat.value}
          </span>
          <span className="font-mono text-[10.5px] uppercase leading-[1.35] tracking-[0.12em] text-[var(--ink-50)]">
            {piece.room.stat.label}
          </span>
        </div>
        <p className="mt-2 font-mono text-[9.5px] uppercase leading-[1.5] tracking-[0.1em] text-[var(--ink-50)]">
          ON THE WALL — {piece.room.objects.join(' · ')}
        </p>
      </div>
    </>
  );
}

function PhotoPieceCard({
  piece,
}: {
  piece: Extract<GalleryPiece, { kind: 'photo' }>;
}) {
  const dimensions = getPhotoDimensions(piece.frame);

  return (
    <>
      <div
        className="relative mt-3 border"
        style={{ borderColor: 'rgba(201, 122, 70, 0.75)' }}
      >
        <Image
          src={piece.frame.webp ?? piece.frame.src}
          alt={piece.frame.alt}
          width={dimensions.width}
          height={dimensions.height}
          sizes="(max-width: 768px) 90vw, 432px"
          className="h-auto w-full object-cover"
        />
      </div>

      <p className="mt-3 text-[13.5px] leading-[1.55] text-[var(--ink-70)]">
        {piece.frame.alt}
      </p>

      <div className="mt-4 flex items-center justify-between gap-3 border-t border-[var(--line)] pt-3">
        <Link
          href="/photography"
          className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--copper)] transition-colors hover:text-[var(--ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)]"
        >
          THE PHOTOGRAPHY ROOM →
        </Link>
        <span className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-[var(--ink-50)]">
          {String(piece.photoIndex + 1).padStart(2, '0')}
        </span>
      </div>
    </>
  );
}
