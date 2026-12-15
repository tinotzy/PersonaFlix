import { browse } from "@/lib/catalog";
import { MovieCard } from "@/components/movie-card";
import { notFound } from "next/navigation";

export default async function BrowsePage({ params }: { params: Promise<{ category: string }> }) {
  const { category } = await params;
  if (!["movies", "series", "popular"].includes(category)) notFound();
  let data: Awaited<ReturnType<typeof browse>>;
  try { data = await browse(category); }
  catch { return <main className="page content"><section className="error-state"><span className="eyebrow">CATALOG UNAVAILABLE</span><h1>Couldn’t load this catalog.</h1><p>Try again in a moment. The upstream source did not return catalog data.</p><a className="button" href={`/browse/${category}`}>Retry</a></section></main>; }
  const heading = category === "series" ? "TV Series" : category === "popular" ? "Popular Titles" : "Movies";
  return <main className="page content"><div className="page-heading"><div className="eyebrow">EXPLORE</div><h1>{heading}</h1></div>{data.items.length ? <div className="grid">{data.items.map(item => <MovieCard key={item.id} item={item}/>)}</div> : <p className="empty-state">No titles were returned by this catalog.</p>}</main>;
}
