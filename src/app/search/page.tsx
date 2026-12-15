import { search } from "@/lib/catalog";
import { MovieCard } from "@/components/movie-card";
export default async function SearchPage({ searchParams }: { searchParams: Promise<{q?:string}> }) {
  const { q = "" } = await searchParams;
  const data = q ? await search(q) : { items: [] };
  return <main className="page content"><div className="page-heading"><div className="eyebrow">FIND YOUR NEXT STORY</div><h1>Search</h1></div><form className="search-form"><input name="q" defaultValue={q} placeholder="Search movies, series, genres..." autoFocus/><button className="button">Search</button></form>{q && <h2 className="result-heading">Results for “{q}”</h2>}<div className="grid">{data.items.map(item => <MovieCard key={item.id} item={item}/>)}</div>{q && !data.items.length && <p className="muted">No titles found.</p>}</main>;
}