import { SiteContent } from '@/lib/siteContent';

interface NumbersBandProps {
  numbers: SiteContent['numbers'];
}

export function NumbersBand({ numbers }: NumbersBandProps) {
  return (
    <section
      id="numbers"
      aria-label="Production metrics"
      className="dossier-section bg-[#F2EFE9] text-[#0B0C0E]"
    >
      <div className="dossier-container">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
          {numbers.map((metric) => (
            <div
              key={metric.value + metric.source}
              className="border-t border-[#D5D0C5] pt-6 flex flex-col justify-between"
            >
              <div>
                <p className="dossier-display tabular-nums text-[40px] sm:text-[48px] leading-[1.05] font-medium text-[#0B0C0E]">
                  {metric.value}
                </p>
                <p className="mt-3 text-[15px] leading-[1.5] text-[#3E434B] max-w-[34ch]">
                  {metric.label}
                </p>
              </div>
              <p className="dossier-mono-label text-[#5B6069] mt-5">
                {metric.source}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
