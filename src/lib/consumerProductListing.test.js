import { describe, expect, it } from "vitest";
import { previousPickupDefaults, validateConsumerProductDraft } from "./consumerProductListing.js";

describe("previousPickupDefaults", () => {
  it("suggests the previous location and times for tomorrow when the old pickup has passed", () => {
    const listing = { municipality: "Taipalsaari", pickup_location: "Tori", pickup_start: "2026-11-20T12:00", pickup_end: "2026-11-20T14:00", order_deadline: "2026-11-20T10:00" };
    expect(previousPickupDefaults(listing, new Date("2026-12-03T09:00"))).toEqual({ pickupMunicipality: "Taipalsaari", pickupLocation: "Tori", pickupStart: "2026-12-04T12:00", pickupEnd: "2026-12-04T14:00", orderDeadline: "2026-12-04T10:00" });
  });
  it("does not fill dates when previous schedule is invalid", () => {
    expect(previousPickupDefaults({ municipality: "Imatra", pickup_location: "Satama" })).toEqual({ pickupMunicipality: "Imatra", pickupLocation: "Satama" });
  });
});

const draft = {
  productName: "Muikun mäti", unitLabel: "200 g purkki", category: "food", packagingType: "packed", allergensFi: "Kala", allergensSv: "Fisk", price: "8,90", quantity: "4", vatPercent: "13,5",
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
  it("requires a sales unit", () => {
    expect(validateConsumerProductDraft({ ...draft, unitLabel: "" }, now).unitLabel).toBeTruthy();
  });
  it("requires both allergen descriptions for packaged food", () => {
    expect(validateConsumerProductDraft({ ...draft, allergensFi: "", allergensSv: "Fisk" }, now).allergens).toBeTruthy();
    expect(validateConsumerProductDraft({ ...draft, allergensFi: "Kala", allergensSv: " " }, now).allergens).toBeTruthy();
    expect(validateConsumerProductDraft({ ...draft, packagingType: "", allergensFi: "", allergensSv: "" }, now).packagingType).toBeTruthy();
    expect(validateConsumerProductDraft({ ...draft, packagingType: "unpacked", allergensFi: "", allergensSv: "" }, now).allergens).toBeUndefined();
  });
  it("allows food details to be omitted but requires seller review", () => {
    expect(validateConsumerProductDraft({ ...draft, foodInformationFi: "", foodInformationSv: "" }, now)).toEqual({});
    expect(validateConsumerProductDraft({ ...draft, detailsReviewed: false }, now).detailsReviewed).toBeTruthy();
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

describe("weight based independent product", () => {
  const weightDraft = { ...draft, saleQuantityMode: "kg", unitLabel: "0,1 kg (painotuote)" };
  it("accepts tenths of a kilogram with a price per kilogram", () => {
    expect(validateConsumerProductDraft({ ...weightDraft, quantity: "1,5", price: "15,99" }, now)).toEqual({});
  });
  it("rejects quantities more precise than a tenth and prices more precise than cents", () => {
    const result = validateConsumerProductDraft({ ...weightDraft, quantity: "0,15", price: "15,999" }, now);
    expect(result.quantity).toBeTruthy();
    expect(result.price).toBeTruthy();
  });
});
