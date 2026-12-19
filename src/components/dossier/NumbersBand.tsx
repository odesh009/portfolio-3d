import { SiteContent } from '@/lib/siteContent';

interface NumbersBandProps {
  numbers: SiteContent['numbers'];
}

export function NumbersBand({ numbers }: NumbersBandProps) {
  return (
    <section
      id="numbers"
      aria-label="Production metrics"
      className="dossier-section relative bg-[var(--surface)] text-[var(--ink)] border-y border-[var(--line)] overflow-hidden"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 holo-grid-bg opacity-35"
      />
      <div className="dossier-container relative z-[1]">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 lg:gap-x-8 xl:gap-x-10 gap-y-10 lg:gap-y-12">
          {numbers.map((metric) => (
            <div
              key={metric.value + metric.source}
              className="border-t border-[var(--line-strong)] pt-6 flex flex-col justify-between"
            >
              <div>
                <p className="hud-display tabular-nums text-[32px] sm:text-[38px] min-[1440px]:text-[44px] leading-[1.08] font-semibold text-cyan-300 holo-glow-text">
                  {metric.value}
                </p>
                <p className="mt-3 text-[15px] leading-[1.55] text-[var(--ink-70)] max-w-[36ch]">
                  {metric.label}
                </p>
              </div>
              <p className="dossier-mono-label text-[var(--ink-50)] mt-5">
                {metric.source}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
