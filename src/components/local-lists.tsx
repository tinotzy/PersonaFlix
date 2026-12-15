"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { CatalogItem } from "@/lib/types";
import { isSafeHttpsUrl } from "@/lib/safe-url";

const WATCH = "personaflix-watchlist";
const HISTORY = "personaflix-progress";
type HistoryItem = CatalogItem & { href?: string; updatedAt?: number };

function readItems<T>(key: string): T[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(value) ? value as T[] : [];
  } catch {
    return [];
  }
}

export function ListButton({ item }: { item: CatalogItem }) {
  const [saved, setSaved] = useState(false);
  useEffect(() => { setSaved(readItems<CatalogItem>(WATCH).some((entry) => entry.id === item.id)); }, [item.id]);

  function toggle() {
    const list = readItems<CatalogItem>(WATCH);
    const next = saved ? list.filter((entry) => entry.id !== item.id) : [...list.filter((entry) => entry.id !== item.id), item];
    try { localStorage.setItem(WATCH, JSON.stringify(next)); setSaved(!saved); } catch { /* storage can be disabled or full */ }
  }

  return <button type="button" className="button secondary" onClick={toggle} aria-pressed={saved}>{saved ? "✓ In My List" : "+ My List"}</button>;
}

export function ProgressButton({ item, href }: { item: CatalogItem; href: string }) {
  function save() {
    const list = readItems<HistoryItem>(HISTORY);
    const entry: HistoryItem = { ...item, href, updatedAt: Date.now() };
    try { localStorage.setItem(HISTORY, JSON.stringify([entry, ...list.filter((current) => current.id !== item.id)].slice(0, 30))); } catch { /* continue navigation even if storage is unavailable */ }
  }
  return <Link className="button" href={href} onClick={save}>▶ Continue</Link>;
}

export function LocalCollection({ mode }: { mode: "watchlist" | "history" }) {
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const key = mode === "watchlist" ? WATCH : HISTORY;
    setItems(readItems<HistoryItem>(key));
    setReady(true);
  }, [mode]);

  if (!ready) return <div className="shelf-track" aria-label="Loading saved titles"><span className="collection-placeholder" /></div>;
  return <div className="shelf-track">
    {items.length ? items.map((item) => {
      const target = mode === "history" && item.href?.startsWith("/title/") ? item.href : `/title/${encodeURIComponent(item.id)}`;
      return <div key={item.id} className="collection-item">
        <Link href={target}>
          <div className="poster">{item.poster && isSafeHttpsUrl(item.poster) ? <Image src={item.poster} alt="" fill sizes="178px" unoptimized loading="lazy"/> : <div className="poster-fallback">{item.title}</div>}<span className="card-rating">{mode === "history" ? "Continue" : "Saved"}</span></div>
          <b>{item.title}</b>
        </Link>
      </div>;
    }) : <p className="muted">{mode === "history" ? "Belum ada judul yang dilanjutkan." : "Belum ada judul tersimpan."}</p>}
  </div>;
}
