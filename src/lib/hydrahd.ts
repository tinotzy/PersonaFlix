import axios, { type AxiosError, type AxiosRequestConfig, type AxiosResponse } from "axios";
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

export type HydraFailureCategory = "dns_failure" | "connection_timeout" | "connection_refused" | "redirect_rejected" | "http_403" | "http_404" | "http_429" | "http_502" | "http_503" | "http_504" | "http_5xx" | "http_error" | "connection_error" | "application_error";
export class HydraUpstreamError extends Error {
  constructor(readonly category: HydraFailureCategory, readonly upstreamStatus?: number) {
    super("HydraHD upstream request failed");
    this.name = "HydraUpstreamError";
  }
}

function mapAxiosFailure(error: unknown): HydraUpstreamError {
  if (!axios.isAxiosError(error)) return new HydraUpstreamError("application_error");
  const failure = error as AxiosError;
  const cause = failure.cause as (Error & { code?: string }) | undefined;
  const code = failure.code || cause?.code || "";
  const status = failure.response?.status;
  if (status === 403) return new HydraUpstreamError("http_403", status);
  if (status === 404) return new HydraUpstreamError("http_404", status);
  if (status === 429) return new HydraUpstreamError("http_429", status);
  if (status === 502) return new HydraUpstreamError("http_502", status);
  if (status === 503) return new HydraUpstreamError("http_503", status);
  if (status === 504) return new HydraUpstreamError("http_504", status);
  if (status && status >= 500) return new HydraUpstreamError("http_5xx", status);
  if (status) return new HydraUpstreamError("http_error", status);
  if (["ENOTFOUND", "EAI_AGAIN", "EAI_FAIL", "ENODATA"].includes(code)) return new HydraUpstreamError("dns_failure");
  if (["ECONNABORTED", "ETIMEDOUT", "ESOCKETTIMEDOUT"].includes(code)) return new HydraUpstreamError("connection_timeout");
  if (code === "ECONNREFUSED") return new HydraUpstreamError("connection_refused");
  if (["ERR_FR_TOO_MANY_REDIRECTS", "ERR_FR_REDIRECTION_FAILURE"].includes(code) || /unsafe upstream redirect/i.test(failure.message)) return new HydraUpstreamError("redirect_rejected");
  return new HydraUpstreamError("connection_error");
}

async function hydraGet<T = string>(url: string, config?: AxiosRequestConfig): Promise<AxiosResponse<T>> {
  try { return await client.get<T>(url, config); }
  catch (error) { throw mapAxiosFailure(error); }
}

