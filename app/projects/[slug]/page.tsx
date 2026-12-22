import Link from 'next/link';
import { notFound } from 'next/navigation';
import { MDXRemote } from 'next-mdx-remote/rsc';
import { getProject, getProjectSlugs } from '@/lib/projects';
import { Screenshot } from '@/components/Screenshot';
import { PixelShot } from '@/components/PixelShot';

export function generateStaticParams() {
  return getProjectSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const project = getProject(slug);
  return { title: project ? `${project.title} — Jonathan Chiu` : 'Not found' };
}

export default async function ProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) notFound();

  return (
    <article className="px-pad pb-24 pt-32">
      <Link href="/projects" className="label inline-flex min-h-[44px] items-center gap-2 text-muted hover:text-ink">
        <span aria-hidden="true">←</span> All Work
      </Link>
      <header className="mt-6 grid gap-8 border-b border-line pb-10 lg:grid-cols-[1fr_auto] lg:items-end">
        <div className="min-w-0">
          <p className="label tabular text-accent">{project.year}</p>
          <h1 className="display mt-3 break-words text-[clamp(3.5rem,14vw,12rem)]" translate="no">
            {project.title}
          </h1>
          <p className="mt-6 max-w-[42ch] text-xl text-ink/85">{project.hook}</p>
        </div>
        <div className="flex flex-col items-start gap-5 lg:items-end">
          <ul className="flex flex-wrap gap-2 lg:max-w-[28rem] lg:justify-end" aria-label="Stack">
            {project.stack.map((tech) => (
              <li key={tech} translate="no" className="label border border-line px-2 py-1 text-muted">
                {tech}
              </li>
            ))}
          </ul>
          <a
            href={project.repo}
            className="label inline-flex min-h-[44px] items-center gap-3 bg-accent px-5 text-accent-ink transition-colors hover:bg-ink"
          >
            View the Code on GitHub <span aria-hidden="true">↗</span>
          </a>
        </div>
      </header>

      <div className="mx-auto mt-12 max-w-3xl">
        {project.pixelArt ? (
          <PixelShot
            src={project.cover}
            alt={`${project.title} screenshot`}
            width={project.coverWidth}
            height={project.coverHeight}
            priority
          />
        ) : (
          <Screenshot
            base={project.cover}
            alt={`${project.title} screenshot`}
            width={project.coverWidth}
            height={project.coverHeight}
            device={project.coverHeight > project.coverWidth ? 'phone' : undefined}
            priority
          />
        )}
        <div className="prose-dark mt-6">
          <MDXRemote source={project.content} components={{ Screenshot, PixelShot }} />
        </div>
      </div>
    </article>
  );
}
