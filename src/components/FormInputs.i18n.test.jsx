import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "../lib/i18n.jsx";
import { FishSpeciesInput, MultiCityInput } from "./FormInputs.jsx";

afterEach(() => vi.unstubAllGlobals());

describe("delivery city selection language", () => {
  it("shows Swedish guidance without changing the selected city", () => {
    vi.stubGlobal("navigator", { language: "sv-FI" });
    const html = renderToStaticMarkup(
      <I18nProvider><MultiCityInput value={["Lappeenranta"]} onChange={() => {}} /></I18nProvider>,
    );
    expect(html).toContain("Vart kan du leverera?");
    expect(html).toContain("Valda orter");
    expect(html).toContain("Lappeenranta");
    expect(html).not.toContain("Minne voit toimittaa?");
  });

  it("retains Finnish guidance in Finnish", () => {
    vi.stubGlobal("navigator", { language: "fi-FI" });
    const html = renderToStaticMarkup(
      <I18nProvider><MultiCityInput value={[]} onChange={() => {}} /></I18nProvider>,
    );
    expect(html).toContain("Minne voit toimittaa?");
    expect(html).toContain("Ei vielä valittuja toimituskaupunkeja.");
  });
});

describe("fish species selection language", () => {
  it("shows English species while retaining Finnish saved values", () => {
    vi.stubGlobal("navigator", { language: "en-GB" });
    const html = renderToStaticMarkup(
      <I18nProvider><FishSpeciesInput value="Kuha" onChange={() => {}} /></I18nProvider>,
    );
    expect(html).toContain('value="Kuha" selected="">Pike-perch</option>');
    expect(html).toContain('value="Ahven">Perch</option>');
  });
  it("shows Swedish species names while retaining Finnish saved values", () => {
    vi.stubGlobal("navigator", { language: "sv-FI" });
    const html = renderToStaticMarkup(
      <I18nProvider><FishSpeciesInput value="Kuha" onChange={() => {}} /></I18nProvider>,
    );
    expect(html).toContain('value="Kuha" selected="">Gös</option>');
    expect(html).toContain('value="Ahven">Abborre</option>');
  });
});
