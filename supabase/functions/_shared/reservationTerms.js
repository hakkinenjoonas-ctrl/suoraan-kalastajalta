// Preserve the version reported by older clients. Never infer acceptance from the request time.
export function reservationTerms(body) {
  const version = String(body.consumerTermsVersion ?? "").trim();
  const acceptedAt = body.consumerTermsAcceptedAt;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(version) || typeof acceptedAt !== "string" ||
      !/^\d{4}-\d{2}-\d{2}T/.test(acceptedAt) || !Number.isFinite(Date.parse(acceptedAt))) {
    return null;
  }
  return { version, acceptedAt: new Date(acceptedAt).toISOString() };
}
