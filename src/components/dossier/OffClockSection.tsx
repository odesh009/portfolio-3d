import { OffClockItem, SiteContent } from '@/lib/siteContent';
import {
  getPhotoDimensions,
  photographyContent,
} from '@/lib/photographyContent';
import { PictureFrame } from './PictureFrame';

interface OffClockSectionProps {
  offClock: SiteContent['offClock'];
}

function HobbyMark({ kind }: { kind: 'camera' | 'seedling' | 'controller' | 'mountain' }) {
  if (kind === 'camera') {
    return (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="3" y="7" width="18" height="13" stroke="#71767E" strokeWidth="1.25" />
        <path d="M8 7L9.5 4.5H14.5L16 7" stroke="#71767E" strokeWidth="1.25" />
        <circle cx="12" cy="13.5" r="3.5" stroke="#C97A46" strokeWidth="1.25" />
        <circle cx="17.5" cy="10" r="0.8" fill="#43D98B" />
      </svg>
    );
  }
  if (kind === 'seedling') {
    return (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M12 20V10" stroke="#71767E" strokeWidth="1.25" />
        <path d="M12 13C12 9 15.5 6 19 6C19 10 16 13 12 13Z" stroke="#43D98B" strokeWidth="1.25" />
        <path d="M12 15C12 11.5 8.5 9 5 9C5 12.5 8 15 12 15Z" stroke="#71767E" strokeWidth="1.25" />
        <line x1="7" y1="20" x2="17" y2="20" stroke="#C97A46" strokeWidth="1.25" />
      </svg>
    );
  }
  if (kind === 'controller') {
    return (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="3" y="8" width="18" height="9" rx="4" stroke="#71767E" strokeWidth="1.25" />
        <path d="M8 10.5V14.5M6 12.5H10" stroke="#ECEDEF" strokeWidth="1.25" />
        <circle cx="15.5" cy="11.5" r="1" fill="#C97A46" />
        <circle cx="17.5" cy="13.5" r="1" fill="#43D98B" />
      </svg>
    );
  }
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M3 19L9.5 7L14 14.5L16.5 11L21 19H3Z" stroke="#71767E" strokeWidth="1.25" />
      <path d="M7.5 10.7L9.5 11.8L11.3 10.3" stroke="#C97A46" strokeWidth="1.25" />
    </svg>
  );
}

