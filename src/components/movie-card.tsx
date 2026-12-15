import Image from "next/image";
import Link from "next/link";
import type { CatalogItem } from "@/lib/types";

export function MovieCard({ item }: { item: CatalogItem }) {
  return <Link href={`/title/${encodeURIComponent(item.id)}`} className="movie-card">
    <div className="poster">{item.poster ? <Image src={item.poster} alt="" fill sizes="(max-width: 760px) 45vw, 178px" unoptimized loading="lazy"/> : <div className="poster-fallback">{item.title}</div>}<span className="card-rating">{item.rating ? `★ ${item.rating}` : "Rating unavailable"}</span></div>
    <div className="card-title">{item.title}</div><div className="card-meta">{item.year ?? "Year unavailable"} · {item.type === "series" ? "Series" : "Movie"}</div>
  </Link>;
}
