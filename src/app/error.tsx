"use client";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <main className="page content"><section className="error-state"><span className="eyebrow">SOMETHING WENT WRONG</span><h1>This page could not be loaded.</h1><p>Please try again. No upstream or server details are shown here.</p><button className="button" onClick={() => reset()}>Try again</button></section></main>;
}
