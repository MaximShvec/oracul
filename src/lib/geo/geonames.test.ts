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
