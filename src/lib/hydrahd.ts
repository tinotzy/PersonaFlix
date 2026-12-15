import axios from "axios";
import * as cheerio from "cheerio";

const BASE_URL = "https://hydrahd.com";
const client = axios.create({
  baseURL: BASE_URL,
  timeout: 15_000,
  maxRedirects: 3,
  maxContentLength: 5 * 1024 * 1024,
  maxBodyLength: 1024 * 1024,
  beforeRedirect: (options) => {
    const host = options.hostname.toLowerCase();
    if (options.protocol !== "https:" || !["hydrahd.com", "www.hydrahd.com"].includes(host) || (options.port && options.port !== "443")) {
      throw new Error("Blocked unsafe upstream redirect");
    }
  },
  headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36", "Accept-Language": "en-US,en;q=0.9", Referer: `${BASE_URL}/` },
});
function absoluteUrl(value?: string | null) {
  if (!value) return "";
  try {
    const parsed = new URL(value, BASE_URL);
    return parsed.protocol === "https:" && !parsed.username && !parsed.password ? parsed.toString() : "";
  } catch { return ""; }
}
export function normalizeTitlePath(value: string) {
  if (!value || value.length > 1000) throw new Error("Invalid title path");
  let pathname: string;
  let search = "";
  if (/^https?:\/\//i.test(value)) {
    const parsed = new URL(value);
    if (parsed.protocol !== "https:" || !["hydrahd.com", "www.hydrahd.com"].includes(parsed.hostname.toLowerCase()) || parsed.username || parsed.password || (parsed.port && parsed.port !== "443")) {
      throw new Error("Only secure HydraHD title URLs are supported");
    }
    pathname = parsed.pathname;
    search = parsed.search;
  } else {
    if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) throw new Error("Invalid title path");
    const parsed = new URL(value, BASE_URL);
    pathname = parsed.pathname;
    search = parsed.search;
  }
  if ((!pathname.startsWith("/movie/") && !pathname.startsWith("/watchseries/")) || pathname.includes("..")) throw new Error("Unsupported title path");
  return `${pathname}${search}`;
}
function parseCards($: cheerio.CheerioAPI, container = $.root()) {
  const items: Array<Record<string, unknown>> = []; const seen = new Set<string>();
  container.find("figure.figured").each((_, el) => {
    const a = $(el).find("a.hthis").first(); const href = a.attr("href");
    if (!href) return;
    let path: string;
    try { path = normalizeTitlePath(href); } catch { return; }
    if (seen.has(path)) return; seen.add(path);
    const spans = a.find("span").map((__, s) => $(s).text().trim()).get().filter(Boolean);
    const img = $(el).find("img").first(); const poster = absoluteUrl(img.attr("data-src") || img.attr("data-lazy-src") || img.attr("src"));
    const title = $(el).find(".title").first().text().trim() || (a.attr("title") || img.attr("alt") || "").replace(/\s*online\s*free$/i, "").trim();
    if (!title) return;
    const quality = spans.find(s => /^(HD|CAM|TS|4K|SD|FHD)$/i.test(s)) || null;
    const rating = spans.find(s => /^\d+(\.\d+)?$/.test(s) && Number(s) <= 10) || null;
    const year = spans.find(s => /^(19|20)\d{2}$/.test(s)) || null;
    items.push({ title, type: path.includes("/watchseries/") ? "series" : "movie", year, rating, quality, poster, url: `${BASE_URL}${path}`, path });
  });
  return items;
}
export async function searchHydra(query: string) {
  if (!query.trim()) throw new Error("Search query is required");
  const { data } = await client.get("/index.php", { params: { menu: "search", query } });
  const results = parseCards(cheerio.load(data));
  return { status: true, query, total: results.length, results };
}
export async function getHome() {
  const { data } = await client.get("/"); const $ = cheerio.load(data);
  const featured: Array<Record<string, unknown>> = [];
  $(".swiper-slide").each((_, el) => {
    const a = $(el).find("a[href*='/movie/'], a[href*='/watchseries/']").first(); const href = a.attr("href"); if (!href) return;
    let path: string;
    try { path = normalizeTitlePath(href); } catch { return; }
    const image = $(el).find("img").first();
    const title = (image.attr("alt") || a.attr("title") || "").replace(/\s*backdrop$/i, "").trim();
    if (!title) return;
    featured.push({ title, type: path.includes("/watchseries/") ? "series" : "movie", synopsis: $(el).find("p").first().text().trim(), backdrop: absoluteUrl(image.attr("data-src") || image.attr("data-lazy-src") || image.attr("src")), url: `${BASE_URL}${path}`, path });
  });
  const items = parseCards($);
  return { status: true, featured: featured.slice(0, 10), totalItems: items.length, items };
}
export async function browseHydra(category = "movies", page = 1) {
  const currentPage = Math.max(1, Math.floor(Number(page) || 1)); let path = "/movies";
  if (category === "series" || category === "tv-shows") path = currentPage > 1 ? `/tv-shows/date/${currentPage}` : "/tv-shows";
  else if (category === "popular") path = currentPage > 1 ? `/movies/popular/${currentPage}` : "/movies/popular/";
  else path = currentPage > 1 ? `/movies/date/${currentPage}` : "/movies";
  const { data } = await client.get(path); const items = parseCards(cheerio.load(data));
  return { status: true, category, page: currentPage, total: items.length, items };
}
function parseServers(html: string) {
  const $ = cheerio.load(html); const servers: Array<{id:string;host:string;quality:string;embedUrl:string}> = [];
  $(".iframe-server-button").each((_, el) => {
    const id = $(el).attr("data-id") || ""; const embedUrl = $(el).attr("data-link") || ""; if (!embedUrl) return;
    let parsed: URL; try { parsed = new URL(embedUrl, BASE_URL); } catch { return; }
    if (parsed.protocol !== "https:" || parsed.username || parsed.password) return;
    const normalizedEmbedUrl = parsed.toString();
    const host = parsed.hostname.replace(/^www\./, ""); const quality = $(el).find(".iframe-server-quality").text().trim() || "HD";
    servers.push({ id: id || `${host}-${servers.length}`, host, quality: quality.replace(/[()]/g, "").trim(), embedUrl: normalizedEmbedUrl });
  });
  return servers;
}
export async function getDetail(pathOrUrl: string, season = 1, episode = 1) {
  const path = normalizeTitlePath(pathOrUrl); const isSeries = path.includes("/watchseries/");
  const safeSeason = Math.max(1, Math.floor(Number(season) || 1)); const safeEpisode = Math.max(1, Math.floor(Number(episode) || 1));
  const targetPath = isSeries && !/\/season\/\d+\/episode\/\d+/.test(path) ? `${path.replace(/\/$/, "")}/season/${safeSeason}/episode/${safeEpisode}` : path;
  const { data: html } = await client.get(targetPath); const $ = cheerio.load(html);
  const title = ($("h1").first().text() || $("meta[property='og:title']").attr("content") || $("title").text().split(" - ")[0] || "").replace(/\s+/g, " ").trim();
  const poster = absoluteUrl($("meta[property='og:image']").attr("content"));
  let genres = $("a[href*='/genre/'], a[href*='genre']").map((_, a) => $(a).text().trim()).get().filter(Boolean);
  let synopsis = $("meta[property='og:description']").attr("content")?.trim() || $("meta[name='description']").attr("content")?.trim() || "";
  if (!synopsis) $("p").each((_, el) => { const value = $(el).text().trim(); if (value.length > 50 && !value.startsWith("Info:") && !value.startsWith("Disclaimer:") && !synopsis) synopsis = value; });
  let year = $("title").text().match(/\b(19|20)\d{2}\b/)?.[0] || null;
  const imdbId = html.match(/"i"\s*:\s*"(tt\d+)"/)?.[1] || null; const tmdbId = html.match(/"t"\s*:\s*"(\d+)"/)?.[1] || null;
  const episodes: Array<{season:number;episode:number;title:string;path:string|null}> = [];
  const extractEpisodes = ($doc: cheerio.CheerioAPI) => $doc(".dynamic-ep-link").each((_, el) => {
    const s = Number($doc(el).attr("data-season") || 1); const e = Number($doc(el).attr("data-episode") || 1); const slug = $doc(el).attr("data-slug") || "";
    const epTitle = $doc(el).find(".tv_episode_name").text().replace(/\s+/g, " ").trim();
    episodes.push({ season:s, episode:e, title:epTitle || `Season ${s} Episode ${e}`, path:slug ? `/watchseries/${slug}-online-free/season/${s}/episode/${e}` : null });
  });
  if (isSeries) {
    extractEpisodes($);
    if (!episodes.length) {
      const basePath = targetPath.replace(/\/season\/\d+\/episode\/\d+.*$/, "");
      if (basePath !== targetPath) { const { data: baseHtml } = await client.get(basePath); const $base = cheerio.load(baseHtml); extractEpisodes($base); if (!genres.length) genres = $base("a[href*='/genre/'], a[href*='genre']").map((_, a) => $base(a).text().trim()).get().filter(Boolean); if (!year) year = $base("title").text().match(/\b(19|20)\d{2}\b/)?.[0] || null; }
    }
  }
  let servers: ReturnType<typeof parseServers> = [];
  if (imdbId && tmdbId) {
    const endpoint = isSeries ? "/ajax/tv_0.php" : "/ajax/mov_0.php";
    const params = isSeries ? { i:imdbId, t:tmdbId, s:String(safeSeason), e:String(safeEpisode) } : { i:imdbId, t:tmdbId };
    const { data: playerHtml } = await client.get(endpoint, { params, headers: { Referer: `${BASE_URL}${targetPath}` } }); servers = parseServers(playerHtml);
  }
  return { status:true, type:isSeries ? "series" : "movie", title, year, genres:[...new Set(genres)], synopsis, poster, imdbId, tmdbId, url:`${BASE_URL}${targetPath}`, currentSeason:isSeries ? safeSeason : undefined, currentEpisode:isSeries ? safeEpisode : undefined, totalEpisodes:isSeries ? episodes.length : undefined, episodes, totalServers:servers.length, servers };
}
