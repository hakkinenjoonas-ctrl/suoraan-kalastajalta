import { describe, expect, it, vi, afterEach } from "vitest";
import { getOfferDeadline, isOfferExpired, withOfferExpiry } from "../../supabase/functions/_shared/offerExpiry.js";
import { buildBuyerOfferActionUpdate } from "../../supabase/functions/_shared/buyerOfferAction.js";
import { buyerStatusLabel, getBuyerOffersFilterForStatus } from "./offerLogic.js";

const offer = { status: "sent", created_at: "2026-10-01T12:00:00Z", total_kilos: 12 };
const deadline = Date.parse("2026-10-03T12:00:00Z");
afterEach(() => vi.useRealTimers());

describe("48 hour offer validity", () => {
  it("expires exactly at 48 hours, independently of opening or modifying it", () => {
    expect(getOfferDeadline(offer)).toBe(deadline);
    expect(isOfferExpired(offer, deadline - 1)).toBe(false);
    expect(isOfferExpired(offer, deadline)).toBe(true);
    expect(isOfferExpired({ ...offer, status: "viewed", updated_at: "2026-10-03T11:59:59Z" }, deadline)).toBe(true);
  });
  it("uses absolute elapsed time across Finnish daylight saving changes", () => {
    expect(getOfferDeadline({ ...offer, created_at: "2026-10-24T12:00:00+03:00" }))
      .toBe(Date.parse("2026-10-26T11:00:00+02:00"));
  });
  it("keeps reservations, negotiations, trades and auctions unchanged", () => {
    for (const status of ["countered", "reserved", "accepted", "sold", "cancelled", "rejected"]) {
      const existing = { ...offer, status };
      expect(withOfferExpiry(existing, deadline)).toBe(existing);
    }
    expect(isOfferExpired({ ...offer, sale_method: "auction" }, deadline)).toBe(false);
  });
  it("archives old offers without deleting their data", () => {
    expect(withOfferExpiry(offer, deadline)).toEqual({ ...offer, status: "expired" });
    expect(getBuyerOffersFilterForStatus("expired")).toBe("all");
    expect(buyerStatusLabel("expired")).toBe("Vanhentunut");
  });
  it("rejects stale buyer actions and permits valid reservations", () => {
    vi.useFakeTimers();
    vi.setSystemTime(deadline - 1);
    expect(buildBuyerOfferActionUpdate("reserve", offer).status).toBe("reserved");
    vi.setSystemTime(deadline);
    for (const action of ["viewed", "reserve", "counter"]) {
      expect(() => buildBuyerOfferActionUpdate(action, offer, { counterPricePerKg: 2 })).toThrow("vanhentunut");
    }
    expect(buildBuyerOfferActionUpdate("update_fulfillment", { ...offer, status: "accepted" }, { fulfillmentStatus: "delivered" }).fulfillment_status).toBe("delivered");
  });
});
