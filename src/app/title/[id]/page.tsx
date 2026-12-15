import { detail } from "@/lib/catalog";
import { isAllowedPlayerUrl } from "@/lib/safe-url";
import { notFound } from "next/navigation";
import { ListButton, ProgressButton } from "@/components/local-lists";
import { PlayerPanel } from "@/components/player-panel";
import Link from "next/link";
export default async function TitlePage({ params, searchParams }: { params: Promise<{id:string}>; searchParams: Promise<{season?:string; episode?:string}> }) {
  const { id } = await params; const query = await searchParams;
  const season = Math.max(1, Number(query.season || 1) || 1); const episode = Math.max(1, Number(query.episode || 1) || 1);
  const item = await detail(decodeURIComponent(id), season, episode); if (!item) notFound();
  const servers = item.servers.filter(server => isAllowedPlayerUrl(server.embedUrl));
  return <main className="page content detail-page">
    <section className="detail-hero" style={{backgroundImage:`linear-gradient(90deg,#08090b 0%,rgba(8,9,11,.88) 42%,rgba(8,9,11,.28) 100%),linear-gradient(0deg,#08090b,transparent 55%),url("${item.backdrop || item.poster || ""}")`}}>
      <div className="detail-copy"><div className="eyebrow">PERSONAFLIX / {item.type === "series" ? "SERIES" : "FILM"}</div><h1>{item.title}</h1><div className="detail-meta"><span>{item.year ?? "Year unavailable"}</span><span>{item.genres?.slice(0, 3).join(" · ")}</span>{item.type === "series" && <span>Season {season} · Episode {episode}</span>}</div><p>{item.synopsis || "Synopsis is not available for this title."}</p><div className="hero-actions"><ProgressButton item={item} href={`/title/${encodeURIComponent(item.id)}?season=${season}&episode=${episode}`}/><ListButton item={item}/></div></div>
    </section>
    {item.type === "series" && <section className="episodes"><div className="section-top"><div><span className="eyebrow">THE STORY CONTINUES</span><h2>Episodes</h2></div><span className="muted">{item.episodes?.length ?? 0} episodes listed</span></div><div className="episode-list">{(item.episodes ?? []).map(ep => <Link key={`${ep.season}-${ep.episode}`} href={`/title/${encodeURIComponent(item.id)}?season=${ep.season}&episode=${ep.episode}`} className={`episode ${ep.season === season && ep.episode === episode ? "current" : ""}`}><span className="episode-number">S{String(ep.season).padStart(2,"0")} · E{String(ep.episode).padStart(2,"0")}</span><b>{ep.title}</b><span className="episode-arrow">↗</span></Link>)}</div></section>}
    <PlayerPanel servers={servers}/>
    {item.servers.length > 0 && servers.length === 0 && <p className="muted security-note">Player tersedia dari sumber, tetapi belum ditampilkan karena domainnya belum ada di PLAYER_ALLOWED_HOSTS.</p>}
  </main>;
}
