import { describe, expect, it } from "vitest";
import { validateConsumerProductDraft } from "./consumerProductListing.js";

const draft = {
  productName: "Muikun mäti", category: "food", price: "8,90", quantity: "4", vatPercent: "13,5",
  pickupMunicipality: "Lappeenranta", pickupLocation: "Tori", pickupStart: "2027-03-01T12:00:00Z",
  pickupEnd: "2027-03-01T13:00:00Z", orderDeadline: "2027-03-01T10:00:00Z",
  paymentMethods: ["Käteinen"], foodInformationFi: "Ainesosat: muikun mäti, suola.",
  foodInformationSv: "Ingredienser: siklöjerom, salt.", detailsReviewed: true,
};
const now = new Date("2027-02-28T00:00:00Z");

describe("independent consumer product listing validation", () => {
  it("accepts a complete listing without requiring a catch entry", () => {
    expect(validateConsumerProductDraft(draft, now)).toEqual({});
  });
  it("requires food details in both languages and a review", () => {
    expect(validateConsumerProductDraft({ ...draft, foodInformationSv: "", detailsReviewed: false }, now)).toMatchObject({
      foodInformationSv: expect.any(String), detailsReviewed: expect.any(String),
    });
  });
  it("does not treat pet food as human food", () => {
    const result = validateConsumerProductDraft({ ...draft, category: "pet_food", petFoodInformation: "" }, now);
    expect(result.petFoodInformation).toBeTruthy();
  });
  it("rejects invalid amounts, VAT and expired reservations", () => {
    const result = validateConsumerProductDraft({ ...draft, price: "0", quantity: "1.5", vatPercent: "", orderDeadline: "2027-02-27T10:00:00Z" }, now);
    expect(Object.keys(result)).toEqual(expect.arrayContaining(["price", "quantity", "vatPercent", "orderDeadline"]));
  });
});
