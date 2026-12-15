import { getHome } from "@/lib/catalog";
import { RowShelf } from "@/components/row-shelf";
import Link from "next/link";
export const dynamic = "force-dynamic";
export default async function Home() {
  let data: Awaited<ReturnType<typeof getHome>>;
  try { data = await getHome(); }
  catch { return <main className="content page"><section className="error-state"><span className="eyebrow">CATALOG UNAVAILABLE</span><h1>We couldn’t reach the film catalog.</h1><p>Please try again shortly. No titles are being substituted for unavailable source data.</p><Link className="button" href="/">Retry</Link></section></main>; }
  const hero = data.featured[0] ?? data.items[0];
  return <main>
    {hero && <section className="hero" style={{ backgroundImage: `linear-gradient(90deg,#090909 0%,rgba(9,9,9,.84) 38%,rgba(9,9,9,.15) 100%),linear-gradient(0deg,#090909,transparent 55%),url("${hero.backdrop || hero.poster || ""}")` }}>
      <div className="hero-content"><div className="eyebrow">FEATURED TITLE</div><h1>{hero.title}</h1><p>{hero.synopsis}</p><div className="hero-actions"><Link className="button" href={`/title/${encodeURIComponent(hero.id)}`}>▶ Explore title</Link><Link className="button secondary" href="/browse/movies">Browse catalog</Link></div></div>
    </section>}
    <div className="content">
      {!hero && <section className="empty-state"><span className="eyebrow">NO TITLES FOUND</span><p>The source catalog returned no featured or browse titles.</p></section>}
      <RowShelf title="Trending Now" items={data.items}/><RowShelf title="Movies" items={data.items.filter(x => x.type === "movie")}/><RowShelf title="TV Series" items={data.items.filter(x => x.type === "series")}/>
    </div>
  </main>;
}