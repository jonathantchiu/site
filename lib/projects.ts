import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import matter from 'gray-matter';

const CONTENT_DIR = join(process.cwd(), 'content', 'projects');

export interface Project {
  slug: string;
  title: string;
  year: string;
  hook: string;
  stack: string[];
  repo: string;
  cover: string;
  coverWidth: number;
  coverHeight: number;
  featured: boolean;
  pixelArt: boolean;
  content: string;
  gallery: Shot[];
}

export interface Shot {
  base: string;
  alt: string;
  width: number;
  height: number;
  // Pixel art ships as a single PNG at native size (no responsive WebP
  // set), drawn with nearest-neighbor scaling. `base` is then the full path.
  pixel?: boolean;
  // Phone screenshots are drawn inside an iPhone frame.
  device?: 'phone';
}

// The <Screenshot /> tags inside a project's MDX double as its gallery: the
// home page's exploded view stacks them as layers, so the alt text and real
// dimensions are written once, in the writeup.
export function parseGallery(content: string): Shot[] {
  const shots: Shot[] = [];
  for (const [tag, kind] of content.matchAll(/<(Screenshot|PixelShot)\b[^>]*\/>/g)) {
    const attr = (name: string) => tag.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1];
    const pixel = kind === 'PixelShot';
    const base = attr(pixel ? 'src' : 'base');
    const alt = attr('alt');
    if (!base || !alt) continue;
    const shot: Shot = { base, alt, width: Number(attr('width') ?? 768), height: Number(attr('height') ?? 1024) };
    if (pixel) shot.pixel = true;
    if (attr('device') === 'phone') shot.device = 'phone';
    shots.push(shot);
  }
  return shots;
}

function parse(filename: string): Project {
  const slug = filename.replace(/\.mdx$/, '');
  const raw = readFileSync(join(CONTENT_DIR, filename), 'utf8');
  const { data, content } = matter(raw);

  for (const field of ['title', 'year', 'hook', 'stack', 'repo', 'cover']) {
    if (data[field] === undefined) {
      throw new Error(`${filename}: missing required frontmatter field "${field}"`);
    }
  }

  return {
    slug,
    title: String(data.title),
    year: String(data.year),
    hook: String(data.hook),
    stack: data.stack as string[],
    repo: String(data.repo),
    cover: String(data.cover),
    coverWidth: data.coverWidth !== undefined ? Number(data.coverWidth) : 768,
    coverHeight: data.coverHeight !== undefined ? Number(data.coverHeight) : 1024,
    featured: Boolean(data.featured),
    pixelArt: Boolean(data.pixelArt),
    content,
    gallery: parseGallery(content),
  };
}

export function sortByYearDesc(projects: Project[]): Project[] {
  return [...projects].sort((a, b) => b.year.localeCompare(a.year));
}

export function selectFeatured(projects: Project[]): Project[] {
  return projects.filter((p) => p.featured);
}

export function getAllProjects(): Project[] {
  return sortByYearDesc(
    readdirSync(CONTENT_DIR)
      .filter((f) => f.endsWith('.mdx'))
      .map(parse)
  );
}

export function getFeaturedProjects(): Project[] {
  return selectFeatured(getAllProjects());
}

export function getProject(slug: string): Project | null {
  return getAllProjects().find((p) => p.slug === slug) ?? null;
}

export function getProjectSlugs(): string[] {
  return getAllProjects().map((p) => p.slug);
}
