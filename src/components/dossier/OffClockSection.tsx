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
        <rect x="3" y="7" width="18" height="13" stroke="var(--ink-50)" strokeWidth="1.25" />
        <path d="M8 7L9.5 4.5H14.5L16 7" stroke="var(--ink-50)" strokeWidth="1.25" />
        <circle cx="12" cy="13.5" r="3.5" stroke="var(--copper)" strokeWidth="1.25" />
        <circle cx="17.5" cy="10" r="0.8" fill="var(--green)" />
      </svg>
    );
  }
  if (kind === 'seedling') {
    return (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M12 20V10" stroke="var(--ink-50)" strokeWidth="1.25" />
        <path d="M12 13C12 9 15.5 6 19 6C19 10 16 13 12 13Z" stroke="var(--green)" strokeWidth="1.25" />
        <path d="M12 15C12 11.5 8.5 9 5 9C5 12.5 8 15 12 15Z" stroke="var(--ink-50)" strokeWidth="1.25" />
        <line x1="7" y1="20" x2="17" y2="20" stroke="var(--copper)" strokeWidth="1.25" />
      </svg>
    );
  }
  if (kind === 'controller') {
    return (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="3" y="8" width="18" height="9" rx="4" stroke="var(--ink-50)" strokeWidth="1.25" />
        <path d="M8 10.5V14.5M6 12.5H10" stroke="var(--ink)" strokeWidth="1.25" />
        <circle cx="15.5" cy="11.5" r="1" fill="var(--copper)" />
        <circle cx="17.5" cy="13.5" r="1" fill="var(--green)" />
      </svg>
    );
  }
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M3 19L9.5 7L14 14.5L16.5 11L21 19H3Z" stroke="var(--ink-50)" strokeWidth="1.25" />
      <path d="M7.5 10.7L9.5 11.8L11.3 10.3" stroke="var(--copper)" strokeWidth="1.25" />
    </svg>
  );
}

