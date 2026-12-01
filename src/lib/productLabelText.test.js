import { describe, expect, it } from "vitest";
import { appendRecognizedLabelText, extractProductLabelSuggestions, mergeProductLabelInfo } from "./productLabelText.js";

describe("product label OCR suggestions", () => {
  it("extracts explicitly labelled information without guessing prices", () => {
    expect(extractProductLabelSuggestions("Tuotteen nimi: Muikun mäti\nAinesosat: Muikun mäti, suola\nAllergeenit: Kala\nNettopaino: 200 g\nSäilytys: 0–3 °C\nHinta: 5 €")).toEqual({
      productName: "Muikun mäti", ingredients: "Muikun mäti, suola", allergens: "Kala", netQuantity: "200 g", storage: "0–3 °C",
    });
  });
  it("supports Swedish and English labels and does not invent missing allergens", () => {
    expect(extractProductLabelSuggestions("Produktnamn: Siklöjerom\nIngredienser: fisk, salt\nStorage: chilled\nTillverkare: Fisk Oy")).toEqual({
      productName: "Siklöjerom", ingredients: "fisk, salt", storage: "chilled", manufacturer: "Fisk Oy",
    });
  });
  it("adds details from a second image without replacing existing entries", () => {
    const first = mergeProductLabelInfo("", { ingredients: "kerma" });
    expect(mergeProductLabelInfo(first, { ingredients: "kala", storage: "kylmässä" })).toBe("Ainesosat: kerma\nSäilytys: kylmässä");
  });
  it("extracts a nutrition block without including the next ingredients field", () => {
    const result = extractProductLabelSuggestions("Ravintoarvo / Näringsvärde 100 g\nEnergia 300 kJ\nRasva 5 g\nAinesosat: kerma, suola");
    expect(result.nutritionInformation).toBe("Ravintoarvo / Näringsvärde 100 g\nEnergia 300 kJ\nRasva 5 g");
    expect(result.ingredients).toBe("kerma, suola");
  });
  it("appends the recognized text while preserving existing details and avoiding duplicates", () => {
    const result = appendRecognizedLabelText("Oma kuvaus", "Ainesosat: kerma\nRasva 5 g");
    expect(result).toContain("Oma kuvaus");
    expect(result).toContain("Ainesosat: kerma\nRasva 5 g");
    expect(appendRecognizedLabelText(result, "Ainesosat: kerma\nRasva 5 g")).toBe(result);
  });
});
