export function fisherPremiumStatus(profile, now = Date.now()) {
  const pilot = Date.parse(profile?.fisher_premium_pilot_expires_at || profile?.fisherPremiumPilotExpiresAt || "");
  const admin = Boolean(profile?.fisher_premium_admin_enabled || profile?.fisherPremiumAdminEnabled);
  const google = String(profile?.google_play_subscription_status || "").trim();
  const apple = String(profile?.apple_subscription_status || "").trim();
  const subscriptions = [];
  const playEnd = Date.parse(profile?.google_play_subscription_expires_at || "");
  const appleEnd = Date.parse(profile?.apple_subscription_expires_at || "");
  if (playEnd > now && ["SUBSCRIPTION_STATE_ACTIVE", "SUBSCRIPTION_STATE_IN_GRACE_PERIOD", "SUBSCRIPTION_STATE_CANCELED"].includes(google)) {
    subscriptions.push({ store: "Google Play", end: playEnd, cancelled: google === "SUBSCRIPTION_STATE_CANCELED", grace: google === "SUBSCRIPTION_STATE_IN_GRACE_PERIOD" });
  }
  if (appleEnd > now && ["ACTIVE", "IN_GRACE_PERIOD"].includes(apple)) {
    subscriptions.push({ store: "App Store", end: appleEnd, grace: apple === "IN_GRACE_PERIOD" });
  }
  // Older profiles predate the separate admin grant.
  const legacy = profile && !("fisher_premium_admin_enabled" in profile) && !google && !apple &&
    Boolean(profile.fisher_premium_enabled || profile.fisherPremiumEnabled);
  const pilotEnd = pilot > now ? pilot : null;
  const active = Boolean(profile && (profile.role !== "member" || admin || legacy || pilotEnd || subscriptions.length));
  return { active, pilotEnd, admin, subscriptions };
}

export function isFisherPremiumProfile(profile) {
  return fisherPremiumStatus(profile).active;
}
