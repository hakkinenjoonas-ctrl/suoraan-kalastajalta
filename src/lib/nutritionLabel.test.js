import { describe, expect, it } from "vitest";
import { extractNutritionValues, formatNutritionValues, mergeNutritionValues } from "./nutritionLabel.js";

describe("label nutrition extraction", () => {
  it("reads values on the same line in Finnish and Swedish without confusing subcategories", () => {
    expect(extractNutritionValues("Energia 1459 kJ / 347 kcal\nRasvaa/Fett 25 g\njoista tyydyttynyttä rasvaa 16 g\nHiilihydraatteja/Kolhydrat 1,5 g\njoista sokereita 1 g\nProteiinia/Protein 23 g\nSuolaa/Salt 2,1 g")).toEqual({ energyKj: "1459", energyKcal: "347", fat: "25", saturatedFat: "16", carbohydrates: "1,5", sugars: "1", protein: "23", salt: "2,1" });
  });
  it("does not guess values when OCR separates names and numbers into columns", () => {
    expect(extractNutritionValues("Proteiinia/Protein\nSuolaa/Salt\n23 g\n2,1 g")).toEqual({});
    expect(extractNutritionValues("Ainesosat: maitoproteiini 12 g, suola 2 g")).toEqual({});
    expect(extractNutritionValues("Proteiini per 100 g")).toEqual({});
  });
  it("keeps manually edited values and formats only entered fields", () => {
    const values = mergeNutritionValues({ protein: "22" }, { protein: "23", salt: "2,1" });
    expect(formatNutritionValues(values, "100 g")).toBe("Ravintoarvot / 100 g:\nProteiini: 22 g\nSuola: 2,1 g");
  });
});
