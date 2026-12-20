import type { Metadata } from 'next';
import { getAllTestimonials } from '@/lib/testimonials';
import { RecommendationsClient } from '@/components/recommendations/RecommendationsClient';

export const metadata: Metadata = {
  title: 'Echoes — Recommendations for Om Deshmukh, Solution Architect',
  description:
    'Recommendations from programme leads, product owners, delivery managers, and engineers who have worked with Om Deshmukh.',
  alternates: { canonical: '/recommendations' },
  openGraph: {
    title: 'Echoes — Recommendations for Om Deshmukh, Solution Architect',
    description:
      'Recommendations from programme leads, product owners, delivery managers, and engineers who have worked with Om Deshmukh.',
    url: '/recommendations',
    siteName: 'Om Deshmukh',
    type: 'website',
    images: [
      {
        url: '/blog/images/og/default.png',
        width: 1200,
        height: 630,
        alt: 'Om Deshmukh — Solution Architect',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Echoes — Recommendations for Om Deshmukh, Solution Architect',
    description:
      'Recommendations from programme leads, product owners, delivery managers, and engineers who have worked with Om Deshmukh.',
    images: ['/blog/images/og/default.png'],
  },
};

export default function RecommendationsPage() {
  const testimonials = getAllTestimonials();
  return <RecommendationsClient testimonials={testimonials} />;
}
