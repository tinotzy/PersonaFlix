import Link from "next/link";

export default function NotFound() {
  return <main className="page content"><section className="empty-state"><span className="eyebrow">NOT FOUND</span><h1>This title or page isn’t available.</h1><p>The source catalog did not return a matching item.</p><Link className="button" href="/">Back to home</Link></section></main>;
}
