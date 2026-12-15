import type { CatalogItem } from "@/lib/types";
import { MovieCard } from "./movie-card";
export function RowShelf({ title, items }: { title: string; items: CatalogItem[] }) {
  if (!items.length) return null;
  return <section className="shelf"><h2>{title}</h2><div className="shelf-track">{items.map(item => <MovieCard key={item.id} item={item}/>)}</div></section>;
}