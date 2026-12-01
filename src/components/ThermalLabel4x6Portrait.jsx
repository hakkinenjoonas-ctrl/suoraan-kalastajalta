import React from "react";
import { catchLabelHeading } from "../lib/catchLabelBilingual.js";

// MUNBYN 4 × 6 -rulla on 102 mm leveä ja 152 mm pitkä. Kala-laatikossa
// etiketti kiinnitetään vaakaan, joten tulostusalue on 152 × 102 mm.
export const THERMAL_LABEL_4X6_SIZE_MM = { width: 152, height: 102 };

const palette = { text: "#0f172a", muted: "#475569", border: "#cbd5e1", background: "#ffffff" };

const styles = {
  root: { width: "152mm", height: "102mm", margin: 0, padding: "4mm", overflow: "hidden", boxSizing: "border-box", background: palette.background, color: palette.text, fontFamily: "\"Avenir Next\", \"Helvetica Neue\", Arial, sans-serif", WebkitTextSizeAdjust: "none", textSizeAdjust: "none", display: "grid", gridTemplateRows: "17mm 1fr", gap: "2mm" },
  brand: { display: "grid", gridTemplateColumns: "20mm 1fr auto", gap: "3mm", alignItems: "center", minWidth: 0, paddingBottom: "1.5mm", borderBottom: `0.45mm solid ${palette.border}` },
  logoWrap: { width: "20mm", height: "15mm", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" },
  logo: { width: "19mm", maxHeight: "15mm", objectFit: "contain", display: "block" },
  brandTitle: { fontSize: "15pt", lineHeight: 0.92, fontWeight: 900, letterSpacing: "-0.045em" },
  brandSubtitle: { marginTop: "0.7mm", fontSize: "7.8pt", lineHeight: 1.05, color: palette.muted, fontWeight: 700 },
  ovalWrap: { display: "flex", justifyContent: "flex-end", alignItems: "center" },
  content: { display: "grid", gridTemplateColumns: "minmax(0, 1fr) 43mm", gap: "4mm", minHeight: 0 },
  main: { minWidth: 0, minHeight: 0, overflow: "hidden", display: "flex", flexDirection: "column" },
  species: { fontSize: "25pt", lineHeight: 0.9, fontWeight: 900, letterSpacing: "-0.045em", wordBreak: "break-word" },
  scientific: { marginTop: "0.5mm", fontSize: "9pt", lineHeight: 1.02, color: palette.muted, fontStyle: "italic", fontWeight: 600, wordBreak: "break-word" },
  infoGrid: { marginTop: "2mm", display: "grid", gap: "0.55mm", minHeight: 0 },
  line: { fontSize: "8.1pt", lineHeight: 1.05, wordBreak: "break-word" },
  emphasis: { fontSize: "8.6pt", lineHeight: 1.05, fontWeight: 900, wordBreak: "break-word" },
  side: { minWidth: 0, minHeight: 0, display: "grid", gridTemplateRows: "34mm auto 1fr", gap: "1.6mm", alignContent: "start" },
  qrFrame: { width: "34mm", height: "34mm", justifySelf: "center", padding: "1mm", border: `0.45mm solid ${palette.border}`, borderRadius: "2mm", background: "#fff", boxSizing: "border-box" },
  qrImage: { width: "100%", height: "100%", objectFit: "contain", display: "block" },
  weight: { display: "grid", gridTemplateColumns: "auto 1fr auto", gap: "1.5mm", alignItems: "end", fontSize: "10pt", lineHeight: 1, fontWeight: 900 },
  weightValue: { minHeight: "5.8mm", borderBottom: `0.5mm solid ${palette.text}`, fontSize: "17pt", lineHeight: 0.9 },
  handwrittenWeightUnit: { fontSize: "16pt", lineHeight: 1, fontWeight: 900 },
  supplier: { paddingTop: "1.3mm", borderTop: `0.4mm solid ${palette.border}`, display: "grid", gap: "0.6mm", alignContent: "start", minWidth: 0 },
  supplierLine: { fontSize: "7.3pt", lineHeight: 1.06, wordBreak: "break-word" },
};

function renderOvalMark(establishmentNumber) {
  if (!establishmentNumber) return null;
  return <svg width="28mm" height="15mm" viewBox="0 0 160 90" xmlns="http://www.w3.org/2000/svg" aria-label={`Laitostunnus ${establishmentNumber}`} style={{ display: "block" }}><ellipse cx="80" cy="45" rx="72" ry="36" fill="white" stroke="black" strokeWidth="2" /><text x="80" y="28" textAnchor="middle" fontFamily="Arial, sans-serif" fontSize="14" fontWeight="700">FI</text><text x="80" y="50" textAnchor="middle" fontFamily="Arial, sans-serif" fontSize="18" fontWeight="700">{establishmentNumber}</text><text x="80" y="72" textAnchor="middle" fontFamily="Arial, sans-serif" fontSize="14" fontWeight="700">EC</text></svg>;
}

function InfoLine({ label, value, emphasis = false, styleOverride }) {
  if (!value) return null;
  return <div style={emphasis ? (styleOverride?.emphasis || styles.emphasis) : (styleOverride?.line || styles.line)}>{label ? <strong>{label}: </strong> : null}<span>{value}</span></div>;
}

export default function ThermalLabel4x6Portrait({ label }) {
  if (!label) return null;
  const detailCount = [label.isCrayfish ? label.harvestSourceText : label.productionMethodText, label.catchArea, label.gearType, label.crayfishSize, label.catchDate, label.freezeDate, label.bestBeforeDate, label.useByDate, label.commercialFishingId, label.productStateText, label.storageText, label.refreezeWarningText].filter(Boolean).length;
  const compact = label.bilingual || detailCount >= 9;
  const compactStyles = compact ? {
    species: { ...styles.species, fontSize: "21pt" }, scientific: { ...styles.scientific, fontSize: "8pt" }, infoGrid: { ...styles.infoGrid, marginTop: "1.2mm", gap: "0.3mm" }, line: { ...styles.line, fontSize: "7.1pt", lineHeight: 1.01 }, emphasis: { ...styles.emphasis, fontSize: "7.5pt", lineHeight: 1.01 },
  } : null;
  const amount = label.isCrayfish ? label.pieceCount : label.weightKg;
  return (
    <div style={styles.root} data-label-root="true" data-label-orientation="landscape" data-label-density={compact ? "compact" : "normal"}>
      <section style={styles.brand}>
        <div style={styles.logoWrap}>{label.logoUrl ? <img src={label.logoUrl} alt="Suoraan Kalastajalta" style={styles.logo} /> : null}</div>
        <div style={{ minWidth: 0 }}><div style={styles.brandTitle}>Suoraan Kalastajalta</div><div style={styles.brandSubtitle}>Kotimainen kala suoraan pyytäjältä</div></div>
        {label.eviraFacilityId ? <div style={styles.ovalWrap}>{renderOvalMark(label.eviraFacilityId)}</div> : null}
      </section>
      <section style={styles.content}>
        <div style={styles.main}>
          <div style={compactStyles?.species || styles.species}>{label.species || "-"}</div>
          {label.scientificName ? <div style={compactStyles?.scientific || styles.scientific}>{label.scientificName}</div> : null}
          <div style={compactStyles?.infoGrid || styles.infoGrid}>
            <InfoLine value={label.isCrayfish ? label.harvestSourceText : label.productionMethodText} styleOverride={compactStyles} />
            <InfoLine label={catchLabelHeading("Pyyntialue", label.bilingual)} value={label.catchArea} styleOverride={compactStyles} />
            <InfoLine label={catchLabelHeading("Pyyntimenetelmä", label.bilingual)} value={label.gearType} styleOverride={compactStyles} />
            <InfoLine label={catchLabelHeading("Ravun koko", label.bilingual)} value={label.crayfishSize} styleOverride={compactStyles} />
            <InfoLine label={catchLabelHeading("Pyyntipäivä", label.bilingual)} value={label.catchDate} emphasis styleOverride={compactStyles} />
            <InfoLine label={catchLabelHeading("Pakastettu", label.bilingual)} value={label.freezeDate} emphasis styleOverride={compactStyles} />
            <InfoLine label={catchLabelHeading("Parasta ennen", label.bilingual)} value={label.bestBeforeDate} emphasis styleOverride={compactStyles} />
            <InfoLine label={catchLabelHeading("Viimeinen käyttöpäivä", label.bilingual)} value={label.useByDate} emphasis styleOverride={compactStyles} />
            <InfoLine label={catchLabelHeading("Kaupallisen kalastajan tunnus", label.bilingual)} value={label.commercialFishingId} styleOverride={compactStyles} />
            <InfoLine value={label.productStateText} styleOverride={compactStyles} />
            <InfoLine label={catchLabelHeading("Säilytys", label.bilingual)} value={label.storageText} styleOverride={compactStyles} />
            <InfoLine value={label.refreezeWarningText} styleOverride={compactStyles} />
          </div>
        </div>
        <aside style={styles.side}>
          <div style={styles.qrFrame}>{label.qrImageUrl ? <img src={label.qrImageUrl} alt="QR-koodi erälle" style={styles.qrImage} /> : null}</div>
          <div style={styles.weight}>{amount || label.isCrayfish ? <span>{`${catchLabelHeading(label.isCrayfish ? "Kpl" : "Paino", label.bilingual)}:`}</span> : null}{amount ? <strong style={{ ...styles.weightValue, borderBottom: "none" }}>{amount}</strong> : <span style={styles.weightValue} />}<span style={!amount && !label.isCrayfish ? styles.handwrittenWeightUnit : undefined}>{label.isCrayfish ? (label.bilingual === "sv" ? "st" : label.bilingual === "en" ? "pcs" : label.bilingual ? "kpl / st" : "kpl") : "kg"}</span></div>
          <div style={styles.supplier}><div style={styles.supplierLine}><strong>{catchLabelHeading("Toimittaja", label.bilingual)}:</strong> {label.supplier || "-"}</div>{label.supplierAddress ? <div style={styles.supplierLine}>{label.supplierAddress}</div> : null}{label.supplierContact ? <div style={styles.supplierLine}>{label.supplierContact}</div> : null}</div>
        </aside>
      </section>
    </div>
  );
}
