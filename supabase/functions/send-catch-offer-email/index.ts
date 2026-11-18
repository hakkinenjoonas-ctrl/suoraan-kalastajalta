import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.8";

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

function safeString(value: unknown) {
  return String(value || "").trim();
}

function formatSpeciesNameOnly(value: unknown) {
  return safeString(value)
    .replace(/\s*\([^()]+\)\s*/g, " ")
    .replace(/\s+,/g, ",")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function formatPrice(value: unknown, unit = "kg") {
  if (value === null || value === undefined || value === "") return "-";
  const number = Number(value);
  if (Number.isNaN(number)) return safeString(value);
  return `${number.toLocaleString("fi-FI")} €/${unit} (ALV 0 %)`;
}

function formatGrossPrice(value: unknown, unit = "kg") {
  if (value === null || value === undefined || value === "") return "-";
  const number = Number(value);
  if (Number.isNaN(number)) return safeString(value);
  const gross = number * 1.135;
  return `${gross.toLocaleString("fi-FI")} €/${unit} (ALV 13,5 %)`;
}

function parsePriceFromNotes(notesValue: unknown) {
  const match = safeString(notesValue).match(/Hinta:\s*([0-9]+(?:[.,][0-9]+)?)\s*€/i);
  if (!match) return "";
  const parsed = Number(match[1].replace(",", "."));
  return Number.isNaN(parsed) ? "" : parsed;
}

function formatKilos(value: unknown) {
  const number = Number(value);
  if (Number.isNaN(number)) return safeString(value) || "-";
  return `${number.toLocaleString("fi-FI")} kg`;
}

function formatMoney(value: unknown) {
  if (value === null || value === undefined || value === "") return "-";
  const number = Number(value);
  if (Number.isNaN(number)) return safeString(value) || "-";
  return `${number.toLocaleString("fi-FI")} € (ALV 0 %)`;
}

function formatLineItemQuantity(row: Record<string, unknown>) {
  const unit = safeString(row.price_unit || "kg");
  const kilosValue = Number(row.kilos);
  const countValue = Number(row.count);
  const kilos = Number.isFinite(kilosValue) && kilosValue > 0 ? `${kilosValue.toLocaleString("fi-FI")} kg` : "";
  const count = Number.isFinite(countValue) && countValue > 0 ? `${countValue.toLocaleString("fi-FI")} kpl` : "";

  if (unit === "kpl") {
    if (count && kilos) return `${count} (${kilos})`;
    return count || kilos || "-";
  }

  if (kilos && count) return `${kilos} (${count})`;
  return kilos || count || "-";
}

function getLineItems(entry: Record<string, unknown>) {
  const rawItems = Array.isArray(entry.line_items) ? entry.line_items : [];
  return rawItems
    .map((item) => {
      const row = (item || {}) as Record<string, unknown>;
      const rawSpecies = safeString(row.species);
      const species = formatSpeciesNameOnly(rawSpecies);
      const scientificNames = safeString(row.scientific_name) || extractScientificNames(rawSpecies);
      const quantity = formatLineItemQuantity(row);
      const price = formatPrice(row.price_per_kg, safeString(row.price_unit || "kg"));
      const batchId = safeString(row.batch_id);
      const catchDate = safeString(row.catch_date);
      return {
        species,
        scientificNames,
        quantity,
        price,
        batchId,
        catchDate,
      };
    })
    .filter((item) => item.species || item.batchId);
}

function formatAdditionalNotes(notesValue: unknown) {
  const lines = safeString(notesValue)
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length === 0) return "";

  const cleaned = [];
  let inSpeciesBlock = false;
  for (const line of lines) {
    if (line === "Erän lajit:") {
      inSpeciesBlock = true;
      continue;
    }
    if (line === "Toimitus:") {
      inSpeciesBlock = false;
      continue;
    }
    if (inSpeciesBlock) continue;
    if (line.startsWith("Hinta:")) continue;
    if (line.startsWith("Kaupallisen kalastajan tunnus:")) continue;
    if (line.startsWith("Erätunnus:")) continue;
    if (line.startsWith("Toimituskaupunki:")) continue;
    cleaned.push(line);
  }

  return cleaned.join("\n");
}