function HobbyHeader({
  item,
  kind,
}: {
  item: OffClockItem;
  kind: 'camera' | 'seedling' | 'controller' | 'mountain';
}) {
  return (
    <div className="border-t border-[var(--line)] pt-7 pb-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <span className="dossier-mono-label text-[var(--ink-50)]">
            {item.index} / {item.detail}
          </span>
          <h3 className="mt-2 text-[26px] leading-[1.2] font-medium tracking-[-0.02em] text-[var(--ink)]">
            {item.title}
          </h3>
        </div>
        <HobbyMark kind={kind} />
      </div>

      <p className="mt-3 text-[15px] leading-[1.6] text-[var(--ink-70)] max-w-[56ch]">
        {item.body}
      </p>
    </div>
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
  const farmingImage = farming?.images[0];
  const gamesImage = games?.images[0];
  const trekFrame = photographyContent.meta.frames.find((frame) => frame.id === 'trek');

  return (
    <section
      id="off-clock"
      className="dossier-section bg-[var(--surface)] border-t border-b border-[var(--line)]"
    >
      <div className="dossier-container">
        <div className="max-w-[58ch]">
          <p className="dossier-mono-label text-[var(--copper)]">{offClock.kicker}</p>
          <h2 className="dossier-display mt-3 text-[36px] sm:text-[48px] leading-[1.06] font-medium text-[var(--ink)]">
            {offClock.title}
          </h2>
          <p className="mt-4 text-[17px] leading-[1.65] text-[var(--ink-70)]">
            {offClock.body}
          </p>
        </div>

        <div className="mt-12 lg:mt-14 space-y-12">
          {/* Row 1: 01 Photography (4:5 trio) + 02 Modern farming (3:2) aligned on the same media top edge */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-8 xl:gap-x-10 gap-y-12">
            {photography && (
              <div className="lg:row-span-3 lg:grid lg:grid-rows-subgrid">
                <HobbyHeader item={photography} kind="camera" />

                <div className="grid grid-cols-3 gap-3 items-start">
                  {photographyFrames.map((frame) => {
                    const dims = getPhotoDimensions(frame);
                    return (
                      <figure key={frame.id} className="group min-w-0">
                        <div className="relative aspect-[4/5] w-full rounded-[var(--radius-photo)] overflow-hidden">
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
                        <figcaption className="mt-2.5 font-mono text-[11px] leading-[1.4] uppercase tracking-[0.14em] text-[var(--ink-50)] truncate">
                          {frame.caption}
                        </figcaption>
                      </figure>
                    );
                  })}
                </div>

                <div aria-hidden="true" className="hidden lg:block" />
              </div>
            )}

            {farming && (
              <div className="lg:row-span-3 lg:grid lg:grid-rows-subgrid">
                <HobbyHeader item={farming} kind="seedling" />

                {farmingImage ? (
                  <figure className="min-w-0">
                    <div className="relative aspect-[3/2] w-full rounded-[var(--radius-photo)] overflow-hidden">
                      <PictureFrame
                        src={farmingImage.src}
                        webp={farmingImage.src.replace(/\.(jpe?g|png)$/i, '.webp')}
                        alt="Terrace raised beds with chillies, basil, soil moisture probe, and small greenhouse"
                        width={1264}
                        height={848}
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <figcaption className="mt-2.5 font-mono text-[11px] leading-[1.4] uppercase tracking-[0.16em] text-[var(--ink-50)] truncate">
                      {farmingImage.caption}
                    </figcaption>
                  </figure>
                ) : (
                  <div aria-hidden="true" />
                )}

                <ul className="mt-6 border-t border-[var(--line)] self-start">
                  {farming.list.map((entry) => (
                    <li
                      key={entry}
                      className="py-2.5 border-b border-[var(--line)] flex items-center justify-between gap-4 text-[15px] text-[var(--ink)]"
                    >
                      <span>{entry}</span>
                      <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-[var(--green)]" />
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Row 2: 03 Video games (3:2) + 04 Trekking (16:9) aligned on the same media top edge */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-8 xl:gap-x-10 gap-y-12">
            {games && (
              <div className="lg:row-span-3 lg:grid lg:grid-rows-subgrid">
                <HobbyHeader item={games} kind="controller" />

                {gamesImage ? (
                  <figure className="min-w-0">
                    <div className="relative aspect-[3/2] w-full rounded-[var(--radius-photo)] overflow-hidden">
                      <PictureFrame
                        src={gamesImage.src}
                        webp={gamesImage.src.replace(/\.(jpe?g|png)$/i, '.webp')}
                        alt="Desk setup after hours with mechanical keyboard, headphones on a stand, and game controller"
                        width={1264}
                        height={848}
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <figcaption className="mt-2.5 font-mono text-[11px] leading-[1.4] uppercase tracking-[0.16em] text-[var(--ink-50)] truncate">
                      {gamesImage.caption}
                    </figcaption>
                  </figure>
                ) : (
                  <div aria-hidden="true" />
                )}

                <ul className="mt-6 border-t border-[var(--line)] self-start">
                  {games.list.map((entry, idx) => (
                    <li
                      key={entry}
                      className="py-3.5 border-b border-[var(--line)] flex items-baseline gap-4 text-[15px] text-[var(--ink)]"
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

            {trekking && (
              <div className="lg:row-span-3 lg:grid lg:grid-rows-subgrid">
                <HobbyHeader item={trekking} kind="mountain" />

                {trekFrame ? (
                  <figure className="min-w-0">
                    <div className="relative aspect-[16/9] w-full rounded-[var(--radius-photo)] overflow-hidden">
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
                    <figcaption className="mt-2.5 font-mono text-[11px] leading-[1.4] uppercase tracking-[0.16em] text-[var(--ink-50)] truncate">
                      {trekFrame.caption}
                    </figcaption>
                  </figure>
                ) : (
                  <div aria-hidden="true" />
                )}

                <ul className="mt-6 border-t border-[var(--line)] self-start">
                  {trekking.list.map((entry) => {
                    const [trail, note] = entry.split(' — ');
                    return (
                      <li
                        key={entry}
                        className="py-3.5 border-b border-[var(--line)] flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 sm:gap-6"
                      >
                        <span className="text-[17px] font-medium text-[var(--ink)]">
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
      </div>
    </section>
  );
}
