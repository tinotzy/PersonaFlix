import { browseHydra, getDetail, getHome as scrapeHome, HydraUpstreamError, searchHydra } from "./hydrahd";
import type { CatalogItem, Detail } from "./types";

type Raw = Record<string, unknown>;
type Cached<T> = { expiresAt: number; promise: Promise<T> };
const cache = new Map<string, Cached<unknown>>();
const CACHE_LIMIT = 64;

function memo<T>(key: string, ttl: number, load: () => Promise<T>): Promise<T> {
  const now = Date.now();
  const hit = cache.get(key) as Cached<T> | undefined;
  if (hit && hit.expiresAt > now) return hit.promise;
  if (hit) cache.delete(key);
  while (cache.size >= CACHE_LIMIT) cache.delete(cache.keys().next().value as string);

  const entry: Cached<T> = { expiresAt: now + ttl, promise: Promise.resolve(undefined as T) };
  entry.promise = load().catch((error) => {
    if (cache.get(key) === entry) cache.delete(key);
    throw error;
  });
  cache.set(key, entry);
  return entry.promise;
}

function toCatalogItem(raw: Raw): CatalogItem | null {
  const path = typeof raw.path === "string" ? raw.path : typeof raw.url === "string" ? raw.url : "";
  const title = typeof raw.title === "string" ? raw.title.trim() : "";
  // Invalid upstream cards are omitted rather than being rendered as fabricated titles.
  if (!title || !/^\/(?:movie|watchseries)\//.test(path)) return null;
  return {
    id: path,
    path,
    title,
    type: raw.type === "series" ? "series" : "movie",
    year: typeof raw.year === "string" || typeof raw.year === "number" ? raw.year : undefined,
    rating: typeof raw.rating === "string" || typeof raw.rating === "number" ? raw.rating : undefined,
    poster: typeof raw.poster === "string" && raw.poster ? raw.poster : undefined,
    backdrop: typeof raw.backdrop === "string" && raw.backdrop ? raw.backdrop : undefined,
    synopsis: typeof raw.synopsis === "string" && raw.synopsis ? raw.synopsis : undefined,
    genres: Array.isArray(raw.genres) ? raw.genres.filter((value): value is string => typeof value === "string") : [],
  };
}

function mapItems(items: unknown): CatalogItem[] {
  if (!Array.isArray(items)) return [];
  return items.map((item) => (item && typeof item === "object" ? toCatalogItem(item as Raw) : null)).filter((item): item is CatalogItem => item !== null);
}

export function getHome() {
  return memo("home", 30_000, async () => {
    const data = await scrapeHome();
    return { featured: mapItems(data.featured), items: mapItems(data.items) };
  });
}

export function browse(category: string, page = 1) {
  return memo(`browse:${category}:${page}`, 30_000, async () => {
    const data = await browseHydra(category, page);
    return { items: mapItems(data.items), page: data.page, total: mapItems(data.items).length };
  });
}

export function search(q: string) {
  const query = q.trim();
  return memo(`search:${query.toLocaleLowerCase()}`, 30_000, async () => {
    const data = await searchHydra(query);
    const items = mapItems(data.results);
    return { items, total: items.length };
  });
}

export function detail(id: string, season = 1, episode = 1): Promise<Detail | null> {
  return memo(`detail:${id}:${season}:${episode}`, 60_000, async () => {
    try {
      const raw = await getDetail(id, season, episode) as Raw;
      const item = toCatalogItem({ ...raw, path: id, poster: raw.poster, backdrop: raw.backdrop });
      if (!item) return null;
      const servers = Array.isArray(raw.servers) ? raw.servers as Raw[] : [];
      const episodes = Array.isArray(raw.episodes) ? raw.episodes as Raw[] : [];
      return {
        ...item,
        genres: Array.isArray(raw.genres) ? raw.genres.filter((genre): genre is string => typeof genre === "string") : [],
        servers: servers.filter((server) => typeof server.embedUrl === "string").map((server, index) => ({
          id: typeof server.id === "string" ? server.id : String(index),
          name: typeof server.host === "string" ? server.host : `Server ${index + 1}`,
          quality: typeof server.quality === "string" ? server.quality : undefined,
          embedUrl: server.embedUrl as string,
        })),
        episodes: episodes.filter((ep) => typeof ep.path === "string").map((ep) => ({
          season: Number(ep.season) || 1,
          episode: Number(ep.episode) || 1,
          title: typeof ep.title === "string" && ep.title ? ep.title : `Episode ${Number(ep.episode) || 1}`,
          path: ep.path as string,
        })),
        currentSeason: Number(raw.currentSeason) || season,
        currentEpisode: Number(raw.currentEpisode) || episode,
        imdbId: typeof raw.imdbId === "string" ? raw.imdbId : undefined,
        tmdbId: typeof raw.tmdbId === "string" ? raw.tmdbId : undefined,
      };
    } catch (error) {
      if (error instanceof HydraUpstreamError && error.category === "http_404") return null;
      throw error;
    }
  });
}
