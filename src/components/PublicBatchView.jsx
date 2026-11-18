import React from "react";
import { styles } from "../lib/ui.js";
import { formatSpeciesForSale } from "../lib/species.js";
import { formatFinnishDate } from "../lib/dateFormat.js";

function getPublicBatchErrorMessage(error) {
  if (typeof error === "string") {
    const message = error.trim();
    return message && message !== "[object Object]" ? message : "Erän tietoja ei voitu hakea. Yritä hetken kuluttua uudelleen.";
  }
  const message = error?.message || error?.error;
  return typeof message === "string" && message.trim() && message.trim() !== "[object Object]"
    ? message.trim()
    : "Erän tietoja ei voitu hakea. Yritä hetken kuluttua uudelleen.";
}

export default function PublicBatchView({ batchId, data, loading, error, onLeave, onRetry }) {
  const headerSummary = formatSpeciesForSale(data?.species);
  const infoRows = [
    ["Erätunnus", data?.batch_id],
    ["Laji", formatSpeciesForSale(data?.species)],
    ["Erän lajit", data?.species_summary],
    ["Tuote", data?.product_name],
    ["Käsittelymenetelmä", data?.processing_method],
    ["Pyyntipäivämäärä", formatFinnishDate(data?.catch_date)],
    ["Tuotantopäivä", formatFinnishDate(data?.production_date)],
    ["Parasta ennen", formatFinnishDate(data?.best_before_date)],
    ["Alue", data?.area],
    ["ICES-osa-alue", data?.ices_subdivision],
    ["Tilastoruutu", data?.statistical_rectangle],
    ["Paikka", [data?.municipality, data?.spot].filter(Boolean).join(" / ")],
    ["Pyydys", data?.marine_gear_name || data?.gear],
    ["Merialueen pyydyskoodi", data?.marine_gear_code],
    ["Kalastuspäivätunnus", data?.fishing_day_id],
    ["Myyjä / jalostaja", data?.seller_name],
  ].filter(([, value]) => value);

  const processingRows = [
    ["Tuotetyyppi", data?.related_processing?.product_type],
    ["Pakkauskoko", data?.related_processing?.package_size_g ? `${data.related_processing.package_size_g} g` : ""],
    ["Pakkausten määrä", data?.related_processing?.package_count],
  ].filter(([, value]) => value !== null && value !== undefined && value !== "");

  return (
    <div style={styles.app}>
      <style>{`
        @media print {
          .no-print { display: none !important; }
          body { background: #fff !important; }
          .print-card { box-shadow: none !important; border-color: #cbd5e1 !important; break-inside: avoid; }
        }

        .public-batch-header {
          display: flex;
          justify-content: space-between;
          gap: 16px;
          align-items: flex-start;
          flex-wrap: wrap;
        }

        .public-batch-row {
          display: grid;
          grid-template-columns: 220px minmax(0, 1fr);
          gap: 12px;
          border-bottom: 1px solid #e2e8f0;
          padding-bottom: 8px;
        }

        .public-batch-value {
          min-width: 0;
          overflow-wrap: anywhere;
          word-break: break-word;
        }

        .public-batch-source {
          display: flex;
          justify-content: space-between;
          gap: 16px;
          align-items: flex-start;
          flex-wrap: wrap;
        }

        @media (max-width: 640px) {
          .public-batch-row {
            grid-template-columns: 1fr;
            gap: 4px;
          }

          .public-batch-header {
            gap: 12px;
          }

          .public-batch-source {
            gap: 12px;
          }
        }
      `}</style>
      <div style={{ ...styles.container, maxWidth: 960 }}>
        <div style={{ ...styles.card, ...styles.headerCard, marginBottom: 16, background: "linear-gradient(135deg, #eff6ff 0%, #ffffff 100%)" }} className="print-card">
          <div className="public-batch-header">
              <div>
              <div style={{ fontSize: 14, color: "#1d4ed8", fontWeight: 700, marginBottom: 6 }}>Erän jäljitettävyys</div>
              <h1 style={{ ...styles.title, marginBottom: 8 }}>KALASTUSTUOTE</h1>
              {headerSummary ? <div style={{ marginTop: 8, fontSize: 18, color: "#0f172a", fontWeight: 700 }}>{headerSummary}</div> : null}
            </div>
            <div className="no-print" style={styles.row}>
              <button style={styles.button} onClick={onLeave}>
                Palaa sovellukseen
              </button>
              <button style={{ ...styles.button, ...styles.primaryButton }} onClick={() => window.print()}>
                Tulosta erätiedot
              </button>
            </div>
          </div>
        </div>

        {loading ? <div style={{ ...styles.card, ...styles.sectionCard }} className="print-card">Haetaan erän tietoja...</div> : null}
        {error ? (
          <div style={{ ...styles.noticeError, marginBottom: 16, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <span>{getPublicBatchErrorMessage(error)}</span>
            {onRetry ? <button type="button" style={styles.button} onClick={onRetry}>Yritä uudelleen</button> : null}
          </div>
        ) : null}

        {!loading && !error && data ? (
          <div style={{ display: "grid", gap: 16 }}>
            <div style={{ ...styles.card, ...styles.sectionCard, ...styles.stack }} className="print-card">
              <strong style={{ fontSize: 20 }}>Erän perustiedot</strong>
              {infoRows.map(([label, value]) => (
                <div key={label} className="public-batch-row">
                  <div style={{ color: "#475569", fontWeight: 600 }}>{label}</div>
                  <div className="public-batch-value" style={{ color: "#0f172a" }}>{String(value)}</div>
                </div>
              ))}
            </div>

            {processingRows.length > 0 ? (
              <div style={{ ...styles.card, ...styles.sectionCard, ...styles.stack }} className="print-card">
                <strong style={{ fontSize: 20 }}>Jalostustiedot</strong>
                {processingRows.map(([label, value]) => (
                  <div key={label} className="public-batch-row">
                    <div style={{ color: "#475569", fontWeight: 600 }}>{label}</div>
                    <div className="public-batch-value" style={{ color: "#0f172a" }}>{String(value)}</div>
                  </div>
                ))}
              </div>
            ) : null}

          </div>
        ) : null}

      </div>
    </div>
  );
}
