import { photographyContent } from '@/lib/photographyContent';
import { PhotographyClient } from '@/components/photography/PhotographyClient';

export default function PhotographyPage() {
  return <PhotographyClient content={photographyContent} />;
}
