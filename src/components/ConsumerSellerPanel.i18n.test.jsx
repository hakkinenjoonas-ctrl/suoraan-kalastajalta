import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "../lib/i18n.jsx";
import ConsumerSellerPanel from "./ConsumerSellerPanel.jsx";

afterEach(() => vi.unstubAllGlobals());

describe("consumer seller panel language", () => {
  it.each([
    ["en-GB", "Consumer orders", "Loading consumer listings and orders"],
    ["fi-FI", "Kuluttajatilaukset", "Haetaan kuluttajaeriä ja tilauksia"],
    ["sv-FI", "Konsumentbeställningar", "Hämtar konsumentpartier och beställningar"],
  ])("renders the correct headings for %s", (language, title, loading) => {
    vi.stubGlobal("navigator", { language });
    const html = renderToStaticMarkup(<I18nProvider><ConsumerSellerPanel profile={{ id: "test-fisher" }} /></I18nProvider>);
    expect(html).toContain(title);
    expect(html).toContain(loading);
    expect(html).toContain({ "en-GB": "New sales listing", "sv-FI": "Ny försäljningsannons", "fi-FI": "Uusi myynti-ilmoitus" }[language]);
  });
});
