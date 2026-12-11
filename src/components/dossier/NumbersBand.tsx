import { SiteContent } from '@/lib/siteContent';

interface NumbersBandProps {
  numbers: SiteContent['numbers'];
}

export function NumbersBand({ numbers }: NumbersBandProps) {
  return (
    <section
      id="numbers"
      aria-label="Production metrics"
      className="dossier-section bg-[var(--paper)] text-[var(--paper-ink)]"
    >
      <div className="dossier-container">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 lg:gap-x-8 xl:gap-x-10 gap-y-10 lg:gap-y-12">
          {numbers.map((metric) => (
            <div
              key={metric.value + metric.source}
              className="border-t border-[var(--paper-line)] pt-6 flex flex-col justify-between"
            >
              <div>
                <p className="dossier-display tabular-nums text-[36px] sm:text-[42px] min-[1440px]:text-[48px] leading-[1.05] font-medium text-[var(--paper-ink)]">
                  {metric.value}
                </p>
                <p className="mt-3 text-[15px] leading-[1.5] text-[var(--paper-ink-70)] max-w-[36ch]">
                  {metric.label}
                </p>
              </div>
              <p className="dossier-mono-label text-[var(--paper-ink-50)] mt-5">
                {metric.source}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
