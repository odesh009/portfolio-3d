import Link from 'next/link';
import { siteContent } from '@/lib/siteContent';
import { PictureFrame } from '@/components/dossier/PictureFrame';

export default function ContactPage() {
  const { contact, meta } = siteContent;

  const rows = [
    ...meta.links.map((link) => ({
      label: link.label,
      href: link.href,
      external: true,
      meta: link.href.replace(/^https?:\/\//, ''),
    })),
    {
      label: 'Writing',
      href: '/blog',
      external: false,
      meta: 'Notes on systems, memory & soil',
    },
  ];

  return (
    <div className="min-h-screen bg-[var(--ground)] text-[var(--ink)] pt-[88px] pb-24">
      <div className="max-w-[720px] mx-auto px-5 sm:px-6">
        <p className="dossier-mono-label text-[var(--copper)]">CONTACT</p>

        <h1 className="dossier-display mt-4 text-[32px] sm:text-[42px] leading-[1.08] font-medium text-[var(--ink)]">
          {contact.title}
        </h1>

        <p className="mt-5 text-[17px] leading-[1.65] text-[var(--ink-70)] max-w-[54ch]">
          {contact.body}
        </p>

        {/* Email as the largest element on the page (34-48px) + mailto button */}
        <div className="mt-10 pt-8 border-t border-[var(--line)]">
          <div className="flex flex-wrap items-center gap-5">
            <a
              href={`mailto:${contact.email}`}
              className="dossier-display text-[34px] sm:text-[48px] leading-[1.1] font-medium text-[var(--copper)] hover:underline decoration-2 underline-offset-8 [overflow-wrap:anywhere] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-4 focus-visible:ring-offset-[var(--ground)]"
            >
              {contact.email}
            </a>

            <a
              href={`mailto:${contact.email}`}
              className="inline-flex items-center gap-2 px-4 py-2 border border-[var(--copper)] font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--ink)] hover:bg-[var(--copper)] hover:text-[var(--ground)] transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ground)]"
            >
              <span>Mailto</span>
              <span aria-hidden="true">↗</span>
            </a>
          </div>

          <div className="mt-6 flex items-center gap-5">
            <div className="relative w-24 h-24 shrink-0 rounded-full overflow-hidden border border-[var(--line)] bg-[var(--surface)]">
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

            <div className="flex-1 min-w-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4">
              <div className="inline-flex items-center gap-2.5 dossier-mono-label text-[var(--ink-70)]">
                <span
                  aria-hidden="true"
                  className="w-2 h-2 rounded-full bg-[var(--green)] shrink-0"
                />
                <span>{contact.availability}</span>
              </div>

              <p className="dossier-mono-label text-[var(--ink-50)] shrink-0">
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
    </div>
  );
}
