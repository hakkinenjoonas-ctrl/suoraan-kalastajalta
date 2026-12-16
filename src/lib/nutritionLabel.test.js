import { describe, expect, it } from "vitest";
import { formatNutritionValues } from "./nutritionLabel.js";
describe("manual nutrition values", () => {
  it("formats only entered values", () => {
    expect(formatNutritionValues({ protein: "22", salt: "2,1" }, "100 g")).toBe("Ravintoarvot / 100 g:\nProteiini: 22 g\nSuola: 2,1 g");
    expect(formatNutritionValues({}, "100 g")).toBe("");
  });
});