function getAdditionalNoteRows(notesValue: unknown) {
  const cleanedNotes = formatAdditionalNotes(notesValue);
  if (!cleanedNotes) return [];

  return cleanedNotes
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const colonIndex = line.indexOf(":");
      if (colonIndex === -1) {
        return { label: "Lisätiedot", value: line };
      }
      return {
        label: safeString(line.slice(0, colonIndex)),
        value: safeString(line.slice(colonIndex + 1)),
      };
    })
    .filter((item) => {
      if (!item.label || !item.value) return false;
      if (item.label === "Kilpailuta kuljetus" && item.value === "Ei") return false;
      return true;
    });
}

function getPublicPickupLocation(entry: Record<string, unknown>) {
  const municipality = safeString(entry.municipality);
  if (municipality) return municipality;

  const deliveryArea = safeString(entry.deliveryArea);
  if (deliveryArea) {
    const parts = deliveryArea.split(",").map((part) => part.trim()).filter(Boolean);
    if (parts.length > 1) return parts[parts.length - 1];
    return deliveryArea;
  }

  return safeString(entry.area) || "-";
}

function formatFishingAreaWithMunicipality(entry: Record<string, unknown>) {
  const area = safeString(entry.area);
  const municipality = safeString(entry.municipality);
  return [area, municipality].filter(Boolean).join(", ") || area || municipality || "-";
}

function describeResendError(data: unknown) {
  if (!data) return "Tuntematon sähköpostivirhe";
  if (typeof data === "string") return data;
  if (typeof data === "object") {
    const candidate = data as Record<string, unknown>;
    if (typeof candidate.message === "string" && candidate.message.trim()) return candidate.message;
    if (typeof candidate.error === "string" && candidate.error.trim()) return candidate.error;
    if (typeof candidate.name === "string" && candidate.name.trim()) return candidate.name;
  }
  try {
    return JSON.stringify(data);
  } catch {
    return String(data);
  }
}

function chunkArray<T>(items: T[], size: number) {
  const chunks: T[][] = [];
  for (let index = 0; index < items.length; index += size) {
    chunks.push(items.slice(index, index + size));
  }
  return chunks;
}

function buildFieldRow(label: string, value: string) {
  return `
    <tr>
      <td style="padding:14px 16px;border:1px solid #cbd5e1;font-weight:700;width:180px;background:#eff6ff;color:#0f172a;">${escapeHtml(label)}</td>
      <td style="padding:14px 16px;border:1px solid #cbd5e1;color:#f8fafc;">${escapeHtml(value || "-")}</td>
    </tr>
  `;
}

