import { expect, it, vi } from "vitest";
import { geoNamesSearch } from "./geonames";

it("maps GeoNames rows and asks for a timezone", async () => {
  const fetchImpl = vi.fn<typeof fetch>(async () => {
    return new Response(
      JSON.stringify({
        geonames: [
          {
            name: "São Paulo",
            adminName1: "São Paulo",
            countryName: "Brazil",
            lat: "-23.55",
            lng: "-46.63",
          },
        ],
      }),
    );
  });

  const places = await geoNamesSearch(
    "oracul",
    "sao",
    fetchImpl,
    () => "America/Sao_Paulo",
  );
  expect(places).toEqual([
    {
      name: "São Paulo",
      admin: "São Paulo",
      country: "Brazil",
      lat: -23.55,
      lon: -46.63,
      tz: "America/Sao_Paulo",
    },
  ]);
  const called = String(fetchImpl.mock.calls[0]?.[0]);
  expect(called).toContain("username=oracul");
  expect(called).toContain("featureClass=P");
});

function rows(...list: object[]) {
  return new Response(JSON.stringify({ geonames: list }));
}

const row = { lat: "-23.55", lng: "-46.63", countryName: "Brazil", countryCode: "BR" };

it("searches by prefix and shows the official Brazilian name once", async () => {
  const fetchImpl = vi.fn<typeof fetch>(async () =>
    rows(
      { ...row, name: "SAO", toponymName: "São Paulo", adminName1: "São Paulo" },
      { ...row, name: "Sao Paulo", toponymName: "São Paulo", adminName1: "São Paulo" },
      { ...row, name: "Sao X", toponymName: "Guarulhos", adminName1: "São Paulo" },
    ),
  );
  const places = await geoNamesSearch("oracul", "sao pau", fetchImpl, () => "UTC");
  expect(places.map((place) => place.name)).toEqual(["São Paulo"]);
  expect(fetchImpl).toHaveBeenCalledTimes(1);
  const url = new URL(String(fetchImpl.mock.calls[0]?.[0]));
  expect(url.searchParams.get("name_startsWith")).toBe("sao pau");
  expect(url.searchParams.get("countryBias")).toBe("BR");
});

it("falls back to the word search when no name starts with the query", async () => {
  const fetchImpl = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(rows())
    .mockResolvedValueOnce(rows({ ...row, name: "São Paulo" }));
  const places = await geoNamesSearch("oracul", "paulo brasil", fetchImpl, () => "UTC");
  expect(places.map((place) => place.name)).toEqual(["São Paulo"]);
  const url = new URL(String(fetchImpl.mock.calls[1]?.[0]));
  expect(url.searchParams.get("q")).toBe("paulo brasil");
});
