import axios, { AxiosError } from "axios";
import * as cheerio from "cheerio";

const BASE_URL = "https://www.nontonfilm.digital";

export type NontonFilmSearchResult = {
  title: string;
  url: string;
  thumbnail: string | null;
  rating: string | null;
  quality: string | null;
};

export type NontonFilmSearchResponse = {
  status: boolean;
  source: string;
  query: string;
  total: number;
  results: NontonFilmSearchResult[];
};

export type NontonFilmDownload = {
  label: string;
  url: string;
};

export type NontonFilmDetailResponse = {
  status: boolean;
  source: string;
  url: string;
  title: string | null;
  poster: string | null;
  genres: string[];
  synopsis: string | null;
  embeds: string[];
  downloads: NontonFilmDownload[];
};

function isSafeHttpsUrl(raw: string): boolean {
  try {
    const url = new URL(raw);
    return url.protocol === "https:" && !url.username && !url.password && (!url.port || url.port === "443");
  } catch {
    return false;
  }
}

function normalizeNontonFilmPath(value: string): string {
  if (!value || value.length > 1000) throw new Error("Invalid title path");
  let pathname: string;
  let search = "";
  if (/^https?:\/\//i.test(value)) {
    const parsed = new URL(value);
    if (parsed.protocol !== "https:" || parsed.hostname.toLowerCase() !== "www.nontonfilm.digital" || parsed.username || parsed.password || (parsed.port && parsed.port !== "443")) {
      throw new Error("Only secure nontonfilm.digital URLs are supported");
    }
    pathname = parsed.pathname;
    search = parsed.search;
  } else {
    if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) throw new Error("Invalid title path");
    const parsed = new URL(value, BASE_URL);
    pathname = parsed.pathname;
    search = parsed.search;
  }
  return `${pathname}${search}`;
}

async function fetchHtml(url: string, timeoutMs = 15000): Promise<string> {
  try {
    const { data } = await axios.get(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      },
      timeout: timeoutMs,
      maxRedirects: 3,
      responseType: "text",
    });
    return typeof data === "string" ? data : String(data);
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const axiosErr = error as AxiosError;
      const status = axiosErr.response?.status;
      const message = axiosErr.message || "Request failed";
      throw new Error(`NontonFilm upstream error: ${status ?? "connection"} — ${message}`);
    }
    throw new Error(`NontonFilm application error: ${(error as Error).message}`);
  }
}

export async function searchNontonFilm(query: string): Promise<NontonFilmSearchResponse> {
  try {
    const safeQuery = query.trim().slice(0, 100);
    if (!safeQuery) return { status: true, source: "nontonfilm.digital", query: safeQuery, total: 0, results: [] };
    const url = `${BASE_URL}/?s=${encodeURIComponent(safeQuery)}`;
    const html = await fetchHtml(url);
    const $ = cheerio.load(html);
    const results: NontonFilmSearchResult[] = [];
    $("article.item, main article").each((_, el) => {
      const titleEl = $(el).find("h2 a, .entry-title a").first();
      const title = titleEl.text().trim();
      const link = titleEl.attr("href");
      const thumbnail = $(el).find("img").attr("src") || $(el).find("img").attr("data-src") || null;
      const rating = $(el).find(".gmr-rating-item").text().trim() || null;
      const quality = $(el).find(".gmr-quality-item").text().trim() || null;
      if (title && link) {
        try {
          const safeLink = normalizeNontonFilmPath(link);
          results.push({ title, url: safeLink, thumbnail, rating, quality });
        } catch {
          // skip invalid links
        }
      }
    });
    return { status: true, source: "nontonfilm.digital", query: safeQuery, total: results.length, results };
  } catch {
    return {
      status: false,
      source: "nontonfilm.digital",
      query: query.trim().slice(0, 100),
      total: 0,
      results: [],
    };
  }
}

export async function detailNontonFilm(targetUrl: string): Promise<NontonFilmDetailResponse> {
  try {
    const safePath = normalizeNontonFilmPath(targetUrl);
    const url = safePath.startsWith("http") ? safePath : `${BASE_URL}${safePath}`;
    const html = await fetchHtml(url);
    const $ = cheerio.load(html);

    const title = $("h1.entry-title, h1").first().text().trim() || null;
    const poster = $(".gmr-movie-data img, .post-thumbnail img").first().attr("src") || null;
    const synopsis = $(".entry-content p").first().text().trim() || null;
    const genres = $("a[rel='category tag'], .gmr-moviedata a[href*='/genre/']")
      .map((_, el) => $(el).text().trim())
      .get()
      .filter((g: string) => g.length > 0);

    const embeds: string[] = [];
    $("iframe").each((_, el) => {
      const src = $(el).attr("src") || $(el).attr("data-src");
      if (src && !src.includes("googletagmanager") && !src.includes("facebook")) {
        try {
          const parsed = new URL(src, BASE_URL);
          if (parsed.protocol === "https:" && !parsed.username && !parsed.password && (!parsed.port || parsed.port === "443")) {
            embeds.push(parsed.toString());
          }
        } catch {
          // skip malformed
        }
      }
    });

    const downloads: NontonFilmDownload[] = [];
    $(".gmr-download-list a, #download a").each((_, el) => {
      const label = $(el).text().trim();
      const href = $(el).attr("href");
      if (label && href && /^https?:\/\//i.test(href)) {
        try {
          const parsed = new URL(href, BASE_URL);
          if (parsed.protocol === "https:") {
            downloads.push({ label, url: parsed.toString() });
          }
        } catch {
          // skip malformed
        }
      }
    });

    return {
      status: true,
      source: "nontonfilm.digital",
      url: url,
      title: title || null,
      poster: poster && isSafeHttpsUrl(poster) ? poster : null,
      genres: [...new Set(genres)],
      synopsis: synopsis || null,
      embeds: [...new Set(embeds.filter(isSafeHttpsUrl))],
      downloads: [...new Set(downloads.map((d) => d.url))].map((u) => downloads.find((d) => d.url === u)!).filter(Boolean) as NontonFilmDownload[],
    };
  } catch {
    return {
      status: false,
      source: "nontonfilm.digital",
      url: targetUrl,
      title: null,
      poster: null,
      genres: [],
      synopsis: null,
      embeds: [],
      downloads: [],
    };
  }
}
