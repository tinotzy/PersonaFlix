import { search } from "@/lib/catalog";
import { MovieCard } from "@/components/movie-card";

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const params = await searchParams;
  const q = (Array.isArray(params.q) ? params.q[0] : params.q ?? "").trim().slice(0, 100);
  let items: Awaited<ReturnType<typeof search>>["items"] = [];
  let failed = false;
  if (q) {
    try { items = (await search(q)).items; }
    catch { failed = true; }
  }
  return <main className="page content"><div className="page-heading"><div className="eyebrow">FIND YOUR NEXT STORY</div><h1>Search</h1></div><form className="search-form" action="/search"><input name="q" defaultValue={q} placeholder="Search movies, series, genres..." maxLength={100}/><button className="button">Search</button></form>
    {q && <h2 className="result-heading">Results for “{q}”</h2>}
    {failed ? <section className="error-state"><p>Search is temporarily unavailable. Please try again.</p></section> : items.length ? <div className="grid">{items.map(item => <MovieCard key={item.id} item={item}/>)}</div> : q ? <p className="empty-state">No matching titles were returned by the source catalog.</p> : <p className="muted search-hint">Search titles available in the source catalog.</p>}
  </main>;
}
