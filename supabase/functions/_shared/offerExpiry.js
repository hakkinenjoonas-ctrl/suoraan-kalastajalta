export const OFFER_VALIDITY_MS = 48 * 60 * 60 * 1000;

export function getOfferDeadline(offer) {
  if (offer?.sale_method === "auction") return null;
  const createdAt = Date.parse(offer?.created_at || "");
  return Number.isFinite(createdAt) ? createdAt + OFFER_VALIDITY_MS : null;
}

export function isOfferExpired(offer, now = Date.now()) {
  if (offer?.status === "expired") return true;
  const deadline = getOfferDeadline(offer);
  return ["sent", "viewed"].includes(offer?.status) && deadline !== null && now >= deadline;
}

export function withOfferExpiry(offer, now = Date.now()) {
  return isOfferExpired(offer, now) && offer.status !== "expired"
    ? { ...offer, status: "expired" }
    : offer;
}
