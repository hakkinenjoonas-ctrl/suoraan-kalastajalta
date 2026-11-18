import { describe, expect, it } from "vitest";
import { getCatchLabelPublicLotCode } from "./catchLabel.js";

describe("catch label public lot code", () => {
  it("uses the catch date and sequence without exposing the original quantity", () => {
    const code = getCatchLabelPublicLotCode("FIN23456260430FPP50-3", "2026-04-30");

    expect(code).toBe("L260430-003");
    expect(code).not.toContain("50");
    expect(code).not.toContain("FIN23456");
  });

  it("creates a stable neutral code for identifiers without a numeric sequence", () => {
    const first = getCatchLabelPublicLotCode("FREE-20260925-ABC-XYZ", "2026-09-25");
    const second = getCatchLabelPublicLotCode("FREE-20260925-ABC-XYZ", "2026-09-25");

    expect(first).toBe(second);
    expect(first).toMatch(/^L260925-[A-Z0-9]{5}$/);
  });
});
