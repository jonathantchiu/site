import { ROLES } from '@/lib/experience';
import { assetPath } from '@/lib/assetPath';

export const metadata = { title: 'Experience — Jonathan Chiu' };

export default function ExperiencePage() {
  return (
    <div className="px-pad pb-24 pt-32">
      <p className="label text-accent">Index / Experience</p>
      <h1 className="display mt-4 text-[clamp(3rem,12vw,10rem)]">Experience</h1>

      <ol className="mt-16 border-t border-line">
        {ROLES.map((role, i) => (
          <li
            key={role.id}
            id={role.id}
            className="grid scroll-mt-24 gap-6 border-b border-line py-12 lg:grid-cols-[4rem_minmax(0,1fr)_minmax(0,1.3fr)] lg:gap-10"
          >
            <span className="label tabular text-accent">{String(i + 1).padStart(2, '0')}</span>
            <div className="min-w-0">
              <div className="flex items-center gap-4">
                {role.logo ? (
                  <img
                    src={assetPath(role.logo)}
                    alt=""
                    width={48}
                    height={48}
                    loading="lazy"
                    className="h-12 w-12 shrink-0 border border-line bg-ink object-contain p-1"
                  />
                ) : null}
                <h2 className="display min-w-0 break-words text-[clamp(2rem,5vw,3.5rem)]" translate="no">
                  {role.org}
                </h2>
              </div>
              <p className="mt-4 text-lg">{role.title}</p>
              {role.upcoming ? <p className="label mt-3 w-fit bg-accent px-2 py-1 text-accent-ink">Incoming</p> : null}
              <p className="label tabular mt-2 text-muted">
                {role.location ? `${role.dates} · ${role.location}` : role.dates}
              </p>
            </div>
            <div className="min-w-0">
              <p className="text-ink/85">{role.blurb}</p>
              {role.bullets.length > 0 ? (
              <ul className="mt-6 space-y-3">
                {role.bullets.map((b) => (
                  <li key={b} className="grid grid-cols-[1rem_1fr] gap-2 text-ink/70">
                    <span aria-hidden="true" className="mt-[0.6em] block h-1.5 w-1.5 bg-accent" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
              ) : null}
            </div>
          </li>
        ))}
      </ol>

      <section aria-labelledby="edu" className="mt-24">
        <h2 id="edu" className="display text-[clamp(2rem,6vw,4.5rem)]">
          Education
        </h2>
        <div className="mt-6 grid gap-2 border-y border-line py-8">
          <p className="text-xl">University of California, Los Angeles</p>
          <p className="text-ink/70">BS Computer Science, Henry Samueli School of Engineering</p>
        </div>
      </section>
    </div>
  );
}
