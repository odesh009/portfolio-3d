import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Contact | Om Deshmukh',
  description: 'Get in touch with Om Deshmukh for cloud architecture, AgriTech projects, or collaboration opportunities.',
};

export default function ContactLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
