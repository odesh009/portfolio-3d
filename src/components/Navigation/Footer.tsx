'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { siteContent } from '@/lib/siteContent';

export function Footer() {
  const pathname = usePathname();
  if (pathname === '/') return null;

  const { meta } = siteContent;

  return (
    <footer className="bg-[var(--ground)] border-t border-[var(--line)] py-6">
      <div className="dossier-container flex flex-col sm:flex-row sm:items-center justify-between gap-3 dossier-mono-label">
        <span className="text-[var(--ink-50)]">
          SYS.ID // {meta.name} · {meta.location} · 2026
        </span>

        <div className="flex flex-wrap items-center gap-6">
          <Link
            href="/about"
            className="text-[var(--ink-70)] hover:text-[var(--copper)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ground)]"
          >
            About
          </Link>
          <Link
            href="/recommendations"
            className="text-[var(--ink-70)] hover:text-[var(--copper)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ground)]"
          >
            Echoes
          </Link>
          {meta.links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--ink-70)] hover:text-[var(--copper)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ground)]"
            >
              {link.label} ↗
            </a>
          ))}
          <span className="text-cyan-400/70">CODE · CLOUD · AI</span>
        </div>
      </div>
    </footer>
  );
}
