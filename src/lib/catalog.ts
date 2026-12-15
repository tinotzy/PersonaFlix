import { browseHydra, getDetail, getHome as scrapeHome, searchHydra } from "./hydrahd";
import type { CatalogItem, Detail } from "./types";
function toCatalogItem(raw: Record<string, unknown>): CatalogItem {
  const path = String(raw.path || raw.url || "");
  return { id: path, path, title: String(raw.title || "Untitled"), type: raw.type === "series" ? "series" : "movie", year: raw.year as string | number | undefined, rating: raw.rating as string | number | undefined, poster: typeof raw.poster === "string" ? raw.poster : undefined, backdrop: typeof raw.backdrop === "string" ? raw.backdrop : undefined, synopsis: typeof raw.synopsis === "string" ? raw.synopsis : undefined, genres: Array.isArray(raw.genres) ? raw.genres.map(String) : [] };
}
export async function getHome() {
  const data = await scrapeHome();
  return { featured: (data.featured as Record<string, unknown>[]).map(toCatalogItem), items: (data.items as Record<string, unknown>[]).map(toCatalogItem) };
}
export async function browse(category: string, page = 1) {
  const data = await browseHydra(category, page);
  return { items: (data.items as Record<string, unknown>[]).map(toCatalogItem), page: data.page, total: data.total };
}
export async function search(q: string) {
  const data = await searchHydra(q);
  return { items: (data.results as Record<string, unknown>[]).map(toCatalogItem), total: data.total };
}
export async function detail(id: string, season = 1, episode = 1): Promise<Detail | null> {
  try {
    const raw = await getDetail(id, season, episode) as Record<string, unknown>;
    const item = toCatalogItem({ ...raw, path: id, poster: raw.poster, backdrop: raw.poster });
    const servers = Array.isArray(raw.servers) ? raw.servers as Array<Record<string, unknown>> : [];
    const episodes = Array.isArray(raw.episodes) ? raw.episodes as Array<Record<string, unknown>> : [];
    return { ...item, servers: servers.map((server, index) => ({ id: String(server.id || index), name: String(server.host || `Server ${index + 1}`), quality: String(server.quality || "HD"), embedUrl: String(server.embedUrl || "") })), episodes: episodes.filter(ep => typeof ep.path === "string").map(ep => ({ season: Number(ep.season || 1), episode: Number(ep.episode || 1), title: String(ep.title || "Episode"), path: String(ep.path) })), currentSeason: Number(raw.currentSeason || season), currentEpisode: Number(raw.currentEpisode || episode) };
  } catch (error) { if (error instanceof Error && /404|not found/i.test(error.message)) return null; throw error; }
}
