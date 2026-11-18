import { requireAuthenticatedProfileContext } from "../_shared/buyerAuth.ts";
import { formatMixedAcceptedEmailSummary } from "../_shared/mixedCounterOffer.js";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function jsonResponse(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });
}

function offerIdFromLink(value: unknown) {
  try {
    const url = new URL(String(value || "").trim());
    return String(url.searchParams.get("offer") || "").trim();
  } catch {
    return "";
  }
}

function buildDeliveryAddress(offer: Record<string, unknown>) {
  return [
    String(offer.buyer_delivery_address || "").trim(),
    String(offer.buyer_delivery_postcode || "").trim(),
    String(offer.buyer_delivery_city || "").trim(),
  ]
    .filter(Boolean)
    .join(", ");
}

function buildBillingAddress(offer: Record<string, unknown>) {
  return [
    String(offer.buyer_billing_address || "").trim(),
    String(offer.buyer_billing_postcode || "").trim(),
    String(offer.buyer_billing_city || "").trim(),
  ]
    .filter(Boolean)
    .join(", ");
}

function fulfillmentStatusLabel(status: unknown) {
  if (status === "delivery_agreed") return "Toimitus sovittu";
  if (status === "delivered") return "Toimitettu";
  return "Yhteydenotto kesken";
}

function extractScientificNames(...values: unknown[]) {
  const names = values
    .flatMap((value) =>
      String(value || "")
        .split("\n")
        .flatMap((line) => Array.from(line.matchAll(/\(([^()]+)\)/g)).map((match) => String(match[1] || "").trim()))
    )
    .filter(Boolean);

  return Array.from(new Set(names)).join(", ");
}

function isCrayfishOffer(...values: unknown[]) {
  const haystack = values.map((value) => String(value || "").toLowerCase()).join(" ");
  return haystack.includes("täplärapu") ||
    haystack.includes("jokirapu") ||
    haystack.includes("pacifastacus leniusculus") ||
    haystack.includes("astacus astacus");
}

function extractCatchDates(value: unknown) {
  const matches = Array.from(String(value || "").matchAll(/Pyyntipäivämäärä\s+([0-9]{4}-[0-9]{2}-[0-9]{2})/g))
    .map((match) => String(match[1] || "").trim())
    .filter(Boolean);
  return Array.from(new Set(matches)).join(", ");
}

function formatAcceptedPrice(value: number) {
  return value.toLocaleString("fi-FI");
}

function calculateAcceptedGrossPrice(value: number) {
  return value * 1.135;
}

