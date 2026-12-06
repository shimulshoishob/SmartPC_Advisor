import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-md px-4 py-32 text-center">
      <p className="font-mono text-6xl font-semibold text-accent">404</p>
      <h1 className="h2 mt-2">Page not found</h1>
      <p className="mt-3 text-muted">The page you asked for does not exist or has moved.</p>
      <div className="mt-8 flex justify-center gap-3"><Link href="/" className="btn-primary">Go home</Link><Link href="/components" className="btn-ghost">Browse components</Link></div>
    </main>
  );
}
