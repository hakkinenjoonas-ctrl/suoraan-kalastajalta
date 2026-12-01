import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import ConsumerProductDialog from "./ConsumerProductDialog.jsx";

describe("independent consumer product dialog", () => {
  it("offers product categories, manual entry, label image and product image separately", () => {
    const html = renderToStaticMarkup(<ConsumerProductDialog profile={{ id: "seller" }} onClose={() => {}} onPublished={() => {}} />);
    expect(html).toContain("Uusi myynti-ilmoitus");
    expect(html).toContain("Elintarvike");
    expect(html).toContain("Muu tuote");
    expect(html).not.toContain("Lemmikkituote");
    expect(html).toContain("Lue tuotetiedot etiketistä");
    expect(html).toContain("Ota kuva etiketistä");
    expect(html).toContain("Valitse kuva tai tiedosto etiketistä");
    expect(html).toContain("Kuva 1 – esimerkiksi etupuoli");
    expect(html).toContain("Kuva 2 – esimerkiksi takapuoli");
    expect(html).toContain("Tuotekuva");
    expect(html).toContain("Ota tuotekuva");
    expect(html).toContain("Valitse tuotekuva");
    expect(html).toContain("Ravintoarvot");
    expect(html).toContain("Lisätiedot kuluttajalle");
    expect(html).toContain("Tuotetiedot ruotsiksi");
    expect(html).toContain("Olen tarkistanut tuotetiedot");
  });
});
