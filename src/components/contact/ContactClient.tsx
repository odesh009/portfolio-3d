'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import type { SiteContent } from '@/lib/siteContent';
import { PictureFrame } from '@/components/dossier/PictureFrame';

const ContactHero3D = dynamic(() => import('./ContactHero3D'), { ssr: false });

export function ContactClient({
  contact,
  meta,
}: {
  contact: SiteContent['contact'];
  meta: SiteContent['meta'];
}) {
  const [signalBoost, setSignalBoost] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(contact.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback silently if clipboard unavailable
    }
  };

  const rows = [
    ...meta.links.map((link) => ({
      label: link.label,
      href: link.href,
      external: true,
      meta: link.href.replace(/^https?:\/\//, ''),
    })),
    {
      label: 'Dossier',
      href: '/about',
      external: false,
      meta: 'Full profile, credentials & desk',
    },
    {
      label: 'Writing',
      href: '/blog',
      external: false,
      meta: 'Notes on systems, memory & soil',
    },
  ];

  return (
    <div className="min-h-screen bg-[var(--ground)] text-[var(--ink)] pt-[88px] pb-24">
      <div className="dossier-container">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left 7 columns: editorial contact copy & channels */}
          <div className="lg:col-span-7">
            <p className="dossier-mono-label text-[var(--copper)]">CONTACT</p>

            <h1 className="dossier-display mt-4 text-[32px] sm:text-[42px] leading-[1.08] font-medium text-[var(--ink)]">
              {contact.title}
            </h1>

            <p className="mt-5 text-[17px] leading-[1.65] text-[var(--ink-70)] max-w-[54ch]">
              {contact.body}
            </p>

            {/* Email as the largest element + mailto & copy triggers */}
            <div className="mt-10 pt-8 border-t border-[var(--line)]">
              <div className="flex flex-wrap items-center gap-4">
                <a
                  href={`mailto:${contact.email}`}
                  onMouseEnter={() => setSignalBoost(true)}
                  onMouseLeave={() => setSignalBoost(false)}
                  className="dossier-display text-[30px] sm:text-[44px] leading-[1.1] font-medium text-[var(--copper)] hover:underline decoration-2 underline-offset-8 [overflow-wrap:anywhere] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-4 focus-visible:ring-offset-[var(--ground)]"
                >
                  {contact.email}
                </a>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <a
                  href={`mailto:${contact.email}`}
                  onMouseEnter={() => setSignalBoost(true)}
                  onMouseLeave={() => setSignalBoost(false)}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-[var(--copper)] text-[var(--ground)] font-mono text-[11px] uppercase tracking-[0.16em] font-semibold hover:opacity-90 transition-opacity"
                >
                  <span>Open mail client</span>
                  <span aria-hidden="true">↗</span>
                </a>

                <button
                  type="button"
                  onClick={handleCopy}
                  onMouseEnter={() => setSignalBoost(true)}
                  onMouseLeave={() => setSignalBoost(false)}
                  className="inline-flex items-center gap-2 px-4 py-2 border border-[var(--line-strong)] hover:border-[var(--copper)] font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--ink)] hover:text-[var(--copper)] transition-colors"
                >
                  <span>{copied ? 'Copied to clipboard' : 'Copy address'}</span>
                </button>
              </div>

              <div className="mt-7 flex items-center gap-5">
                <div className="relative w-20 h-20 shrink-0 rounded-full overflow-hidden border border-[var(--line)] bg-[var(--surface)]">
                  <PictureFrame
                    src="/images/portrait/om-2026.jpg"
                    webp="/images/portrait/om-2026.webp"
                    alt="Om Deshmukh"
                    width={1200}
                    height={798}
                    loading="eager"
                    className="w-full h-full object-cover object-[46%_25%]"
                  />
                </div>

                <div className="flex-1 min-w-0 flex flex-col gap-1.5">
                  <div className="inline-flex items-center gap-2.5 dossier-mono-label text-[var(--ink-70)]">
                    <span
                      aria-hidden="true"
                      className="w-2 h-2 rounded-full bg-[var(--green)] shrink-0"
                    />
                    <span>{contact.availability}</span>
                  </div>

                  <p className="dossier-mono-label text-[var(--ink-50)]">
                    No forms. Nothing stored.
                  </p>
                </div>
              </div>
            </div>

            {/* Links as hairline rows */}
            <div className="mt-12 border-t border-[var(--line)]">
              {rows.map((row) =>
                row.external ? (
                  <a
                    key={row.label}
                    href={row.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    onMouseEnter={() => setSignalBoost(true)}
                    onMouseLeave={() => setSignalBoost(false)}
                    className="group flex items-center justify-between gap-4 py-5 border-b border-[var(--line)] transition-all duration-200 hover:translate-x-1 hover:border-[var(--line-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ground)]"
                  >
                    <span className="text-[18px] font-medium text-[var(--ink)] group-hover:text-[var(--copper)] transition-colors">
                      {row.label}
                    </span>
                    <span className="flex items-center gap-3 dossier-mono-label text-[var(--ink-50)]">
                      <span className="hidden sm:inline">{row.meta}</span>
                      <span className="text-[var(--ink-70)] group-hover:text-[var(--copper)] transition-colors">
                        ↗
                      </span>
                    </span>
                  </a>
                ) : (
                  <Link
                    key={row.label}
                    href={row.href}
                    className="group flex items-center justify-between gap-4 py-5 border-b border-[var(--line)] transition-all duration-200 hover:translate-x-1 hover:border-[var(--line-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ground)]"
                  >
                    <span className="text-[18px] font-medium text-[var(--ink)] group-hover:text-[var(--copper)] transition-colors">
                      {row.label}
                    </span>
                    <span className="flex items-center gap-3 dossier-mono-label text-[var(--ink-50)]">
                      <span className="hidden sm:inline">{row.meta}</span>
                      <span className="text-[var(--ink-70)] group-hover:text-[var(--copper)] transition-colors">
                        →
                      </span>
                    </span>
                  </Link>
                )
              )}
            </div>
          </div>

          {/* Right 5 columns: interactive grounded 3D signal relay console */}
          <div className="lg:col-span-5 lg:sticky lg:top-24">
            <ContactHero3D
              signalBoost={signalBoost}
              copied={copied}
              onTransmit={handleCopy}
            />
            <p className="mt-2.5 dossier-mono-label text-[var(--ink-50)]">
              FIG. 05 — Physical signal relay console &amp; Pune gimbal beacon
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
