export type CatalogItem = {
  id: string; title: string; type: "movie" | "series";
  year?: string | number; rating?: string | number; poster?: string; backdrop?: string;
  synopsis?: string; path?: string; genres?: string[];
};
export type Server = { id: string; name: string; quality?: string; embedUrl: string };
export type Episode = { season: number; episode: number; title: string; path: string };
export type Detail = CatalogItem & { servers: Server[]; episodes?: Episode[]; currentSeason?: number; currentEpisode?: number; imdbId?: string; tmdbId?: string };
