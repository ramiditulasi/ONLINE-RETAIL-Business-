'use client';
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="narrow">
      <h1>Something went wrong</h1>
      <p className="muted">Please try again. If it keeps happening, come back in a few minutes.</p>
      <button className="btn" onClick={reset}>Try again</button>
    </div>
  );
}
