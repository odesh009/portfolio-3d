import { SiteContent } from '@/lib/siteContent';

interface ContactSectionProps {
  contact: SiteContent['contact'];
  meta: SiteContent['meta'];
}

export function ContactSection({ contact, meta }: ContactSectionProps) {
  return (
    <section
      id="contact"
      className="dossier-section relative bg-[var(--surface)] text-[var(--ink)] border-t border-[var(--line)] overflow-hidden"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 holo-grid-bg opacity-30"
      />
      <div className="dossier-container relative z-[1]">
        <div className="inline-flex items-center gap-2.5 dossier-mono-label text-cyan-200/85">
          <span
            aria-hidden="true"
            className="w-2 h-2 rounded-full bg-[var(--green)] shadow-[0_0_8px_var(--green)] shrink-0"
          />
          <span>{contact.availability}</span>
        </div>

        <h2 className="dossier-display mt-5 text-[36px] sm:text-[48px] leading-[1.06] font-medium text-[var(--ink)] max-w-[18ch]">
          {contact.title}
        </h2>

        <p className="mt-5 text-[17px] leading-[1.65] text-[var(--ink-70)] max-w-[52ch]">
          {contact.body}
        </p>

        <div className="mt-10">
          <a
            href={`mailto:${contact.email}`}
            className="dossier-display inline-block max-w-full text-[clamp(1.5rem,6.5vw,3rem)] leading-[1.1] font-medium text-[var(--cyan)] holo-glow-text hover:underline decoration-2 underline-offset-8 [overflow-wrap:anywhere] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface)]"
          >
            {contact.email}
          </a>
        </div>

        <div className="mt-12 pt-6 border-t border-[var(--line)] flex flex-wrap items-center gap-8">
          {meta.links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex items-center gap-2 dossier-mono-label text-[var(--ink)] hover:text-[var(--cyan)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface)]"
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
  );
}