function extractScientificNames(...values: unknown[]) {
  const names = values
    .flatMap((value) =>
      safeString(value)
        .split("\n")
        .flatMap((line) => Array.from(line.matchAll(/\(([^()]+)\)/g)).map((match) => safeString(match[1])))
    )
    .filter((name) => /^[A-ZÅÄÖ][a-zåäö-]+\s+[a-zåäö-]+(?:\s+[a-zåäö-]+)?$/u.test(name));

  return Array.from(new Set(names)).join(", ");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse(405, { error: "Method not allowed" });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const resendApiKey = Deno.env.get("RESEND_API_KEY");
    const fromEmail =
      Deno.env.get("OFFERS_FROM_EMAIL") ||
      Deno.env.get("FROM_EMAIL") ||
      Deno.env.get("RESEND_FROM_EMAIL") ||
      "Suoraan Kalastajalta <tarjoukset@mail.suoraankalastajalta.fi>";
    if (!supabaseUrl || !anonKey || !serviceRoleKey) {
      return jsonResponse(500, { error: "Missing Supabase service credentials" });
    }
    if (!resendApiKey) {
      return jsonResponse(500, { error: "Missing RESEND_API_KEY" });
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    const { entry, recipients } = await req.json();
    if (!entry || !Array.isArray(recipients) || recipients.length === 0) {
      return jsonResponse(400, { error: "Missing entry or recipients" });
    }

    const offerIds = Array.from(new Set(recipients.map((recipient: Record<string, unknown>) => safeString(recipient?.offer_id)).filter(Boolean)));
    if (offerIds.length !== recipients.length) {
      return jsonResponse(400, { error: "Every recipient must have a unique offer_id" });
    }
    const { data: storedOffers, error: storedOffersError } = await supabase
      .from("buyer_offers")
      .select("id, seller_user_id, buyer_email")
      .in("id", offerIds);
    if (storedOffersError || (storedOffers || []).length !== offerIds.length) {
      return jsonResponse(403, { error: "Offer recipients could not be verified" });
    }
    const storedOfferById = new Map((storedOffers || []).map((offer) => [safeString(offer.id), offer]));
    const recipientsMatchOffers = recipients.every((recipient: Record<string, unknown>) => {
      const storedOffer = storedOfferById.get(safeString(recipient.offer_id));
      return storedOffer && safeString(storedOffer.buyer_email).toLowerCase() === safeString(recipient.email).toLowerCase();
    });
    if (!recipientsMatchOffers) {
      return jsonResponse(403, { error: "Recipient email is not linked to the offer" });
    }

    const authHeader = req.headers.get("Authorization") || "";
    const isInternalCall = authHeader === `Bearer ${serviceRoleKey}`;
    if (!isInternalCall) {
      const authClient = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: authHeader } } });
      const { data: authData, error: authError } = await authClient.auth.getUser();
      const callerUserId = safeString(authData?.user?.id);
      if (authError || !callerUserId) return jsonResponse(401, { error: "Invalid authorization" });
      if ((storedOffers || []).some((offer) => safeString(offer.seller_user_id) !== callerUserId)) {
        return jsonResponse(403, { error: "Offer does not belong to the signed-in seller" });
      }
    }

    const rawSpeciesLabel = safeString(entry.species || "Kalaerä");
    const species = formatSpeciesNameOnly(rawSpeciesLabel) || "Kalaerä";
    const kilos = formatKilos(entry.kilos);
    const rawLineItems = Array.isArray(entry.line_items) ? entry.line_items : [];
    const lineItems = getLineItems(entry as Record<string, unknown>);
    const mixedOffer = lineItems.length > 1;
    const dateLabel = safeString(entry.dateLabel || "Pyyntipäivämäärä");
    const date = safeString(entry.date);
    const fishingArea = formatFishingAreaWithMunicipality(entry as Record<string, unknown>);
    const gear = safeString(entry.gear);
    const primaryUnit = safeString(((rawLineItems[0] || {}) as Record<string, unknown>).price_unit || "kg");
    const priceSource = entry.price_per_kg === null || entry.price_per_kg === undefined || entry.price_per_kg === "" ? parsePriceFromNotes(entry.notes) : entry.price_per_kg;
    const price = formatPrice(priceSource, primaryUnit);
    const grossPrice = formatGrossPrice(priceSource, primaryUnit);
    const priceWithVat = price !== "-" && grossPrice !== "-"
      ? `${price} / ${grossPrice}`
      : price;
    const sellerName = "Anonyymi kalastaja";
    const batchId = safeString(entry.batch_id);
    const extraNotes = formatAdditionalNotes(entry.notes);
    const additionalNoteRows = getAdditionalNoteRows(entry.notes);
    const scientificNames = lineItems.length > 0
      ? Array.from(new Set(lineItems.map((item) => item.scientificNames).filter(Boolean))).join(", ")
      : extractScientificNames(entry.species, entry.notes);
    const deliveryMethod = safeString(entry.deliveryMethod || "Nouto");
    const lineItemRows = lineItems
      .map((item) => `
        <tr>
          <td style="padding:14px 16px;border:1px solid #cbd5e1;font-weight:700;background:#eff6ff;color:#0f172a;">${escapeHtml(item.species || "-")}</td>
          <td style="padding:14px 16px;border:1px solid #cbd5e1;color:#f8fafc;">${escapeHtml(item.scientificNames || "-")}</td>
          <td style="padding:14px 16px;border:1px solid #cbd5e1;color:#f8fafc;">${escapeHtml(item.quantity || "-")}</td>
          <td style="padding:14px 16px;border:1px solid #cbd5e1;color:#f8fafc;">${escapeHtml(item.price || "-")}</td>
          <td style="padding:14px 16px;border:1px solid #cbd5e1;color:#f8fafc;">${escapeHtml(item.catchDate || "-")}</td>
        </tr>
      `)
      .join("");

    const subjectSpecies = mixedOffer
      ? lineItems.map((item) => formatSpeciesNameOnly(item.species)).filter(Boolean).join(", ")
      : species;
    const mixedLabel = mixedOffer
      ? `Monilajinen erä (${subjectSpecies || "useita kalalajeja"})`
      : species;

    const tableRows = [
      buildFieldRow("Laji / erä", mixedLabel),
      scientificNames ? buildFieldRow("Tieteellinen nimi", scientificNames) : "",
      !mixedOffer ? buildFieldRow("Määrä", kilos) : "",
      buildFieldRow(dateLabel, date),
      buildFieldRow("Kalastamisalue", fishingArea),
      buildFieldRow("Pyydys", gear || "-"),
      !mixedOffer ? buildFieldRow("Hinta", priceWithVat) : "",
      buildFieldRow("Tarjoaja", sellerName),
      ...additionalNoteRows.map((item) => buildFieldRow(item.label, item.value)),
    ]
      .filter(Boolean)
      .join("");

    const results = [];

    console.log("send-catch-offer-email:start", {
      recipientCount: recipients.length,
      recipientEmails: recipients.map((recipient: Record<string, unknown>) => safeString(recipient?.email).toLowerCase()).filter(Boolean),
      fromEmail,
      species,
      kilos,
      price,
      grossPrice,
      batchId,
    });

    const sendRecipientEmail = async (recipient: Record<string, unknown>) => {
      const recipientEmail = safeString(recipient?.email).toLowerCase();
      if (!recipientEmail) {
        return { ok: false, email: "", error: "Missing recipient email" };
      }

      const offerLink = safeString(recipient?.offer_link);
      const destinationCity = safeString(recipient?.delivery_destination_city);
      const routePrice = formatMoney(recipient?.route_price_eur);
      const totalPrice = formatMoney(recipient?.total_price_eur);
      const deliveredPricePerKg = recipient?.delivered_price_per_kg === null || recipient?.delivered_price_per_kg === undefined || recipient?.delivered_price_per_kg === ""
        ? "-"
        : formatPrice(recipient?.delivered_price_per_kg, "kg");
      const carrierName = safeString(recipient?.carrier_name);
      const subject = mixedOffer
        ? `Uusi kalaerä tarjolla – ${subjectSpecies} yhteensä ${kilos}`
        : `Uusi kalaerä tarjolla – ${species} ${kilos}`;

      const textLines = [
        "Uusi kalaerä tarjolla.",
        "",
        `Laji / erä: ${mixedLabel}`,
        scientificNames ? `Tieteellinen nimi: ${scientificNames}` : null,
        !mixedOffer ? `Määrä: ${kilos}` : null,
        `${dateLabel}: ${date || "-"}`,
        `Kalastamisalue: ${fishingArea}`,
        `Pyydys: ${gear || "-"}`,
        !mixedOffer ? `Hinta: ${priceWithVat}` : null,
        routePrice !== "-" ? `Toimitushinta: ${routePrice}` : null,
        totalPrice !== "-" ? `Kokonaishinta: ${totalPrice}` : null,
        deliveredPricePerKg !== "-" ? `Toimitettuna: ${deliveredPricePerKg}` : null,
        carrierName ? `Kuljetusliike: ${carrierName}` : null,
        mixedOffer ? "Erän lajit:" : null,
        ...lineItems.map((item) => `- ${item.species}: ${item.scientificNames || "-"} · ${item.quantity} · ${item.price}${item.catchDate ? ` · Pyyntipäivämäärä ${item.catchDate}` : ""}`),
        `Tarjoaja: ${sellerName}`,
        ...additionalNoteRows.map((item) => `${item.label}: ${item.value}`),
        offerLink ? `Avaa tarjous apissa: ${offerLink}` : null,
      ].filter(Boolean);

      const html = `
        <div style="font-family: Arial, sans-serif; background:#111827; color:#f8fafc; padding:24px;">
          <h1 style="font-size:20px; margin:0 0 20px;">Uusi kalaerä tarjolla</h1>
          <p style="font-size:16px; line-height:1.6; margin:0 0 20px;">
            Sinulle on lähetetty uusi kalaerätarjous palvelussa <strong>Suoraan Kalastajalta</strong>.
          </p>
          <table style="width:100%; border-collapse:collapse; background:#111827; color:#f8fafc; margin-bottom:20px;">
            ${tableRows}
          </table>
          ${(routePrice !== "-" || totalPrice !== "-" || deliveredPricePerKg !== "-" || carrierName) ? `
            <table style="width:100%; border-collapse:collapse; background:#111827; color:#f8fafc; margin-bottom:20px;">
              ${routePrice !== "-" ? buildFieldRow("Toimitushinta", routePrice) : ""}
              ${totalPrice !== "-" ? buildFieldRow("Kokonaishinta", totalPrice) : ""}
              ${deliveredPricePerKg !== "-" ? buildFieldRow("Toimitettuna", deliveredPricePerKg) : ""}
              ${carrierName ? buildFieldRow("Kuljetusliike", carrierName) : ""}
            </table>
          ` : ""}
          ${mixedOffer ? `
            <table style="width:100%; border-collapse:collapse; background:#111827; color:#f8fafc; margin-bottom:20px;">
              <thead>
                <tr>
                  <th style="padding:14px 16px;border:1px solid #cbd5e1;background:#1e3a8a;text-align:left;">Kalalaji</th>
                  <th style="padding:14px 16px;border:1px solid #cbd5e1;background:#1e3a8a;text-align:left;">Tieteellinen nimi</th>
                  <th style="padding:14px 16px;border:1px solid #cbd5e1;background:#1e3a8a;text-align:left;">Määrä</th>
          <th style="padding:14px 16px;border:1px solid #cbd5e1;background:#1e3a8a;text-align:left;">Hinta ALV 0 %</th>
                  <th style="padding:14px 16px;border:1px solid #cbd5e1;background:#1e3a8a;text-align:left;">Pyyntipäivämäärä</th>
                </tr>
              </thead>
              <tbody>
                ${lineItemRows}
              </tbody>
            </table>
          ` : ""}
          ${offerLink ? `<p style="margin:0;"><a href="${escapeHtml(offerLink)}" style="display:inline-block;padding:12px 18px;background:#2563eb;color:#ffffff;text-decoration:none;border-radius:10px;font-weight:700;">Avaa tarjous apissa</a></p>` : ""}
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
          to: [recipientEmail],
          subject,
          text: textLines.join("\n"),
          html,
        }),
      });

      const resendBody = await resendResponse.text();
      let resendData: unknown = resendBody;
      try {
        resendData = resendBody ? JSON.parse(resendBody) : {};
      } catch {
        resendData = resendBody;
      }
      if (!resendResponse.ok) {
        console.error("send-catch-offer-email:resend-error", {
          recipientEmail,
          status: resendResponse.status,
          resendData,
        });
        return {
          ok: false,
          email: recipientEmail,
          error: `Resend ${resendResponse.status}: ${describeResendError(resendData)}`,
        };
      }

      console.log("send-catch-offer-email:resend-ok", {
        recipientEmail,
        resendData,
      });
      return { ok: true, email: recipientEmail, resend: resendData };
    };

    for (const recipientChunk of chunkArray(recipients, 10)) {
      const chunkResults = await Promise.all(recipientChunk.map((recipient) => sendRecipientEmail(recipient)));
      results.push(...chunkResults);
    }

    console.log("send-catch-offer-email:finished", {
      ok: results.every((result) => result.ok),
      results,
    });

    return jsonResponse(200, { ok: results.every((result) => result.ok), results });
  } catch (error) {
    return jsonResponse(500, { error: String(error instanceof Error ? error.message : error) });
  }
});
