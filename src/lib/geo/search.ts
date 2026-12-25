import "server-only";
import { find } from "geo-tz";
import { GeoNotConfiguredError, geoNamesSearch, type PlaceHit } from "./geonames";

const ttlMs = 24 * 60 * 60_000;
const maxEntries = 2000;
const cache = new Map<string, { at: number; value: PlaceHit[] }>();

function remember(key: string, value: PlaceHit[], now: number) {
  cache.delete(key);
  cache.set(key, { at: now, value });
  while (cache.size > maxEntries) {
    const oldest = cache.keys().next().value;
    if (oldest === undefined) return;
    cache.delete(oldest);
  }
}

export async function searchPlaces(query: string, now = Date.now()): Promise<PlaceHit[]> {
  const username = process.env.GEONAMES_USERNAME?.trim();
  if (!username) {
    throw new GeoNotConfiguredError();
  }
  const key = query.trim().toLowerCase();
  const hit = cache.get(key);
  if (hit && now - hit.at < ttlMs) {
    return hit.value;
  }
  const places = await geoNamesSearch(username, query.trim(), fetch, (lat, lon) => {
    return find(lat, lon)[0] ?? "UTC";
  });
  remember(key, places, now);
  return places;
}

export { GeoNotConfiguredError, type PlaceHit };
