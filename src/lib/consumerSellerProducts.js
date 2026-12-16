import { filterConsumerListings, calculateConsumerReservationBasket } from "./consumerMarketplace.js";
// Use a public business identifier, never the display name (names need not be unique).
export function consumerSellerKey(listing) {
  const businessId = String(listing?.sellerBusinessId || "").replace(/\s/g, "");
  return businessId ? `business:${businessId}` : `listing:${listing?.id || ""}`;
}
export function sameSellerProducts(listings, listing) {
  const key = consumerSellerKey(listing);
  return filterConsumerListings(listings).filter((item) => consumerSellerKey(item) === key);
}
export function nextConsumerProductDraft(initialDraft, current) {
  return { ...initialDraft, pickupMunicipality: current.pickupMunicipality, pickupLocation: current.pickupLocation, pickupStart: current.pickupStart, pickupEnd: current.pickupEnd, orderDeadline: current.orderDeadline, paymentMethods: [...current.paymentMethods], detailsReviewed: false };
}

// Calculate each listing separately: VAT and weight pricing can differ by product.
export function calculateSellerReservationBasket(products, quantities) {
  const baskets = products.map((listing) => ({ listing, ...calculateConsumerReservationBasket({ variants: listing.variants, quantities, vatRate: listing.vatRate }) }));
  const lines = baskets.flatMap(({ listing, lines }) => lines.map((line) => ({ ...line, listing })));
  return {
    lines,
    grossTotal: Number(lines.reduce((sum, line) => sum + line.grossTotal, 0).toFixed(2)),
    totalUnits: lines.reduce((sum, line) => sum + line.unitCount, 0),
    estimatedWeightKg: lines.reduce((sum, line) => sum + Number(line.estimatedWeightKg || 0), 0),
    isEstimate: lines.some((line) => line.isEstimate),
  };
}
