import { getConsumerCancellationUrl } from "../../supabase/functions/_shared/consumerLinks.js";
import { describe, expect, it } from "vitest";
import {
  formatConsumerPaymentMethods,
  formatConsumerListingSellerTitle,
  calculateConsumerOrderTotals,
  calculateConsumerReservationBasket,
  calculateConsumerReservationEstimate,
  filterConsumerListings,
  getConsumerListingPath,
  getConsumerListingUrl,
  getRequestedConsumerListingId,
  isConsumerDemoRequested,
  isConsumerListingPickupEnded,
  isConsumerMarketplaceRequested,
  normalizeConsumerListing,
  normalizeConsumerPaymentMethods,
  normalizeConsumerQuantityInput,
} from "./consumerMarketplace.js";

describe("consumer marketplace", () => {
  it("allows replacing the empty quantity with one key press", () => {
    expect(normalizeConsumerQuantityInput("", 10)).toBe("");
    expect(normalizeConsumerQuantityInput("1", 10)).toBe(1);
    expect(normalizeConsumerQuantityInput("12", 10)).toBe(10);
  });

  it("shows the product name for independent consumer listings", () => {
    expect(formatConsumerListingSellerTitle({ species: "Elintarvike", product_category: "food", product_name: "Muikun mäti" })).toBe("Muikun mäti");
    expect(formatConsumerListingSellerTitle({ species: "Muu tuote", productName: "Kuivattu kala" })).toBe("Kuivattu kala");
    expect(formatConsumerListingSellerTitle({ species: "Muikku", product_name: "Tuore muikku", allocated_kilos: 10 })).toBe("Muikku · 10 kg");
  });

  it("shares the branded marketplace and preserves the exact listing ID", () => {
    expect(getConsumerListingUrl()).toBe("https://suoraankalastajalta.fi/kuluttaja");
    const id = "mäti 1/#2";
    const url = new URL(getConsumerListingUrl(id));
    expect(url.origin).toBe("https://suoraankalastajalta.fi");
    expect(isConsumerMarketplaceRequested(url)).toBe(true);
    expect(getRequestedConsumerListingId(url)).toBe(id);
    expect(getRequestedConsumerListingId(new URL("https://suoraan-kalastajalta.vercel.app/kuluttaja/era/old"))).toBe("old");
  });

  it("keeps the cancellation credentials intact on the public domain", () => {
    const url = new URL(getConsumerCancellationUrl("group-1", "abc&+?="));
    expect(url.origin + url.pathname).toBe(getConsumerListingUrl());
    expect(url.searchParams.get("cancelReservation")).toBe("group-1");
    expect(url.searchParams.get("cancelToken")).toBe("abc&+?=");
  });

  it("detects the isolated B2C route", () => {
    expect(isConsumerMarketplaceRequested({ search: "?market=consumer" })).toBe(true);
    expect(isConsumerMarketplaceRequested({ search: "?batch=ABC" })).toBe(false);
    expect(isConsumerDemoRequested({ search: "?market=consumer&demo=1" })).toBe(true);
    expect(isConsumerMarketplaceRequested({ pathname: "/kuluttaja/era/listing-1", search: "" })).toBe(true);
    expect(getRequestedConsumerListingId({ pathname: "/kuluttaja/era/listing%201", search: "" })).toBe("listing 1");
    expect(getConsumerListingPath("listing 1")).toBe("/kuluttaja/era/listing%201");
  });

  it("calculates VAT and seller commission from a consumer price", () => {
    expect(calculateConsumerOrderTotals({ packagePrice: 11.35, packageCount: 2 })).toEqual({
      grossTotal: 22.7,
      netTotal: 20,
      vatAmount: 2.7,
      commissionAmount: 1.6,
    });
  });

  it("normalizes and filters only available published listings", () => {
    const listings = [
      normalizeConsumerListing({ id: 1, species: "Kuha", municipality: "Puumala", available_packages: 2 }),
      normalizeConsumerListing({ id: 2, species: "Ahven", municipality: "Mikkeli", available_packages: 0 }),
    ];
    expect(filterConsumerListings(listings, { search: "puu" }).map((item) => item.id)).toEqual(["1"]);
    expect(filterConsumerListings(listings, { species: "Ahven" })).toEqual([]);
  });

  it("hides listings after their ordering deadline", () => {
    const listings = [normalizeConsumerListing({
      id: "expired-listing",
      species: "Muikku",
      available_packages: 2,
      order_deadline: "2020-01-01T00:00:00.000Z",
    })];
    expect(filterConsumerListings(listings)).toEqual([]);
  });

  it("preserves the pickup window and ordering deadline for the public listing", () => {
    expect(normalizeConsumerListing({
      id: "listing-1",
      available_packages: 1,
      pickup_start: "2026-09-12T09:00:00.000Z",
      pickup_end: "2026-09-12T10:00:00.000Z",
      order_deadline: "2026-09-12T07:00:00.000Z",
      payment_methods: ["MobilePay", "Käteinen"],
    })).toMatchObject({
      pickupStart: "2026-09-12T09:00:00.000Z",
      pickupEnd: "2026-09-12T10:00:00.000Z",
      orderDeadline: "2026-09-12T07:00:00.000Z",
      paymentMethods: ["MobilePay", "Käteinen"],
    });
  });

  it("preserves the trader details required before a consumer reservation", () => {
    expect(normalizeConsumerListing({
      seller_name: "Saimaan Kala Oy",
      seller_business_id: "1234567-8",
      seller_address: "Satamatie 1",
      seller_postcode: "53100",
      seller_city: "Lappeenranta",
      seller_email: "myynti@example.fi",
      seller_phone: "040 123 4567",
    })).toMatchObject({
      sellerName: "Saimaan Kala Oy",
      sellerBusinessId: "1234567-8",
      sellerAddress: "Satamatie 1",
      sellerPostcode: "53100",
      sellerCity: "Lappeenranta",
      sellerEmail: "myynti@example.fi",
      sellerPhone: "040 123 4567",
      sellerIsTrader: true,
    });
  });

  it("normalizes and formats consumer payment methods", () => {
    expect(normalizeConsumerPaymentMethods([" MobilePay ", "Käteinen", "MobilePay", ""])).toEqual(["MobilePay", "Käteinen"]);
    expect(formatConsumerPaymentMethods(["MobilePay", "Käteinen"])).toBe("MobilePay, Käteinen");
    expect(formatConsumerPaymentMethods([])).toBe("Sovitaan kalastajan kanssa");
  });

  it("shows the fish species and allocated batch size in the seller listing title", () => {
    expect(formatConsumerListingSellerTitle({
      species: "Muikku",
      product_name: "Tuore muikku",
      allocated_kilos: 12.5,
    })).toBe("Muikku · 12,5 kg");
    expect(formatConsumerListingSellerTitle({ species: "Kuha" })).toBe("Kuha");
    expect(formatConsumerListingSellerTitle({ species: "Täplärapu", allocated_pieces: 250 })).toBe("Täplärapu · 250 kpl");
  });

  it("separates listings whose pickup window has ended", () => {
    const now = new Date("2026-09-06T12:00:00.000Z");
    expect(isConsumerListingPickupEnded({ pickup_end: "2026-09-06T11:59:59.000Z" }, now)).toBe(true);
    expect(isConsumerListingPickupEnded({ pickupEnd: "2026-09-06T12:00:00.000Z" }, now)).toBe(true);
    expect(isConsumerListingPickupEnded({ pickup_end: "2026-09-06T12:00:01.000Z" }, now)).toBe(false);
    expect(isConsumerListingPickupEnded({ pickup_end: "" }, now)).toBe(false);
  });

  it("estimates whole-fish reservations by size class and pieces", () => {
    expect(calculateConsumerReservationEstimate({
      variant: { unitType: "whole_fish", minWeightKg: 1, maxWeightKg: 2, pricePerKg: 10 },
      unitCount: 2,
    })).toMatchObject({ grossTotal: 30, estimatedWeightKg: 3, isEstimate: true });
  });

  it("allows 2.5 kg as five half-kilo packages", () => {
    expect(calculateConsumerReservationEstimate({
      variant: { unitType: "package", packageSizeKg: 0.5, unitPrice: 6.9 },
      unitCount: 5,
    })).toMatchObject({ grossTotal: 34.5, estimatedWeightKg: 2.5, isEstimate: false });
  });

  it("prices crayfish by piece without inventing a weight", () => {
    expect(calculateConsumerReservationEstimate({
      variant: { unitType: "piece", unitPrice: 2.5 },
      unitCount: 20,
    })).toMatchObject({ grossTotal: 50, estimatedWeightKg: 0, isEstimate: false });
  });

  it("combines several crayfish size classes in one reservation", () => {
    expect(calculateConsumerReservationBasket({
      variants: [
        { id: "12-plus", unitType: "piece", unitPrice: 3.5, availableUnits: 80 },
        { id: "11-plus", unitType: "piece", unitPrice: 2.5, availableUnits: 50 },
      ],
      quantities: { "12-plus": 20, "11-plus": 20 },
    })).toMatchObject({ totalUnits: 40, estimatedWeightKg: 0, grossTotal: 120 });
  });

  it("combines several package sizes into one reservation", () => {
    expect(calculateConsumerReservationBasket({
      variants: [
        { id: "one-kilo", unitType: "package", packageSizeKg: 1, unitPrice: 12, availableUnits: 10 },
        { id: "half-kilo", unitType: "package", packageSizeKg: 0.5, unitPrice: 6.5, availableUnits: 10 },
      ],
      quantities: { "one-kilo": 4, "half-kilo": 1 },
    })).toMatchObject({
      estimatedWeightKg: 4.5,
      grossTotal: 54.5,
      lines: [
        { unitCount: 4, variant: { id: "one-kilo" } },
        { unitCount: 1, variant: { id: "half-kilo" } },
      ],
    });
  });
});

describe("painotuotteen varaus", () => {
  it("laskee 0,3 kg:n hinnan kilohinnasta sentilleen", async () => {
    const { calculateConsumerReservationBasket, WEIGHT_VARIANT_LABEL } = await import("./consumerMarketplace.js");
    const variant = { id: "weight", unitType: "piece", label: WEIGHT_VARIANT_LABEL, unitPrice: 1.599, availableUnits: 20 };
    const basket = calculateConsumerReservationBasket({ variants: [variant], quantities: { weight: "0.3" } });
    expect(basket.lines[0].unitCount).toBe(3);
    expect(basket.grossTotal).toBe(4.80);
  });

  it("pyöristää puolen sentin samalla tavalla kuin tietokanta", async () => {
    const { calculateConsumerReservationBasket, WEIGHT_VARIANT_LABEL } = await import("./consumerMarketplace.js");
    const variant = { id: "weight", unitType: "piece", label: WEIGHT_VARIANT_LABEL, unitPrice: 0.301, availableUnits: 20 };
    expect(calculateConsumerReservationBasket({ variants: [variant], quantities: { weight: "0,5" } }).grossTotal).toBe(1.51);
  });
});
