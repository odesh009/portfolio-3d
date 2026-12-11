import { siteContent } from '@/lib/siteContent';
import { getAllPosts } from '@/lib/markdown';
import { HeroSection } from '@/components/dossier/HeroSection';
import { NowSection } from '@/components/dossier/NowSection';
import { ArcSection } from '@/components/dossier/ArcSection';
import { SelectedWorkSection } from '@/components/dossier/SelectedWorkSection';
import { NumbersBand } from '@/components/dossier/NumbersBand';
import { ProcessSection } from '@/components/dossier/ProcessSection';
import { StackSection } from '@/components/dossier/StackSection';
import { WritingSection } from '@/components/dossier/WritingSection';
import { OffClockSection } from '@/components/dossier/OffClockSection';
import { RecommendationsSection } from '@/components/dossier/RecommendationsSection';
import { ContactSection } from '@/components/dossier/ContactSection';

function formatShortMonthYear(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).toUpperCase();
}

export default function Home() {
  const postsBySlug = new Map(getAllPosts().map((p) => [p.slug, p]));
  const writingWithDates = {
    ...siteContent.writing,
    items: siteContent.writing.items.map((item) => {
      const slug = item.href.split('/').pop() ?? '';
      const post = postsBySlug.get(slug);
      return {
        ...item,
        date: post?.date ? formatShortMonthYear(post.date) : undefined,
      };
    }),
  };

  return (
    <div className="relative min-h-screen bg-[#0B0C0E] text-[#ECEDEF]">
      {/* Subtle 3% grain over dark ground */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[1] dossier-grain"
      />

      <div className="relative z-[2]">
        <HeroSection hero={siteContent.hero} />
        <NowSection now={siteContent.now} />
        <ArcSection arc={siteContent.arc} />
        <SelectedWorkSection work={siteContent.work} />
        <NumbersBand numbers={siteContent.numbers} />
        <ProcessSection process={siteContent.process} />
        <StackSection stack={siteContent.stack} />
        <WritingSection writing={writingWithDates} />
        <OffClockSection offClock={siteContent.offClock} />
        <RecommendationsSection recommendations={siteContent.recommendations} />
        <ContactSection contact={siteContent.contact} meta={siteContent.meta} />
      </div>
    </div>
  );
}
