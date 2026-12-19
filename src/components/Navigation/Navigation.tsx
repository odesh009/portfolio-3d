'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

interface NavRoute {
  index: string;
  label: string;
  href: string;
  matchPrefix?: string;
}

const NAV_ROUTES: NavRoute[] = [
  { index: '01', label: 'Home', href: '/' },
  { index: '02', label: 'About', href: '/about', matchPrefix: '/about' },
  { index: '03', label: 'Work', href: '/projects', matchPrefix: '/projects' },
  { index: '04', label: 'Writing', href: '/blog', matchPrefix: '/blog' },
  { index: '05', label: 'Echoes', href: '/recommendations', matchPrefix: '/recommendations' },
  { index: '06', label: 'Contact', href: '/contact', matchPrefix: '/contact' },
];

function isRouteActive(pathname: string, item: NavRoute): boolean {
  if (item.matchPrefix) {
    return pathname === item.href || pathname.startsWith(`${item.matchPrefix}/`);
  }
  return pathname === item.href;
}

export function Navigation() {
  const pathname = usePathname() || '/';
  const [openForPath, setOpenForPath] = useState<string | null>(null);
  const isSheetOpen = openForPath === pathname;

  useEffect(() => {
    if (!isSheetOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenForPath(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isSheetOpen]);

  return (
    <>
      <header className="sticky top-0 z-50 isolate h-16 site-nav-surface">
        <nav
          aria-label="Primary"
          className="dossier-container h-full flex items-center justify-between"
        >
          <Link
            href="/"
            className="group inline-flex items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ground)]"
          >
            <span className="relative w-8 h-8 border border-cyan-400/70 bg-cyan-400/12 text-cyan-200 flex items-center justify-center hud-display text-[11px] font-bold tracking-[0.08em] shadow-[0_0_16px_rgba(34,211,238,0.28)] transition-all group-hover:bg-cyan-400 group-hover:text-[#030712]">
              OM
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-0.5 -left-0.5 h-1.5 w-1.5 border-t border-l border-cyan-300"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-0.5 -right-0.5 h-1.5 w-1.5 border-b border-r border-cyan-300"
              />
            </span>
            <div className="flex flex-col">
              <span className="hud-display text-[11px] uppercase tracking-[0.18em] text-[var(--ink)] group-hover:text-cyan-300 transition-colors">
                OM DESHMUKH
              </span>
              <span className="hidden sm:block font-mono text-[9px] uppercase tracking-[0.18em] text-[var(--ink-50)]">
                CODE · CLOUD · AGENTIC AI
              </span>
            </div>
          </Link>

          {/* Desktop links (>= 768px) */}
          <div className="hidden md:flex items-center gap-6 lg:gap-7">
            {NAV_ROUTES.map((item) => {
              const isActive = isRouteActive(pathname, item);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? 'page' : undefined}
                  className={`group relative py-2 whitespace-nowrap font-mono text-[11px] uppercase tracking-[0.16em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ground)] ${
                    isActive
                      ? 'text-cyan-300'
                      : 'text-[var(--ink-70)] hover:text-cyan-200'
                  }`}
                >
                  <span className="mr-1.5 text-[9.5px] text-cyan-400/55 group-hover:text-cyan-300/80">
                    {item.index}
                  </span>
                  {item.label}
                  <span
                    aria-hidden="true"
                    className={`absolute left-0 right-0 bottom-0 h-[2px] bg-gradient-to-r from-cyan-400 via-sky-300 to-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.8)] transition-transform duration-200 origin-left ${
                      isActive ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
                    }`}
                  />
                </Link>
              );
            })}

            <span className="hidden xl:inline-flex items-center gap-2 border border-cyan-400/20 bg-cyan-400/[0.06] px-2.5 py-1 font-mono text-[9.5px] uppercase tracking-[0.16em] text-cyan-200/90">
              <span className="h-1.5 w-1.5 rounded-full bg-[#34D399] shadow-[0_0_8px_#34D399]" />
              ONLINE
            </span>
          </div>

          {/* Mobile menu toggle (< 768px) */}
          <button
            type="button"
            className="md:hidden inline-flex items-center gap-2 px-2.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.16em] text-cyan-200 border border-cyan-400/30 bg-cyan-400/[0.06] hover:border-cyan-300 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ground)]"
            onClick={() => setOpenForPath((prev) => (prev === pathname ? null : pathname))}
            aria-expanded={isSheetOpen}
            aria-controls="mobile-nav-sheet"
            aria-label={isSheetOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            <span>{isSheetOpen ? 'Close' : 'Menu'}</span>
            <span className="flex flex-col gap-1 w-4" aria-hidden="true">
              <span
                className={`block h-px w-full bg-current transition-transform duration-200 ${
                  isSheetOpen ? 'translate-y-[2.5px] rotate-45' : ''
                }`}
              />
              <span
                className={`block h-px w-full bg-current transition-transform duration-200 ${
                  isSheetOpen ? '-translate-y-[2.5px] -rotate-45' : ''
                }`}
              />
            </span>
          </button>
        </nav>
      </header>

      {/* Full-width mobile sheet (< 768px) */}
      {isSheetOpen && (
        <div
          id="mobile-nav-sheet"
          className="fixed inset-x-0 top-16 bottom-0 z-40 md:hidden bg-[#030712]/96 backdrop-blur-xl border-t border-cyan-400/20 flex flex-col justify-between px-5 py-8"
        >
          <div className="flex flex-col border-t border-[var(--line)]">
            {NAV_ROUTES.map((item) => {
              const isActive = isRouteActive(pathname, item);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpenForPath(null)}
                  aria-current={isActive ? 'page' : undefined}
                  className="flex items-center justify-between py-5 border-b border-[var(--line)] group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ground)]"
                >
                  <span className="flex items-center gap-4">
                    <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-cyan-400/65">
                      {item.index}
                    </span>
                    <span
                      className={`dossier-display text-2xl font-medium tracking-tight ${
                        isActive ? 'text-cyan-300 holo-glow-text' : 'text-[var(--ink)]'
                      }`}
                    >
                      {item.label}
                    </span>
                  </span>
                  <span
                    className={`font-mono text-[11px] uppercase tracking-[0.16em] ${
                      isActive
                        ? 'text-cyan-300 border-b-2 border-cyan-400 pb-0.5'
                        : 'text-[var(--ink-50)]'
                    }`}
                  >
                    {isActive ? 'Active' : '→'}
                  </span>
                </Link>
              );
            })}
          </div>

          <div className="pt-6 border-t border-[var(--line)] flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--ink-50)]">
            <span>Pune, India · IST</span>
            <span className="inline-flex items-center gap-2 text-cyan-200/80">
              <span className="w-1.5 h-1.5 rounded-full bg-[#34D399] shadow-[0_0_8px_#34D399]" />
              Online
            </span>
          </div>
        </div>
      )}
    </>
  );
}
