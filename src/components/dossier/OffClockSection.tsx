import { OffClockItem, SiteContent } from '@/lib/siteContent';
import {
  getPhotoDimensions,
  photographyContent,
} from '@/lib/photographyContent';
import { PictureFrame } from './PictureFrame';

interface OffClockSectionProps {
  offClock: SiteContent['offClock'];
}

function HobbyMark({
  kind,
}: {
  kind: 'camera' | 'seedling' | 'controller' | 'mountain' | 'book';
}) {
  if (kind === 'book') {
    return (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M4 5.5C4 4.67 4.67 4 5.5 4H11V19.5H5.5C4.67 19.5 4 18.83 4 18V5.5Z"
          stroke="#71767E"
          strokeWidth="1.25"
        />
        <path
          d="M20 5.5C20 4.67 19.33 4 18.5 4H13V19.5H18.5C19.33 19.5 20 18.83 20 18V5.5Z"
          stroke="#71767E"
          strokeWidth="1.25"
        />
        <path d="M11 4V19.5M13 4V19.5" stroke="#C97A46" strokeWidth="1.25" />
        <line x1="6.5" y1="8.5" x2="9" y2="8.5" stroke="#ECEDEF" strokeWidth="1.25" />
        <line x1="15" y1="8.5" x2="17.5" y2="8.5" stroke="#ECEDEF" strokeWidth="1.25" />
      </svg>
    );
  }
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
  const books = byId.books;

  const photographyFrames = photographyContent.meta.frames.slice(0, 3);
  const farmingImage = farming?.images[0];
  const gamesImage = games?.images[0];
  const booksImage = books?.images[0];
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

        <div className="mt-12 lg:mt-14">
          {/* At lg each block's top inset lives on its first subgrid row instead
              of as container padding, so the inset is part of the shared track
              sizing and both columns keep the same image-row top edge. */}
          {/* Row 1 — Trekking beside Modern farming. The four-track subgrid keeps
              the copy, image and list rows aligned across both blocks. */}
          <div className="grid grid-cols-1 lg:grid-cols-12 lg:grid-rows-[auto_auto_auto_auto] gap-x-8 xl:gap-x-10 gap-y-12 lg:gap-y-0">
            {/* Trekking — 6 cols with equal-height trek strip above the trail list */}
            {trekking && (
              <div className="lg:col-span-6 lg:row-span-4 lg:grid lg:grid-rows-subgrid lg:gap-y-0 border-t border-[var(--line)] pt-7 lg:pt-0">
                <div className="flex items-start justify-between gap-4 lg:pt-7">
                  <div>
                    <span className="dossier-mono-label text-[var(--ink-50)]">
                      {trekking.index} / {trekking.detail}
                    </span>
                    <h3 className="mt-2 text-[26px] leading-[1.2] font-medium tracking-[-0.02em] text-[var(--ink)]">
                      {trekking.title}
                    </h3>
                  </div>
                  <HobbyMark kind="mountain" />
                </div>

                <p className="mt-3 text-[15px] leading-[1.6] text-[var(--ink-70)] max-w-[56ch]">
                  {trekking.body}
                </p>

                {trekFrame && (
                  <figure className="mt-6">
                    <div className="relative aspect-[16/9] w-full rounded-[var(--radius-photo)] bg-[var(--surface-2)] border border-[var(--line)] overflow-hidden">
                      <PictureFrame
                        src={trekFrame.src}
                        webp={trekFrame.webp}
                        alt={trekFrame.alt}
                        width={getPhotoDimensions(trekFrame).width}
                        height={getPhotoDimensions(trekFrame).height}
                        loading="eager"
                        className="w-full h-full object-cover object-center"
                      />
                    </div>
                    <figcaption className="mt-2.5 truncate font-mono text-[11px] leading-[1.4] uppercase tracking-[0.16em] text-[var(--ink-50)]">
                      {trekking.images[0]?.caption}
                    </figcaption>
                  </figure>
                )}

                <ul className="mt-6 border-t border-[var(--line)]">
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

            {/* Modern farming — 6 cols with equal-height image above the list */}
            {farming && (
              <div className="lg:col-span-6 lg:row-span-4 lg:grid lg:grid-rows-subgrid lg:gap-y-0 border-t border-[var(--line)] pt-7 lg:pt-0">
                <div className="flex items-start justify-between gap-4 lg:pt-7">
                  <div>
                    <span className="dossier-mono-label text-[var(--ink-50)]">
                      {farming.index} / {farming.detail}
                    </span>
                    <h3 className="mt-2 text-[26px] leading-[1.2] font-medium tracking-[-0.02em] text-[var(--ink)]">
                      {farming.title}
                    </h3>
                  </div>
                  <HobbyMark kind="seedling" />
                </div>

                <p className="mt-3 text-[15px] leading-[1.6] text-[var(--ink-70)]">
                  {farming.body}
                </p>

                {farmingImage && (
                  <figure className="mt-6">
                    <div className="relative aspect-[16/9] w-full rounded-[var(--radius-photo)] bg-[var(--surface-2)] border border-[var(--line)] overflow-hidden">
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
                    <figcaption className="mt-2.5 font-mono text-[11px] leading-[1.4] uppercase tracking-[0.16em] text-[var(--ink-50)]">
                      {farmingImage.caption}
                    </figcaption>
                  </figure>
                )}

                <ul className="mt-6 border-t border-[var(--line)]">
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

          {/* Row 2 — Video games beside Photography. Both figures share the
              subgrid's image row so the frames read from one top edge. */}
          <div className="mt-12 lg:mt-14 grid grid-cols-1 lg:grid-cols-12 lg:grid-rows-[auto_auto_auto_auto] gap-x-8 xl:gap-x-10 gap-y-12 lg:gap-y-0">
            {/* Video games — 6 cols with equal-height image above the list */}
            {games && (
              <div className="lg:col-span-6 lg:row-span-4 lg:grid lg:grid-rows-subgrid lg:gap-y-0 border-t border-[var(--line)] pt-7 lg:pt-0">
                <div className="flex items-start justify-between gap-4 lg:pt-7">
                  <div>
                    <span className="dossier-mono-label text-[var(--ink-50)]">
                      {games.index} / {games.detail}
                    </span>
                    <h3 className="mt-2 text-[26px] leading-[1.2] font-medium tracking-[-0.02em] text-[var(--ink)]">
                      {games.title}
                    </h3>
                  </div>
                  <HobbyMark kind="controller" />
                </div>

                {gamesImage && (
                  <figure className="mt-6">
                    <div className="relative aspect-[16/9] w-full rounded-[var(--radius-photo)] bg-[var(--surface-2)] border border-[var(--line)] overflow-hidden">
                      <PictureFrame
                        src={gamesImage.src}
                        webp={gamesImage.src.replace(/\.(jpe?g|png)$/i, '.webp')}
                        alt="Desk setup after hours with mechanical keyboard, headphones on a stand, and game controller"
                        width={1264}
                        height={848}
                        loading="lazy"
                        className="w-full h-full object-cover object-center"
                      />
                    </div>
                    <figcaption className="mt-2.5 truncate font-mono text-[11px] leading-[1.4] uppercase tracking-[0.16em] text-[var(--ink-50)]">
                      {gamesImage.caption}
                    </figcaption>
                  </figure>
                )}

                <p className="mt-3 text-[15px] leading-[1.6] text-[var(--ink-70)]">
                  {games.body}
                </p>

                <ul className="mt-6 border-t border-[var(--line)]">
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

            {/* Photography — 6 cols with a horizontal 3:4 strip above the copy */}
            {photography && (
              <div className="lg:col-span-6 lg:row-span-4 lg:grid lg:grid-rows-subgrid lg:gap-y-0 border-t border-[var(--line)] pt-7 lg:pt-0">
                <div className="flex items-start justify-between gap-4 lg:pt-7">
                  <div>
                    <span className="dossier-mono-label text-[var(--ink-50)]">
                      {photography.index} / {photography.detail}
                    </span>
                    <h3 className="mt-2 text-[26px] leading-[1.2] font-medium tracking-[-0.02em] text-[var(--ink)]">
                      {photography.title}
                    </h3>
                  </div>
                  <HobbyMark kind="camera" />
                </div>

                <figure className="mt-6">
                  <div className="flex gap-[12px]">
                    {photographyFrames.map((frame) => {
                      const dims = getPhotoDimensions(frame);
                      return (
                        <div
                          key={frame.id}
                          className="relative flex-1 aspect-[3/4] rounded-[var(--radius-photo)] bg-[var(--surface-2)] border border-[var(--line)] overflow-hidden"
                        >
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
                      );
                    })}
                  </div>
                  <figcaption className="mt-2.5 truncate font-mono text-[11px] leading-[1.4] uppercase tracking-[0.16em] text-[var(--ink-50)]">
                    {photographyFrames[0]?.caption}
                  </figcaption>
                </figure>

                <p className="mt-3 text-[15px] leading-[1.6] text-[var(--ink-70)] max-w-[56ch]">
                  {photography.body}
                </p>
              </div>
            )}
          </div>

          {/* Row 3 — Books I read (full-width editorial spread: cover photo left, notes right) */}
          {books && (
            <div className="mt-12 lg:mt-14 border-t border-[var(--line)] pt-7 grid grid-cols-1 lg:grid-cols-12 gap-x-8 xl:gap-x-10 gap-y-8 items-start">
              <div className="lg:col-span-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <span className="dossier-mono-label text-[var(--ink-50)]">
                      {books.index} / {books.detail}
                    </span>
                    <h3 className="mt-2 text-[26px] leading-[1.2] font-medium tracking-[-0.02em] text-[var(--ink)]">
                      {books.title}
                    </h3>
                  </div>
                  <HobbyMark kind="book" />
                </div>

                <p className="mt-3 text-[15px] leading-[1.6] text-[var(--ink-70)] max-w-[56ch]">
                  {books.body}
                </p>

                {booksImage && (
                  <figure className="mt-6">
                    <div className="relative aspect-[16/9] w-full rounded-[var(--radius-photo)] bg-[var(--surface-2)] border border-[var(--line)] overflow-hidden">
                      <PictureFrame
                        src={booksImage.src}
                        alt="Stack of four clothbound hardcover books beside a dark mug under warm side light"
                        width={1376}
                        height={768}
                        loading="lazy"
                        className="w-full h-full object-cover object-center"
                      />
                    </div>
                    <figcaption className="mt-2.5 truncate font-mono text-[11px] leading-[1.4] uppercase tracking-[0.16em] text-[var(--ink-50)]">
                      {booksImage.caption}
                    </figcaption>
                  </figure>
                )}
              </div>

              <div className="lg:col-span-6 lg:pt-1">
                <p className="dossier-mono-label text-[var(--ink-50)] mb-3">
                  SHELF NOTES · {books.list.length} BOOKS
                </p>
                <ul className="border-t border-[var(--line)]">
                  {books.list.map((entry, idx) => {
                    const [title, note] = entry.split(' — ');
                    return (
                      <li
                        key={entry}
                        className="py-4 border-b border-[var(--line)] flex items-baseline gap-4"
                      >
                        <span className="dossier-mono-label tabular-nums text-[var(--copper)] shrink-0">
                          0{idx + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="text-[17px] font-medium text-[var(--ink)]">{title}</p>
                          {note && (
                            <p className="mt-1 text-[14.5px] leading-[1.55] text-[var(--ink-70)]">
                              {note}
                            </p>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
