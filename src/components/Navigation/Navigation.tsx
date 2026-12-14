'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

interface NavRoute {
  label: string;
  href: string;
  matchPrefix?: string;
}

const NAV_ROUTES: NavRoute[] = [
  { label: 'Home', href: '/' },
  { label: 'Dossier', href: '/about', matchPrefix: '/about' },
  { label: 'Journey', href: '/journey', matchPrefix: '/journey' },
  { label: 'Work', href: '/projects', matchPrefix: '/projects' },
  { label: 'Writing', href: '/blog', matchPrefix: '/blog' },
  { label: 'Contact', href: '/contact', matchPrefix: '/contact' },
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
            className="group inline-flex items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C97A46] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0C0E]"
          >
            <span className="w-8 h-8 bg-[#C97A46] text-[#0B0C0E] flex items-center justify-center font-mono text-xs font-bold tracking-[0.06em] transition-opacity group-hover:opacity-90">
              OM
            </span>
            <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--ink)] group-hover:text-[var(--copper)] transition-colors">
              OM DESHMUKH
            </span>
          </Link>

          {/* Desktop links (>= 768px) */}
          <div className="hidden md:flex items-center gap-7">
            {NAV_ROUTES.map((item) => {
              const isActive = isRouteActive(pathname, item);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative py-2 whitespace-nowrap font-mono text-[11px] uppercase tracking-[0.16em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ground)] ${
                    isActive
                      ? 'text-[var(--copper)]'
                      : 'text-[var(--ink)] hover:text-[var(--copper)]'
                  }`}
                >
                  {item.label}
                  <span
                    aria-hidden="true"
                    className={`absolute left-0 right-0 bottom-0 h-[2px] bg-[var(--copper)] transition-transform duration-200 origin-left ${
                      isActive ? 'scale-x-100' : 'scale-x-0'
                    }`}
                  />
                </Link>
              );
            })}
          </div>

          {/* Mobile menu toggle (< 768px) */}
          <button
            type="button"
            className="md:hidden inline-flex items-center gap-2 px-2 py-1.5 font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--ink)] border border-[var(--line)] hover:border-[var(--line-strong)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ground)]"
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
          className="fixed inset-x-0 top-16 bottom-0 z-40 md:hidden bg-[#0B0C0E]/96 backdrop-blur-md border-t border-[#23262B] flex flex-col justify-between px-5 py-8"
        >
          <div className="flex flex-col border-t border-[var(--line)]">
            {NAV_ROUTES.map((item, idx) => {
              const isActive = isRouteActive(pathname, item);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpenForPath(null)}
                  aria-current={isActive ? 'page' : undefined}
                  className="flex items-center justify-between py-5 border-b border-[var(--line)] group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ground)]"
                >
                  <span className="flex items-center gap-4">
                    <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--ink-50)]">
                      0{idx + 1}
                    </span>
                    <span
                      className={`text-2xl font-medium tracking-tight ${
                        isActive ? 'text-[var(--copper)]' : 'text-[var(--ink)]'
                      }`}
                    >
                      {item.label}
                    </span>
                  </span>
                  <span
                    className={`font-mono text-[11px] uppercase tracking-[0.16em] ${
                      isActive
                        ? 'text-[var(--copper)] border-b-2 border-[var(--copper)] pb-0.5'
                        : 'text-[var(--ink-50)]'
                    }`}
                  >
                    {isActive ? 'Current' : '→'}
                  </span>
                </Link>
              );
            })}
          </div>

          <div className="pt-6 border-t border-[#23262B] flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--ink-50)]">
            <span>Pune, India</span>
            <span className="inline-flex items-center gap-2 text-[#A8ACB3]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#43D98B]" />
              Available
            </span>
          </div>
        </div>
      )}
    </>
  );
}
