import React from "react";
import { displayCatchText } from "../lib/i18n.jsx";
import { styles } from "../lib/ui.js";

export const MAX_COMPANY_INTRODUCTION_LENGTH = 2000;

export function CompanyIntroductionField({ value = "", onChange, locale = "fi" }) {
  return <div style={{ ...styles.field, ...styles.fieldFull }}>
    <label htmlFor="company-introduction">{displayCatchText("Yritysesittely (valinnainen)", locale)}</label>
    <textarea id="company-introduction" style={styles.textarea} rows={5} maxLength={MAX_COMPANY_INTRODUCTION_LENGTH} value={value} onChange={(event) => onChange(event.target.value)} aria-describedby="company-introduction-help" />
    <div id="company-introduction-help" style={styles.muted}>{displayCatchText("Kerro esimerkiksi kalastuksestasi, toiminta-alueestasi ja yrityksesi tarinasta. Teksti näkyy julkisesti kuluttajailmoituksissasi. Tyhjä kenttä ei näy asiakkaille.", locale)}</div>
    <small>{value.length} / {MAX_COMPANY_INTRODUCTION_LENGTH}</small>
  </div>;
}

export default function CompanyIntroduction({ text, locale = "fi" }) {
  const introduction = String(text || "").trim();
  if (!introduction) return null;
  return <details className="consumer-company-introduction" style={{ margin: "10px 0" }}>
    <summary style={{ color: "#1e40af", fontWeight: 750, cursor: "pointer" }}>{displayCatchText("Katso yritysesittely", locale)}</summary>
    <div style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", marginTop: 10, padding: 14, borderRadius: 12, border: "1px solid #cbd5e1", background: "#f8fafc", color: "#334155", lineHeight: 1.6 }}>{introduction}</div>
  </details>;
}
