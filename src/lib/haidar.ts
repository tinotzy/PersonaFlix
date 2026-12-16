import axios, { AxiosError } from "axios";

const BASE_URL = process.env.HAIDARPLAY_BASE_URL || "https://anime.haidarxd.my.id";

export type HaidarMovieItem = {
  title?: string;
  poster?: string;
  synopsis?: string;
  genres?: string[];
  rating?: number | string;
  year?: string;
  quality?: string;
  subjects?: string[]; // series IDs for series
};

export type HaidarMovieDetail = {
  title?: string;
  poster?: string;
  synopsis?: string;
  genres?: string[];
  rating?: number | string;
  year?: string;
  series?: Array<{subjectId: string; title?: string; episodes?: number}>;
  recommendations?: Array<{subjectId: string; title?: string}>;
  streamUrl?: string; // from /stream endpoint
};

export type HaidarSearchResult = {
  status: boolean;
  source: string;
  query: string;
  total: number;
  results: Array<{id: string; title: string; poster?: string; year?: string; rating?: string; type?: string}>;
};

export type HaidarHomeResult = {
  status: boolean;
  source: string;
  featured?: HaidarMovieItem[];
  items?: HaidarMovieItem[];
};

function isSafehttpsUrl(raw: string): boolean {
  try {
    const url = new URL(raw);
    return url.protocol === "https:" && !url.username && !url.password && (!url.port || url.port === "443");
  } catch {
    return false;
  }
}

async function fetchHaidar<T = unknown>(path: string, params?: Record<string, string | number>): Promise<T> {
  try {
    const { data } = await axios.get(`${BASE_URL}${path}`, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        Accept: "application/json, text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      },
      timeout: 15000,
      maxRedirects: 3,
      params,
      responseType: "json",
      validateStatus: () => true,
    });
    return data as T;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const status = error.response?.status;
      const message = error.message || "Connection failed";
      throw new Error(`HaidarPlay upstream error: ${status ?? "connection"} — ${message}`);
    }
    throw new Error(`HaidarPlay adapter error: ${(error as Error).message}`);
  }
}

export async function getHome(): Promise<HaidarHomeResult> {
  try {
    // Note: endpoint /api/movie/home available per spec; live verification blocked (unreachable)
    const data = await fetchHaidar<any>("/api/movie/home");
    // Generic mapping — actual field names unverified due to unreachable source
    return {
      status: true,
      source: "haidarplay",
      featured: data?.featured || data?.data || [],
      items: data?.items || data?.results || [],
    };
  } catch {
    return { status: false, source: "haidarplay", featured: [], items: [] };
  }
}

export async function searchMovie(query: string): Promise<HaidarSearchResult> {
  try {
    const safeQuery = (query || "").trim().slice(0, 100);
    if (!safeQuery) return { status: true, source: "haidarplay", query: safeQuery, total: 0, results: [] };
    const data = await fetchHaidar<any>("/api/movie/search", { q: safeQuery });
    return {
      status: true,
      source: "haidarplay",
      query: safeQuery,
      total: data?.total || data?.results?.length || 0,
      results: (data?.results || data?.data || []).map((item: any) => ({
        id: item?.subjectId || item?.id || "",
        title: item?.title || item?.name || "",
        poster: item?.poster || item?.image || null,
        year: item?.year || null,
        rating: item?.rating || null,
        type: item?.type || (item?.category === "series" ? "series" : "movie") || "movie",
      })).filter((r: any) => r.id && r.title),
    };
  } catch {
    return { status: false, source: "haidarplay", query: query.trim().slice(0, 100), total: 0, results: [] };
  }
}

