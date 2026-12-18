// Use the public domain even when sharing from a native WebView or a Vercel URL.
export const CONSUMER_MARKET_PATH = "/kuluttaja";
const publicOrigin = "https://suoraankalastajalta.fi";

export function getConsumerListingPath(listingId = "") {
  const id = String(listingId || "").trim();
  return id ? `${CONSUMER_MARKET_PATH}/era/${encodeURIComponent(id)}` : CONSUMER_MARKET_PATH;
}

export function getConsumerListingUrl(listingId = "") {
  return publicOrigin + getConsumerListingPath(listingId);
}

export function getConsumerCancellationUrl(groupId, token) {
  return getConsumerListingUrl() + "?cancelReservation=" + encodeURIComponent(groupId) + "&cancelToken=" + encodeURIComponent(token);
}
