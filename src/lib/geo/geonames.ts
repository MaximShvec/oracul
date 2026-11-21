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
  adminName1?: string;
  countryName?: string;
  lat?: string;
  lng?: string;
};

export async function geoNamesSearch(
  username: string,
  query: string,
  fetchImpl: typeof fetch,
  timezone: (lat: number, lon: number) => string,
): Promise<PlaceHit[]> {
  const url = new URL("https://secure.geonames.org/searchJSON");
  url.searchParams.set("q", query);
  url.searchParams.set("maxRows", "5");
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

  return (body.geonames ?? []).flatMap((row) => {
    const lat = Number(row.lat);
    const lon = Number(row.lng);
    if (!row.name || !Number.isFinite(lat) || !Number.isFinite(lon)) return [];
    return [
      {
        name: row.name,
        admin: row.adminName1 ?? "",
        country: row.countryName ?? "",
        lat,
        lon,
        tz: timezone(lat, lon),
      },
    ];
  });
}
