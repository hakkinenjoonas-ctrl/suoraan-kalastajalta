import { describe, expect, it } from "vitest";
import { productTemplateData, applyProductTemplate } from "./consumerProductTemplates.js";
describe("product templates", () => {
  it("retains product details without retaining stock, dates, review or seller identity", () => {
    const draft = { productName: "Mäti", category: "food", price: "12,50", allergensFi: "Kala", foodInformationSv: "Fisk", nutritionValues: { protein: "12" }, quantity: "500", pickupStart: "2026-12-10", orderDeadline: "2026-12-09", detailsReviewed: true, owner_user_id: "someone" };
    const data = productTemplateData(draft);
    expect(data).toMatchObject({ productName: "Mäti", price: "12,50", allergensFi: "Kala", foodInformationSv: "Fisk", nutritionValues: { protein: "12" } });
    for (const key of ["quantity", "pickupStart", "orderDeadline", "detailsReviewed", "owner_user_id"]) expect(data).not.toHaveProperty(key);
    expect(applyProductTemplate({ ...data, quantity: "500", detailsReviewed: true })).toMatchObject({ quantity: "", pickupStart: "", pickupEnd: "", orderDeadline: "", detailsReviewed: false });
  });
  it("normalizes unknown categories and modes and isolates nested values", () => {
    const input = { category: "bad", saleQuantityMode: "bad", nutritionValues: { protein: "12" } };
    const data = productTemplateData(input);
    input.nutritionValues.protein = "99";
    expect(data).toMatchObject({ category: "food", saleQuantityMode: "unit", nutritionValues: { protein: "12" } });
  });
});
