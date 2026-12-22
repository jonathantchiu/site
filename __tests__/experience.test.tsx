import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ROLES } from '@/lib/experience';
import { RoleRow } from '@/components/RoleRow';

describe('ROLES', () => {
  it('lists every role newest first', () => {
    expect(ROLES.map((r) => r.org)).toEqual(['Point72', 'SoFi', 'UCLA DevX']);
  });

  it('gives every role a unique id, and every past or current role a logo and bullets', () => {
    expect(new Set(ROLES.map((r) => r.id)).size).toBe(ROLES.length);
    for (const role of ROLES.filter((r) => !r.upcoming)) {
      expect(role.logo, `${role.org} logo`).toMatch(/^\/logos\/.+\.webp$/);
      expect(role.bullets.length, `${role.org} bullets`).toBeGreaterThan(0);
    }
  });
});

describe('RoleRow', () => {
  it('links to the role on the experience page and keeps the org name readable', () => {
    render(<ul><RoleRow role={ROLES[1]} index={1} /></ul>);
    const link = screen.getByRole('link');
    expect(link.getAttribute('href')).toBe('/experience#sofi');
    expect(link.textContent).toContain('SoFi');
    expect(link.textContent).toContain('02');
  });
});
