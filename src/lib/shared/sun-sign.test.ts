import { expect, it } from "vitest";
import { sunSign } from "./sun-sign";

it("places the tropical boundaries", () => {
  expect(sunSign("1994-03-20")).toBe("pisces");
  expect(sunSign("1994-03-21")).toBe("aries");
  expect(sunSign("1994-12-21")).toBe("sagittarius");
  expect(sunSign("1994-12-22")).toBe("capricorn");
  expect(sunSign("1994-01-19")).toBe("capricorn");
  expect(sunSign("1994-01-20")).toBe("aquarius");
  expect(sunSign(null)).toBeNull();
});
