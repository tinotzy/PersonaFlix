import { getHome } from "@/lib/catalog";
import { RowShelf } from "@/components/row-shelf";
import Link from "next/link";
export const dynamic = "force-dynamic";
export default async function Home() {
  const data = await getHome();
  const hero = data.featured?.[0] ?? data.items?.[0];
  return <main>
    {hero && <section className="hero" style={{ backgroundImage: `linear-gradient(90deg,#090909 0%,rgba(9,9,9,.84) 38%,rgba(9,9,9,.15) 100%),linear-gradient(0deg,#090909,transparent 55%),url("${hero.backdrop || hero.poster || ""}")` }}>
      <div className="hero-content"><div className="eyebrow">PERSONAFLIX ORIGINAL DISCOVERY</div><h1>{hero.title}</h1><p>{hero.synopsis || "Find your next story. Discover movies and series worth staying in for."}</p><div className="hero-actions"><Link className="button" href={`/title/${encodeURIComponent(hero.id)}`}>▶ Explore title</Link><Link className="button secondary" href="/browse/movies">Browse catalog</Link></div></div>
    </section>}
    <div className="content"><RowShelf title="Trending Now" items={data.items ?? []}/><RowShelf title="Movies" items={(data.items ?? []).filter(x => x.type === "movie")}/><RowShelf title="TV Series" items={(data.items ?? []).filter(x => x.type === "series")}/></div>
  </main>;
}