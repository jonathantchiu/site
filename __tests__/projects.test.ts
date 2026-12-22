import { describe, it, expect, afterEach } from 'vitest';
import { writeFileSync, unlinkSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import {
  getAllProjects,
  getFeaturedProjects,
  getProject,
  getProjectSlugs,
  sortByYearDesc,
  selectFeatured,
  parseGallery,
  type Project,
} from '@/lib/projects';

const CONTENT_DIR = join(process.cwd(), 'content', 'projects');

function makeProject(overrides: Partial<Project>): Project {
  return {
    slug: 'placeholder',
    title: 'Placeholder',
    year: '2020',
    hook: 'A placeholder hook.',
    stack: ['TypeScript'],
    repo: 'https://github.com/example/placeholder',
    cover: '/projects/placeholder/cover',
    coverWidth: 768,
    coverHeight: 1024,
    featured: false,
    pixelArt: false,
    content: 'x'.repeat(250),
    gallery: [],
    ...overrides,
  };
}

describe('getAllProjects', () => {
  it('returns every project in content/projects', () => {
    const projects = getAllProjects();
    expect(projects.length).toBeGreaterThanOrEqual(2);
    expect(projects.map((p) => p.slug).sort()).toEqual(['bento', 'cognify', 'uniden']);
  });

  it('sorts newest year first', () => {
    const years = getAllProjects().map((p) => p.year);
    expect([...years].sort().reverse()).toEqual(years);
  });

  it('parses every required frontmatter field', () => {
    for (const project of getAllProjects()) {
      expect(project.title, `${project.slug} title`).toBeTruthy();
      expect(project.year, `${project.slug} year`).toMatch(/^\d{4}$/);
      expect(project.hook, `${project.slug} hook`).toBeTruthy();
      expect(project.stack.length, `${project.slug} stack`).toBeGreaterThan(0);
      expect(project.repo, `${project.slug} repo`).toMatch(/^https:\/\/github\.com\//);
      expect(project.content.length, `${project.slug} body`).toBeGreaterThan(200);
    }
  });
});

describe('getFeaturedProjects', () => {
  it('returns only featured projects', () => {
    const featured = getFeaturedProjects();
    expect(featured.length).toBeGreaterThan(0);
    expect(featured.every((p) => p.featured)).toBe(true);
  });
});

describe('getProject', () => {
  it('finds a project by slug', () => {
    expect(getProject('bento')?.title).toBe('Bento');
  });

  it('returns null for an unknown slug', () => {
    expect(getProject('does-not-exist')).toBeNull();
  });

  it('reads coverWidth and coverHeight from the real bento.mdx frontmatter', () => {
    const bento = getProject('bento');
    expect(bento?.coverWidth).toBe(768);
    expect(bento?.coverHeight).toBe(1586);
  });
});

describe('parse() cover dimension fallback', () => {
  const fixtureSlug = '__test-fixture-no-cover-dims__';
  const fixturePath = join(CONTENT_DIR, `${fixtureSlug}.mdx`);

  afterEach(() => {
    if (existsSync(fixturePath)) unlinkSync(fixturePath);
  });

  it('defaults to 768x1024 when frontmatter omits coverWidth/coverHeight', () => {
    writeFileSync(
      fixturePath,
      [
        '---',
        'title: Fixture',
        "year: '2020'",
        'hook: A fixture project with no cover dimensions in frontmatter.',
        "stack: ['TypeScript']",
        'repo: https://github.com/example/fixture',
        'cover: /projects/fixture/cover',
        'featured: false',
        '---',
        '',
        'Body content long enough to be a plausible project write-up for the test fixture.',
      ].join('\n')
    );

    const fixture = getAllProjects().find((p) => p.slug === fixtureSlug);
    expect(fixture).toBeTruthy();
    expect(fixture?.coverWidth).toBe(768);
    expect(fixture?.coverHeight).toBe(1024);
  });
});

describe('getProjectSlugs', () => {
  it('returns one slug per project', () => {
    expect(getProjectSlugs().sort()).toEqual(['bento', 'cognify', 'uniden']);
  });
});

describe('sortByYearDesc', () => {
  it('sorts a synthetic set of distinct years newest first', () => {
    const input = [
      makeProject({ slug: 'a', year: '2024' }),
      makeProject({ slug: 'b', year: '2026' }),
      makeProject({ slug: 'c', year: '2025' }),
    ];
    expect(sortByYearDesc(input).map((p) => p.slug)).toEqual(['b', 'c', 'a']);
  });

  it('does not mutate the input array', () => {
    const input = [
      makeProject({ slug: 'a', year: '2024' }),
      makeProject({ slug: 'b', year: '2026' }),
    ];
    const originalOrder = input.map((p) => p.slug);
    sortByYearDesc(input);
    expect(input.map((p) => p.slug)).toEqual(originalOrder);
  });
});

describe('selectFeatured', () => {
  it('keeps only featured projects from a mixed synthetic set', () => {
    const input = [
      makeProject({ slug: 'a', featured: true }),
      makeProject({ slug: 'b', featured: false }),
      makeProject({ slug: 'c', featured: true }),
    ];
    expect(selectFeatured(input).map((p) => p.slug)).toEqual(['a', 'c']);
  });
});

describe('parseGallery', () => {
  it('reads base, alt and real dimensions from Screenshot tags', () => {
    const shots = parseGallery(
      'Intro\n<Screenshot base="/projects/x/a" alt="First screen" width="1200" height="2478" />\ntext\n<Screenshot base="/projects/x/b" alt="Second" />',
    );
    expect(shots).toEqual([
      { base: '/projects/x/a', alt: 'First screen', width: 1200, height: 2478 },
      { base: '/projects/x/b', alt: 'Second', width: 768, height: 1024 },
    ]);
  });

  it('reads PixelShot tags as single native-size pixel-art images', () => {
    expect(parseGallery('<PixelShot src="/projects/r/a.png" alt="Home" width="528" height="180" />')).toEqual([
      { base: '/projects/r/a.png', alt: 'Home', width: 528, height: 180, pixel: true },
    ]);
  });

  it('gives every featured project at least two gallery layers', () => {
    for (const p of getFeaturedProjects()) {
      expect(p.gallery.length, p.slug).toBeGreaterThanOrEqual(2);
    }
  });
});