export function publicHydraFailure(error: unknown): { category: HydraFailureCategory; upstreamStatus?: number } {
  if (error instanceof HydraUpstreamError) return { category: error.category, upstreamStatus: error.upstreamStatus };
  return { category: "application_error" };
}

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
  const { data } = await hydraGet("/index.php", { params: { menu: "search", query } });
  const results = parseCards(cheerio.load(data));
  return { status: true, query, total: results.length, results };
}
export async function getHome() {
  const { data } = await hydraGet("/"); const $ = cheerio.load(data);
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
  const { data } = await hydraGet(path); const items = parseCards(cheerio.load(data));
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

type DiagnosticCheck = {
  name: string;
  outcome: string;
  elapsedMs: number;
  httpStatus?: number;
  selectorCounts?: Record<string, number>;
  selectorOutcomes?: Record<string, string>;
  embedServerCount?: number;
  acceptedHttpsServerCount?: number;
  insecureEmbedCount?: number;
  malformedEmbedCount?: number;
  missingEmbedUrlCount?: number;
  hosts?: Array<{ hostname: string; https: boolean }>;
};

async function runPageCheck(name: string, path: string, kind: "home" | "catalog"): Promise<DiagnosticCheck> {
  const started = Date.now();
  try {
    const response = await hydraGet<string>(path, { timeout: 10_000, responseType: "text" });
    const $ = cheerio.load(response.data);
    const slides = $(".swiper-slide").length;
    const figures = $("figure.figured").length;
    const validCards = parseCards($).length;
    let validFeaturedTitles = 0;
    if (kind === "home") $(".swiper-slide").each((_, slide) => {
      const anchor = $(slide).find("a[href*='/movie/'], a[href*='/watchseries/']").first();
      const href = anchor.attr("href");
      const image = $(slide).find("img").first();
      const title = image.attr("alt") || anchor.attr("title") || "";
      if (href && title.trim()) {
        try { normalizeTitlePath(href); validFeaturedTitles += 1; } catch { /* invalid upstream link */ }
      }
    });
    const counts: Record<string, number> = kind === "home"
      ? { featuredSlides: slides, validFeaturedTitles, catalogFigures: figures, validTitleCards: validCards }
      : { catalogFigures: figures, validTitleCards: validCards };
    const hasExpectedSelector = kind === "home" ? slides > 0 || figures > 0 : figures > 0;
    const hasValidItems = validCards > 0 || validFeaturedTitles > 0;
    return {
      name,
      outcome: !hasExpectedSelector ? "selector_not_found" : !hasValidItems ? "selector_found_no_valid_items" : "ok",
      elapsedMs: Date.now() - started,
      httpStatus: response.status,
      selectorCounts: counts,
    };
  } catch (error) {
    const failure = publicHydraFailure(error);
    return { name, outcome: failure.category, elapsedMs: Date.now() - started, ...(failure.upstreamStatus ? { httpStatus: failure.upstreamStatus } : {}) };
  }
}

async function runDetailCheck(pathOrUrl: string): Promise<DiagnosticCheck> {
  const started = Date.now();
  let path: string;
  try { path = normalizeTitlePath(pathOrUrl); }
  catch { return { name: "detail", outcome: "invalid_title_path", elapsedMs: Date.now() - started }; }

  try {
    const response = await hydraGet<string>(path, { timeout: 10_000, responseType: "text" });
    const html = response.data;
    const $ = cheerio.load(html);
    const hasTitle = Boolean($("h1").first().text().trim() || $("meta[property='og:title']").attr("content") || $("title").text().trim());
    const imdbId = html.match(/"i"\s*:\s*"(tt\d+)"/)?.[1] || null;
    const tmdbId = html.match(/"t"\s*:\s*"(\d+)"/)?.[1] || null;
    const isSeries = path.includes("/watchseries/");
    const counts: Record<string, number> = {
      titleHeading: $("h1").length,
      openGraphTitle: $("meta[property='og:title']").length,
      episodeLinks: $(".dynamic-ep-link").length,
      imdbIdentifierMatched: imdbId ? 1 : 0,
      tmdbIdentifierMatched: tmdbId ? 1 : 0,
    };
    if (!hasTitle) return { name: "detail", outcome: "selector_not_found", elapsedMs: Date.now() - started, httpStatus: response.status, selectorCounts: counts };
    if (!imdbId || !tmdbId) return { name: "detail", outcome: "identifier_selectors_not_found", elapsedMs: Date.now() - started, httpStatus: response.status, selectorCounts: counts };

    const endpoint = isSeries ? "/ajax/tv_0.php" : "/ajax/mov_0.php";
    const params = isSeries ? { i: imdbId, t: tmdbId, s: "1", e: "1" } : { i: imdbId, t: tmdbId };
    const playerResponse = await hydraGet<string>(endpoint, {
      timeout: 10_000,
      responseType: "text",
      params,
      headers: { Referer: `${BASE_URL}${path}` },
    });
    const $player = cheerio.load(playerResponse.data);
    const buttons = $player(".iframe-server-button");
    const buttonCount = buttons.length;
    let insecureEmbedCount = 0;
    let malformedEmbedCount = 0;
    let missingEmbedUrlCount = 0;
    buttons.each((_, button) => {
      const rawUrl = $player(button).attr("data-link")?.trim();
      if (!rawUrl) { missingEmbedUrlCount += 1; return; }
      try {
        const parsed = new URL(rawUrl, BASE_URL);
        if (parsed.protocol !== "https:" || parsed.username || parsed.password) insecureEmbedCount += 1;
      } catch { malformedEmbedCount += 1; }
    });
    const servers = parseServers(playerResponse.data);
    const hosts = [...new Set(servers.map((server) => new URL(server.embedUrl).hostname))]
      .map((hostname) => ({ hostname, https: true }));
    return {
      name: "detail_embeds",
      outcome: buttonCount === 0 ? "no_embed_servers" : servers.length === 0 ? "embed_servers_present_but_rejected" : "ok",
      elapsedMs: Date.now() - started,
      httpStatus: playerResponse.status,
      selectorCounts: { serverButtons: buttonCount },
      selectorOutcomes: { serverButtons: buttonCount > 0 ? "found" : "not_found" },
      embedServerCount: buttonCount,
      acceptedHttpsServerCount: servers.length,
      insecureEmbedCount,
      malformedEmbedCount,
      missingEmbedUrlCount,
      hosts,
    };
  } catch (error) {
    const failure = publicHydraFailure(error);
    return { name: "detail", outcome: failure.category, elapsedMs: Date.now() - started, ...(failure.upstreamStatus ? { httpStatus: failure.upstreamStatus } : {}) };
  }
}

export async function diagnoseHydra(titlePath?: string) {
  const checks = await Promise.all([
    runPageCheck("home", "/", "home"),
    runPageCheck("movies", "/movies", "catalog"),
    runPageCheck("series", "/tv-shows", "catalog"),
    runPageCheck("popular", "/movies/popular/", "catalog"),
  ]);
  if (titlePath) checks.push(await runDetailCheck(titlePath));
  return { checkedAt: new Date().toISOString(), checks };
}

export async function getDetail(pathOrUrl: string, season = 1, episode = 1) {
  const path = normalizeTitlePath(pathOrUrl); const isSeries = path.includes("/watchseries/");
  const safeSeason = Math.max(1, Math.floor(Number(season) || 1)); const safeEpisode = Math.max(1, Math.floor(Number(episode) || 1));
  const targetPath = isSeries && !/\/season\/\d+\/episode\/\d+/.test(path) ? `${path.replace(/\/$/, "")}/season/${safeSeason}/episode/${safeEpisode}` : path;
  const { data: html } = await hydraGet(targetPath); const $ = cheerio.load(html);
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
      if (basePath !== targetPath) { const { data: baseHtml } = await hydraGet(basePath); const $base = cheerio.load(baseHtml); extractEpisodes($base); if (!genres.length) genres = $base("a[href*='/genre/'], a[href*='genre']").map((_, a) => $base(a).text().trim()).get().filter(Boolean); if (!year) year = $base("title").text().match(/\b(19|20)\d{2}\b/)?.[0] || null; }
    }
  }
  let servers: ReturnType<typeof parseServers> = [];
  if (imdbId && tmdbId) {
    const endpoint = isSeries ? "/ajax/tv_0.php" : "/ajax/mov_0.php";
    const params = isSeries ? { i:imdbId, t:tmdbId, s:String(safeSeason), e:String(safeEpisode) } : { i:imdbId, t:tmdbId };
    const { data: playerHtml } = await hydraGet(endpoint, { params, headers: { Referer: `${BASE_URL}${targetPath}` } }); servers = parseServers(playerHtml);
  }
  return { status:true, type:isSeries ? "series" : "movie", title, year, genres:[...new Set(genres)], synopsis, poster, imdbId, tmdbId, url:`${BASE_URL}${targetPath}`, currentSeason:isSeries ? safeSeason : undefined, currentEpisode:isSeries ? safeEpisode : undefined, totalEpisodes:isSeries ? episodes.length : undefined, episodes, totalServers:servers.length, servers };
}
