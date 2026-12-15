import { detail } from "@/lib/catalog";
import type { Detail } from "@/lib/types";
import { isAllowedPlayerUrl } from "@/lib/safe-url";
import { normalizeTitlePath } from "@/lib/hydrahd";
import { notFound } from "next/navigation";
import { ListButton, ProgressButton } from "@/components/local-lists";
import { PlayerPanel } from "@/components/player-panel";
import Link from "next/link";
export default async function TitlePage({ params, searchParams }: { params: Promise<{id:string}>; searchParams: Promise<{season?:string; episode?:string}> }) {
  const { id } = await params; const query = await searchParams;
  const seasonRaw = Array.isArray(query.season) ? query.season[0] : query.season;
  const episodeRaw = Array.isArray(query.episode) ? query.episode[0] : query.episode;
  const seasonValue = Number(seasonRaw || 1); const episodeValue = Number(episodeRaw || 1);
  const season = Number.isSafeInteger(seasonValue) && seasonValue >= 1 && seasonValue <= 1000 ? seasonValue : 1;
  const episode = Number.isSafeInteger(episodeValue) && episodeValue >= 1 && episodeValue <= 1000 ? episodeValue : 1;
  let safeId: string;
  try { safeId = normalizeTitlePath(id); }
  catch { notFound(); }
  let item: Detail | null;
  try { item = await detail(safeId, season, episode); }
  catch { return <main className="page content"><section className="error-state"><span className="eyebrow">TITLE UNAVAILABLE</span><h1>We couldn’t load this title.</h1><p>The source did not return details or playback data. Please try again shortly.</p><Link className="button" href={`/title/${encodeURIComponent(id)}`}>Retry</Link></section></main>; }
  if (!item) notFound();
  const servers = item.servers.filter(server => isAllowedPlayerUrl(server.embedUrl));
  const seasons = [...new Set((item.episodes ?? []).map((entry) => entry.season))].sort((a, b) => a - b);
  const visibleEpisodes = (item.episodes ?? []).filter((entry) => entry.season === season);
  return <main className="page content detail-page">
    <section className="detail-hero" style={{backgroundImage:`linear-gradient(90deg,#08090b 0%,rgba(8,9,11,.88) 42%,rgba(8,9,11,.28) 100%),linear-gradient(0deg,#08090b,transparent 55%),url("${item.backdrop || item.poster || ""}")`}}>
      <div className="detail-copy"><div className="eyebrow">PERSONAFLIX / {item.type === "series" ? "SERIES" : "FILM"}</div><h1>{item.title}</h1><div className="detail-meta"><span>{item.year ?? "Year unavailable"}</span>{item.genres?.length ? <span>{item.genres.slice(0, 3).join(" · ")}</span> : null}{item.imdbId && <span>IMDb {item.imdbId}</span>}{item.tmdbId && <span>TMDB {item.tmdbId}</span>}{item.type === "series" && <span>Season {season} · Episode {episode}</span>}</div><p>{item.synopsis || "Synopsis is not available for this title."}</p><div className="hero-actions"><ProgressButton item={item} href={`/title/${encodeURIComponent(item.id)}?season=${season}&episode=${episode}`}/><ListButton item={item}/></div></div>
    </section>
    {item.type === "series" && <section className="episodes"><div className="section-top"><div><span className="eyebrow">THE STORY CONTINUES</span><h2>Episodes</h2></div>{seasons.length > 1 && <form className="season-picker" action={`/title/${encodeURIComponent(item.id)}`}><label htmlFor="season-choice">SEASON</label><select id="season-choice" name="season" defaultValue={season}>{seasons.map((number) => <option key={number} value={number}>{number}</option>)}</select><input type="hidden" name="episode" value="1"/><button className="button secondary">Go</button></form>}</div>{visibleEpisodes.length ? <div className="episode-list">{visibleEpisodes.map(ep => <Link key={`${ep.season}-${ep.episode}`} href={`/title/${encodeURIComponent(item.id)}?season=${ep.season}&episode=${ep.episode}`} className={`episode ${ep.season === season && ep.episode === episode ? "current" : ""}`}><span className="episode-number">S{String(ep.season).padStart(2,"0")} · E{String(ep.episode).padStart(2,"0")}</span><b>{ep.title}</b><span className="episode-arrow">↗</span></Link>)}</div> : <p className="empty-state">No episode list was returned for this season.</p>}</section>}
    <PlayerPanel servers={servers}/>
    {item.servers.length > 0 && servers.length === 0 && <p className="muted security-note">Player tersedia dari sumber, tetapi belum ditampilkan karena domainnya belum ada di PLAYER_ALLOWED_HOSTS.</p>}
  </main>;
}
