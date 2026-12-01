import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "../lib/i18n.jsx";
import AuctionsView from "./AuctionsView.jsx";

afterEach(() => vi.unstubAllGlobals());

describe("auction language", () => {
  it("translates the selection while keeping the saved entry identifier", () => {
    vi.stubGlobal("navigator", { language: "sv-FI" });
    const html = renderToStaticMarkup(
      <I18nProvider>
        <AuctionsView profile={{ role: "member" }} entries={[{ id: "catch-123", species: "Ahven", kilos: 20 }]} />
      </I18nProvider>,
    );
    expect(html).toContain("Auktioner");
    expect(html).toContain('value="catch-123">Abborre');
    expect(html).toMatch(/value="180"[^>]*>3 timmar/);
  });

  it("leaves Finnish labels and identifiers unchanged", () => {
    vi.stubGlobal("navigator", { language: "fi-FI" });
    const html = renderToStaticMarkup(
      <I18nProvider>
        <AuctionsView profile={{ role: "member" }} entries={[{ id: "catch-123", species: "Ahven", kilos: 20 }]} />
      </I18nProvider>,
    );
    expect(html).toContain("Huutokaupat");
    expect(html).toContain('value="catch-123">Ahven');
  });

  it("shows crayfish quantities in Swedish without changing the saved species", () => {
    vi.stubGlobal("navigator", { language: "sv-FI" });
    const entry = { id: "catch-crayfish", species: "Täplärapu", count: 12 };
    const html = renderToStaticMarkup(
      <I18nProvider><AuctionsView profile={{ role: "member" }} entries={[entry]} /></I18nProvider>,
    );
    expect(html).toContain('value="catch-crayfish">Signalkräfta · 12 st');
    expect(entry.species).toBe("Täplärapu");
  });

  it("shows the auction and crayfish selection in English without changing saved values", () => {
    vi.stubGlobal("navigator", { language: "en-GB" });
    const entry = { id: "catch-crayfish", species: "Täplärapu", count: 12 };
    const html = renderToStaticMarkup(
      <I18nProvider><AuctionsView profile={{ role: "member" }} entries={[entry]} /></I18nProvider>,
    );
    expect(html).toContain('value="catch-crayfish">Signal crayfish · 12 pcs');
    expect(html).toContain("A bid accepted during the final");
    expect(entry.species).toBe("Täplärapu");
  });
});
