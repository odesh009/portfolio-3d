'use client';

import {
  Component,
  ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import Link from 'next/link';
import {
  JourneyContent,
  ROOM_ACCENT_HEX,
} from '@/lib/journeyContent';
import { PhotographyFrame, getPhotoDimensions } from '@/lib/photographyContent';
import { useDeviceTier } from '@/hooks/useDeviceTier';
import {
  AUTO_WALK_IDLE_MS,
  AUTO_WALK_SPEED,
  buildGalleryPieces,
  GalleryPiece,
  getCenteredPieceIndex,
  getPieceAriaLabel,
  START_WALK,
  wrapWalk,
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
  /** Metres along the wall: input writes the target, the scene damps it. */
  const targetWalkRef = useRef(wrapWalk(START_WALK));
  const currentWalkRef = useRef(wrapWalk(START_WALK));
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
  const photoCount = useMemo(
    () => pieces.filter((piece) => piece.kind === 'photo').length,
    [pieces]
  );
  const initialActiveIndex = useMemo(() => {
    const index = getCenteredPieceIndex(pieces, START_WALK);
    return index >= 0 ? index : 0;
  }, [pieces]);

  const [shouldMount, setShouldMount] = useState(false);
  const [hasFirstFrame, setHasFirstFrame] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [isInView, setIsInView] = useState(true);
  const [drawCalls, setDrawCalls] = useState(0);

  const [activeIndex, setActiveIndex] = useState(initialActiveIndex);
  const [focusedPieceIndex, setFocusedPieceIndex] = useState<number | null>(null);
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [isListOpen, setIsListOpen] = useState(false);

  // No-WebGL and reduced-motion both keep the designed static hang.
  const use3D = tier !== 'none' && !hasError && !reducedMotion;
  const isStill = tier === 'still';
  const isHighTier = !isStill && (tier === 'high' || (tier === 'low' && !isMobile));

  /** Stamp the idle timer; any drag, wheel, key or click restarts the pause. */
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

  // Idle auto-walk: 0.55 m/s along the parabola after 1.2 s of quiet. Any
  // keydown, pointerdown or wheel cancels it and restarts the timer.
  useEffect(() => {
    if (
      !use3D ||
      isStill ||
      reducedMotion ||
      isPanelOpen ||
      isListOpen ||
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
      if (now - lastInputAtRef.current >= AUTO_WALK_IDLE_MS) {
        targetWalkRef.current = wrapWalk(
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
    isListOpen,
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
      setIsListOpen(false);
      const piece = pieces[index];
      if (!piece) return;

      targetWalkRef.current = piece.u;
      setActiveIndex(index);

      const isClosing = isPanelOpen && focusedPieceIndex === index;
      if (isClosing) {
        setIsPanelOpen(false);
        setFocusedPieceIndex(null);
        return;
      }

      setFocusedPieceIndex(index);
      setIsPanelOpen(true);
    },
    [pieces, isPanelOpen, focusedPieceIndex, registerInput]
  );

  const stepPiece = useCallback(
    (delta: number) => {
      registerInput();
      const count = pieces.length;
      if (count === 0) return;
      const base = focusedPieceIndex ?? activeIndex;
      const next = (base + delta + count) % count;
      targetWalkRef.current = pieces[next].u;
      setActiveIndex(next);
      if (isPanelOpen) {
        setFocusedPieceIndex(next);
      }
    },
    [pieces, focusedPieceIndex, activeIndex, isPanelOpen, registerInput]
  );

  const jumpToPiece = useCallback(
    (index: number) => {
      registerInput();
      const count = pieces.length;
      if (count === 0) return;
      const next = ((index % count) + count) % count;
      targetWalkRef.current = pieces[next].u;
      setActiveIndex(next);
      if (isPanelOpen) setFocusedPieceIndex(next);
      setIsListOpen(false);
    },
    [pieces, isPanelOpen, registerInput]
  );

  const handleClosePanel = useCallback(() => {
    registerInput();
    setIsPanelOpen(false);
    setFocusedPieceIndex(null);
  }, [registerInput]);

  const handleToggleList = useCallback(() => {
    registerInput();
    const next = !isListOpen;
    setIsListOpen(next);
    if (next) {
      setIsPanelOpen(false);
      setFocusedPieceIndex(null);
    }
  }, [isListOpen, registerInput]);

  // Any walking gesture returns from a clicked piece to the wall.
  const handleMotionInput = useCallback(() => {
    registerInput();
    setIsPanelOpen(false);
    setFocusedPieceIndex(null);
    setIsListOpen(false);
  }, [registerInput]);

  const handleActiveIndexChange = useCallback((index: number) => {
    if (index >= 0) setActiveIndex(index);
  }, []);

  // Keyboard: arrows step piece to piece, Home/End jump, Escape closes.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      // The reference listens to exactly keydown, pointerdown and wheel:
      // any key cancels the idle walk, even when the key does nothing else.
      registerInput();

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
        stepPiece(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepPiece(-1);
      } else if (e.key === 'Home') {
        e.preventDefault();
        jumpToPiece(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        jumpToPiece(pieces.length - 1);
      } else if (e.key === 'Escape') {
        setIsPanelOpen(false);
        setFocusedPieceIndex(null);
        setIsListOpen(false);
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

  const isLastRoom =
    focusedPiece?.kind === 'chapter' &&
    focusedPiece.roomIndex === rooms.length - 1;

  return (
    <div className="relative bg-[#1B1815] text-white">
      <section
        ref={stageRef}
        aria-label="The journey gallery wall walk"
        data-journey-calls={drawCalls}
        data-journey-pieces={pieces.length}
        className="relative h-[calc(100vh-4rem)] h-[calc(100dvh-4rem)] w-full overflow-hidden bg-[#1B1815]"
      >
        <h1 className="sr-only">{meta.title}</h1>
        <p className="sr-only">
          An endless gallery wall in a dark void. Chapter posters and photographs
          alternate along a white parabolic ribbon; walking past either end reappears
          at the other, so there is no end. Scroll, swipe or drag to walk, click a
          piece to look closer, or use the Left and Right arrow keys.
        </p>

        <div
          role="region"
          aria-roledescription="interactive 3D gallery walk"
          aria-label="Parabolic gallery wall"
          tabIndex={0}
          onPointerDown={registerInput}
          onWheel={registerInput}
          className="absolute inset-0 focus-visible:outline-none"
        >
          {/* Dark void with a faint warm haze before the canvas's first frame. */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 70% 52% at 50% 46%, rgba(247,243,233,0.09) 0%, rgba(247,243,233,0.025) 36%, rgba(27,24,21,0) 70%)',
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

          {/* CLI-style view pill, top-right. */}
          <div className="absolute right-[5%] top-5 z-40">
            <div className="flex items-center gap-2.5 rounded-full border border-white/10 bg-[#0E1014]/80 px-4 py-2 backdrop-blur-md">
              <span
                aria-current="page"
                className="font-mono text-[10.5px] uppercase leading-none tracking-[0.16em] text-white"
              >
                GALLERY
              </span>
              <span aria-hidden="true" className="h-3 w-px bg-white/15" />
              <button
                type="button"
                onClick={handleToggleList}
                aria-expanded={isListOpen}
                aria-controls="journey-list"
                className="font-mono text-[10.5px] uppercase leading-none tracking-[0.16em] text-white/50 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ground)]"
              >
                LIST
              </button>
            </div>
          </div>

          {/* The list view behind the pill: same wall, in reading order. */}
          {isListOpen && (
            <div
              id="journey-list"
              className="absolute right-[5%] top-[4.75rem] z-40 max-h-[min(62vh,30rem)] w-[min(23rem,calc(100vw-2.5rem))] overflow-y-auto rounded-2xl border border-white/10 bg-[#101216]/95 p-2 shadow-2xl backdrop-blur-md"
            >
              <p className="px-3 py-2 font-mono text-[10px] uppercase tracking-[0.16em] text-white/40">
                THE WALL · {pieces.length} PIECES
              </p>
              <ol>
                {pieces.map((piece, index) => (
                  <li key={piece.id}>
                    <button
                      type="button"
                      onClick={() => focusPiece(index)}
                      className={`flex w-full items-baseline justify-between gap-3 rounded-lg px-3 py-2 text-left transition-colors hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] ${
                        index === activeIndex ? 'bg-white/[0.06]' : ''
                      }`}
                    >
                      <span
                        className={`truncate text-[13px] ${
                          index === activeIndex ? 'text-white' : 'text-white/65'
                        }`}
                      >
                        {piece.kind === 'chapter'
                          ? `${piece.room.index} — ${piece.room.title}`
                          : piece.frame.caption}
                      </span>
                      <span className="shrink-0 font-mono text-[9px] uppercase tracking-[0.12em] text-white/35">
                        {piece.kind === 'chapter' ? 'CHAPTER' : 'PHOTO'}
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
            </div>
          )}

          {/* Bottom-centre overlay: white over the void, one tick per piece. */}
          <div className="pointer-events-none absolute inset-x-0 bottom-[5.5%] z-30 mx-auto w-[min(92vw,720px)] text-center">
            <p className="font-mono text-[11px] uppercase leading-none tracking-[0.18em] text-white/50">
              {activePiece?.kicker ?? 'THE JOURNEY'}
            </p>
            <h2
              aria-live="polite"
              className="mt-1.5 font-sans text-[44px] font-bold leading-[1.02] tracking-[-0.01em] text-white [font-stretch:condensed] [text-shadow:0_2px_30px_rgba(11,12,14,0.85)]"
            >
              {activePiece?.title ?? meta.title}
            </h2>
            <button
              type="button"
              onClick={() => focusPiece(activeIndex)}
              className="pointer-events-auto mt-2 inline-block border-b border-white/40 pb-0.5 font-mono text-[10.5px] uppercase leading-none tracking-[0.14em] text-white/80 transition-colors hover:border-white hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ground)]"
            >
              LOOK CLOSER →
            </button>

            <div
              role="group"
              aria-label="Pieces on the wall"
              className="pointer-events-auto mt-3 flex items-center justify-center gap-1"
            >
              {pieces.map((piece, index) => (
                <button
                  key={piece.id}
                  type="button"
                  onClick={() => focusPiece(index)}
                  aria-label={getPieceAriaLabel(piece)}
                  aria-current={index === activeIndex ? 'true' : undefined}
                  className="group flex h-6 w-4 items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ground)]"
                >
                  <span
                    className={`block w-full transition-all ${
                      index === activeIndex
                        ? 'h-[2px] bg-[var(--copper)]'
                        : 'h-px bg-white/25 group-hover:bg-white/55'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          {/* Infinite prev/next: two 44 px dark circles, bottom-right. */}
          <div className="pointer-events-none absolute bottom-[15%] right-[5%] z-30 flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => stepPiece(-1)}
              aria-label="Previous piece"
              className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-[#101216]/80 font-mono text-[15px] leading-none text-white/60 backdrop-blur-md transition-colors hover:border-white/25 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ground)]"
            >
              ←
            </button>
            <button
              type="button"
              onClick={() => stepPiece(1)}
              aria-label="Next piece"
              className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-[#101216]/80 font-mono text-[15px] leading-none text-white/60 backdrop-blur-md transition-colors hover:border-white/25 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ground)]"
            >
              →
            </button>
          </div>

          {/* Two-line grey hint, bottom-right. */}
          <p className="pointer-events-none absolute bottom-[4.5%] right-[5%] z-30 hidden text-right font-mono text-[10px] uppercase leading-[1.7] tracking-[0.14em] text-white/40 md:block">
            <span className="block">SCROLL OR SWIPE TO WALK ROUND</span>
            <span className="block">CLICK A PIECE TO LOOK CLOSER</span>
          </p>

          {/* Clicked piece: a dark glass card, chapter copy or the photograph. */}
          {isPanelOpen && focusedPiece && (
            <aside
              aria-live="polite"
              aria-label={
                focusedPiece.kind === 'chapter'
                  ? `Chapter ${focusedPiece.room.index}: ${focusedPiece.room.title}`
                  : `Photograph: ${focusedPiece.frame.caption}`
              }
              className="absolute bottom-6 right-6 z-40 max-h-[calc(100%-3rem)] w-[min(26rem,calc(100vw-3rem))] overflow-y-auto rounded-2xl border border-white/10 bg-[#111317]/95 p-5 text-white shadow-2xl backdrop-blur-md"
            >
              <div className="flex items-start justify-between gap-3">
                <span
                  className="dossier-mono-label"
                  style={{
                    color:
                      focusedPiece.kind === 'chapter'
                        ? ROOM_ACCENT_HEX[focusedPiece.room.accent]
                        : 'var(--copper)',
                  }}
                >
                  {focusedPiece.kicker}
                </span>
                <button
                  type="button"
                  onClick={handleClosePanel}
                  aria-label="Close card"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-mono text-[16px] leading-none text-white/50 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)]"
                >
                  ×
                </button>
              </div>

              {focusedPiece.kind === 'chapter' ? (
                <>
                  <h2 className="mt-2 font-serif text-[27px] italic leading-[1.08] tracking-[-0.01em] text-white">
                    {focusedPiece.room.title}
                  </h2>
                  <p className="mt-1 font-serif text-[17px] italic leading-[1.3] text-white/55">
                    {focusedPiece.room.subtitle}
                  </p>

                  {focusedPiece.room.guide && (
                    <p className="mt-3 border-l-2 border-[var(--copper)] pl-3 font-serif text-[16px] italic leading-[1.34] text-white/85">
                      ON THE WALL — &quot;{focusedPiece.room.guide}&quot;
                    </p>
                  )}

                  <div className="mt-3 space-y-2.5 text-[14px] leading-[1.6] text-white/65">
                    {focusedPiece.room.body.map((paragraph, pIdx) => (
                      <p key={pIdx}>{paragraph}</p>
                    ))}
                  </div>

                  <div className="mt-4 border-t border-white/10 pt-3">
                    <div className="flex items-baseline gap-3">
                      <span
                        className="shrink-0 text-[24px] font-medium leading-none tabular-nums"
                        style={{ color: ROOM_ACCENT_HEX[focusedPiece.room.accent] }}
                      >
                        {focusedPiece.room.stat.value}
                      </span>
                      <span className="font-mono text-[10.5px] uppercase leading-[1.35] tracking-[0.12em] text-white/55">
                        {focusedPiece.room.stat.label}
                      </span>
                    </div>
                    <p className="mt-2 font-mono text-[9.5px] uppercase leading-[1.5] tracking-[0.1em] text-white/35">
                      ON THE WALL — {focusedPiece.room.objects.join(' · ')}
                    </p>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3">
                    <Link
                      href="/journey/v2"
                      className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-white/40 transition-colors hover:text-[var(--copper)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)]"
                    >
                      v2 — the room walk-through →
                    </Link>

                    {isLastRoom && (
                      <Link
                        href={meta.end.href}
                        className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--copper)] transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)]"
                      >
                        {meta.end.label} →
                      </Link>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <Image
                    src={focusedPiece.frame.webp ?? focusedPiece.frame.src}
                    alt={focusedPiece.frame.alt}
                    width={getPhotoDimensions(focusedPiece.frame).width}
                    height={getPhotoDimensions(focusedPiece.frame).height}
                    sizes="(max-width: 768px) 90vw, 416px"
                    className="mt-3 h-auto w-full rounded-[3px] bg-white/5 object-cover"
                  />
                  <h2 className="mt-3 font-serif text-[25px] italic leading-[1.1] text-white">
                    {focusedPiece.frame.caption}
                  </h2>
                  <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.14em] text-white/40">
                    PUNE &amp; SAHYADRIS · PHOTOGRAPH
                  </p>
                  <p className="mt-2 text-[13.5px] leading-[1.55] text-white/55">
                    {focusedPiece.frame.alt}
                  </p>

                  <div className="mt-4 flex items-center justify-between gap-3 border-t border-white/10 pt-3">
                    <Link
                      href="/photography"
                      className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--copper)] transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)]"
                    >
                      THE PHOTOGRAPHY ROOM →
                    </Link>
                    <span className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-white/30">
                      {String(focusedPiece.photoIndex + 1).padStart(2, '0')} /{' '}
                      {String(photoCount).padStart(2, '0')}
                    </span>
                  </div>
                </>
              )}
            </aside>
          )}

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
