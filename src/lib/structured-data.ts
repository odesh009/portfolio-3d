import type { BlogPost } from './markdown';

const SITE_URL = 'https://omdeshmukh.com';
const AUTHOR_NAME = 'Om Deshmukh';
const AUTHOR_URL = 'https://www.linkedin.com/in/odesh009';
const PUBLISHER_LOGO_URL = `${SITE_URL}/favicon.ico`;

export interface BlogPostingJsonLd {
  '@context': 'https://schema.org';
  '@type': 'BlogPosting';
  headline: string;
  description: string;
  datePublished: string;
  dateModified: string;
  author: {
    '@type': 'Person';
    name: string;
    url: string;
  };
  publisher: {
    '@type': 'Organization';
    name: string;
    logo: {
      '@type': 'ImageObject';
      url: string;
    };
  };
  image: {
    '@type': 'ImageObject';
    url: string;
    width: number;
    height: number;
  };
  mainEntityOfPage: {
    '@type': 'WebPage';
    '@id': string;
  };
  keywords: string[];
}

/**
 * Build schema.org BlogPosting JSON-LD structured data for a blog post.
 */
export function buildBlogPostingJsonLd(post: BlogPost): BlogPostingJsonLd {
  const postUrl = `${SITE_URL}/blog/${post.slug}`;
  const ogImageUrl = `${SITE_URL}/blog/images/og/${post.slug}.png`;

  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.excerpt || `Read about ${post.title} on Om Deshmukh's blog.`,
    datePublished: post.date,
    dateModified: post.date,
    author: {
      '@type': 'Person',
      name: AUTHOR_NAME,
      url: AUTHOR_URL,
    },
    publisher: {
      '@type': 'Organization',
      name: AUTHOR_NAME,
      logo: {
        '@type': 'ImageObject',
        url: PUBLISHER_LOGO_URL,
      },
    },
    image: {
      '@type': 'ImageObject',
      url: ogImageUrl,
      width: 1200,
      height: 630,
    },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': postUrl,
    },
    keywords: post.tags,
  };
}
