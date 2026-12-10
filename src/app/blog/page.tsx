import { getAllPosts } from '@/lib/markdown';
import BlogClient from './BlogClient';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Blog | Om Deshmukh',
  description: 'Insights on cloud architecture, AgriTech innovations, and technology trends.',
  alternates: { canonical: '/blog' },
  openGraph: {
    title: 'Blog | Om Deshmukh',
    description: 'Insights on cloud architecture, AgriTech innovations, and technology trends.',
    url: '/blog',
    siteName: 'Om Deshmukh',
    type: 'website',
    images: [{ url: '/blog/images/og/default.png', width: 1200, height: 630, alt: 'Om Deshmukh, writing on agent systems and memory' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Blog | Om Deshmukh',
    description: 'Insights on cloud architecture, AgriTech innovations, and technology trends.',
    images: ['/blog/images/og/default.png'],
  },
};

// Helper function to determine category from tags
const getCategory = (tags: string[]): 'tech' | 'farming' => {
  const lowerTags = tags.map(t => t.toLowerCase());
  const farmingKeywords = ['agritech', 'agriculture', 'farming', 'iot', 'sustainability'];
  const hasFarming = lowerTags.some(tag => farmingKeywords.some(keyword => tag.includes(keyword)));
  return hasFarming ? 'farming' : 'tech';
};

export default function BlogPage() {
  // Load blog posts from markdown files on the server
  const allPosts = getAllPosts();

  // Map posts to include category and format for display
  const blogPosts = allPosts.map(post => ({
    ...post,
    id: post.slug,
    category: getCategory(post.tags),
    publishedAt: post.date,
    readTime: post.readTime || '5 min read',
  }));

  return <BlogClient blogPosts={blogPosts} />;
}