export async function getMovieDetail(subjectId: string): Promise<{ status: boolean; source: string; data?: HaidarMovieDetail; error?: string }> {
  try {
    if (!subjectId || subjectId.length > 200) return { status: false, source: "haidarplay", error: "Invalid subjectId" };
    const data = await fetchHaidar<any>(`/api/movie/detail/${encodeURIComponent(subjectId)}`);
    const detail: HaidarMovieDetail = {
      title: data?.title || data?.name || null,
      poster: data?.poster || data?.image || null,
      synopsis: data?.synopsis || data?.description || null,
      genres: Array.isArray(data?.genres) ? data.genres : (data?.genre ? [data.genre] : []),
      rating: data?.rating ?? null,
      year: data?.year || null,
      series: Array.isArray(data?.seasons) ? data.seasons.map((s: any) => ({
        subjectId: s?.subjectId || s?.id || "",
        title: s?.title || s?.name || "",
        episodes: s?.episodes || 0,
      })) : (data?.series ? data.series : []),
      recommendations: Array.isArray(data?.recommendations) ? data.recommendations.map((r: any) => ({
        subjectId: r?.subjectId || r?.id || "",
        title: r?.title || r?.name || "",
      })) : [],
      streamUrl: null,
    };
    // Validate poster HTTPS only
    if (detail.poster && !isSafehttpsUrl(detail.poster)) detail.poster = null;
    return { status: true, source: "haidarplay", data: detail };
  } catch (e: any) {
    return { status: false, source: "haidarplay", error: e.message || "Unknown" };
  }
}

export async function getSeasons(subjectId: string): Promise<{ status: boolean; source: string; seasons?: Array<{season: number; episodes: number; title?: string}>; error?: string }> {
  try {
    if (!subjectId || subjectId.length > 200) return { status: false, source: "haidarplay", error: "Invalid subjectId" };
    const data = await fetchHaidar<any>(`/api/movie/seasons/${encodeURIComponent(subjectId)}`);
    return {
      status: true,
      source: "haidarplay",
      seasons: Array.isArray(data?.seasons) ? data.seasons.map((s: any, i: number) => ({
        season: s?.season || (i + 1),
        episodes: s?.episodes || 0,
        title: s?.title || null,
      })) : [],
    };
  } catch (e: any) {
    return { status: false, source: "haidarplay", error: e.message || "Unknown" };
  }
}

export async function getRecommendations(subjectId: string): Promise<{ status: boolean; source: string; results?: Array<{id: string; title: string}>; error?: string }> {
  try {
    if (!subjectId || subjectId.length > 200) return { status: false, source: "haidarplay", error: "Invalid subjectId" };
    const data = await fetchHaidar<any>(`/api/movie/recommendations/${encodeURIComponent(subjectId)}`);
    return {
      status: true,
      source: "haidarplay",
      results: (data?.results || data?.recommendations || []).map((r: any) => ({
        id: r?.subjectId || r?.id || "",
        title: r?.title || r?.name || "",
      })).filter((r: any) => r.id && r.title),
    };
  } catch (e: any) {
    return { status: false, source: "haidarplay", error: e.message || "Unknown" };
  }
}

export async function getStream(subjectId: string, season?: number, episode?: number, res?: string): Promise<{ status: boolean; source: string; url?: string; error?: string }> {
  try {
    if (!subjectId || subjectId.length > 200) return { status: false, source: "haidarplay", error: "Invalid subjectId" };
    const params: Record<string, string | number> = {};
    if (season !== undefined) params.se = season;
    if (episode !== undefined) params.ep = episode;
    if (res) params.res = res;
    const data = await fetchHaidar<any>(`/api/movie/stream/${encodeURIComponent(subjectId)}`, params);
    const streamUrl = data?.url || data?.stream || data?.embed || data?.src || null;
    if (streamUrl && isSafehttpsUrl(streamUrl)) {
      return { status: true, source: "haidarplay", url: streamUrl };
    }
    return { status: true, source: "haidarplay", url: streamUrl || null };
  } catch (e: any) {
    return { status: false, source: "haidarplay", error: e.message || "Unknown" };
  }
}
