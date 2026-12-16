import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import ConsumerProductDialog from "./ConsumerProductDialog.jsx";

describe("independent consumer product dialog", () => {
  it("offers manual product entry, product photos and reusable templates without OCR", () => {
    const html = renderToStaticMarkup(<ConsumerProductDialog profile={{ id: "seller" }} onClose={() => {}} onPublished={() => {}} />);
    expect(html).toContain("Uusi myynti-ilmoitus");
    expect(html).toContain("Elintarvike");
    expect(html).toContain("Muu tuote");
    expect(html).not.toContain("Lemmikkituote");
    expect(html).not.toContain("Lue tuotetiedot etiketistä");
    expect(html).not.toContain("Tallenna uutena tuotepohjana");
    expect(html).toContain("Tallenna tuote tuotepohjaksi tulevia myyntejä varten");
    expect(html.indexOf("Tallenna tuote tuotepohjaksi")).toBeLessThan(html.indexOf("Julkaise ilmoitus"));
    expect(html).toContain("Valitse tuotepohja");
    expect(html).toContain("Julkaise ja lisää seuraava tuote");
    expect(html).toContain("Tuotekuva");
    expect(html).toContain("Ota tuotekuva");
    expect(html).toContain("Valitse tuotekuva");
    expect(html).toContain("Ravintoarvot");
    expect(html).toContain("Lisätiedot kuluttajalle");
    expect(html).toContain("Tuotetiedot ruotsiksi");
    expect(html).toContain("Olen tarkistanut tuotetiedot");
  });
});
