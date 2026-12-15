import { browse } from "@/lib/catalog";
import { MovieCard } from "@/components/movie-card";
export default async function BrowsePage({ params }: { params: Promise<{category:string}> }) {
  const { category } = await params;
  const safe = category === "series" ? "series" : category === "popular" ? "popular" : "movies";
  const data = await browse(safe);
  return <main className="page content"><div className="page-heading"><div className="eyebrow">EXPLORE</div><h1>{safe === "series" ? "TV Series" : safe === "popular" ? "Popular Titles" : "Movies"}</h1></div><div className="grid">{data.items.map(item => <MovieCard key={item.id} item={item}/>)}</div></main>;
}