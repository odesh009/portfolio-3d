import { SiteContent } from '@/lib/siteContent';

interface NowSectionProps {
  now: SiteContent['now'];
}

export function NowSection({ now }: NowSectionProps) {
  return (
    <section id="now" className="dossier-section bg-[#0B0C0E]">
      <div className="dossier-container">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          <div className="lg:col-span-5">
            <p className="dossier-mono-label text-[#C97A46]">{now.kicker}</p>
            <h2 className="dossier-display mt-3 text-[36px] sm:text-[48px] leading-[1.06] font-medium text-[#ECEDEF]">
              {now.title}
            </h2>
            <p className="mt-5 text-[17px] leading-[1.65] text-[#A8ACB3] max-w-[46ch]">
              {now.body}
            </p>
          </div>

          <div className="lg:col-span-7">
            <dl className="border-t border-[#23262B]">
              {now.status.map((row) => (
                <div
                  key={row.key}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-1.5 sm:gap-6 py-5 border-b border-[#23262B] items-baseline"
                >
                  <dt className="sm:col-span-3 dossier-mono-label text-[var(--ink-50)]">
                    {row.key}
                  </dt>
                  <dd className="sm:col-span-9 text-[17px] leading-[1.5] text-[#ECEDEF]">
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}
