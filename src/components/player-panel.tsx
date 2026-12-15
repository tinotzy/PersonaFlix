"use client";
import { useState } from "react";
import type { Server } from "@/lib/types";
export function PlayerPanel({ servers }: { servers: Server[] }) {
  const [active, setActive] = useState(0);
  if (!servers.length) return <div className="player-empty"><span className="player-empty-mark">P</span><div><b>No player source available</b><p>Belum ada server yang dapat dimuat untuk judul ini.</p></div></div>;
  const selected = servers[active] ?? servers[0];
  return <section className="watch-section">
    <div className="watch-heading"><div><span className="eyebrow">NOW PLAYING</span><h2>Choose a server</h2></div><span className="server-count">{servers.length} SOURCES</span></div>
    <div className="player-frame"><iframe key={selected.embedUrl} src={selected.embedUrl} title={`PersonaFlix player — ${selected.name}`} allow="autoplay; fullscreen; picture-in-picture; encrypted-media" allowFullScreen referrerPolicy="no-referrer" /></div>
    <div className="server-picker">{servers.map((server, index) => <button key={`${server.id}-${server.embedUrl}`} onClick={() => setActive(index)} className={`server-option ${active === index ? "selected" : ""}`}><span className="server-dot"/><span><b>{server.name}</b><small>{server.quality || "HD"}</small></span></button>)}</div>
    <p className="player-note">Jika pemutar tidak tersedia, coba server lainnya. Ketersediaan embed bergantung pada penyedia.</p>
  </section>;
}