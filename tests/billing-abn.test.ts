import { describe, expect, it } from "vitest";

import {
  isValidAbn,
  isValidAcn,
} from "@/lib/validation/australian-business-number";

describe("Australian business numbers", () => {
  it("accepts a valid ABN and rejects malformed values", () => {
    expect(isValidAbn("32 671 297 130")).toBe(true);
    expect(isValidAbn("32671297130")).toBe(true);
    expect(isValidAbn("12 345 678 901")).toBe(false);
    expect(isValidAbn("32671297131")).toBe(false);
    expect(isValidAbn("123")).toBe(false);
  });

  it("accepts a valid ACN and rejects malformed values", () => {
    expect(isValidAcn("000 000 019")).toBe(true);
    expect(isValidAcn("000000019")).toBe(true);
    expect(isValidAcn("000000018")).toBe(false);
    expect(isValidAcn("123")).toBe(false);
  });
});
