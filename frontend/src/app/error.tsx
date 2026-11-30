"use client";
import Link from "next/link";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto max-w-md px-4 py-32 text-center">
      <h1 className="h2">Something went wrong</h1>
      <p className="mt-3 text-muted">This page could not be shown. Trying again usually helps.</p>
      <div className="mt-8 flex justify-center gap-3"><button type="button" className="btn-primary" onClick={reset}>Try again</button><Link href="/" className="btn-ghost">Go home</Link></div>
    </main>
  );
}
