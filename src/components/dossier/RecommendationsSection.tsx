import { SiteContent } from '@/lib/siteContent';

interface RecommendationsSectionProps {
  recommendations: SiteContent['recommendations'];
}

export function RecommendationsSection({
  recommendations,
}: RecommendationsSectionProps) {
  return (
    <section id="recommendations" className="dossier-section bg-[#0B0C0E]">
      <div className="dossier-container">
        <div>
          <p className="dossier-mono-label text-[#C97A46]">
            {recommendations.kicker}
          </p>
          <h2 className="dossier-display mt-3 text-[36px] sm:text-[48px] leading-[1.06] font-medium text-[#ECEDEF]">
            {recommendations.title}
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mt-12">
          {recommendations.items.map((quote) => (
            <figure
              key={quote.name}
              className="border-t border-[#23262B] pt-6 flex flex-col justify-between"
            >
              <blockquote className="font-serif italic text-[20px] leading-[1.45] text-[#ECEDEF]">
                &ldquo;{quote.text}&rdquo;
              </blockquote>

              <figcaption className="mt-6 pt-4 border-t border-[#23262B]/70">
                <p className="dossier-mono-label text-[#ECEDEF]">{quote.name}</p>
                <p className="dossier-mono-label text-[var(--ink-50)] mt-1">
                  {quote.role}
                </p>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
