import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "../lib/i18n.jsx";
import { RoleSelectionView } from "./AccountViews.jsx";

afterEach(() => vi.unstubAllGlobals());

describe("role selection language", () => {
  const options = [
    { id: "1", role: "member", display_name: "Testi Kalastaja" },
    { id: "2", role: "buyer", buyer_id: "buyer-1", display_name: "Testi Ostaja" },
  ];
  const buyers = [{ id: "buyer-1", company_name: "Kalakauppa Oy" }];

  it("shows Swedish roles while preserving company names", () => {
    vi.stubGlobal("navigator", { language: "sv-FI" });
    const html = renderToStaticMarkup(<I18nProvider><RoleSelectionView roleOptions={options} buyers={buyers} onSelectRole={() => {}} /></I18nProvider>);
    expect(html).toContain("Fiskare");
    expect(html).toContain("Köpare · Kalakauppa Oy");
    expect(options[1].role).toBe("buyer");
  });

  it("retains Finnish roles", () => {
    vi.stubGlobal("navigator", { language: "fi-FI" });
    const html = renderToStaticMarkup(<I18nProvider><RoleSelectionView roleOptions={options} buyers={buyers} onSelectRole={() => {}} /></I18nProvider>);
    expect(html).toContain("Kalastaja");
    expect(html).toContain("Ostaja · Kalakauppa Oy");
  });
});
