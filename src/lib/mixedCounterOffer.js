export { getMixedAcceptedPrices, parseMixedCounterOfferMessage } from "../../supabase/functions/_shared/mixedCounterOffer.js";
import { getMixedAcceptedPrices } from "../../supabase/functions/_shared/mixedCounterOffer.js";

export function getMissingMixedInvoicePrices(offer) {
  const lines = String(offer?.species_summary || "").split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  if (lines.length < 2) return [];
  return getMixedAcceptedPrices(offer)
    .filter((row) => row.price == null || !Number.isFinite(row.price) || row.price < 0 || !row.unit)
    .map((row) => row.species || "tuntematon laji");
}

export function getInvoicePriceError(offers) {
  const missing = (offers || []).flatMap((offer) => getMissingMixedInvoicePrices(offer));
  return missing.length ? `Laskua ei voi muodostaa: hyväksytty lajikohtainen hinta puuttuu tai sitä ei tunnisteta (${[...new Set(missing)].join(", ")}). Tarkista sovitut hinnat ennen laskutusta.` : "";
}
