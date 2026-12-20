import Link from 'next/link';
import { getAllPostSlugs, getPostBySlug } from '@/lib/markdown';
import { buildBlogPostingJsonLd } from '@/lib/structured-data';
import BlogPostClient from './BlogPostClient';
import { Metadata } from 'next';

// Generate metadata for each blog post
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  
  if (!post) {
    return {
      title: 'Post Not Found | Om Deshmukh',
    };
  }

  return {
    title: `${post.title} | Om Deshmukh`,
    description: post.excerpt || `Read ${post.title} in Om Deshmukh's writing on agentic AI and enterprise cloud.`,
    alternates: { canonical: `/blog/${slug}` },
    openGraph: {
      title: post.title,
      description: post.excerpt || `Read ${post.title} in Om Deshmukh's writing on agentic AI and enterprise cloud.`,
      url: `/blog/${slug}`,
      siteName: 'Om Deshmukh',
      type: 'article',
      publishedTime: post.date,
      authors: [post.author || 'Om Deshmukh'],
      tags: post.tags,
      images: [
        {
          url: `/blog/images/og/${slug}.png`,
          width: 1200,
          height: 630,
          alt: post.title,
          type: 'image/png',
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: post.title,
      description: post.excerpt || `Read ${post.title} in Om Deshmukh's writing on agentic AI and enterprise cloud.`,
      images: [`/blog/images/og/${slug}.png`],
    },
  };
}

// Generate static params for all blog posts
export async function generateStaticParams() {
  const slugs = getAllPostSlugs();
  return slugs.map((slug) => ({
    slug: slug,
  }));
}

// Helper function to determine category from tags
const getCategory = (tags: string[]): 'tech' | 'farming' => {
  const lowerTags = tags.map(t => t.toLowerCase());
  const farmingKeywords = ['agritech', 'agriculture', 'farming', 'iot', 'sustainability'];
  const hasFarming = lowerTags.some(tag => farmingKeywords.some(keyword => tag.includes(keyword)));
  return hasFarming ? 'farming' : 'tech';
};

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  // In Next.js 15, params is a Promise that needs to be awaited
  const { slug } = await params;
  
  console.log('[BlogPostPage] Received slug:', slug);
  const post = await getPostBySlug(slug);
  console.log('[BlogPostPage] Post found:', !!post);

  if (!post) {
    return (
      <div className="min-h-screen pt-24 pb-16 flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-slate-800 mb-4">Post Not Found</h1>
          <p className="text-slate-600 mb-4">Could not find blog post with slug: {slug}</p>
          <Link href="/blog" className="text-tech-blue-600 hover:underline">
            ← Back to Blog
          </Link>
        </div>
      </div>
    );
  }

  const category = getCategory(post.tags);
  const jsonLd = buildBlogPostingJsonLd(post);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c'),
        }}
      />
      <BlogPostClient post={post} category={category} />
    </>
  );
}
