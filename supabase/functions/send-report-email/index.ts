import { requireAuthenticatedProfileContext } from "../_shared/buyerAuth.ts";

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

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse(405, { error: "Method not allowed" });
  }

  const authContext = await requireAuthenticatedProfileContext(req);
  if (!authContext.ok) {
    return authContext.response;
  }

  const allowedRoles = new Set(["member", "buyer", "processor", "owner"]);
  if (!allowedRoles.has(String(authContext.profile?.role || ""))) {
    return jsonResponse(403, { error: "Report email is not available for this role" });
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
      toEmail,
      fileName,
      fileBase64,
      reportLabel,
      dateRangeLabel,
      reportOwnerName,
      reportOwnerCompany,
      emailSubject,
      emailBody,
      copyToReporter,
    } = await req.json();

    if (!toEmail || !fileName || !fileBase64 || !reportLabel) {
      return jsonResponse(400, {
        error: "Missing toEmail, fileName, fileBase64 or reportLabel",
      });
    }

    const normalizedToEmail = String(toEmail).trim().toLowerCase();
    const normalizedFileName = String(fileName).trim();
    const normalizedFileBase64 = String(fileBase64).trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedToEmail)) {
      return jsonResponse(400, { error: "Invalid recipient email" });
    }
    const isExcelAttachment = /^[^/\\\r\n]{1,160}\.xlsx$/i.test(normalizedFileName);
    const isPdfAttachment = /^[^/\\\r\n]{1,160}\.pdf$/i.test(normalizedFileName);
    if (!isExcelAttachment && !isPdfAttachment) {
      return jsonResponse(400, { error: "Invalid report filename" });
    }
    // Base64 is roughly 4/3 of the original file size. This allows normal
    // reports while preventing an authenticated caller from relaying huge files.
    if (normalizedFileBase64.length > 12_000_000 || !/^[A-Za-z0-9+/]+={0,2}$/.test(normalizedFileBase64)) {
      return jsonResponse(413, { error: "Report attachment is too large or invalid" });
    }

    const safeReportLabel = escapeHtml(reportLabel);
    const safeDateRangeLabel = escapeHtml(dateRangeLabel || "kaikki");
    const normalizedReportOwnerName = String(
      authContext.profile?.display_name || reportOwnerName || "",
    ).trim();
    const normalizedReportOwnerCompany = String(
      authContext.profile?.company_name || reportOwnerCompany || "",
    ).trim();
    // A viranomaiselle lähetettävä ilmoitus tarvitsee kalastajan oman
    // vastausosoitteen. Se johdetaan aina varmennetusta profiilista, ei
    // selaimen lähettämästä arvosta, jotta funktiota ei voi käyttää
    // mielivaltaisten kopioiden välittämiseen.
    const reporterEmail = String(
      authContext.profile?.email || authContext.profile?.contact_email || "",
    ).trim().toLowerCase();
    const hasReporterEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(reporterEmail);
    if (Boolean(copyToReporter) && !hasReporterEmail) {
      return jsonResponse(400, {
        error: "Kalastajan omiin tietoihin tallennettu sähköpostiosoite puuttuu tai on virheellinen.",
      });
    }
    const safeReportOwnerName = escapeHtml(normalizedReportOwnerName);
    const safeReportOwnerCompany = escapeHtml(normalizedReportOwnerCompany);
    const subjectOwner = (normalizedReportOwnerName || normalizedReportOwnerCompany)
      .replace(/[\r\n]+/g, " ");
    const attachmentDescription = isPdfAttachment ? "PDF-tiedostona" : "Excel-tiedostona";
    const customSubject = String(emailSubject || "").replace(/[\r\n]+/g, " ").trim();
    const customBody = String(emailBody || "").trim();

    const defaultText = [
      `Hei,`,
      "",
      `${reportLabel} on liitetty tähän viestiin ${attachmentDescription}.`,
      ...(normalizedReportOwnerName ? [`Kalastaja: ${normalizedReportOwnerName}`] : []),
      ...(normalizedReportOwnerCompany && normalizedReportOwnerCompany !== normalizedReportOwnerName
        ? [`Yritys: ${normalizedReportOwnerCompany}`]
        : []),
      `Aikaväli: ${dateRangeLabel || "kaikki"}`,
      "",
      "Ystävällisin terveisin",
      "Suoraan Kalastajalta",
    ].join("\n");
    const text = customBody || defaultText;
    const safeTextHtml = escapeHtml(text).replace(/\n/g, "<br />");

    const html = `
      <div style="font-family: Arial, sans-serif; color: #0f172a; line-height: 1.6;">
        ${customBody
          ? `<p>${safeTextHtml}</p>`
          : `<h2 style="color: #1d4ed8; margin-bottom: 12px;">${safeReportLabel}</h2>
             <p>Raportti on liitetty tähän viestiin ${attachmentDescription}.</p>
             ${safeReportOwnerName ? `<p><strong>Kalastaja:</strong> ${safeReportOwnerName}</p>` : ""}
             ${safeReportOwnerCompany && safeReportOwnerCompany !== safeReportOwnerName ? `<p><strong>Yritys:</strong> ${safeReportOwnerCompany}</p>` : ""}
             <p><strong>Aikaväli:</strong> ${safeDateRangeLabel}</p>
             <p style="margin-top: 16px;">Ystävällisin terveisin<br />Suoraan Kalastajalta</p>`}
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
        to: [normalizedToEmail],
        ...(Boolean(copyToReporter) && hasReporterEmail ? {
          // Viranomaisen vastaanottokuittaus ja mahdollinen vastaus ohjautuvat
          // tähän osoitteeseen. Piilokopio antaa kalastajalle samalla arkistoon
          // täsmälleen sen PDF-ilmoituksen, joka viranomaiselle lähetettiin.
          reply_to: reporterEmail,
          bcc: [reporterEmail],
        } : {}),
        subject: customSubject || `${reportLabel}${subjectOwner ? ` – ${subjectOwner}` : ""} (${dateRangeLabel || "kaikki"})`,
        text,
        html,
        attachments: [
          {
            filename: normalizedFileName,
            content: normalizedFileBase64,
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
