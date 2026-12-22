import type { Metadata, Viewport } from 'next';
import { Archivo, Instrument_Sans, JetBrains_Mono } from 'next/font/google';
import { Nav } from '@/components/Nav';
import './globals.css';

const body = Instrument_Sans({ subsets: ['latin'], variable: '--font-body', display: 'swap' });

// Archivo is variable on both weight and width. The display face runs it at
// 900 weight and 125% width, and the hero shader draws the name with the
// same face (it reads --font-display off the root element).
const archivo = Archivo({
  subsets: ['latin'],
  axes: ['wdth'],
  variable: '--font-display',
  display: 'swap',
});

const mono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Jonathan Chiu',
  description: 'CS student at UCLA. Interned at SoFi on AI guardrails. Makes small apps on the side.',
};

export const viewport: Viewport = {
  themeColor: '#0b0b0a',
  colorScheme: 'dark',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${body.variable} ${archivo.variable} ${mono.variable}`}>
      <body className="font-[family-name:var(--font-body)]">
        <a
          href="#content"
          className="label sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:bg-accent focus:px-4 focus:py-3 focus:text-accent-ink"
        >
          Skip to Content
        </a>
        <Nav />
        <main id="content">{children}</main>
        <footer className="flex flex-wrap items-end justify-between gap-4 border-t border-line px-pad py-8 text-muted">
          <span className="label">© Jonathan Chiu</span>
          <span className="label">Los Angeles · Built by hand, rendered in 1&#8209;bit</span>
        </footer>
      </body>
    </html>
  );
}
