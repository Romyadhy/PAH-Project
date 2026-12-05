"use client";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-md p-8">
      <h1 className="text-lg font-semibold">Something went wrong</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        The page could not load. Check that the database is running, then try again.
      </p>
      <button className="mt-4 rounded-md border px-3 py-2 text-sm" onClick={reset}>
        Try again
      </button>
    </div>
  );
}
