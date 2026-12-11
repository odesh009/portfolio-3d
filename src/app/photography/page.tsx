import {
  getPhotoDimensions,
  getPhotoRatioClass,
  photographyContent,
} from '@/lib/photographyContent';
import { PictureFrame } from '@/components/dossier/PictureFrame';

export default function PhotographyPage() {
  const { meta } = photographyContent;
  const frames = meta.frames;
  const frameCount = String(frames.length).padStart(2, '0');

  return (
    <div className="min-h-screen bg-[var(--ground)] text-[var(--ink)] pt-[88px] pb-20">
      <div className="dossier-container">
        {/* Header band */}
        <header className="pb-10 border-b border-[var(--line)] flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-[62ch]">
            <p className="dossier-mono-label text-[var(--copper)]">{meta.kicker}</p>
            <h1 className="dossier-display mt-4 text-[clamp(2.25rem,4vw,3.5rem)] leading-[1.06] font-semibold text-[var(--ink)]">
              {meta.display}
            </h1>
            <p className="mt-5 text-[17px] leading-[1.65] text-[var(--ink-70)] max-w-[54ch]">
              {meta.deck}
            </p>
          </div>

          <p className="dossier-mono-label tabular-nums text-[var(--ink-50)] shrink-0">
            {frameCount} frames · Pune &amp; Sahyadris
          </p>
        </header>

        {/* 3-column masonry, 12px gutters */}
        <div className="mt-12 columns-1 sm:columns-2 lg:columns-3 gap-[12px]">
          {frames.map((frame, idx) => {
            const index = String(idx + 1).padStart(2, '0');
            const ratioClass = getPhotoRatioClass(frame.ratio);
            const dims = getPhotoDimensions(frame);

            return (
              <figure
                key={frame.id}
                tabIndex={0}
                className="group break-inside-avoid mb-[12px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ground)]"
              >
                <div
                  className={`relative ${ratioClass} w-full rounded-[var(--radius-card)] bg-[var(--surface-2)] border border-[var(--line)] group-hover:border-[var(--line-strong)] transition-colors overflow-hidden`}
                >
                  <PictureFrame
                    src={frame.src}
                    webp={frame.webp}
                    alt={frame.alt}
                    width={dims.width}
                    height={dims.height}
                    loading="lazy"
                  />
                </div>

                <figcaption className="mt-2 pb-1 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--ink-50)] opacity-100 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100 transition-opacity duration-200">
                  {index} — {frame.caption}
                </figcaption>
              </figure>
            );
          })}
        </div>

        {/* End mono note */}
        <div className="mt-12 pt-6 border-t border-[var(--line)]">
          <p className="dossier-mono-label text-[var(--ink-50)]">
            {meta.footer}
          </p>
        </div>
      </div>
    </div>
  );
}
