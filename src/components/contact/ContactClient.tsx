'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Copy, Check, Mail, MessageCircle, Phone } from 'lucide-react';
import { siteContent, type SiteContent } from '@/lib/siteContent';
import { AgentAuditOffer } from '@/components/offer/AgentAuditOffer';

const DEFAULT_PHONE = '+91 9960462736';

export function ContactClient({
  contact,
  meta,
}: {
  contact: SiteContent['contact'];
  meta: SiteContent['meta'];
}) {
  const [copiedField, setCopiedField] = useState<'email' | 'phone' | null>(null);
  const [cutoutError, setCutoutError] = useState(false);

  const displayPhone = contact.phone ?? DEFAULT_PHONE;
  const telHref = `tel:${displayPhone.replace(/\s+/g, '')}`;
  const whatsappDigits = displayPhone.replace(/[^\d]/g, '');
  const whatsappHref = `https://wa.me/${whatsappDigits}`;

  const handleCopy = async (value: string, field: 'email' | 'phone') => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      window.setTimeout(() => setCopiedField(null), 2200);
    } catch {
      // Fallback silently if clipboard unavailable
    }
  };

  const linkedinUrl =
    meta.links.find((l) => l.label.toLowerCase() === 'linkedin')?.href ??
    'https://linkedin.com/in/odesh009';
  const xUrl =
    meta.links.find((l) => l.label.toLowerCase() === 'x')?.href ??
    'https://x.com/tweet2odesh';

  const rows = [
    ...meta.links
      .filter((link) => !['x', 'linkedin'].includes(link.label.toLowerCase()))
      .map((link) => ({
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
                    href={`mailto:${contact.email}`}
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

              {/* Social Handles Block: X & LinkedIn */}
              <div className="pt-7 border-t border-[var(--line)]">
                <p className="dossier-mono-label text-[var(--ink-50)] mb-3">
                  SOCIAL · X &amp; LINKEDIN
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <a
                    href={xUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group inline-flex items-center gap-2.5 px-4 py-2.5 border border-[var(--line-strong)] bg-[var(--surface)] hover:border-[var(--copper)] text-[var(--ink)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ground)]"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                      className="w-3.5 h-3.5 fill-current text-[var(--ink-70)] group-hover:text-[var(--copper)] transition-colors shrink-0"
                    >
                      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                    </svg>
                    <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--ink-50)]">
                      X
                    </span>
                    <span className="font-mono text-[12px] tracking-[0.04em] text-[var(--ink)] group-hover:text-[var(--copper)] transition-colors">
                      @tweet2odesh
                    </span>
                    <span
                      aria-hidden="true"
                      className="text-[var(--ink-50)] group-hover:text-[var(--copper)] transition-colors"
                    >
                      ↗
                    </span>
                  </a>

                  <a
                    href={linkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group inline-flex items-center gap-2.5 px-4 py-2.5 border border-[var(--line-strong)] bg-[var(--surface)] hover:border-[var(--copper)] text-[var(--ink)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ground)]"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                      className="w-3.5 h-3.5 fill-current text-[var(--ink-70)] group-hover:text-[var(--copper)] transition-colors shrink-0"
                    >
                      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
                    </svg>
                    <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--ink-50)]">
                      LinkedIn
                    </span>
                    <span className="font-mono text-[12px] tracking-[0.04em] text-[var(--ink)] group-hover:text-[var(--copper)] transition-colors">
                      odesh009
                    </span>
                    <span
                      aria-hidden="true"
                      className="text-[var(--ink-50)] group-hover:text-[var(--copper)] transition-colors"
                    >
                      ↗
                    </span>
                  </a>
                </div>
              </div>
            </div>

            {/* Paid 30-minute agent audit panel */}
            <AgentAuditOffer variant="panel" offer={siteContent.offer} />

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
