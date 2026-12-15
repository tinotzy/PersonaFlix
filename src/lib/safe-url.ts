export function isAllowedPlayerUrl(raw: string) {
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:") return false;
    const hosts = (process.env.PLAYER_ALLOWED_HOSTS ?? "").split(",").map(x => x.trim().toLowerCase()).filter(Boolean);
    return hosts.includes(url.hostname.toLowerCase());
  } catch { return false; }
}