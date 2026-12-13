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
import { JourneyContent, ROOM_ACCENT_HEX } from '@/lib/journeyContent';
import { useDeviceTier } from '@/hooks/useDeviceTier';
import {
  BAY_SPECS,
  getActiveRoomIndexFromScroll,
} from '@/three/corridor/corridorLayout';
import { JourneyTimelineFallback } from './JourneyTimelineFallback';

const JourneyCorridorScene = dynamic(() => import('./JourneyCorridorScene'), {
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

const AUTOPLAY_DURATION_MS = 90_000;
const TYPING_CHARS_PER_SEC = 38;
const TITLE_SETTLE_DELAY_MS = 400; // 200ms title fade-in + 200ms pause before typing
const BODY_REVEAL_DELAY_MS = 300;

interface LenisLike {
  scrollTo: (target: number, options?: { immediate?: boolean }) => void;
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

function getIsUnder1100(): boolean {
  if (typeof window === 'undefined') return false;
  return window.innerWidth < 1100;
}

function getIsUnder1400(): boolean {
  if (typeof window === 'undefined') return false;
  return window.innerWidth < 1400;
}

function subscribeResize(cb: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener('resize', cb, { passive: true });
  return () => window.removeEventListener('resize', cb);
}

interface JourneyExperienceProps {
  content: JourneyContent;
}

export function JourneyV2Experience({ content }: JourneyExperienceProps) {
  const { meta, rooms } = content;

  const stageRef = useRef<HTMLElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const compactRailBarRef = useRef<HTMLDivElement>(null);
  const desktopRailBarRef = useRef<HTMLDivElement>(null);
  const roomCardRef = useRef<HTMLDivElement>(null);
  const railButtonRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const scrollProgressRef = useRef(0);
  const guideTextRef = useRef<HTMLSpanElement>(null);
  const guideCaretRef = useRef<HTMLSpanElement>(null);
  const bodyContainerRef = useRef<HTMLDivElement>(null);
  const isPlayingRef = useRef(false);
  const autoplayProgressRef = useRef(0);
  const lastAutoplayScrollYRef = useRef<number | null>(null);
  const manualArrivalRef = useRef(false);
  const typingStateRef = useRef<{
    roomId: string;
    phase: 'waitTitle' | 'typing' | 'waitBody' | 'done';
    waitTitleMs: number;
    typedFloat: number;
    lastChars: number;
    waitBodyMs: number;
  }>({
    roomId: '',
    phase: 'done',
    waitTitleMs: 0,
    typedFloat: 0,
    lastChars: 0,
    waitBodyMs: 0,
  });

  const tier = useDeviceTier();
  const isHidden = useSyncExternalStore(subscribeDocHidden, getDocHidden, () => false);
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotion,
    () => false
  );
  const isMobile = useSyncExternalStore(subscribeResize, getIsMobile, () => false);
  const isUnder1100 = useSyncExternalStore(subscribeResize, getIsUnder1100, () => false);
  const isUnder1400 = useSyncExternalStore(subscribeResize, getIsUnder1400, () => false);

  const [shouldMount, setShouldMount] = useState(false);
  const [hasFirstFrame, setHasFirstFrame] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [isInView, setIsInView] = useState(true);
  const [drawCalls, setDrawCalls] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);

  const [activeIndex, setActiveIndex] = useState(0);
  const [prevIndex, setPrevIndex] = useState<number | null>(null);
  const [showEndCard, setShowEndCard] = useState(false);
  const [expandedRoomId, setExpandedRoomId] = useState<string | null>(null);

  const use3D = tier !== 'none' && !hasError;
  const isStill = tier === 'still';
  const motionSuppressed = reducedMotion || isStill;
  // Desktop always renders full high-tier dioramas + photo walls (<= 55 draw calls); mobile uses low-tier (<= 35); still uses low quality
  const isHighTier = !isStill && (tier === 'high' || (tier === 'low' && !isMobile));
  const effectivePlaying = isPlaying && use3D && hasFirstFrame && !motionSuppressed && !isHidden;

  useEffect(() => {
    isPlayingRef.current = effectivePlaying;
  }, [effectivePlaying]);

  // Pause rendering when the corridor stage is scrolled off-screen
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

  // Mount Three.js canvas after first paint so DOM rail, header, and card are immediately readable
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
      idleId = win.requestIdleCallback(() => setShouldMount(true), { timeout: 180 });
    } else {
      timeoutId = setTimeout(() => setShouldMount(true), 50);
    }

    return () => {
      if (idleId !== undefined && typeof win.cancelIdleCallback === 'function') {
        win.cancelIdleCallback(idleId);
      }
      if (timeoutId !== undefined) clearTimeout(timeoutId);
    };
  }, [use3D]);

  // Clear outgoing cross-fade layer after 200ms
  useEffect(() => {
    if (prevIndex === null) return;
    const timer = setTimeout(() => setPrevIndex(null), 200);
    return () => clearTimeout(timer);
  }, [prevIndex]);

  // Sync scroll position -> corridor progress, active room, rail fill, and end card
  useEffect(() => {
    if (!use3D || isStill) {
      scrollProgressRef.current = 0;
      return;
    }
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

      if (compactRailBarRef.current) {
        const visualScale = Math.max(0.04, raw);
        compactRailBarRef.current.style.transform = `scaleX(${visualScale})`;
      }

      if (desktopRailBarRef.current) {
        desktopRailBarRef.current.style.transform = `scaleY(${raw})`;
      }

      if (roomCardRef.current) {
        // Cross-fade room card out from 0.945 to 0.965 so end card owns 100% cleanly
        const cardOpacity = raw <= 0.945 ? 1 : Math.max(0, 1 - (raw - 0.945) / 0.02);
        roomCardRef.current.style.opacity = String(cardOpacity);
        roomCardRef.current.style.pointerEvents = cardOpacity <= 0.02 ? 'none' : 'auto';
      }

      const nextIndex = Math.min(rooms.length - 1, Math.max(0, getActiveRoomIndexFromScroll(raw)));
      setActiveIndex((current) => {
        if (current !== nextIndex) {
          setPrevIndex(current);
          return nextIndex;
        }
        return current;
      });

      const nextEnd = raw >= 0.965;
      setShowEndCard((prev) => (prev === nextEnd ? prev : nextEnd));
    };

    const onScrollOrResize = () => {
      if (
        isPlayingRef.current &&
        lastAutoplayScrollYRef.current !== null &&
        Math.abs(window.scrollY - lastAutoplayScrollYRef.current) > 8
      ) {
        manualArrivalRef.current = true;
        isPlayingRef.current = false;
        lastAutoplayScrollYRef.current = null;
        setIsPlaying(false);
      }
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
  }, [use3D, isStill, rooms.length]);

  // Prevent CSS scroll-behavior: smooth from fighting autoplay's per-frame scroll updates
  useEffect(() => {
    if (!use3D || motionSuppressed) return;
    const html = document.documentElement;
    const prevScrollBehavior = html.style.scrollBehavior;
    html.style.scrollBehavior = 'auto';
    return () => {
      html.style.scrollBehavior = prevScrollBehavior;
    };
  }, [use3D, motionSuppressed]);

  const driveScrollToProgress = useCallback((progress: number) => {
    const stageEl = stageRef.current;
    const stickyEl = stickyRef.current;
    if (!stageEl || !stickyEl) return;

    const headerHeight = 64;
    const stageTopDoc = stageEl.getBoundingClientRect().top + window.scrollY - headerHeight;
    const scrollable = Math.max(1, stageEl.offsetHeight - stickyEl.offsetHeight);
    const targetY = Math.max(0, stageTopDoc + progress * scrollable);

    lastAutoplayScrollYRef.current = targetY;

    const lenis = (window as Window & { __lenis?: LenisLike }).__lenis;
    if (lenis && typeof lenis.scrollTo === 'function') {
      lenis.scrollTo(targetY, { immediate: true });
    } else {
      window.scrollTo({ top: targetY, behavior: 'instant' });
    }
  }, []);

  // Autoplay rAF loop: 90s linear progress from Room 01 to the end card (~13s per room)
  useEffect(() => {
    if (!effectivePlaying) {
      lastAutoplayScrollYRef.current = null;
      return;
    }

    autoplayProgressRef.current = scrollProgressRef.current;
    let lastTime = performance.now();
    let rafId = 0;

    const step = (now: number) => {
      rafId = 0;
      if (!isPlayingRef.current || document.hidden) return;

      const dtMs = Math.min(Math.max(0, now - lastTime), 250);
      lastTime = now;

      const nextProgress = Math.min(
        1,
        autoplayProgressRef.current + dtMs / AUTOPLAY_DURATION_MS
      );
      autoplayProgressRef.current = nextProgress;
      driveScrollToProgress(nextProgress);

      if (nextProgress >= 1) {
        isPlayingRef.current = false;
        lastAutoplayScrollYRef.current = null;
        setIsPlaying(false);
        return;
      }

      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [effectivePlaying, driveScrollToProgress]);

  // Pause automatically on wheel, touch, scroll-key interaction, or tab hidden
  useEffect(() => {
    if (!use3D || motionSuppressed) return;

    const pauseFromManual = () => {
      if (!isPlayingRef.current) return;
      manualArrivalRef.current = true;
      isPlayingRef.current = false;
      lastAutoplayScrollYRef.current = null;
      setIsPlaying(false);
    };

    const onWheel = () => {
      pauseFromManual();
    };

    const onTouchStart = (e: TouchEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-journey-autoplay-toggle]')) return;
      pauseFromManual();
    };

    const onKeyPause = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target?.closest(
          'button, a, input, textarea, select, [contenteditable="true"], [data-journey-autoplay-toggle]'
        )
      ) {
        return;
      }
      if (
        e.key === 'ArrowUp' ||
        e.key === 'ArrowDown' ||
        e.key === 'ArrowLeft' ||
        e.key === 'ArrowRight' ||
        e.key === 'PageUp' ||
        e.key === 'PageDown' ||
        e.key === 'Home' ||
        e.key === 'End' ||
        e.key === ' '
      ) {
        pauseFromManual();
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden && isPlayingRef.current) {
        isPlayingRef.current = false;
        lastAutoplayScrollYRef.current = null;
        setIsPlaying(false);
      }
    };

    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('keydown', onKeyPause);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('keydown', onKeyPause);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [use3D, motionSuppressed]);

  const activeRoom = rooms[activeIndex] ?? rooms[0];
  const prevRoom = prevIndex !== null ? rooms[prevIndex] : null;
  const activeAccent = ROOM_ACCENT_HEX[activeRoom.accent] ?? '#C97A46';
  const prevAccent = prevRoom ? ROOM_ACCENT_HEX[prevRoom.accent] ?? '#C97A46' : '#C97A46';

  // Type guide line (~38 chars/sec) via ref textContent with zero per-char React re-renders
  useEffect(() => {
    if (!use3D || !hasFirstFrame) return;
    const textEl = guideTextRef.current;
    const caretEl = guideCaretRef.current;
    const bodyEl = bodyContainerRef.current;
    const fullQuote = activeRoom.guide ? `"${activeRoom.guide}"` : '';

    const state = typingStateRef.current;
    const isNewRoom = state.roomId !== activeRoom.id;

    if (isNewRoom) {
      state.roomId = activeRoom.id;
      const reachedManually = manualArrivalRef.current || !effectivePlaying || motionSuppressed;
      manualArrivalRef.current = false;

      if (reachedManually) {
        state.phase = 'done';
        state.waitTitleMs = TITLE_SETTLE_DELAY_MS;
        state.typedFloat = fullQuote.length;
        state.lastChars = fullQuote.length;
        state.waitBodyMs = BODY_REVEAL_DELAY_MS;
      } else {
        state.phase = fullQuote ? 'waitTitle' : 'waitBody';
        state.waitTitleMs = 0;
        state.typedFloat = 0;
        state.lastChars = 0;
        state.waitBodyMs = 0;
        if (textEl) textEl.textContent = '';
        if (bodyEl) {
          bodyEl.style.transition = 'none';
          bodyEl.style.opacity = '0';
        }
      }
    }

    if (state.phase === 'done') {
      if (textEl) textEl.textContent = fullQuote;
      if (caretEl) {
        caretEl.classList.remove('journey-caret-blink');
        caretEl.style.display = 'none';
      }
      if (bodyEl) {
        bodyEl.style.transition = isNewRoom ? 'none' : 'opacity 300ms ease-out';
        bodyEl.style.opacity = '1';
      }
      return;
    }

    if (!effectivePlaying || motionSuppressed) {
      // Freeze typing and stop caret blink while paused
      if (caretEl) {
        if (state.phase === 'waitTitle' || state.phase === 'typing') {
          caretEl.classList.remove('journey-caret-blink');
          caretEl.style.opacity = '1';
          caretEl.style.display = 'inline';
        } else {
          caretEl.classList.remove('journey-caret-blink');
          caretEl.style.display = 'none';
        }
      }
      return;
    }

    if (caretEl) {
      if (state.phase === 'waitTitle' || state.phase === 'typing') {
        caretEl.classList.add('journey-caret-blink');
        caretEl.style.opacity = '';
        caretEl.style.display = 'inline';
      } else {
        caretEl.classList.remove('journey-caret-blink');
        caretEl.style.display = 'none';
      }
    }

    let lastNow = performance.now();
    let rafId = 0;

    const tickTyping = (now: number) => {
      rafId = 0;
      if (!isPlayingRef.current || document.hidden) return;

      const dtMs = Math.min(Math.max(0, now - lastNow), 250);
      lastNow = now;

      if (state.phase === 'waitTitle') {
        state.waitTitleMs += dtMs;
        if (state.waitTitleMs >= TITLE_SETTLE_DELAY_MS) {
          state.phase = fullQuote ? 'typing' : 'waitBody';
        }
      } else if (state.phase === 'typing') {
        state.typedFloat += (dtMs / 1000) * TYPING_CHARS_PER_SEC;
        const chars = Math.min(fullQuote.length, Math.floor(state.typedFloat));
        if (chars !== state.lastChars) {
          state.lastChars = chars;
          if (textEl) {
            textEl.textContent = fullQuote.slice(0, chars);
          }
        }
        if (chars >= fullQuote.length) {
          state.phase = 'waitBody';
          if (caretEl) {
            caretEl.classList.remove('journey-caret-blink');
            caretEl.style.display = 'none';
          }
        }
      } else if (state.phase === 'waitBody') {
        state.waitBodyMs += dtMs;
        if (state.waitBodyMs >= BODY_REVEAL_DELAY_MS) {
          state.phase = 'done';
          if (bodyEl) {
            bodyEl.style.transition = 'opacity 300ms ease-out';
            bodyEl.style.opacity = '1';
          }
          return;
        }
      }

      rafId = window.requestAnimationFrame(tickTyping);
    };

    rafId = window.requestAnimationFrame(tickTyping);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [use3D, hasFirstFrame, motionSuppressed, activeRoom.id, activeRoom.guide, effectivePlaying]);

  const handleTogglePlay = useCallback(() => {
    if (motionSuppressed || !use3D) return;
    if (isPlayingRef.current) {
      isPlayingRef.current = false;
      lastAutoplayScrollYRef.current = null;
      setIsPlaying(false);
    } else {
      manualArrivalRef.current = false;
      if (scrollProgressRef.current >= 0.965) {
        scrollProgressRef.current = 0;
        autoplayProgressRef.current = 0;
        driveScrollToProgress(0);
      } else {
        autoplayProgressRef.current = scrollProgressRef.current;
      }
      setIsPlaying(true);
    }
  }, [motionSuppressed, use3D, driveScrollToProgress]);

  const scrollToRoom = useCallback(
    (index: number) => {
      manualArrivalRef.current = true;
      isPlayingRef.current = false;
      lastAutoplayScrollYRef.current = null;
      setIsPlaying(false);

      const clamped = Math.min(rooms.length - 1, Math.max(0, index));
      const stageEl = stageRef.current;
      const stickyEl = stickyRef.current;
      if (!stageEl || !stickyEl) return;

      const headerHeight = 64;
      const stageTopDoc = stageEl.getBoundingClientRect().top + window.scrollY - headerHeight;
      const scrollable = Math.max(1, stageEl.offsetHeight - stickyEl.offsetHeight);
      const frac = BAY_SPECS[clamped]?.plateauCenter ?? clamped / Math.max(1, rooms.length - 1);
      const targetY = Math.max(0, stageTopDoc + frac * scrollable);

      if (clamped === activeIndex) {
        const room = rooms[clamped];
        const fullQuote = room?.guide ? `"${room.guide}"` : '';
        typingStateRef.current.phase = 'done';
        if (guideTextRef.current) guideTextRef.current.textContent = fullQuote;
        if (guideCaretRef.current) {
          guideCaretRef.current.classList.remove('journey-caret-blink');
          guideCaretRef.current.style.display = 'none';
        }
        if (bodyContainerRef.current) {
          bodyContainerRef.current.style.transition = 'none';
          bodyContainerRef.current.style.opacity = '1';
        }
      }

      window.scrollTo({
        top: targetY,
        behavior: 'smooth',
      });
    },
    [rooms, activeIndex]
  );

  // Global keyboard navigation when corridor stage is in view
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
        if (activeIndex < rooms.length - 1) {
          e.preventDefault();
          scrollToRoom(activeIndex + 1);
        }
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'PageUp') {
        if (activeIndex > 0) {
          e.preventDefault();
          scrollToRoom(activeIndex - 1);
        }
      } else if (e.key === 'Home') {
        e.preventDefault();
        scrollToRoom(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        scrollToRoom(rooms.length - 1);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [use3D, activeIndex, rooms.length, scrollToRoom]);

  const handleFirstFrame = useCallback(() => {
    setHasFirstFrame(true);
  }, []);

  const handleError = useCallback(() => {
    setHasError(true);
  }, []);

  return (
    <div className="relative min-h-screen bg-[#0B0C0E] text-[#ECEDEF]">
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[1] dossier-grain" />

      <div className="relative z-[2]">
        {use3D ? (
          <section
            ref={stageRef}
            aria-label="The journey corridor of dioramas"
            data-journey-calls={drawCalls}
            className={isStill ? 'relative h-[calc(100vh-4rem)] bg-[#07080A]' : 'relative h-[850vh] bg-[#07080A]'}
          >
            <div
              ref={stickyRef}
              className="sticky top-16 h-[calc(100vh-4rem)] w-full overflow-hidden bg-[#07080A]"
            >
              {/* Immediate ambient backdrop visible prior to first WebGL frame */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'radial-gradient(ellipse 68% 58% at 64% 44%, rgba(201, 122, 70, 0.11) 0%, rgba(149, 167, 196, 0.05) 45%, rgba(7, 8, 10, 0) 76%)',
                }}
              />

              <p className="sr-only">
                Interactive 3D corridor of seven diorama rooms from School and College through Hardware, Coding, Cloud, Agents, and Rooftop Farming.
              </p>

              {/* Lazy-mounted 3D WebGL corridor */}
              {shouldMount && (
                <div
                  aria-hidden="true"
                  className={`absolute inset-0 transition-opacity duration-500 ease-out ${
                    hasFirstFrame ? 'opacity-100' : 'opacity-0'
                  }`}
                >
                  <JourneyErrorBoundary onError={handleError}>
                    <JourneyCorridorScene
                      rooms={rooms}
                      scrollProgressRef={scrollProgressRef}
                      isMobile={isMobile}
                      isUnder1100={isUnder1100}
                      isHighTier={isHighTier}
                      isStill={isStill}
                      paused={!isInView || isHidden}
                      guideFrozen={!effectivePlaying}
                      reducedMotion={motionSuppressed}
                      onFirstFrame={handleFirstFrame}
                      onDrawCalls={setDrawCalls}
                      onError={handleError}
                    />
                  </JourneyErrorBoundary>
                </div>
              )}

              {/* DOM Overlay */}
              <div className="pointer-events-none relative z-10 h-full w-full flex flex-col justify-between pt-2.5 md:px-8 md:py-5">
                {/* Top block: Header + Desktop Left Rail */}
                <div className="flex flex-col gap-2 px-3.5 md:px-0">
                  <header data-journey-header className="max-w-[52ch]">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                      <p className="dossier-mono-label text-[#C97A46]">THE JOURNEY</p>
                      <span
                        data-journey-counter
                        className="journey-counter dossier-mono-label tabular-nums transition-colors duration-200"
                        style={{ color: activeAccent }}
                      >
                        ROOM {activeIndex + 1} / {rooms.length}
                      </span>
                    </div>
                    <h1 className="sr-only">{meta.title}</h1>
                    <p className="mt-1 text-[12.5px] md:text-[13.5px] min-[1400px]:text-[14.5px] leading-[1.4] md:leading-[1.45] text-[#A8ACB3]">
                      {meta.standfirst}
                    </p>

                    {/* Mobile & Compact Laptop (< 1400px) progress line with current room label */}
                    <div
                      data-journey-compact-rail
                      className="journey-rail-compact mt-2 pointer-events-auto md:w-[380px] md:max-w-[380px]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="dossier-mono-label"
                          style={{ color: activeAccent }}
                        >
                          {activeRoom.index} / {String(rooms.length).padStart(2, '0')} · {activeRoom.title}
                        </span>
                        <span className="dossier-mono-label text-[var(--ink-50)]">
                          {activeRoom.year}
                        </span>
                      </div>
                      <div className="mt-1 h-[2px] w-full bg-[#23262B] overflow-hidden">
                        <div
                          ref={compactRailBarRef}
                          className="h-full w-full origin-left"
                          style={{
                            transform: 'scaleX(0.04)',
                            background:
                              'linear-gradient(90deg, #95A7C4 0%, #C97A46 55%, #43D98B 100%)',
                          }}
                        />
                      </div>
                    </div>
                  </header>

                  {/* Full Desktop Left Rail (>= 1400px): 7 rooms (index + title), active in room accent, hairline progress fill */}
                  <nav
                    aria-label="Journey rooms"
                    className="journey-rail-full pointer-events-auto self-start"
                  >
                    <div className="relative flex flex-col gap-1">
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute left-[4.5px] top-[9px] bottom-[9px] w-px bg-[#23262B]"
                      >
                        <div
                          ref={desktopRailBarRef}
                          className="w-full h-full origin-top transition-colors duration-200"
                          style={{
                            transform: 'scaleY(0)',
                            backgroundColor: activeAccent,
                          }}
                        />
                      </div>

                      {rooms.map((room, idx) => {
                        const isActive = idx === activeIndex;
                        const isCompleted = idx < activeIndex;
                        const accent = ROOM_ACCENT_HEX[room.accent] ?? '#C97A46';

                        return (
                          <button
                            key={room.id}
                            ref={(el) => {
                              railButtonRefs.current[idx] = el;
                            }}
                            type="button"
                            onClick={() => scrollToRoom(idx)}
                            onKeyDown={(e) => {
                              if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
                                e.preventDefault();
                                const next = Math.min(rooms.length - 1, idx + 1);
                                railButtonRefs.current[next]?.focus();
                                scrollToRoom(next);
                              } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
                                e.preventDefault();
                                const prev = Math.max(0, idx - 1);
                                railButtonRefs.current[prev]?.focus();
                                scrollToRoom(prev);
                              }
                            }}
                            aria-current={isActive ? 'step' : undefined}
                            aria-label={`Room ${room.index}: ${room.title}`}
                            className="relative z-10 group flex items-center gap-2.5 py-0.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C97A46] focus-visible:ring-offset-2 focus-visible:ring-offset-[#07080A]"
                          >
                            <span
                              aria-hidden="true"
                              className="w-2.5 h-2.5 rounded-full transition-all duration-200"
                              style={{
                                backgroundColor: isActive
                                  ? accent
                                  : isCompleted
                                    ? '#7D828B'
                                    : '#07080A',
                                border: isActive
                                  ? `1px solid ${accent}`
                                  : isCompleted
                                    ? '1px solid #7D828B'
                                    : '1px solid #4B5058',
                                boxShadow: isActive ? `0 0 0 3px ${accent}33` : 'none',
                              }}
                            />
                            <span
                              className="font-mono text-[10.5px] uppercase tracking-[0.14em] tabular-nums transition-colors duration-200"
                              style={{
                                color: isActive ? accent : '#7D828B',
                              }}
                            >
                              {room.index}
                            </span>
                            <span
                              className="font-mono text-[10.5px] uppercase tracking-[0.12em] transition-colors duration-200"
                              style={{
                                color: isActive ? accent : '#9EA4AE',
                              }}
                            >
                              {room.title}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </nav>
                </div>

                {/* Bottom-left cross-fading Room Card (380px under 1400px, 460px >= 1400px, full-width bottom sheet on mobile) */}
                <div
                  ref={roomCardRef}
                  aria-live="polite"
                  aria-hidden={showEndCard}
                  data-journey-card
                  className="journey-card pointer-events-auto"
                >
                  <div
                    className="journey-card-surface relative rounded-none border-t border-[var(--line)] px-4 pt-3 md:px-5 md:pt-4 min-[1400px]:px-6"
                    style={{ paddingBottom: 'max(20px, env(safe-area-inset-bottom))' }}
                  >
                    {/* Outgoing cross-fade layer */}
                    {prevRoom && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 px-4 pt-3 md:px-5 md:pt-4 min-[1400px]:px-6 animate-[journeyFadeOut_200ms_ease-out_forwards]"
                        style={{ paddingBottom: 'max(20px, env(safe-area-inset-bottom))' }}
                      >
                        <div className="flex items-center justify-between gap-4">
                          <span className="dossier-mono-label" style={{ color: prevAccent }}>
                            ROOM {prevRoom.index} / {prevRoom.place.toUpperCase()}
                          </span>
                          <span className="dossier-mono-label text-[var(--ink-50)]">
                            {prevRoom.year}
                          </span>
                        </div>
                        <p className="mt-1.5 md:mt-2 text-[21px] md:text-[28px] min-[1400px]:text-[34px] leading-[1.12] font-medium tracking-[-0.02em] text-[var(--ink)]">
                          {prevRoom.title}
                        </p>
                        <p className="mt-1 font-serif italic text-[16px] md:text-[18px] min-[1400px]:text-[20px] leading-[1.28] text-[var(--ink-70)]">
                          {prevRoom.subtitle}
                        </p>
                      </div>
                    )}

                    {/* Active room content */}
                    <div key={activeRoom.id} className="animate-[journeyFadeIn_200ms_ease-out]">
                      <div className="flex items-center justify-between gap-4">
                        <span className="dossier-mono-label" style={{ color: activeAccent }}>
                          ROOM {activeRoom.index} / {activeRoom.place.toUpperCase()}
                        </span>
                        <span className="dossier-mono-label text-[var(--ink-50)]">
                          {activeRoom.year}
                        </span>
                      </div>

                      <h2 className="mt-1.5 md:mt-2 text-[21px] md:text-[28px] min-[1400px]:text-[34px] leading-[1.12] font-medium tracking-[-0.02em] text-[var(--ink)]">
                        {activeRoom.title}
                      </h2>

                      <p className="mt-1 font-serif italic text-[16px] md:text-[18px] min-[1400px]:text-[20px] leading-[1.28] text-[var(--ink-70)]">
                        {activeRoom.subtitle}
                      </p>

                      {activeRoom.guide && (
                        <p
                          data-journey-guide-line
                          className="relative mt-2 border-l-2 border-[var(--copper)] pl-3 font-serif italic text-[18px] leading-[1.32] text-[var(--ink-70)]"
                        >
                          <span aria-hidden="true" className="invisible select-none">
                            IN THIS ROOM — &quot;{activeRoom.guide}&quot;
                          </span>
                          <span className="sr-only">
                            IN THIS ROOM — &quot;{activeRoom.guide}&quot;
                          </span>
                          <span aria-hidden="true" className="absolute inset-0 pl-3">
                            <span>IN THIS ROOM — </span>
                            <span ref={guideTextRef} data-journey-guide-typed />
                            <span
                              ref={guideCaretRef}
                              data-journey-guide-caret
                              className="journey-caret-blink inline-block ml-0.5 text-[var(--copper)] not-italic"
                            >
                              ▍
                            </span>
                          </span>
                        </p>
                      )}

                      <div
                        ref={bodyContainerRef}
                        data-journey-card-body
                        className="journey-card-body mt-2 md:mt-2.5 min-[1400px]:mt-3 space-y-1.5 md:space-y-2 min-[1400px]:space-y-2.5 text-[var(--ink-70)] opacity-0"
                      >
                        {activeRoom.body.map((paragraph, pIdx) => {
                          const isSecondOnLaptop = !isMobile && isUnder1400 && pIdx === 1;
                          const isExpanded = expandedRoomId === activeRoom.id;
                          return (
                            <div key={pIdx}>
                              <p className={isSecondOnLaptop && !isExpanded ? 'line-clamp-2' : undefined}>
                                {paragraph}
                              </p>
                              {isSecondOnLaptop && (
                                <button
                                  type="button"
                                  aria-expanded={isExpanded}
                                  onClick={() =>
                                    setExpandedRoomId((prev) =>
                                      prev === activeRoom.id ? null : activeRoom.id
                                    )
                                  }
                                  className="mt-1 font-mono text-[10.5px] uppercase tracking-[0.14em] transition-colors hover:text-[var(--ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)]"
                                  style={{ color: activeAccent }}
                                >
                                  {isExpanded ? 'read less' : 'read more'}
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      <div className="mt-2.5 md:mt-3 min-[1400px]:mt-3.5 pt-2.5 md:pt-3 border-t border-[var(--line)] flex items-baseline gap-3 pr-24 md:pr-0">
                        <span
                          className="text-[22px] md:text-[24px] min-[1400px]:text-[28px] leading-none font-medium tabular-nums shrink-0"
                          style={{ color: activeAccent }}
                        >
                          {activeRoom.stat.value}
                        </span>
                        <span className="font-mono text-[10.5px] md:text-[11px] leading-[1.35] uppercase tracking-[0.12em] text-[var(--ink-70)]">
                          {activeRoom.stat.label}
                        </span>
                      </div>

                      <p className="mt-2 md:mt-2.5 pr-24 md:pr-0 font-mono text-[10px] md:text-[10.5px] leading-[1.45] uppercase tracking-[0.1em] text-[var(--ink-50)]">
                        IN THIS ROOM — {activeRoom.objects.join(' · ')}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* End Card shown at 100% (raw >= 0.965) */}
              <div
                data-journey-end-card
                className={`pointer-events-auto absolute bottom-[72px] left-4 right-4 md:left-auto md:bottom-[84px] md:right-8 md:w-[360px] md:max-w-[360px] z-20 transition-opacity duration-200 ${
                  showEndCard ? 'opacity-100' : 'opacity-0 pointer-events-none'
                }`}
                aria-hidden={!showEndCard}
              >
                <div
                  className="border-t border-[var(--line)] border-l-2 border-l-[var(--green)] bg-[var(--surface)] min-[1100px]:bg-[var(--ground)]/92 min-[1100px]:backdrop-blur-md px-4 pt-4 md:px-5 md:pt-5"
                  style={{ paddingBottom: 'max(28px, env(safe-area-inset-bottom))' }}
                >
                  <p className="dossier-mono-label text-[var(--green)]">{meta.end.title}</p>
                  <p className="mt-2 text-[15px] leading-[1.55] text-[var(--ink-70)]">{meta.end.body}</p>
                  <div className="mt-4">
                    <Link
                      href={meta.end.href}
                      tabIndex={showEndCard ? 0 : -1}
                      className="group inline-flex items-center gap-2 px-3.5 py-2 border border-[var(--copper)] font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--ink)] hover:bg-[var(--copper)] hover:text-[var(--ground)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ground)]"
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

            {!motionSuppressed && (
              <button
                type="button"
                data-journey-autoplay-toggle
                onClick={handleTogglePlay}
                aria-pressed={!isPlaying}
                aria-label={isPlaying ? 'Pause journey autoplay' : 'Play journey autoplay'}
                title={isPlaying ? 'Pause autoplay' : 'Resume autoplay'}
                className="fixed bottom-4 right-4 md:bottom-7 md:right-8 z-30 h-[44px] min-h-[44px] px-4 inline-flex items-center gap-2.5 bg-[var(--surface)] border-t border-[var(--line)] hover:border-[var(--line-strong)] font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--ink)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ground)]"
              >
                <span
                  aria-hidden="true"
                  className={`w-1.5 h-1.5 rounded-full transition-colors ${
                    isPlaying ? 'bg-[var(--green)]' : 'bg-[var(--copper)]'
                  }`}
                />
                <span>{isPlaying ? 'PAUSE' : 'PLAY'}</span>
              </button>
            )}
          </section>
        ) : (
          <JourneyTimelineFallback content={content} mode="corridor" />
        )}
      </div>
    </div>
  );
}
