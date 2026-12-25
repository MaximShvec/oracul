export class GeoNotConfiguredError extends Error {
  constructor() {
    super("GEONAMES_USERNAME is not set");
    this.name = "GeoNotConfiguredError";
  }
}

export type PlaceHit = {
  name: string;
  admin: string;
  country: string;
  lat: number;
  lon: number;
  tz: string;
};

type GeoNameRow = {
  name?: string;
  toponymName?: string;
  countryCode?: string;
  adminName1?: string;
  countryName?: string;
  lat?: string;
  lng?: string;
};

const maxHits = 5;

export function foldPlace(text: string): string {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
}

export function matchesPlace(hit: PlaceHit, query: string): boolean {
  return foldPlace(hit.name).startsWith(foldPlace(query));
}

async function geoNamesRows(
  username: string,
  params: Record<string, string>,
  fetchImpl: typeof fetch,
): Promise<GeoNameRow[]> {
  const url = new URL("https://secure.geonames.org/searchJSON");
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }
  url.searchParams.set("featureClass", "P");
  url.searchParams.set("style", "MEDIUM");
  url.searchParams.set("username", username);

  const response = await fetchImpl(url);
  if (!response.ok) {
    throw new Error(`GeoNames responded ${response.status}`);
  }
  const body = (await response.json()) as {
    geonames?: GeoNameRow[];
    status?: { message?: string };
  };
  if (body.status?.message) {
    throw new Error(body.status.message);
  }

  return body.geonames ?? [];
}

export async function geoNamesSearch(
  username: string,
  query: string,
  fetchImpl: typeof fetch,
  timezone: (lat: number, lon: number) => string,
): Promise<PlaceHit[]> {
  // `q` ищет только целые слова: «Belo Hor» не находит ничего. Поэтому сначала поиск по началу.
  let rows = await geoNamesRows(
    username,
    {
      name_startsWith: query,
      countryBias: "BR",
      orderby: "population",
      maxRows: "15",
    },
    fetchImpl,
  );
  if (rows.length === 0) {
    rows = await geoNamesRows(
      username,
      { q: query, maxRows: String(maxHits) },
      fetchImpl,
    );
  }

  const places = rows.flatMap((row) => {
    const lat = Number(row.lat);
    const lon = Number(row.lng);
    if (!row.name || !Number.isFinite(lat) || !Number.isFinite(lon)) return [];
    return [
      {
        // GeoNames отдаёт в name совпавший вариант («SAO»), а для Бразилии нужен официальный.
        name: (row.countryCode === "BR" && row.toponymName) || row.name,
        admin: row.adminName1 ?? "",
        country: row.countryName ?? "",
        lat,
        lon,
        tz: timezone(lat, lon),
      },
    ];
  });

  // Совпадение по старому или чужому названию показываем, только если других нет.
  const direct = places.filter((place) => matchesPlace(place, query));
  const seen = new Set<string>();
  return (direct.length > 0 ? direct : places)
    .filter((place) => {
      const key = `${place.name}|${place.admin}|${place.country}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, maxHits);
}
