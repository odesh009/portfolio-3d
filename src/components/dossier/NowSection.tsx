import fs from 'node:fs';
import path from 'node:path';
import { SiteContent } from '@/lib/siteContent';
import { NowPortrait } from './NowPortrait';

interface NowSectionProps {
  now: SiteContent['now'];
}

function resolveCutoutPath(portraitCutout: string | null): string | null {
  if (!portraitCutout) return null;
  if (portraitCutout.startsWith('/')) {
    const publicFile = path.join(
      process.cwd(),
      'public',
      portraitCutout.replace(/^\/+/, '')
    );
    if (!fs.existsSync(publicFile)) return null;
  }
  return portraitCutout;
}

export function NowSection({ now }: NowSectionProps) {
  const cutoutSrc = resolveCutoutPath(now.portraitCutout);

  return (
    <section id="now" className="dossier-section bg-[var(--ground)]">
      <div className="dossier-container">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 xl:gap-10 items-start">
          <div className="lg:col-span-3 lg:order-1">
            <p className="dossier-mono-label text-[var(--copper)]">
              {now.kicker}
            </p>
            <h2 className="dossier-display mt-3 text-[36px] sm:text-[48px] leading-[1.06] font-medium text-[var(--ink)]">
              {now.title}
            </h2>
            <p className="mt-5 text-[17px] leading-[1.65] text-[var(--ink-70)] max-w-[46ch]">
              {now.body}
            </p>
          </div>

          <NowPortrait cutoutSrc={cutoutSrc} caption={now.portraitCaption} />

          <div className="lg:col-span-4 lg:order-2">
            <dl className="border-t border-[var(--line)]">
              {now.status.map((row) => (
                <div
                  key={row.key}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-1.5 sm:gap-4 py-5 border-b border-[var(--line)] items-baseline"
                >
                  <dt className="sm:col-span-3 dossier-mono-label text-[var(--ink-50)]">
                    {row.key}
                  </dt>
                  <dd className="sm:col-span-9 text-[17px] leading-[1.5] text-[var(--ink)]">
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
