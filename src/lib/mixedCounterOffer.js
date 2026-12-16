import { displayCatchTemplate, displayCatchText, displaySpeciesName } from "./i18n.jsx";
export { getMixedAcceptedPrices, parseMixedCounterOfferMessage } from "../../supabase/functions/_shared/mixedCounterOffer.js";
import { getMixedAcceptedPrices } from "../../supabase/functions/_shared/mixedCounterOffer.js";

export function getMissingMixedInvoicePrices(offer) {
  const lines = String(offer?.species_summary || "").split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  if (lines.length < 2) return [];
  return getMixedAcceptedPrices(offer)
    .filter((row) => row.price == null || !Number.isFinite(row.price) || row.price < 0 || !row.unit)
    .map((row) => row.species || "tuntematon laji");
}

export function getInvoicePriceError(offers, locale = "fi") {
  const missing = (offers || []).flatMap((offer) => getMissingMixedInvoicePrices(offer));
  return missing.length ? displayCatchTemplate(locale, "Laskua ei voi muodostaa: hyväksytty lajikohtainen hinta puuttuu tai sitä ei tunnisteta ({0}). Tarkista sovitut hinnat ennen laskutusta.", [...new Set(missing)].map((species) => displayCatchText(displaySpeciesName(species, locale), locale)).join(", ")) : "";
}
