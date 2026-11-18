import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "../lib/supabase.js";

function formatEdgeFunctionNetworkError(error) {
  const message = String(error?.message || error || "").trim();
  const normalizedMessage = message.toLowerCase();
  if (
    normalizedMessage.includes("failed to fetch") ||
    normalizedMessage.includes("network request failed") ||
    normalizedMessage.includes("networkerror when attempting to fetch resource") ||
    normalizedMessage.includes("upstream connect error") ||
    normalizedMessage.includes("disconnect/reset before headers") ||
    normalizedMessage.includes("connection termination")
  ) {
    return "Yhteys palvelimeen epäonnistui. Tarkista verkkoyhteys ja yritä uudelleen.";
  }
  return message || "Yhteys palvelimeen epäonnistui.";
}

function formatPublicFunctionError(error, fallback = "Erän tietoja ei voitu hakea. Yritä hetken kuluttua uudelleen.") {
  if (typeof error === "string") {
    const message = error.trim();
    return message && message !== "[object Object]" ? message : fallback;
  }

  if (error && typeof error === "object") {
    const message = error.message || error.error || error.details || error.hint;
    if (typeof message === "string" && message.trim() && message.trim() !== "[object Object]") {
      return message.trim();
    }
  }

  return fallback;
}

export function getPublicBatchInfoUrl(batchId) {
  if (!batchId) return "";
  return `${SUPABASE_URL}/functions/v1/public-batch-info?batchId=${encodeURIComponent(batchId)}`;
}

export function getPublicConsumerMarketplaceUrl() {
  return `${SUPABASE_URL}/functions/v1/public-consumer-marketplace`;
}

export function getPublicConsumerSoldListingsUrl() {
  return `${SUPABASE_URL}/functions/v1/public-consumer-sold-listings`;
}

async function fetchPublicJson(url, { timeoutMs = 15_000 } = {}) {
  const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timeoutId = controller ? globalThis.setTimeout(() => controller.abort(), timeoutMs) : null;

  try {
    const response = await fetch(url, {
      headers: { apikey: SUPABASE_PUBLISHABLE_KEY },
      ...(controller ? { signal: controller.signal } : {}),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      return { data: null, error: { message: formatPublicFunctionError(data?.error, `Erän tietoja ei voitu hakea (HTTP ${response.status}).`), status: response.status, context: data } };
    }
    return { data, error: null };
  } catch (error) {
    if (error?.name === "AbortError") {
      return { data: null, error: { message: "Erän tietojen haku kesti liian kauan. Tarkista yhteys ja yritä uudelleen.", status: 0, context: error } };
    }
    return { data: null, error: { message: formatEdgeFunctionNetworkError(error), status: 0, context: error } };
  } finally {
    if (timeoutId) globalThis.clearTimeout(timeoutId);
  }
}

export async function fetchPublicBatchInfo(batchId) {
  return fetchPublicJson(getPublicBatchInfoUrl(batchId));
}

export async function fetchPublicConsumerListings() {
  return fetchPublicJson(getPublicConsumerMarketplaceUrl());
}

export async function fetchPublicConsumerSoldListings() {
  return fetchPublicJson(getPublicConsumerSoldListingsUrl());
}

export async function invokeEdgeFunctionAuthenticated(functionName, body, accessToken) {
  let response;
  try {
    response = await fetch(`${SUPABASE_URL}/functions/v1/${functionName}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: SUPABASE_PUBLISHABLE_KEY,
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      body: JSON.stringify(body),
    });
  } catch (error) {
    return {
      data: null,
      error: {
        message: formatEdgeFunctionNetworkError(error),
        status: 0,
        context: error,
      },
    };
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    return {
      data,
      error: {
        message: data?.error || `HTTP ${response.status}`,
        status: response.status,
        context: data,
      },
    };
  }

  return { data, error: null };
}

export async function fetchBuyerReport(accessToken) {
  return invokeEdgeFunctionAuthenticated("buyer-report", {}, accessToken);
}

export async function invokeBuyerOfferAction(accessToken, payload) {
  return invokeEdgeFunctionAuthenticated("buyer-offer-action", payload, accessToken);
}

export async function invokeConsumerOrderAction(accessToken, payload) {
  return invokeEdgeFunctionAuthenticated("consumer-order-action", payload, accessToken);
}

export async function invokeBulkOfferDispatch(accessToken, payload) {
  return invokeEdgeFunctionAuthenticated("bulk-send-offers", payload, accessToken);
}

export async function invokeAdminDeleteEntity(accessToken, payload) {
  return invokeEdgeFunctionAuthenticated("admin-delete-entity", payload, accessToken);
}

export async function invokeDeleteOwnAccount(accessToken) {
  return invokeEdgeFunctionAuthenticated("admin-delete-entity", { type: "self" }, accessToken);
}

export async function verifyGooglePlaySubscription(accessToken, payload) {
  return invokeEdgeFunctionAuthenticated("verify-google-play-subscription", payload, accessToken);
}

export async function verifyAppleSubscription(accessToken, payload) {
  return invokeEdgeFunctionAuthenticated("verify-apple-subscription", payload, accessToken);
}
