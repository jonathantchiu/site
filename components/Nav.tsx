'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const LINKS = [
  { href: '/projects', label: 'Work' },
  { href: '/experience', label: 'Experience' },
  { href: '/#contact', label: 'Contact' },
];

// A link is "active" when the pathname matches exactly, or when the current
// route is a subpath of it (so /projects/bento marks "Work" active too).
function isActive(pathname: string, href: string): boolean {
  if (href.includes('#')) return false;
  return pathname === href || pathname.startsWith(`${href}/`);
}

// Fixed bar with mix-blend-difference, so it stays legible over the dark
// ground, the bone-white type and the ocean-blue hover fills alike.
export function Nav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Main"
      className="pointer-events-none fixed inset-x-0 top-0 z-50 flex items-center justify-between px-pad pt-[max(0.75rem,env(safe-area-inset-top))] text-white mix-blend-difference"
    >
      <Link
        href="/"
        aria-current={pathname === '/' ? 'page' : undefined}
        className="label pointer-events-auto flex min-h-[44px] items-center hover:underline hover:underline-offset-4"
      >
        J.Chiu
      </Link>
      <ul className="pointer-events-auto flex gap-1 sm:gap-4">
        {LINKS.map((link) => {
          const active = isActive(pathname, link.href);
          return (
            <li key={link.href}>
              <Link
                href={link.href}
                aria-current={active ? 'page' : undefined}
                className={`label flex min-h-[44px] items-center px-2 underline-offset-4 hover:underline ${
                  active ? 'underline decoration-2' : ''
                }`}
              >
                {link.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
