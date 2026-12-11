import { SiteContent } from '@/lib/siteContent';

interface ContactSectionProps {
  contact: SiteContent['contact'];
  meta: SiteContent['meta'];
}

export function ContactSection({ contact, meta }: ContactSectionProps) {
  return (
    <>
      <section
        id="contact"
        className="dossier-section bg-[#F2EFE9] text-[#0B0C0E]"
      >
        <div className="dossier-container">
          <div className="inline-flex items-center gap-2.5 dossier-mono-label text-[#3E434B]">
            <span
              aria-hidden="true"
              className="w-2 h-2 rounded-full bg-[#43D98B] shrink-0"
            />
            <span>{contact.availability}</span>
          </div>

          <h2 className="dossier-display mt-5 text-[36px] sm:text-[48px] leading-[1.06] font-medium text-[#0B0C0E] max-w-[18ch]">
            {contact.title}
          </h2>

          <p className="mt-5 text-[17px] leading-[1.65] text-[#3E434B] max-w-[52ch]">
            {contact.body}
          </p>

          <div className="mt-10">
            <a
              href={`mailto:${contact.email}`}
              className="dossier-display inline-block max-w-full text-[clamp(1.5rem,6.5vw,3rem)] leading-[1.1] font-medium text-[var(--copper-ink)] hover:underline decoration-2 underline-offset-8 [overflow-wrap:anywhere] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--paper-ink)] focus-visible:ring-offset-4 focus-visible:ring-offset-[var(--paper)]"
            >
              {contact.email}
            </a>
          </div>

          <div className="mt-12 pt-6 border-t border-[#D5D0C5] flex flex-wrap items-center gap-8">
            {meta.links.map((link) => (
              <a
                key={link.href}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex items-center gap-2 dossier-mono-label text-[var(--paper-ink)] hover:text-[var(--copper-ink)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--paper-ink)]"
              >
                <span>{link.label}</span>
                <span
                  aria-hidden="true"
                  className="inline-block transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                >
                  ↗
                </span>
              </a>
            ))}
          </div>
        </div>
      </section>

      <footer className="bg-[#0B0C0E] border-t border-[#23262B] py-6">
        <div className="dossier-container flex flex-col sm:flex-row sm:items-center justify-between gap-2 dossier-mono-label text-[#71767E]">
          <span>
            {meta.name} · {meta.location} · 2026 · built with a lot of intent
          </span>
        </div>
      </footer>
    </>
  );
}
