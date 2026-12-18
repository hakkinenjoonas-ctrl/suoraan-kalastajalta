import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { fisherPremiumStatus } from "../lib/fisherPremium.js";
import FisherPremiumCard from "./FisherPremiumCard.jsx";

const now = Date.parse("2026-12-18T12:00:00Z");
const end = "2027-01-01T00:00:00+02:00";
const pilot = { fisher_premium_pilot_expires_at: end };
const play = { google_play_subscription_status: "SUBSCRIPTION_STATE_ACTIVE", google_play_subscription_expires_at: end };
const apple = { apple_subscription_status: "ACTIVE", apple_subscription_expires_at: end };
const status = (fields, at = now) => fisherPremiumStatus({ role: "member", ...fields }, at);
const card = (fields, locale = "fi", mobile = false) => renderToStaticMarkup(
  <FisherPremiumCard status={status(fields)} styles={{}} locale={locale} mobile={mobile} />
);

describe("Premium access and store links", () => {
  it.each([
    ["fi", "Maksuton pilottijakso", "Hallinnoi tai peruuta tilausta", "Osta Premium", "Palauta ostos", "Ilmaisversio"],
    ["sv", "Kostnadsfri pilot", "Hantera eller avsluta prenumerationen", "Köp Premium", "Återställ köp", "Gratisversion"],
    ["en", "Free pilot", "Manage or cancel subscription", "Buy Premium", "Restore purchase", "Free plan"],
  ])("localizes pilot, free and subscribed states in %s", (locale, intro, manage, buy, restore, free) => {
    expect(card(pilot, locale)).toContain(intro);
    expect(card(pilot, locale)).not.toContain("href=");
    expect(card({}, locale)).toContain(free);
    expect(card({}, locale)).not.toContain("<button");
    expect(card({}, locale, true)).toContain(buy);
    expect(card({}, locale, true)).toContain(restore);
    for (const mobile of [false, true]) {
      const both = card({ ...pilot, ...apple, ...play }, locale, mobile);
      expect(both).toContain(manage);
      expect(both).toContain("https://apps.apple.com/account/subscriptions");
      expect(both).toContain("https://play.google.com/store/account/subscriptions?sku=fisher_premium_monthly");
      expect(both).not.toContain("<button");
    }
  });
  it.each([
    ["fi", "eikä sitä tarvitse peruuttaa"],
    ["sv", "behöver inte säga upp den"],
    ["en", "don’t need to cancel it"],
  ])("explains free Premium only without a store subscription in %s", (locale, notice) => {
    const admin = { fisher_premium_admin_enabled: true };
    const combined = { ...pilot, ...admin };
    for (const grant of [pilot, admin, combined]) {
      expect(card(grant, locale).split(notice)).toHaveLength(2);
    }
    for (const fields of [{}, { ...combined, ...apple }, { ...combined, ...play }]) {
      expect(card(fields, locale)).not.toContain(notice);
    }
  });
  it("uses the last included Finnish day and expires at midnight", () => {
    expect(card(pilot)).toContain("31.12.2026 asti");
    expect(status(pilot, Date.parse(end)-1).active).toBe(true);
    expect(status(pilot, Date.parse(end)).active).toBe(false);
    expect(status({ ...pilot, fisher_premium_admin_enabled: true }, Date.parse(end)).active).toBe(true);
  });
  it("keeps a cancelled Play subscription until expiry without promising renewal", () => {
    const cancelled = { ...play, google_play_subscription_status: "SUBSCRIPTION_STATE_CANCELED" };
    expect(card(cancelled)).toContain("Tilaus irtisanottu");
    expect(card(cancelled)).not.toContain("Tilaus uusiutuu");
    expect(status(cancelled, Date.parse(end)).active).toBe(false);
  });
  it("distinguishes grace, manual and revoked access", () => {
    expect(card({ ...apple, apple_subscription_status: "IN_GRACE_PERIOD" })).toContain("Tarkista maksutapa");
    expect(card({ fisher_premium_admin_enabled:true })).toContain("Ylläpitäjän myöntämä");
    expect(status({ ...apple, apple_subscription_status: "REVOKED", fisher_premium_enabled:true }).active).toBe(false);
    expect(status({ ...play, google_play_subscription_expires_at: "invalid" }).active).toBe(false);
  });
});
