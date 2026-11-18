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

function escapeHtml(value: unknown) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

async function requireInvoiceSeller(req: Request) {
  const supabaseUrl = String(Deno.env.get("SUPABASE_URL") || "").trim();
  const anonKey = String(Deno.env.get("SUPABASE_ANON_KEY") || "").trim();
  const serviceRoleKey = String(Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "").trim();
  const authHeader = req.headers.get("Authorization") || "";
  if (!supabaseUrl || !anonKey || !serviceRoleKey) return { ok: false as const, response: jsonResponse(500, { error: "Supabase environment variables missing" }) };
  if (!authHeader) return { ok: false as const, response: jsonResponse(401, { error: "Missing authorization" }) };
  const authClient = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: authHeader } } });
  const { data: authData, error: authError } = await authClient.auth.getUser();
  const callerUserId = String(authData?.user?.id || "").trim();
  if (authError || !callerUserId) return { ok: false as const, response: jsonResponse(401, { error: "Invalid authorization" }) };
  const adminClient = createClient(supabaseUrl, serviceRoleKey);
  const { data: profile, error: profileError } = await adminClient.from("profiles")
    .select("id, role, email, contact_email, billing_email, accountant_email, is_active")
    .eq("id", callerUserId).maybeSingle();
  if (profileError || !profile) return { ok: false as const, response: jsonResponse(404, { error: profileError?.message || "Profile not found" }) };
  return { ok: true as const, adminClient, callerUserId, profile };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse(405, { error: "Method not allowed" });
  }

  const authContext = await requireInvoiceSeller(req);
  if (!authContext.ok) return authContext.response;
  if (authContext.profile?.is_active === false || !["member", "owner", "processor"].includes(String(authContext.profile?.role || ""))) {
    return jsonResponse(403, { error: "Invoice email is not available for this account" });
  }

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
      invoiceEmail,
      recipientName,
      invoiceNumber,
      referenceNumber,
      sellerName,
      buyerName,
      totalAmount,
      dueDate,
      documentKind,
      fileName,
      pdfBase64,
      emailMode,
      offerIds,
    } = await req.json();

    const normalizedOfferIds = Array.from(new Set(
      (Array.isArray(offerIds) ? offerIds : []).map((value) => String(value || "").trim()).filter(Boolean),
    ));
    if (!invoiceEmail || !fileName || !pdfBase64 || normalizedOfferIds.length === 0) {
      return jsonResponse(400, { error: "Missing invoiceEmail, fileName, pdfBase64 or offerIds" });
    }

    const normalizedInvoiceEmail = String(invoiceEmail).trim().toLowerCase();
    const normalizedFileName = String(fileName).trim();
    const normalizedPdfBase64 = String(pdfBase64).trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedInvoiceEmail)) {
      return jsonResponse(400, { error: "Invalid invoice email" });
    }
    if (!/^[^/\\\r\n]{1,160}\.pdf$/i.test(normalizedFileName)) {
      return jsonResponse(400, { error: "Invalid invoice filename" });
    }
    if (normalizedPdfBase64.length > 12_000_000 || !/^[A-Za-z0-9+/]+={0,2}$/.test(normalizedPdfBase64)) {
      return jsonResponse(413, { error: "Invoice attachment is too large or invalid" });
    }

    const { data: ownedOffers, error: ownedOffersError } = await authContext.adminClient
      .from("buyer_offers")
      .select("id, seller_user_id, buyer_email, buyer_billing_email")
      .in("id", normalizedOfferIds);
    const callerIsActiveOwner = authContext.profile?.role === "owner" && authContext.profile?.is_active !== false;
    const callerOwnsEveryOffer = (ownedOffers || []).every((offer) => String(offer.seller_user_id || "") === authContext.callerUserId);
    if (ownedOffersError || (ownedOffers || []).length !== normalizedOfferIds.length || (!callerOwnsEveryOffer && !callerIsActiveOwner)) {
      return jsonResponse(403, { error: "Invoice offers do not belong to the signed-in seller" });
    }

    const allowedBuyerEmails = new Set((ownedOffers || []).flatMap((offer) => [offer.buyer_billing_email, offer.buyer_email])
      .map((value) => String(value || "").trim().toLowerCase()).filter(Boolean));
    const allowedCopyEmails = new Set([
      authContext.profile?.email,
      authContext.profile?.contact_email,
      authContext.profile?.billing_email,
      authContext.profile?.accountant_email,
    ].map((value) => String(value || "").trim().toLowerCase()).filter(Boolean));
    const isCopy = emailMode === "copy";
    if (!(isCopy ? allowedCopyEmails : allowedBuyerEmails).has(normalizedInvoiceEmail)) {
      return jsonResponse(403, { error: "Invoice recipient is not linked to this invoice" });
    }

    const safeInvoiceNumber = escapeHtml(invoiceNumber || "Lasku");
    const safeReferenceNumber = escapeHtml(referenceNumber || "");
    const safeSellerName = escapeHtml(sellerName || "Suoraan Kalastajalta");
    const safeRecipientName = escapeHtml(recipientName || buyerName || "Vastaanottaja");
    const copyTargetText = buyerName ? `yritykselle ${buyerName}` : "asiakkaalle";
    const safeCopyTargetText = buyerName ? `yritykselle <strong>${escapeHtml(buyerName)}</strong>` : "asiakkaalle";
    const safeTotalAmount = escapeHtml(totalAmount || "");
    const safeDueDate = escapeHtml(dueDate || "");
    const isReminder = documentKind === "reminder";
    const documentLabel = isReminder ? "Maksumuistutus" : "Lasku";
    const subjectDocumentLabel = isReminder ? "MAKSUMUISTUTUS" : documentLabel;
    const introText = isCopy
      ? `Tässä on kopio lähettämästäsi ${isReminder ? "maksumuistutuksesta" : "laskusta"} ${copyTargetText}. ${documentLabel} on PDF-liitteenä.`
      : isReminder
        ? `${sellerName || "Suoraan Kalastajalta"} lähetti sinulle maksumuistutuksen PDF-liitteenä.`
        : `${sellerName || "Suoraan Kalastajalta"} lähetti sinulle laskun PDF-liitteenä.`;
    const copyIntroHtml = `Tässä on kopio lähettämästäsi ${isReminder ? "maksumuistutuksesta" : "laskusta"} ${safeCopyTargetText}. ${escapeHtml(documentLabel)} on PDF-liitteenä.`;

    const text = [
      `Hei ${recipientName || buyerName || "Vastaanottaja"},`,
      "",
      introText,
      invoiceNumber ? `Laskunumero: ${invoiceNumber}` : "",
      referenceNumber ? `Viitenumero: ${referenceNumber}` : "",
      totalAmount ? `Maksettava yhteensä: ${totalAmount}` : "",
      dueDate ? `Eräpäivä: ${dueDate}` : "",
      isReminder ? "Huomio: tämä viesti on maksumuistutus." : "",
      "",
      "Ystävällisin terveisin",
      "Suoraan Kalastajalta",
    ].filter((line) => line !== "").join("\n");

    const html = `
      <div style="font-family: Arial, sans-serif; color: #0f172a; line-height: 1.6;">
        <h2 style="color: #1d4ed8; margin-bottom: 12px;">${escapeHtml(documentLabel)}${isCopy ? " - kopio" : ""} PDF-liitteenä</h2>
        <p>Hei <strong>${safeRecipientName}</strong>,</p>
        <p>${isCopy ? copyIntroHtml : `<strong>${safeSellerName}</strong> lähetti sinulle ${isReminder ? "maksumuistutuksen" : "laskun"} PDF-liitteenä.`}</p>
        ${isReminder ? `<p><strong>Huomio:</strong> tämä viesti on maksumuistutus.</p>` : ""}
        <table style="border-collapse: collapse; width: 100%; max-width: 520px;">
          ${safeInvoiceNumber ? `<tr><td style="padding: 8px 10px; background: #eff6ff; border: 1px solid #bfdbfe; font-weight: 700;">Laskunumero</td><td style="padding: 8px 10px; border: 1px solid #bfdbfe;">${safeInvoiceNumber}</td></tr>` : ""}
          ${safeReferenceNumber ? `<tr><td style="padding: 8px 10px; background: #eff6ff; border: 1px solid #bfdbfe; font-weight: 700;">Viitenumero</td><td style="padding: 8px 10px; border: 1px solid #bfdbfe;">${safeReferenceNumber}</td></tr>` : ""}
          ${safeTotalAmount ? `<tr><td style="padding: 8px 10px; background: #eff6ff; border: 1px solid #bfdbfe; font-weight: 700;">Maksettava</td><td style="padding: 8px 10px; border: 1px solid #bfdbfe;">${safeTotalAmount}</td></tr>` : ""}
          ${safeDueDate ? `<tr><td style="padding: 8px 10px; background: #eff6ff; border: 1px solid #bfdbfe; font-weight: 700;">Eräpäivä</td><td style="padding: 8px 10px; border: 1px solid #bfdbfe;">${safeDueDate}</td></tr>` : ""}
        </table>
        <p style="margin-top: 16px;">Ystävällisin terveisin<br />Suoraan Kalastajalta</p>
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
        to: [normalizedInvoiceEmail],
        subject: `${subjectDocumentLabel}${invoiceNumber ? ` ${invoiceNumber}` : ""}${isCopy ? " - kopio" : ""} - ${sellerName || "Suoraan Kalastajalta"}`,
        text,
        html,
        attachments: [
          {
            filename: normalizedFileName,
            content: normalizedPdfBase64,
          },
        ],
      }),
    });

    const resendData = await resendResponse.json();
    if (!resendResponse.ok) {
      return jsonResponse(500, { error: resendData });
    }

    return jsonResponse(200, { ok: true, resend: resendData });
  } catch (error) {
    return jsonResponse(500, { error: String(error instanceof Error ? error.message : error) });
  }
});
import { requireAuthenticatedProfileContext } from "../_shared/buyerAuth.ts";
