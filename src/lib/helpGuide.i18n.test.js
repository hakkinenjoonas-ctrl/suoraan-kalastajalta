import { describe, expect, it } from "vitest";
import finnishGuide from "../../KAYTTOOHJE.md?raw";
import swedishGuide from "../../KAYTTOOHJE_SV.md?raw";
import englishGuide from "../../KAYTTOOHJE_EN.md?raw";

function sectionNumbers(guide) {
  return [...guide.matchAll(/^##\s+(\d+)\.\s+/gm)].map((match) => Number(match[1]));
}

describe("help guide languages", () => {
  it("keeps every role-filtered section in the Swedish guide", () => {
    expect(sectionNumbers(swedishGuide)).toEqual(sectionNumbers(finnishGuide));
    expect(sectionNumbers(englishGuide)).toEqual(sectionNumbers(finnishGuide));
    expect(sectionNumbers(swedishGuide)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });
  it("includes both fisher and buyer instructions and the stated commission rates in English", () => {
    expect(englishGuide).toContain("Fisher's guide");
    expect(englishGuide).toContain("Buyer's guide");
    expect(englishGuide).toContain("8% plus VAT");
    expect(englishGuide).toContain("5% plus VAT");
    expect(englishGuide).toContain("3% plus VAT");
  });
  it("keeps both versions available with the key safety and pricing information", () => {
    expect(finnishGuide).toContain("8 % + ALV");
    expect(swedishGuide).toContain("8 % + moms");
    expect(swedishGuide).toContain("5 % + moms");
    expect(swedishGuide).toContain("3 % + moms");
    expect(swedishGuide).toContain("saalisilmoitukset@elinvoimakeskus.fi");
  });
});
