import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "../lib/i18n.jsx";
import { BuyerResponsesSection, WholesaleOffersOverviewSection } from "./wholesaleOffersSections.jsx";

afterEach(() => vi.unstubAllGlobals());

function renderOverview(language) {
  vi.stubGlobal("navigator", { language });
  return renderToStaticMarkup(
    <I18nProvider>
      <WholesaleOffersOverviewSection
        styles={{ card: {}, sectionCard: {}, stack: {}, muted: {}, button: {} }}
        openEntriesCount={3}
        actionRequiredCount={2}
        acceptedCount={1}
        onOpenEntries={() => {}}
        onOpenResponses={() => {}}
        onOpenAccepted={() => {}}
      />
    </I18nProvider>,
  );
}

describe("wholesale overview language", () => {
  it("shows the same counts with Swedish headings", () => {
    const html = renderOverview("sv-FI");
    expect(html).toContain("Inkomna bud");
    expect(html).toContain("Godkända affärer");
    expect(html).toContain(">3</span>");
    expect(html).toContain(">2</span>");
    expect(html).toContain(">1</span>");
  });

  it("preserves Finnish headings", () => {
    const html = renderOverview("fi-FI");
    expect(html).toContain("Saapuneet tarjoukset");
    expect(html).toContain("Hyväksytyt kaupat");
  });
});

describe("mixed counteroffer language", () => {
  it("shows Swedish species and each original price without changing the offer", () => {
    vi.stubGlobal("navigator", { language: "sv-FI" });
    const offer = {
      id: "offer-1", status: "countered", total_kilos: 75, counter_price_per_kg: 4.5,
      species_summary: "Kuha: 50 kg · Hinta ALV 0 % 6 € / kg\nHauki: 25 kg · Hinta ALV 0 % 3 € / kg",
      buyer_message: "Lajikohtainen vastatarjous:\n- Kuha: 5,50 €/kg\n- Hauki: 2,50 €/kg",
    };
    const html = renderToStaticMarkup(
      <I18nProvider><BuyerResponsesSection
        prioritizedBuyerResponses={[offer]} buyers={[]} styles={{}}
        buyerStatusLabel={() => "Vastatarjous"} buyerStatusBadgeStyle={() => ({})}
        shouldRevealBuyerIdentity={() => false} buyerTypeLabel={() => "Ostaja"}
        formatSpeciesSummaryText={(value) => value} getOfferSummaryCatchDates={() => []}
        isMixedOffer={() => true} getOfferSummaryBatchItems={() => []}
        getBatchQrImageUrl={() => ""} formatOfferDate={() => "-"}
        canManageBuyerOffer={() => false} euro={(value) => `${value} €`}
      /></I18nProvider>,
    );
    expect(html).toContain("Gös");
    expect(html).toContain("Gädda");
    expect(html).toContain("5,50 € / kg");
    expect(html).toContain("2,50 € / kg");
    expect(offer.species_summary).toContain("Kuha: 50 kg");
    expect(offer.buyer_message).toContain("Hauki: 2,50");
  });
});
