'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Scramble } from '@/components/Scramble';
import type { Role } from '@/lib/experience';

// One experience row: index, org, title and dates on a single hairline. On
// hover/focus an accent fill wipes up behind it (.row in globals.css) and
// the org name decodes through dither glyphs.
export function RoleRow({ role, index }: { role: Role; index: number }) {
  const [active, setActive] = useState(false);

  return (
    <li className="border-b border-line">
      <Link
        href={`/experience#${role.id}`}
        onPointerEnter={() => setActive(true)}
        onPointerLeave={() => setActive(false)}
        onFocus={() => setActive(true)}
        onBlur={() => setActive(false)}
        className="row grid grid-cols-[2.5rem_1fr] items-baseline gap-x-4 gap-y-1 px-2 py-6 sm:grid-cols-[3rem_minmax(0,1.2fr)_minmax(0,1fr)_auto] sm:gap-x-6 sm:py-8"
      >
        <span className="label tabular row-muted text-muted">{String(index + 1).padStart(2, '0')}</span>
        <span className="display min-w-0 break-words text-[clamp(2rem,5.5vw,4rem)]" translate="no">
          <Scramble text={role.org} active={active} />
        </span>
        <span className="row-muted col-start-2 min-w-0 text-ink/80 sm:col-start-auto">{role.title}</span>
        <span className="label tabular row-muted col-start-2 text-muted sm:col-start-auto sm:text-right">
          {role.dates}
        </span>
      </Link>
    </li>
  );
}
