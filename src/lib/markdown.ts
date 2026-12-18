import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';


const postsDirectory = path.join(process.cwd(), 'content/blog');

export interface BlogPost {
  slug: string;
  title: string;
  date: string;
  excerpt: string;
  author: string;
  authorLink?: string;
  tags: string[];
  featured: boolean;
  content: string;
  readTime?: string;
}

export interface BlogPostMetadata {
  slug: string;
  title: string;
  date: string;
  excerpt: string;
  author: string;
  authorLink?: string;
  tags: string[];
  featured: boolean;
  readTime?: string;
  wordCount?: number;
  readMinutes?: number;
  sections?: string[];
}

/**
 * Get all blog post slugs
 */
export function getAllPostSlugs(): string[] {
  if (!fs.existsSync(postsDirectory)) {
    return [];
  }
  
  const fileNames = fs.readdirSync(postsDirectory);
  return fileNames
    .filter(fileName => fileName.endsWith('.md'))
    .map(fileName => fileName.replace(/\.md$/, ''));
}

/**
 * Get metadata for all blog posts (without content)
 */
export function getAllPosts(): BlogPostMetadata[] {
  const slugs = getAllPostSlugs();
  
  const posts = slugs.map(slug => {
    const fullPath = path.join(postsDirectory, `${slug}.md`);
    const fileContents = fs.readFileSync(fullPath, 'utf8');
    const { data, content } = matter(fileContents);
    const wordCount = countWords(content);
    const readMinutes = Math.max(1, Math.ceil(wordCount / 200));
    const sections = extractSections(content);

    return {
      slug,
      title: data.title || '',
      date: data.date || '',
      excerpt: data.excerpt || '',
      author: data.author || 'Om Deshmukh',
      authorLink: data.authorLink,
      tags: data.tags || [],
      featured: data.featured || false,
      readTime: data.readTime || `${readMinutes} min read`,
      wordCount,
      readMinutes,
      sections,
    };
  });
  
  // Sort posts by date descending (newest first)
  return posts.sort((a, b) => {
    const timeA = Date.parse(a.date) || 0;
    const timeB = Date.parse(b.date) || 0;
    if (timeB !== timeA) return timeB - timeA;
    return b.slug.localeCompare(a.slug);
  });
}

/**
 * Get a single blog post by slug (with content)
 */
export async function getPostBySlug(slug: string): Promise<BlogPost | null> {
  try {
    console.log('[getPostBySlug] Looking for slug:', slug);
    console.log('[getPostBySlug] Posts directory:', postsDirectory);
    
    const fullPath = path.join(postsDirectory, `${slug}.md`);
    console.log('[getPostBySlug] Full path:', fullPath);
    console.log('[getPostBySlug] File exists:', fs.existsSync(fullPath));
    
    const fileContents = fs.readFileSync(fullPath, 'utf8');
    const { data, content } = matter(fileContents);
    
    // Return raw content for client-side rendering with react-markdown
    return {
      slug,
      title: data.title || '',
      date: data.date || '',
      excerpt: data.excerpt || '',
      author: data.author || 'Om Deshmukh',
      authorLink: data.authorLink,
      tags: data.tags || [],
      featured: data.featured || false,
      content: content,
      readTime: data.readTime || calculateReadTime(content),
    };
  } catch (error) {
    console.error(`[getPostBySlug] Error reading post ${slug}:`, error);
    return null;
  }
}

/**
 * Get posts by tag
 */
export function getPostsByTag(tag: string): BlogPostMetadata[] {
  const allPosts = getAllPosts();
  return allPosts.filter(post => 
    post.tags.some(t => t.toLowerCase() === tag.toLowerCase())
  );
}

/**
 * Get featured posts
 */
export function getFeaturedPosts(): BlogPostMetadata[] {
  const allPosts = getAllPosts();
  return allPosts.filter(post => post.featured);
}

function countWords(content: string): number {
  const trimmed = content.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

function extractSections(content: string): string[] {
  const matches = content.match(/^##\s+(.+)$/gm) || [];
  return matches
    .map((line) => line.replace(/^##\s+/, '').trim())
    .filter((h) => h.length > 0)
    .slice(0, 6);
}

/**
 * Calculate estimated read time
 */
function calculateReadTime(content: string): string {
  const minutes = Math.max(1, Math.ceil(countWords(content) / 200));
  return `${minutes} min read`;
}

/**
 * Get all unique tags from all posts
 */
export function getAllTags(): string[] {
  const allPosts = getAllPosts();
  const tagsSet = new Set<string>();
  
  allPosts.forEach(post => {
    post.tags.forEach(tag => tagsSet.add(tag));
  });
  
  return Array.from(tagsSet).sort();
}
