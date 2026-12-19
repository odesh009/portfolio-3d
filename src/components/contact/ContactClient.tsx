'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Copy, Check, Mail, MessageCircle, Phone } from 'lucide-react';
import type { SiteContent } from '@/lib/siteContent';

const DEFAULT_PHONE = '+91 9960462736';

const BRIEF_TEMPLATE = [
  'Problem / role:',
  'Timeline:',
  'Links / context:',
].join('\n');

export function ContactClient({
  contact,
  meta,
}: {
  contact: SiteContent['contact'];
  meta: SiteContent['meta'];
}) {
  const [copiedField, setCopiedField] = useState<'email' | 'phone' | 'brief' | null>(null);
  const [cutoutError, setCutoutError] = useState(false);

  const displayPhone = contact.phone ?? DEFAULT_PHONE;
  const telHref = `tel:${displayPhone.replace(/\s+/g, '')}`;
  const whatsappDigits = displayPhone.replace(/[^\d]/g, '');
  const whatsappHref = `https://wa.me/${whatsappDigits}`;

  const handleCopy = async (value: string, field: 'email' | 'phone' | 'brief') => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      window.setTimeout(() => setCopiedField(null), 2200);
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
      label: 'About',
      href: '/about',
      external: false,
      meta: 'Full profile, credentials & architecture record',
    },
    {
      label: 'Writing',
      href: '/blog',
      external: false,
      meta: 'Notes on systems, memory & soil',
    },
  ];

  return (
    <div className="min-h-screen bg-[var(--ground)] text-[var(--ink)] pt-6 sm:pt-8 pb-16">
      <div className="dossier-container">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Left 7 columns: editorial contact details, direct call/WhatsApp & links */}
          <div className="lg:col-span-7">
            <p className="dossier-mono-label text-[var(--copper)]">CONTACT</p>

            <h1 className="dossier-display mt-3 text-[32px] sm:text-[42px] leading-[1.08] font-medium text-[var(--ink)]">
              {contact.title}
            </h1>

            <p className="mt-5 text-[17px] leading-[1.65] text-[var(--ink-70)] max-w-[54ch]">
              {contact.body}
            </p>

            {/* Short brief template: what to include so the first reply can be useful */}
            <div className="mt-8 border border-[var(--line)] bg-[var(--surface)]/60 p-5">
              <p className="dossier-mono-label text-[var(--copper)]">
                Start with context
              </p>
              <ul className="mt-3 space-y-1.5 text-[14.5px] leading-[1.6] text-[var(--ink-70)]">
                <li>
                  <span className="text-[var(--ink)]">Problem / role</span> —
                  what needs to change, or the role you are hiring for
                </li>
                <li>
                  <span className="text-[var(--ink)]">Timeline</span> — when it
                  matters, and what happens if it slips
                </li>
                <li>
                  <span className="text-[var(--ink)]">Links / context</span> —
                  anything that saves a round of questions
                </li>
              </ul>
              <button
                type="button"
                onClick={() => handleCopy(BRIEF_TEMPLATE, 'brief')}
                className="mt-4 inline-flex items-center gap-2 px-4 py-2 border border-[var(--line-strong)] hover:border-[var(--copper)] font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--ink)] hover:text-[var(--copper)] transition-colors cursor-pointer"
              >
                {copiedField === 'brief' ? (
                  <Check className="w-3.5 h-3.5 text-[var(--green)]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>
                  {copiedField === 'brief'
                    ? 'Brief template copied'
                    : 'Copy brief template'}
                </span>
              </button>
            </div>

            {/* Primary Direct Channels: Email + Phone (Call & WhatsApp) */}
            <div className="mt-10 pt-8 border-t border-[var(--line)] space-y-8">
              {/* Email Block */}
              <div>
                <p className="dossier-mono-label text-[var(--ink-50)] mb-2">EMAIL</p>
                <a
                  href={`mailto:${contact.email}`}
                  className="dossier-display text-[28px] sm:text-[40px] leading-[1.1] font-medium text-[var(--copper)] hover:underline decoration-2 underline-offset-8 [overflow-wrap:anywhere] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-4 focus-visible:ring-offset-[var(--ground)]"
                >
                  {contact.email}
                </a>

                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <a
                    href={`mailto:${contact.email}?subject=${encodeURIComponent(
                      'Context for Om',
                    )}&body=${encodeURIComponent(BRIEF_TEMPLATE)}`}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-[var(--copper)] text-[var(--ground)] font-mono text-[11px] uppercase tracking-[0.16em] font-semibold hover:opacity-90 transition-opacity"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>Send email</span>
                    <span aria-hidden="true">↗</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => handleCopy(contact.email, 'email')}
                    className="inline-flex items-center gap-2 px-4 py-2 border border-[var(--line-strong)] hover:border-[var(--copper)] font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--ink)] hover:text-[var(--copper)] transition-colors cursor-pointer"
                  >
                    {copiedField === 'email' ? (
                      <Check className="w-3.5 h-3.5 text-[var(--green)]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedField === 'email' ? 'Email copied' : 'Copy email'}</span>
                  </button>
                </div>
              </div>

              {/* Mobile / Call / WhatsApp Block */}
              <div className="pt-7 border-t border-[var(--line)]">
                <p className="dossier-mono-label text-[var(--ink-50)] mb-2">
                  MOBILE · CALL &amp; WHATSAPP
                </p>
                <a
                  href={telHref}
                  className="dossier-display text-[26px] sm:text-[36px] leading-[1.1] font-medium text-[var(--ink)] hover:text-[var(--copper)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-4 focus-visible:ring-offset-[var(--ground)]"
                >
                  {displayPhone}
                </a>

                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <a
                    href={telHref}
                    className="inline-flex items-center gap-2 px-4 py-2 border border-[var(--copper)]/60 bg-[var(--copper)]/12 text-[var(--ink)] hover:bg-[var(--copper)] hover:text-[var(--ground)] font-mono text-[11px] uppercase tracking-[0.16em] font-semibold transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>Call now</span>
                  </a>

                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2 border border-[var(--green)]/55 bg-[var(--green)]/12 text-[#8EF0BA] hover:bg-[var(--green)] hover:text-[#030712] font-mono text-[11px] uppercase tracking-[0.16em] font-semibold transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>WhatsApp</span>
                    <span aria-hidden="true">↗</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => handleCopy(displayPhone, 'phone')}
                    className="inline-flex items-center gap-2 px-4 py-2 border border-[var(--line-strong)] hover:border-[var(--copper)] font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--ink)] hover:text-[var(--copper)] transition-colors cursor-pointer"
                  >
                    {copiedField === 'phone' ? (
                      <Check className="w-3.5 h-3.5 text-[var(--green)]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedField === 'phone' ? 'Number copied' : 'Copy number'}</span>
                  </button>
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

          {/* Right 5 columns: Dossier Cutout Portrait & Availability Card (Clean 2D editorial balance) */}
          <div className="lg:col-span-5 lg:sticky lg:top-24">
            <figure className="relative overflow-hidden border border-[var(--line)] bg-[var(--surface)]">
              <div className="relative flex aspect-square w-full items-center justify-center overflow-hidden bg-black p-5">
                <div className="relative aspect-square h-full max-w-full">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={
                      cutoutError
                        ? '/images/portrait/om-2026-cut.webp'
                        : '/images/portrait/om-holo-2026.jpg'
                    }
                    alt="Om Deshmukh, solution architect"
                    width={2000}
                    height={2000}
                    loading="eager"
                    onError={() => setCutoutError(true)}
                    className="h-full w-full object-contain object-center"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-0 right-0 h-[12%] w-[12%] bg-black"
                  />
                </div>
              </div>

              <figcaption className="relative z-[3] border-t border-[var(--line)] bg-[var(--surface)] p-5 space-y-2.5">
                <div className="flex items-center gap-2.5 dossier-mono-label text-[var(--ink)]">
                  <span
                    aria-hidden="true"
                    className="w-2 h-2 rounded-full bg-[var(--green)] shrink-0"
                  />
                  <span>{contact.availability}</span>
                </div>
                <p className="dossier-mono-label text-[var(--ink-50)]">
                  PUNE, INDIA · IST (UTC+5:30) · NO FORMS, NOTHING STORED
                </p>
              </figcaption>
            </figure>
          </div>
        </div>
      </div>
    </div>
  );
}