export function OffClockSection({ offClock }: OffClockSectionProps) {
  const byId = Object.fromEntries(offClock.items.map((item) => [item.id, item])) as Record<
    string,
    OffClockItem | undefined
  >;

  const photography = byId.photography;
  const farming = byId.farming;
  const games = byId.games;
  const trekking = byId.trekking;

  const photographyFrames = photographyContent.meta.frames.slice(0, 3);
  const farmingSlot = photographyContent.meta.farming;
  const trekFrame = photographyContent.meta.frames.find((frame) => frame.id === 'trek');

  return (
    <section
      id="off-clock"
      className="dossier-section bg-[#121417] border-t border-b border-[#23262B]"
    >
      <div className="dossier-container">
        <div className="max-w-[58ch]">
          <p className="dossier-mono-label text-[#C97A46]">{offClock.kicker}</p>
          <h2 className="dossier-display mt-3 text-[36px] sm:text-[48px] leading-[1.06] font-medium text-[#ECEDEF]">
            {offClock.title}
          </h2>
          <p className="mt-4 text-[17px] leading-[1.65] text-[#A8ACB3]">
            {offClock.body}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-x-8 gap-y-12 mt-14">
          {/* 01 Photography — 7 cols with 3 vertical 9:12 image tiles */}
          {photography && (
            <div className="lg:col-span-7 border-t border-[#23262B] pt-7">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="dossier-mono-label text-[var(--ink-50)]">
                    {photography.index} / {photography.detail}
                  </span>
                  <h3 className="mt-2 text-[26px] leading-[1.2] font-medium tracking-[-0.02em] text-[#ECEDEF]">
                    {photography.title}
                  </h3>
                </div>
                <HobbyMark kind="camera" />
              </div>

              <p className="mt-3 text-[15px] leading-[1.6] text-[#A8ACB3] max-w-[56ch]">
                {photography.body}
              </p>

              <div className="grid grid-cols-3 gap-2.5 sm:gap-4 mt-6">
                {photographyFrames.map((frame) => {
                  const dims = getPhotoDimensions(frame);
                  return (
                    <figure key={frame.id} className="group">
                      <div className="relative aspect-[9/12] w-full rounded-[14px] sm:rounded-[18px] bg-[#171A1E] border border-[#23262B] overflow-hidden">
                        <PictureFrame
                          src={frame.src}
                          webp={frame.webp}
                          alt={frame.alt}
                          width={dims.width}
                          height={dims.height}
                          loading="eager"
                          className={
                            frame.id === 'beach'
                              ? 'w-full h-full object-cover object-[66%_center]'
                              : 'w-full h-full object-cover'
                          }
                        />
                      </div>
                      <figcaption className="mt-2 sm:mt-2.5 font-mono text-[9.5px] sm:text-[11px] leading-[1.4] uppercase tracking-[0.12em] sm:tracking-[0.16em] text-[var(--ink-50)]">
                        {frame.caption}
                      </figcaption>
                    </figure>
                  );
                })}
              </div>
            </div>
          )}

          {/* 02 Modern farming — 5 cols with list + 1 large designed placeholder slot */}
          {farming && (
            <div className="lg:col-span-5 border-t border-[#23262B] pt-7 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <span className="dossier-mono-label text-[var(--ink-50)]">
                      {farming.index} / {farming.detail}
                    </span>
                    <h3 className="mt-2 text-[26px] leading-[1.2] font-medium tracking-[-0.02em] text-[#ECEDEF]">
                      {farming.title}
                    </h3>
                  </div>
                  <HobbyMark kind="seedling" />
                </div>

                <p className="mt-3 text-[15px] leading-[1.6] text-[#A8ACB3]">
                  {farming.body}
                </p>

                <ul className="mt-5 border-t border-[#23262B]">
                  {farming.list.map((entry) => (
                    <li
                      key={entry}
                      className="py-2.5 border-b border-[#23262B] flex items-center justify-between gap-4 text-[15px] text-[#ECEDEF]"
                    >
                      <span>{entry}</span>
                      <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-[#43D98B]" />
                    </li>
                  ))}
                </ul>
              </div>

              {/* farmingSlot.src currently points to /photography/trek.jpg (ridge trekker, no soil/plants), so keep designed placeholder */}
              <figure className="mt-6">
                <div
                  data-placeholder="true"
                  data-src={farmingSlot.src}
                  aria-label={farmingSlot.alt}
                  className="relative aspect-[16/10] w-full rounded-[18px] bg-[#171A1E] border border-[#23262B] flex flex-col items-center justify-center p-5 overflow-hidden"
                >
                  <span aria-hidden="true" className="absolute top-3.5 left-3.5 w-2.5 h-2.5 border-t border-l border-[#333840]" />
                  <span aria-hidden="true" className="absolute top-3.5 right-3.5 w-2.5 h-2.5 border-t border-r border-[#333840]" />
                  <span aria-hidden="true" className="absolute bottom-3.5 left-3.5 w-2.5 h-2.5 border-b border-l border-[#333840]" />
                  <span aria-hidden="true" className="absolute bottom-3.5 right-3.5 w-2.5 h-2.5 border-b border-r border-[#333840]" />

                  <HobbyMark kind="seedling" />
                  <span className="mt-3 dossier-mono-label text-[var(--ink-50)] text-center">
                    PLACEHOLDER · {farming.detail}
                  </span>
                </div>
                <figcaption className="mt-2.5 font-mono text-[11px] leading-[1.4] uppercase tracking-[0.16em] text-[var(--ink-50)]">
                  the bench, before the beds
                </figcaption>
              </figure>
            </div>
          )}

          {/* 03 Video games — 5 cols as a list */}
          {games && (
            <div className="lg:col-span-5 border-t border-[#23262B] pt-7">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="dossier-mono-label text-[var(--ink-50)]">
                    {games.index} / {games.detail}
                  </span>
                  <h3 className="mt-2 text-[26px] leading-[1.2] font-medium tracking-[-0.02em] text-[#ECEDEF]">
                    {games.title}
                  </h3>
                </div>
                <HobbyMark kind="controller" />
              </div>

              <p className="mt-3 text-[15px] leading-[1.6] text-[#A8ACB3]">
                {games.body}
              </p>

              <ul className="mt-6 border-t border-[#23262B]">
                {games.list.map((entry, idx) => (
                  <li
                    key={entry}
                    className="py-3.5 border-b border-[#23262B] flex items-baseline gap-4 text-[15px] text-[#ECEDEF]"
                  >
                    <span className="dossier-mono-label tabular-nums text-[var(--ink-50)]">
                      0{idx + 1}
                    </span>
                    <span>{entry}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* 04 Trekking — 7 cols with 16:9 trek strip above the trail list */}
          {trekking && (
            <div className="lg:col-span-7 border-t border-[#23262B] pt-7">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="dossier-mono-label text-[var(--ink-50)]">
                    {trekking.index} / {trekking.detail}
                  </span>
                  <h3 className="mt-2 text-[26px] leading-[1.2] font-medium tracking-[-0.02em] text-[#ECEDEF]">
                    {trekking.title}
                  </h3>
                </div>
                <HobbyMark kind="mountain" />
              </div>

              <p className="mt-3 text-[15px] leading-[1.6] text-[#A8ACB3] max-w-[56ch]">
                {trekking.body}
              </p>

              {trekFrame && (
                <div className="relative mt-6 aspect-[16/9] w-full rounded-[18px] bg-[#171A1E] border border-[#23262B] overflow-hidden">
                  <PictureFrame
                    src={trekFrame.src}
                    webp={trekFrame.webp}
                    alt={trekFrame.alt}
                    width={getPhotoDimensions(trekFrame).width}
                    height={getPhotoDimensions(trekFrame).height}
                    loading="eager"
                    className="w-full h-full object-cover object-[center_45%]"
                  />
                </div>
              )}

              <ul className="mt-6 border-t border-[#23262B]">
                {trekking.list.map((entry) => {
                  const [trail, note] = entry.split(' — ');
                  return (
                    <li
                      key={entry}
                      className="py-3.5 border-b border-[#23262B] flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 sm:gap-6"
                    >
                      <span className="text-[17px] font-medium text-[#ECEDEF]">
                        {trail}
                      </span>
                      {note && (
                        <span className="dossier-mono-label text-[var(--ink-50)] sm:text-right">
                          {note}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
