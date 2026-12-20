import type { BlogPost, BlogPostMetadata } from './markdown';
import type { WorldProject } from './worldContent';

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

export interface ProjectsCollectionJsonLd {
  '@context': 'https://schema.org';
  '@type': 'CollectionPage';
  name: string;
  description: string;
  url: string;
  mainEntity: {
    '@type': 'ItemList';
    numberOfItems: number;
    itemListElement: Array<{
      '@type': 'ListItem';
      position: number;
      item: {
        '@type': 'CreativeWork';
        name: string;
        description: string;
        dateCreated: string;
        keywords: string;
        url?: string;
      };
    }>;
  };
}

/**
 * Build schema.org CollectionPage + ItemList JSON-LD for the projects archive.
 */
export function buildProjectsJsonLd(projects: WorldProject[]): ProjectsCollectionJsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Work — Enterprise Cloud, Agentic AI & MCP Systems | Om Deshmukh',
    description:
      'Enterprise architecture, agent tooling and AgriTech prototypes — live, shipped, or both.',
    url: `${SITE_URL}/projects`,
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: projects.length,
      itemListElement: projects.map((project, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        item: {
          '@type': 'CreativeWork',
          name: project.title,
          description: project.blurb,
          dateCreated: project.year,
          keywords: project.tech.join(', '),
          url: project.liveUrl || project.githubUrl || `${SITE_URL}/projects`,
        },
      })),
    },
  };
}

export interface BlogCollectionJsonLd {
  '@context': 'https://schema.org';
  '@type': 'Blog';
  name: string;
  description: string;
  url: string;
  author: {
    '@type': 'Person';
    name: string;
    url: string;
  };
  blogPost: Array<{
    '@type': 'BlogPosting';
    headline: string;
    description: string;
    datePublished: string;
    url: string;
  }>;
}

/**
 * Build schema.org Blog JSON-LD for the writing index.
 */
export function buildBlogIndexJsonLd(posts: BlogPostMetadata[]): BlogCollectionJsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    name: 'Writing | Om Deshmukh',
    description:
      'Long-form notes on agent memory, agent stacks, MCP tooling, cloud architecture and AgriTech.',
    url: `${SITE_URL}/blog`,
    author: {
      '@type': 'Person',
      name: AUTHOR_NAME,
      url: AUTHOR_URL,
    },
    blogPost: posts.map((post) => ({
      '@type': 'BlogPosting',
      headline: post.title,
      description: post.excerpt,
      datePublished: post.date,
      url: `${SITE_URL}/blog/${post.slug}`,
    })),
  };
}
