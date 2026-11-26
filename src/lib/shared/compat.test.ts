import { describe, expect, it } from "vitest";
import { COMPAT_COST, PARTNER_LIMIT, partnerInputSchema, partnerPatchSchema } from "./compat";

describe("партнёр", () => {
  it("принимает дату без города и часа", () => {
    const parsed = partnerInputSchema.parse({ name: "Ana", birthDate: "1992-02-05" });
    expect(parsed.name).toBe("Ana");
  });

  it("не принимает город без широты или пояса", () => {
    const parsed = partnerInputSchema.safeParse({
      name: "Ana",
      birthDate: "1992-02-05",
      birthLat: -23.5,
    });
    expect(parsed.success).toBe(false);
  });

  it("частичное обновление может сменить только имя", () => {
    expect(partnerPatchSchema.parse({ name: "Ana" }).name).toBe("Ana");
  });
});

describe("тариф", () => {
  it("держит пять партнёров и десять velas", () => {
    expect(PARTNER_LIMIT).toBe(5);
    expect(COMPAT_COST).toBe(10);
  });
});
