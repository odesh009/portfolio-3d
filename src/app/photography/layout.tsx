import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Photography | Om Deshmukh',
  description: 'Explore Om Deshmukh\'s photography collection.',
  alternates: { canonical: '/photography' },
};

export default function PhotographyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
