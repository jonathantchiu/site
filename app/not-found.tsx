import Link from 'next/link';

export default function NotFound() {
  return (
    <section className="flex min-h-[80svh] flex-col justify-center px-pad pt-24">
      <p className="label tabular text-accent">Error 404</p>
      <h1 className="display mt-4 text-[clamp(3rem,14vw,12rem)]">Lost Signal</h1>
      <p className="mt-6 max-w-measure text-lg text-ink/70">
        Nothing lives at this address. The link is old or something got mistyped.
      </p>
      <Link
        href="/"
        className="label mt-8 inline-flex min-h-[44px] w-fit items-center gap-3 bg-accent px-5 text-accent-ink transition-colors hover:bg-ink"
      >
        <span aria-hidden="true">←</span> Back to the Home Page
      </Link>
    </section>
  );
}
