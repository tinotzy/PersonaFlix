import type { NontonFilmSearchResponse, NontonFilmDetailResponse } from "./nontonfilm";
import { searchNontonFilm, detailNontonFilm } from "./nontonfilm";

export type ProviderAdapterResult<T> = {
  source: "nontonfilm.digital" | "hydrahd";
  ok: boolean;
  data?: T;
  error?: string;
};

export async function searchProvider(query: string): Promise<ProviderAdapterResult<NontonFilmSearchResponse>> {
  try {
    const res = await searchNontonFilm(query);
    if (!res.status) return { source: "nontonfilm.digital", ok: false, error: "Upstream search failed" };
    return { source: "nontonfilm.digital", ok: true, data: res };
  } catch (e) {
    return { source: "nontonfilm.digital", ok: false, error: (e as Error).message };
  }
}

export async function detailProvider(targetUrl: string): Promise<ProviderAdapterResult<NontonFilmDetailResponse>> {
  try {
    const res = await detailNontonFilm(targetUrl);
    if (!res.status) return { source: "nontonfilm.digital", ok: false, error: "Upstream detail failed" };
    return { source: "nontonfilm.digital", ok: true, data: res };
  } catch (e) {
    return { source: "nontonfilm.digital", ok: false, error: (e as Error).message };
  }
}
