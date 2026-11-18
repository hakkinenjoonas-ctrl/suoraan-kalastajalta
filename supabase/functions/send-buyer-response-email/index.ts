import { requireBuyerContext } from "../_shared/buyerAuth.ts";
import { corsHeaders, jsonResponse, safeString } from "../_shared/http.ts";
import { getMixedAcceptedPrices, parseMixedCounterOfferMessage } from "../_shared/mixedCounterOffer.js";

function escapeHtml(value: unknown) {
  return String(value || "").replaceAll("&", "&amp;").replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
}

function normalizeEmail(value: unknown) {
  return safeString(value).toLowerCase();
}

function actionLabelForStatus(status: unknown) {
  if (status === "countered") return "Ostaja teki vastatarjouksen";
  if (status === "reserved") return "Ostaja varasi erän";
  if (status === "rejected") return "Ostaja hylkäsi tarjouksen";
  return "Ostaja reagoi tarjoukseesi";
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return jsonResponse(405, { error: "Method not allowed" });

  const authContext = await requireBuyerContext(req);
  if (!authContext.ok) return authContext.response;

  try {
    const { offerId } = await req.json();
    const normalizedOfferId = safeString(offerId);
    if (!normalizedOfferId) return jsonResponse(400, { error: "offerId puuttuu" });

    const { data: offer, error: offerError } = await authContext.adminClient
      .from("buyer_offers").select("*").eq("id", normalizedOfferId).maybeSingle();
    if (offerError || !offer) return jsonResponse(404, { error: offerError?.message || "Tarjousta ei löydy" });

    const buyerEmails = new Set([
      authContext.buyer?.email, authContext.buyer?.billing_email, authContext.profile?.email,
      authContext.profile?.contact_email, authContext.profile?.billing_email,
    ].map(normalizeEmail).filter(Boolean));
    const ownsOffer = safeString(offer.buyer_id) === safeString(authContext.buyer?.id) ||
      buyerEmails.has(normalizeEmail(offer.buyer_email));
    if (!ownsOffer) return jsonResponse(403, { error: "Tarjous ei kuulu kirjautuneelle ostajalle" });

    const { data: sellerProfile, error: sellerError } = await authContext.adminClient
      .from("profiles").select("email, contact_email").eq("id", offer.seller_user_id).maybeSingle();
    if (sellerError || !sellerProfile) return jsonResponse(404, { error: sellerError?.message || "Myyjää ei löydy" });
    const sellerEmail = normalizeEmail(sellerProfile.contact_email || sellerProfile.email);
    if (!sellerEmail) return jsonResponse(400, { error: "Myyjän sähköposti puuttuu" });

    const apiKey = Deno.env.get("RESEND_API_KEY");
    if (!apiKey) return jsonResponse(500, { error: "RESEND_API_KEY puuttuu" });

    const status = safeString(offer.status);
    const actionLabel = actionLabelForStatus(status);
    const revealIdentity = status === "accepted";
    const buyerLabel = revealIdentity
      ? safeString(offer.buyer_company_name || offer.buyer_email || "Ostaja")
      : offer.buyer_type === "ravintola" ? "Anonyymi ravintola"
      : offer.buyer_type === "tukku" ? "Anonyymi tukku"
      : offer.buyer_type === "kauppa" ? "Anonyymi kauppa" : "Anonyymi ostaja";
    const appBaseUrl = safeString(Deno.env.get("PUBLIC_APP_URL")) || "https://suoraan-kalastajalta.vercel.app";
    const offerLink = `${appBaseUrl.replace(/\/$/, "")}?offer=${encodeURIComponent(normalizedOfferId)}`;

    const isMixed = safeString(offer.species_summary).split(/\r?\n/).filter((line: string) => line.trim()).length > 1;
    const mixedPrices = isMixed && offer.counter_price_per_kg != null
      ? getMixedAcceptedPrices(offer).map((row) => `${row.description} · ${row.price == null ? "Hinta ei saatavilla" : `${row.price.toLocaleString("fi-FI")} €/${row.unit} (ALV 0 %)`}`).join("\n")
      : "";
    const buyerMessage = isMixed ? parseMixedCounterOfferMessage(offer.buyer_message).message : offer.buyer_message;
    const rows: Array<[string, unknown]> = [
      ["Ostaja", buyerLabel], ["Erä", offer.species_summary || "-"],
      ["Määrä", `${offer.total_kilos ?? "-"} kg`], ["Tila", status || "-"],
      ...(isMixed ? (mixedPrices ? [["Lajikohtainen vastatarjous", mixedPrices] as [string, unknown]] : []) : [
        ["Pyyntihinta", `${offer.price_per_kg ?? "-"} €/kg`] as [string, unknown],
        ["Vastatarjous", `${offer.counter_price_per_kg ?? "-"} €/kg`] as [string, unknown],
      ]),
      ["Varattu määrä", `${offer.reserved_kilos ?? "-"} kg`], ["Viesti", buyerMessage || "-"],
    ];
    if (revealIdentity && offer.buyer_email) rows.push(["Sähköposti", offer.buyer_email]);
    if (revealIdentity && offer.buyer_phone) rows.push(["Puhelin", offer.buyer_phone]);
    const htmlRows = rows.map(([label, value]) => `<tr><td style="padding:8px;border:1px solid #e2e8f0"><b>${escapeHtml(label)}</b></td><td style="padding:8px;border:1px solid #e2e8f0;white-space:pre-wrap">${escapeHtml(value)}</td></tr>`).join("");
    const text = [actionLabel, "", ...rows.map(([label, value]) => `${label}: ${value}`), "", `Avaa tarjous: ${offerLink}`].join("\n");
    const html = `<div style="font-family:Arial,sans-serif;line-height:1.5;color:#0f172a"><h2>${escapeHtml(actionLabel)}</h2><table style="border-collapse:collapse;width:100%;max-width:640px;margin:16px 0">${htmlRows}</table><p><a href="${escapeHtml(offerLink)}" style="display:inline-block;background:#0f172a;color:#fff;text-decoration:none;padding:12px 18px;border-radius:10px;font-weight:600">Avaa tarjous appissa</a></p></div>`;

    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: Deno.env.get("OFFERS_FROM_EMAIL") || Deno.env.get("FROM_EMAIL") || "Suoraan Kalastajalta <tarjoukset@mail.suoraankalastajalta.fi>",
        to: [sellerEmail], subject: `${actionLabel} – ${safeString(offer.species_summary) || "kalaerä"}`, text, html,
      }),
    });
    const data = await response.json().catch(() => ({}));
    return response.ok ? jsonResponse(200, { ok: true, resend: data }) : jsonResponse(502, { error: data });
  } catch (error) {
    return jsonResponse(500, { error: error instanceof Error ? error.message : String(error) });
  }
});
