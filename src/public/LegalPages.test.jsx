import { reservationTerms } from "../../supabase/functions/_shared/reservationTerms.js";
import { expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import LegalPages from "./LegalPages.jsx";
import { LEGAL_TERMS_VERSION } from "../lib/legalTerms.js";

it("shows the registration and reservation version on both legal documents", () => {
  const html = renderToStaticMarkup(<LegalPages page="legal" />);
  expect(html.split(LEGAL_TERMS_VERSION)).toHaveLength(3);
  for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) {
    expect(html).toContain('id="' + id + '"');
  }
  expect(html).toContain("Lopeta kaikki kalaeräilmoitukset");
  expect(html).toContain("erillisen vapaaehtoisen luvan");
  expect(html).toContain("yhdenkään varatun tuotteen tilausaika");
});

it("provides both ways to delete an account and explains store cancellation", () => {
  const html = renderToStaticMarkup(<LegalPages page="account-deletion" />);
  expect(html).toContain("Poista käyttäjätili");
  expect(html).toContain("mailto:info@suoraankalastajalta.fi");
  expect(html).toContain("ei peru tilausta automaattisesti");
});

it("does not invent acceptance or relabel an older reservation", () => {
  const accepted = { consumerTermsVersion: LEGAL_TERMS_VERSION, consumerTermsAcceptedAt: "2026-12-18T10:00:00.000Z" };
  expect(reservationTerms(accepted)).toEqual({ version: LEGAL_TERMS_VERSION, acceptedAt: accepted.consumerTermsAcceptedAt });
  expect(reservationTerms({ ...accepted, consumerTermsVersion: "2026-11-22" }).version).toBe("2026-11-22");
  expect(reservationTerms({ consumerTermsAcceptedAt: accepted.consumerTermsAcceptedAt })).toBeNull();
  expect(reservationTerms({ consumerTermsVersion: LEGAL_TERMS_VERSION })).toBeNull();
  expect(reservationTerms({ ...accepted, consumerTermsAcceptedAt: "invalid" })).toBeNull();
});
