// Retain only unresolved attempts. A successful checkout must not prevent
// the customer from intentionally buying the same items again.
const pending = new Map();

function newRequestId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  // Older WebViews may only provide getRandomValues.
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  return Array.from(bytes, (b, i) =>
    ([4, 6, 8, 10].includes(i) ? "-" : "") + b.toString(16).padStart(2, "0")).join("");
}

export async function beginCheckout(payload) {
  const { consumerTermsAcceptedAt, items, ...details } = payload;
  const canonical = JSON.stringify([details, items.map(item => JSON.stringify(item)).sort()]);
  const hash = crypto.subtle && await crypto.subtle.digest("SHA-256", new TextEncoder().encode(canonical));
  const key = !hash ? canonical : "sk.checkout." + Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, "0")).join("");
  let requestId = pending.get(key);
  try {
    if (hash) requestId ||= sessionStorage.getItem(key);
  } catch { /* Private browsers may disable storage. */ }
  requestId ||= newRequestId();
  pending.set(key, requestId);
  try { if (hash) sessionStorage.setItem(key, requestId); } catch { /* Keep the in-memory key. */ }
  return {
    requestId,
    complete() {
      if (pending.get(key) === requestId) pending.delete(key);
      try {
        if (hash && sessionStorage.getItem(key) === requestId) sessionStorage.removeItem(key);
      } catch { /* Storage unavailable. */ }
    },
  };
}
