'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { ArrowUp } from 'lucide-react';

/**
 * Guarantees every page navigation opens cleanly at y=0 (fixing Next.js App Router
 * scroll-reset glitches with sticky headers / smooth scrolling), and exposes a
 * floating holographic "Back to top" HUD button once the user scrolls down.
 */
export function ScrollManager() {
  const pathname = usePathname();
  const [showTopBtn, setShowTopBtn] = useState(false);

  // Force instant top-of-page on route changes unless an explicit #hash is present
  useEffect(() => {
    if (typeof window === 'undefined') return;

    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }

    if (window.location.hash) {
      const targetId = decodeURIComponent(window.location.hash.slice(1));
      const target = document.getElementById(targetId);
      if (target) {
        target.scrollIntoView({ behavior: 'auto', block: 'start' });
        return;
      }
    }

    const resetTop = () => {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    };

    resetTop();
    const raf1 = window.requestAnimationFrame(resetTop);
    const timer = window.setTimeout(resetTop, 40);

    return () => {
      window.cancelAnimationFrame(raf1);
      window.clearTimeout(timer);
    };
  }, [pathname]);

  // Show floating Back to Top button once scrolled down past 360px
  useEffect(() => {
    if (typeof window === 'undefined') return;

    let rafId = 0;
    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        setShowTopBtn(window.scrollY > 360);
      });
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
    };
  }, [pathname]);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
    if (typeof window !== 'undefined' && window.location.hash && window.history?.replaceState) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  };

  if (!showTopBtn) return null;

  return (
    <button
      type="button"
      onClick={scrollToTop}
      aria-label="Scroll back to top"
      className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-1.5 border border-cyan-400/50 bg-[#050C1B]/90 px-3 py-2 font-mono text-[10px] uppercase tracking-[0.16em] text-cyan-200 shadow-[0_0_20px_rgba(34,211,238,0.22)] backdrop-blur-md transition-all hover:border-cyan-300 hover:bg-cyan-400/15 hover:text-cyan-100 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
    >
      <ArrowUp className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
      <span>Top</span>
    </button>
  );
}