function buildAcceptedSpeciesSummary(summary: unknown, acceptedPrice: unknown, unit: string) {
  const parsedAcceptedPrice = Number(acceptedPrice);
  if (!Number.isFinite(parsedAcceptedPrice) || parsedAcceptedPrice <= 0) {
    return String(summary || "Kalaera");
  }

  const acceptedNetText = `${formatAcceptedPrice(parsedAcceptedPrice)} € / ${unit}`;
  const acceptedGrossText = `${formatAcceptedPrice(calculateAcceptedGrossPrice(parsedAcceptedPrice))} € / ${unit}`;

  return String(summary || "Kalaera")
    .split("\n")
    .map((line) => {
      const rawLine = String(line || "").trim();
      if (!rawLine) return rawLine;

      const hasNetPrice = /Hinta\s+ALV\s+0\s*%/i.test(rawLine);
      const hasGrossPrice = /Hinta\s+sis\.\s*ALV/i.test(rawLine);
      if (!hasNetPrice && !hasGrossPrice) return rawLine;

      let updatedLine = rawLine
        .replace(/Hinta\s+ALV\s+0\s*%\s+[^·]+/gi, `Hinta ALV 0 % ${acceptedNetText}`)
        .replace(/Hinta\s+sis\.\s*ALV\s+[0-9]+(?:[.,][0-9]+)?\s*%\s+[^·]+/gi, `Hinta sis. ALV 13,5 % ${acceptedGrossText}`);

      if (!/Hinta\s+ALV\s+0\s*%/i.test(updatedLine)) {
        updatedLine = `${updatedLine} · Hinta ALV 0 % ${acceptedNetText}`;
      }
      if (!/Hinta\s+sis\.\s*ALV/i.test(updatedLine)) {
        updatedLine = `${updatedLine} · Hinta sis. ALV 13,5 % ${acceptedGrossText}`;
      }

      return updatedLine;
    })
    .join("\n");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse(405, { error: "Method not allowed" });
  }

  const authContext = await requireAuthenticatedProfileContext(req);
  if (!authContext.ok) return authContext.response;

  try {
    const resendApiKey = Deno.env.get("RESEND_API_KEY");
    const fromEmail =
      Deno.env.get("OFFERS_FROM_EMAIL") ||
      Deno.env.get("FROM_EMAIL") ||
      Deno.env.get("RESEND_FROM_EMAIL") ||
      "Suoraan Kalastajalta <tarjoukset@mail.suoraankalastajalta.fi>";
    if (!resendApiKey) {
      return jsonResponse(500, { error: "Missing RESEND_API_KEY" });
    }

    const {
      buyerEmail: requestedBuyerEmail,
      offerId: requestedOfferId,
      offer,
      offerLink: requestedOfferLink,
    } = await req.json();
    // iOS build 1.0.19 and earlier did not send offerId separately, but did
    // include it in offerLink. Keep those installed TestFlight builds working
    // while still authorizing against the stored offer below.
    const offerId = String(requestedOfferId || offerIdFromLink(requestedOfferLink)).trim();
    if (!offerId || !offer) {
      return jsonResponse(400, { error: "Missing offerId or offer" });
    }

    const { data: ownedOffer, error: ownedOfferError } = await authContext.adminClient
      .from("buyer_offers")
      .select("id, seller_user_id, buyer_email, buyer_billing_email, status, species_summary, buyer_message, counter_price_per_kg")
      .eq("id", String(offerId))
      .maybeSingle();
    const callerIsActiveOwner = authContext.profile?.role === "owner" && authContext.profile?.is_active !== false;
    const callerIsOfferSeller = String(ownedOffer?.seller_user_id || "") === authContext.callerUserId;
    if (ownedOfferError || !ownedOffer || (!callerIsOfferSeller && !callerIsActiveOwner)) {
      return jsonResponse(403, { error: "Offer does not belong to the signed-in seller" });
    }
    if (ownedOffer.status !== "accepted") {
      return jsonResponse(409, { error: "Offer has not been accepted" });
    }
    const allowedBuyerEmails = [ownedOffer.buyer_email, ownedOffer.buyer_billing_email]
      .map((value) => String(value || "").trim().toLowerCase()).filter(Boolean);
    const normalizedRequestedEmail = String(requestedBuyerEmail || "").trim().toLowerCase();
    if (normalizedRequestedEmail && !allowedBuyerEmails.includes(normalizedRequestedEmail)) {
      return jsonResponse(403, { error: "Buyer email is not linked to this offer" });
    }
    const buyerEmail = normalizedRequestedEmail || allowedBuyerEmails[0];
    if (!buyerEmail) return jsonResponse(400, { error: "Buyer email is missing" });
    let offerLink = "";
    try {
      const parsedOfferLink = new URL(String(requestedOfferLink || "").trim());
      if (parsedOfferLink.protocol === "https:" || parsedOfferLink.protocol === "http:") {
        offerLink = parsedOfferLink.toString();
      }
    } catch {
      // Linkki on viestissä valinnainen; virheellinen osoite jätetään pois.
    }

    const sellerName = String(offer.sellerName || "Myyja");
    const sellerEmail = String(offer.sellerEmail || "").trim();
    const sellerPhone = String(offer.sellerPhone || "").trim();
    const sellerCommercialFishingId = String(offer.sellerCommercialFishingId || "").trim();
    const acceptedCounterPrice = ownedOffer.counter_price_per_kg;
    const storedSummary = String(ownedOffer.species_summary || "");
    const isMixed = storedSummary.split(/\r?\n/).filter((line: string) => line.trim()).length > 1;
    const speciesSummary = isMixed
      ? formatMixedAcceptedEmailSummary(ownedOffer)
      : buildAcceptedSpeciesSummary(storedSummary, acceptedCounterPrice, isCrayfishOffer(storedSummary) ? "kpl" : "kg");
    const priceUnit = isCrayfishOffer(speciesSummary) ? "EUR/kpl" : "EUR/kg";
    const scientificNames = extractScientificNames(speciesSummary);
    const catchDates = extractCatchDates(speciesSummary);
    const area = String(offer.area || "-");
    const spot = String(offer.spot || "");
    const deliveryMethod = String(offer.delivery_method || "").trim();
    const deliveryCost = offer.delivery_cost == null || offer.delivery_cost === "" ? "-" : `${offer.delivery_cost} €`;
    const earliestDeliveryDate = String(offer.earliest_delivery_date || "").trim();
    const kilos = String(offer.accepted_kilos || offer.reserved_kilos || offer.total_kilos || "-");
    const pricePerKg = acceptedCounterPrice == null || acceptedCounterPrice === ""
      ? "-"
      : `${acceptedCounterPrice} ${priceUnit}`;
    const tradeValue = String(offer.trade_value || "-");
    const deliveryAddress = buildDeliveryAddress(offer);
    const billingAddress = buildBillingAddress(offer);
    const billingEmail = String(offer.buyer_billing_email || "").trim();
    const fulfillmentStatus = fulfillmentStatusLabel(offer.fulfillment_status);

    const textLines = [
      "Kauppa hyväksytty.",
      "",
      `${sellerName} on hyväksynyt tarjouksesi tai varauksesi.`,
      "",
      `Erä: ${speciesSummary}`,
      scientificNames ? `Tieteellinen nimi: ${scientificNames}` : null,
      catchDates ? `Pyyntipäivämäärä: ${catchDates}` : null,
      `Määrä: ${kilos} kg`,
      `Alue: ${area}${spot ? ` / ${spot}` : ""}`,
      sellerEmail ? `Kalastajan sähköposti: ${sellerEmail}` : null,
      sellerPhone ? `Kalastajan puhelin: ${sellerPhone}` : null,
      sellerCommercialFishingId ? `Kaupallisen kalastajan tunnus: ${sellerCommercialFishingId}` : null,
      `Toimituksen tila: ${fulfillmentStatus}`,
      deliveryMethod ? `Toimitustapa: ${deliveryMethod}` : null,
      `Toimituskulu: ${deliveryCost}`,
      `Aikaisin toimitus: ${earliestDeliveryDate || "-"}`,
      !isMixed ? `Hinta: ${pricePerKg}` : null,
      `Kaupan arvo: ${tradeValue}`,
      deliveryAddress ? `Toimitusosoite: ${deliveryAddress}` : null,
      billingAddress ? `Laskutusosoite: ${billingAddress}` : null,
      billingEmail ? `Laskutussähköposti: ${billingEmail}` : null,
      offerLink ? `Katso tarkemmat tiedot: ${offerLink}` : null,
    ].filter(Boolean);

    const html = `
      <div style="font-family: Arial, sans-serif; color: #0f172a; line-height: 1.5;">
        <h2 style="color: #166534;">Kauppa hyväksytty</h2>
        <p><strong>${sellerName}</strong> on hyväksynyt tarjouksesi tai varauksesi.</p>
        <p><strong>Erä:</strong><br />${speciesSummary.replaceAll("\n", "<br />")}</p>
        ${scientificNames ? `<p><strong>Tieteellinen nimi:</strong><br />${scientificNames}</p>` : ""}
        ${catchDates ? `<p><strong>Pyyntipäivämäärä:</strong><br />${catchDates}</p>` : ""}
        <p>
          <strong>Määrä:</strong> ${kilos} kg<br />
          <strong>Alue:</strong> ${area}${spot ? ` / ${spot}` : ""}<br />
          ${sellerEmail ? `<strong>Kalastajan sähköposti:</strong> ${sellerEmail}<br />` : ""}
          ${sellerPhone ? `<strong>Kalastajan puhelin:</strong> ${sellerPhone}<br />` : ""}
          ${sellerCommercialFishingId ? `<strong>Kaupallisen kalastajan tunnus:</strong> ${sellerCommercialFishingId}<br />` : ""}
          <strong>Toimituksen tila:</strong> ${fulfillmentStatus}<br />
          ${deliveryMethod ? `<strong>Toimitustapa:</strong> ${deliveryMethod}<br />` : ""}
          <strong>Toimituskulu:</strong> ${deliveryCost}<br />
          <strong>Aikaisin toimitus:</strong> ${earliestDeliveryDate || "-"}<br />
          ${!isMixed ? `<strong>Hinta:</strong> ${pricePerKg}<br />` : ""}
          <strong>Kaupan arvo:</strong> ${tradeValue}
        </p>
        ${deliveryAddress ? `<p><strong>Toimitusosoite:</strong> ${deliveryAddress}</p>` : ""}
        ${billingAddress ? `<p><strong>Laskutusosoite:</strong> ${billingAddress}</p>` : ""}
        ${billingEmail ? `<p><strong>Laskutussähköposti:</strong> ${billingEmail}</p>` : ""}
        ${offerLink ? `<p><a href="${offerLink}" style="display:inline-block;padding:10px 14px;background:#166534;color:#fff;text-decoration:none;border-radius:8px;">Avaa kaupan tiedot</a></p>` : ""}
      </div>
    `;

    const resendResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [buyerEmail],
        subject: "Kauppa hyväksytty",
        text: textLines.join("\n"),
        html,
      }),
    });

    const resendBody = await resendResponse.text();
    let resendData: unknown = {};
    try {
      resendData = resendBody ? JSON.parse(resendBody) : {};
    } catch {
      resendData = resendBody;
    }
    if (!resendResponse.ok) {
      // Keep the detailed provider answer in Edge Function logs. The client
      // receives a concise message that is useful without exposing internals.
      console.error("send-buyer-accepted-email:resend-error", {
        offerId,
        status: resendResponse.status,
        resendData,
      });
      return jsonResponse(502, {
        error: `Sähköpostipalvelu hylkäsi viestin (HTTP ${resendResponse.status}).`,
      });
    }

    return jsonResponse(200, { ok: true, resend: resendData });
  } catch (error) {
    return jsonResponse(500, { error: String(error instanceof Error ? error.message : error) });
  }
});
