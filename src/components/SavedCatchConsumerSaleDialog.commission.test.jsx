import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "../lib/i18n.jsx";
import SavedCatchConsumerSaleDialog from "./SavedCatchConsumerSaleDialog.jsx";

afterEach(() => vi.unstubAllGlobals());

function renderDialog(language) {
  vi.stubGlobal("navigator", { language });
  return renderToStaticMarkup(
    <I18nProvider>
      <SavedCatchConsumerSaleDialog entry={{ id: "catch-1", species: "Ahven", kilos: 10 }} profile={{}} />
    </I18nProvider>,
  );
}

describe("consumer sale commission notice", () => {
  it("shows both Premium and free rates and identifies the commission basis", () => {
    const html = renderDialog("fi-FI");
    expect(html).toContain("Premiumissa 5 % + ALV ja ilmaisversiossa 8 % + ALV verottomasta myyntiarvosta");
    expect(html).toContain("Komissio määräytyy varaushetkellä");
  });

  it("shows the same rates in Swedish", () => {
    const html = renderDialog("sv-FI");
    expect(html).toContain("5 % + moms");
    expect(html).toContain("8 % + moms");
    expect(html).toContain("exklusive moms");
  });
});
