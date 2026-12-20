import { siteContent, type OfferContent } from '@/lib/siteContent';

const MAILTO_BODY =
  "Hi Om, I'd like the 30-minute agent audit (₹10,000) for one risk, one fix, and one cost estimate.\nHere is the flow I want looked at: ";

export function buildOfferMailtoHref(offer: OfferContent): string {
  return `mailto:${offer.email}?subject=${encodeURIComponent(offer.subject)}&body=${encodeURIComponent(MAILTO_BODY)}`;
}

interface AgentAuditOfferProps {
  variant: 'strip' | 'panel';
  offer?: OfferContent;
}

/**
 * Paid 30-minute agent audit offer rendered either as a compact command strip
 * on the landing page or as an editorial dossier panel on the contact page.
 */
export function AgentAuditOffer({
  variant,
  offer = siteContent.offer,
}: AgentAuditOfferProps) {
  const mailtoHref = buildOfferMailtoHref(offer);

  if (variant === 'strip') {
    return (
      <div
        role="region"
        aria-label={offer.title}
        className="mb-2.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border border-cyan-400/20 bg-[#060E1F]/80 px-3.5 py-2 backdrop-blur-md"
      >
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          <span className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-cyan-300">
            {offer.label}
          </span>
          <span className="dossier-display text-[14px] sm:text-[15px] font-medium text-[#E6F4FF]">
            {offer.title}
          </span>
          <span className="font-mono text-[12px] sm:text-[13px] font-semibold tabular-nums text-cyan-300">
            {offer.price}
          </span>
        </div>

        <a
          href={mailtoHref}
          className="inline-flex shrink-0 items-center gap-1.5 border border-cyan-400/25 bg-cyan-400/[0.06] px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-cyan-100 transition-colors hover:border-cyan-300/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
        >
          <span>{offer.ctaLabel}</span>
          <span aria-hidden="true">↗</span>
        </a>
      </div>
    );
  }

  return (
    <section
      aria-label={offer.title}
      className="mt-10 border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
        <p className="dossier-mono-label text-[var(--copper)]">{offer.label}</p>
        <span className="dossier-display text-[22px] sm:text-[26px] leading-none font-medium tabular-nums text-[var(--copper)]">
          {offer.price}
        </span>
      </div>

      <h2 className="dossier-display mt-3 text-[24px] sm:text-[28px] leading-[1.12] font-medium text-[var(--ink)]">
        {offer.title}
      </h2>

      <p className="mt-3 text-[15px] sm:text-[16px] leading-[1.65] text-[var(--ink-70)] max-w-[54ch]">
        {offer.body}
      </p>

      <ul className="mt-4 space-y-2 border-t border-[var(--line)] pt-4">
        {offer.deliverables.map((item) => (
          <li
            key={item}
            className="flex items-center gap-2.5 text-[14px] text-[var(--ink)]"
          >
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 shrink-0 bg-[var(--copper)]"
            />
            <span>{item}</span>
          </li>
        ))}
      </ul>

      <div className="mt-5">
        <a
          href={mailtoHref}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[var(--copper)] text-[var(--ground)] font-mono text-[11px] uppercase tracking-[0.16em] font-semibold hover:opacity-90 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface)]"
        >
          <span>{offer.ctaLabel}</span>
          <span aria-hidden="true">↗</span>
        </a>
      </div>
    </section>
  );
}
