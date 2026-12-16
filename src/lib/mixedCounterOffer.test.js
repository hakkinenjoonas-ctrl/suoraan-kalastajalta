import { describe, expect, it } from "vitest";
import { getMixedAcceptedPrices, parseMixedCounterOfferMessage, getInvoicePriceError } from "./mixedCounterOffer.js";
import { formatMixedAcceptedEmailSummary } from "../../supabase/functions/_shared/mixedCounterOffer.js";

describe("parseMixedCounterOfferMessage", () => {
  it("extracts species prices and preserves the buyer's message", () => {
    expect(parseMixedCounterOfferMessage("Lajikohtainen vastatarjous:\n- Kuha: 5,50 €/kg\n- Hauki: 2,50 €/kg\n\nToimitus huomenna"))
      .toEqual({ prices: [{ species: "Kuha", price: 5.5, unit: "kg" }, { species: "Hauki", price: 2.5, unit: "kg" }], message: "Toimitus huomenna" });
  });
  it("keeps unknown or malformed messages intact", () => {
    const message = "Lajikohtainen vastatarjous:\n- Kuha: hinta sovitaan";
    expect(parseMixedCounterOfferMessage(message)).toEqual({ prices: [], message });
  });
  it("supports crayfish prices per piece", () => {
    expect(parseMixedCounterOfferMessage("Lajikohtainen vastatarjous:\n- Täplärapu: 2,00 €/kpl").prices[0])
      .toEqual({ species: "Täplärapu", price: 2, unit: "kpl" });
  });
});

describe("getMixedAcceptedPrices", () => {
  const species_summary = "Kuha: 50 kg · Hinta ALV 0 % 6 € / kg\nHauki: 25 kg · Hinta ALV 0 % 3 € / kg";
  it("uses accepted counter prices instead of the original offer", () => {
    const rows = getMixedAcceptedPrices({ species_summary, counter_price_per_kg: 4.5, buyer_message: "Lajikohtainen vastatarjous:\n- Kuha: 5,50 €/kg\n- Hauki: 2,50 €/kg" });
    expect(rows.map((row) => row.price)).toEqual([5.5, 2.5]);
    const email = formatMixedAcceptedEmailSummary({ species_summary, counter_price_per_kg: 4.5, buyer_message: "Lajikohtainen vastatarjous:\n- Kuha: 5,50 €/kg\n- Hauki: 2,50 €/kg" });
    expect(email).toContain("Kuha: 50 kg · Hinta ALV 0 % 5,50 € / kg");
    expect(email).toContain("Hauki: 25 kg · Hinta ALV 0 % 2,50 € / kg");
    expect(email).not.toContain("4,50");
  });
  it("uses original prices for an accepted reservation", () => {
    expect(getMixedAcceptedPrices({ species_summary }).map((row) => row.price)).toEqual([6, 3]);
  });
  it("does not substitute original prices for missing counter prices", () => {
    expect(getMixedAcceptedPrices({ species_summary, counter_price_per_kg: 4.5, buyer_message: "Tuntematon" }).map((row) => row.price)).toEqual([null, null]);
  });
  it("blocks a consolidated invoice if even one accepted species price is missing", () => {
    const valid = { species_summary, counter_price_per_kg: 4.5, buyer_message: "Lajikohtainen vastatarjous:\n- Kuha: 5,50 €/kg\n- Hauki: 2,50 €/kg" };
    const incomplete = { species_summary, counter_price_per_kg: 4.5, buyer_message: "Lajikohtainen vastatarjous:\n- Kuha: 5,50 €/kg" };
    expect(getInvoicePriceError([valid])).toBe("");
    expect(getInvoicePriceError([valid, incomplete])).toContain("Hauki");
    expect(getInvoicePriceError([{ species_summary, counter_price_per_kg: 4.5, buyer_message: "virhe" }])).toContain("Kuha");
    expect(getInvoicePriceError([{ species_summary }])).toBe("");
  });
});

describe("invoice validation language", () => {
  it("localizes missing-price errors and species names while preserving unknown names", () => {
    const offers = [{ species_summary: "Kuha: 10 kg\nOma tuote: 5 kg", buyer_message: "", counter_price_per_kg: null }];
    const fi = getInvoicePriceError(offers);
    expect(fi).toContain("Laskua ei voi muodostaa");
    expect(getInvoicePriceError(offers, "sv")).toContain("Fakturan kan inte skapas");
    expect(getInvoicePriceError(offers, "en")).toContain("The invoice cannot be generated");
    expect(getInvoicePriceError(offers, "sv")).toContain("Gös");
    expect(getInvoicePriceError(offers, "en")).toContain("Oma tuote");
    expect(offers[0].species_summary).toContain("Kuha");
  });
});
