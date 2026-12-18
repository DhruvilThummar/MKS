import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[60svh] max-w-[1280px] items-center px-6 py-20 lg:px-10">
      <div>
        <p className="text-xs font-medium uppercase tracking-[0.12em] text-text-muted">404</p>
        <h1 className="mt-4 font-serif text-5xl tracking-[-0.03em] sm:text-6xl">This piece could not be found.</h1>
        <Link href="/shop" className="mt-8 inline-flex min-h-12 items-center border-b border-text text-sm font-medium">
          Return to the collection
        </Link>
      </div>
    </main>
  );
}
