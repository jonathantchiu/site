import { getFeaturedProjects } from '@/lib/projects';
import { ROLES } from '@/lib/experience';
import { DitherHero } from '@/components/DitherHero';
import { ExplodedStack } from '@/components/ExplodedStack';
import { RoleRow } from '@/components/RoleRow';
import { R7Sequence } from '@/components/R7Sequence';
import { ContactIcons, type ContactLink } from '@/components/ContactIcons';

const HERO_LINES = ['Jonathan', 'Chiu'];

const CONTACT: ContactLink[] = [
  { label: 'Email', text: 'jonnych1u@g.ucla.edu', href: 'mailto:jonnych1u@g.ucla.edu' },
  { label: 'LinkedIn', text: 'in/jonathantchiu', href: 'https://linkedin.com/in/jonathantchiu' },
  { label: 'GitHub', text: 'jonathantchiu', href: 'https://github.com/jonathantchiu' },
];

function SectionHead({ id, index, title, note }: { id: string; index: string; title: string; note?: string }) {
  return (
    <div className="flex items-end justify-between gap-6 pb-10 sm:pb-14">
      <h2 id={id} className="display text-[clamp(2.5rem,8vw,6rem)]">
        <span aria-hidden="true" className="label tabular mr-3 align-top text-accent">
          {index}
        </span>
        {title}
      </h2>
      {note ? <p className="label hidden max-w-[24ch] text-right text-muted sm:block">{note}</p> : null}
    </div>
  );
}

export default function Home() {
  const featured = getFeaturedProjects();

  return (
    <>
      <DitherHero lines={HERO_LINES}>
        {/* Shown until the shader draws its first frame, and to no-JS
            visitors. Clipped (still read aloud) once WebGL takes over. */}
        <div className="hero-fallback pointer-events-none relative flex flex-1 items-center px-pad">
          <h1 id="hero-title" className="display text-[clamp(3.5rem,15vw,13rem)]">
            Jonathan{' '}
            <br />
            Chiu
          </h1>
        </div>

        {/* Below the fixed nav, so the links are one click from the top. */}
        <ContactIcons links={CONTACT} className="pointer-events-auto absolute left-pad top-16 z-10 sm:top-20" />

        <div className="pointer-events-none relative mt-auto grid grid-cols-2 gap-4 px-pad pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:grid-cols-3 lg:grid-cols-5">
          <p className="label text-ink">
            Software Engineer
            <br />
            <span className="text-muted">CS @ UCLA</span>
          </p>
          <p className="label text-ink">
            Next
            <br />
            <span className="text-muted">SWE Intern @ Point72 ’27</span>
          </p>
          <p className="label hidden text-ink sm:block">
            Now
            <br />
            <span className="text-muted">BruinChat @ UCLA&nbsp;DevX</span>
          </p>
          <p className="label hidden text-ink lg:block">
            Prev
            <br />
            <span className="text-muted">AI Guardrails @ SoFi</span>
          </p>
          <p className="label hidden text-right text-muted lg:block">
            Move to Ripple · Click to Detonate
            <br />
            <span className="text-ink">Scroll ↓</span>
          </p>
        </div>
      </DitherHero>

      <section aria-labelledby="intro" className="px-pad py-32 sm:py-48">
        <h2 id="intro" className="sr-only">
          About
        </h2>
        <div className="display max-w-[22ch] space-y-[0.9em] text-[clamp(1.9rem,5vw,4.25rem)] leading-[0.95]">
          <p>
            I study <span className="text-accent">CS at UCLA</span> and build things.
          </p>
          <p>Scroll down for the stuff that works.</p>
        </div>
      </section>

      <section id="work" aria-labelledby="work-title" className="scroll-mt-16 overflow-x-clip px-pad pb-16 sm:pb-24">
        <SectionHead id="work-title" index="01" title="Selected Work" note="Each stack is the real app, pulled apart screen by screen." />
        {featured.map((p, i) => (
          <ExplodedStack
            key={p.slug}
            slug={p.slug}
            title={p.title}
            year={p.year}
            hook={p.hook}
            stack={p.stack}
            shots={p.gallery}
            index={i}
          />
        ))}
        <R7Sequence index={featured.length} />
      </section>

      <section id="experience" aria-labelledby="exp-title" className="scroll-mt-16 px-pad py-32 sm:py-48">
        <SectionHead id="exp-title" index="02" title="Experience" />
        <ol className="border-t border-line">
          {ROLES.map((role, i) => (
            <RoleRow key={role.id} role={role} index={i} />
          ))}
        </ol>
      </section>

      <section id="contact" aria-labelledby="contact-title" className="scroll-mt-16 px-pad pb-32 sm:pb-48">
        <SectionHead id="contact-title" index="03" title="Say Hi" note="Internships, side projects, or a good bug story." />
        <ul className="border-t border-line">
          {CONTACT.map((c) => (
            <li key={c.label} className="border-b border-line">
              <a
                href={c.href}
                className="big-link flex min-h-[44px] flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-6"
              >
                <span className="label text-muted">{c.label}</span>
                <span className="display flex min-w-0 items-baseline gap-3 text-[clamp(1.25rem,4.2vw,4rem)]">
                  <span className="big-text min-w-0 break-all px-1" translate="no">
                    {c.text}
                  </span>
                  <span aria-hidden="true" className="arrow text-accent">
                    →
                  </span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
