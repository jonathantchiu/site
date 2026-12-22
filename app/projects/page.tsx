import { getAllProjects } from '@/lib/projects';
import { ExplodedStack } from '@/components/ExplodedStack';

export const metadata = { title: 'Work — Jonathan Chiu' };

export default function ProjectsPage() {
  const projects = getAllProjects();

  return (
    <div className="px-pad pb-24 pt-32">
      <p className="label text-accent">Index / Work</p>
      <h1 className="display mt-4 text-[clamp(3.5rem,13vw,11rem)]">Work</h1>
      <p className="mt-6 max-w-measure text-ink/70">
        Every one of these has a writeup.
      </p>
      <div className="mt-16">
        {projects.map((p, i) => (
          <ExplodedStack
            key={p.slug}
            slug={p.slug}
            title={p.title}
            year={p.year}
            hook={p.hook}
            stack={p.stack}
            shots={p.gallery}
            index={i}
            headingLevel="h2"
          />
        ))}
      </div>
    </div>
  );
}
