"use client";
import Link from "next/link";
import type { CatalogItem } from "@/lib/types";
export function MovieCard({ item }: { item: CatalogItem }) {
  return <Link href={`/title/${encodeURIComponent(item.id)}`} className="movie-card">
    <div className="poster">{item.poster ? <img src={item.poster} alt="" loading="lazy"/> : <div className="poster-fallback">{item.title}</div>}<span className="card-rating">★ {item.rating ?? "—"}</span></div>
    <div className="card-title">{item.title}</div><div className="card-meta">{item.year ?? "—"} · {item.type === "series" ? "Series" : "Movie"}</div>
  </Link>;
}