"use client";
import { useEffect, useState } from "react";
import type { CatalogItem } from "@/lib/types";
const WATCH = "personaflix-watchlist";
const HISTORY = "personaflix-progress";
export function ListButton({ item }: { item: CatalogItem }) {
  const [saved, setSaved] = useState(false);
  useEffect(() => { setSaved(JSON.parse(localStorage.getItem(WATCH) || "[]").some((x: CatalogItem) => x.id === item.id)); }, [item.id]);
  function toggle() {
    const list: CatalogItem[] = JSON.parse(localStorage.getItem(WATCH) || "[]");
    const next = saved ? list.filter(x => x.id !== item.id) : [...list.filter(x => x.id !== item.id), item];
    localStorage.setItem(WATCH, JSON.stringify(next)); setSaved(!saved);
  }
  return <button className="button secondary" onClick={toggle}>{saved ? "✓ In My List" : "+ My List"}</button>;
}
export function ProgressButton({ item, href }: { item: CatalogItem; href: string }) {
  function save() {
    const list = JSON.parse(localStorage.getItem(HISTORY) || "[]");
    localStorage.setItem(HISTORY, JSON.stringify([{ ...item, href, updatedAt: Date.now() }, ...list.filter((x: {id:string}) => x.id !== item.id)].slice(0, 30)));
  }
  return <button className="button" onClick={save}>▶ Continue</button>;
}
export function LocalCollection({ mode }: { mode: "watchlist" | "history" }) {
  const [items, setItems] = useState<CatalogItem[]>([]);
  useEffect(() => { const key = mode === "watchlist" ? WATCH : HISTORY; setItems(JSON.parse(localStorage.getItem(key) || "[]")); }, [mode]);
  return <div className="shelf-track">{items.length ? items.map(item => <div key={item.id} className="collection-item"><a href={`/title/${encodeURIComponent(item.id)}`}><div className="poster"><img src={item.poster || ""} alt=""/><span className="card-rating">{mode === "history" ? "Continue" : "Saved"}</span></div><b>{item.title}</b></a></div>) : <p className="muted">Belum ada judul di sini.</p>}</div>;
}