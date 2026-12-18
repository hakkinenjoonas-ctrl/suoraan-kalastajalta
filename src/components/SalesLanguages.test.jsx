import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { I18nProvider, displayCatchText, displayCatchTemplate } from "../lib/i18n.jsx";
import ConsumerProductDialog from "./ConsumerProductDialog.jsx";
import ConsumerMarketplaceView, { pickupPlace, pickupWindow, localizedPaymentMethods, orderQuantityLabel } from "./ConsumerMarketplaceView.jsx";
import ShipmentDateForm from "./ShipmentDateForm.jsx";

afterEach(() => vi.unstubAllGlobals());
const render = (language, child) => {
  vi.stubGlobal("navigator", { language });
  return renderToStaticMarkup(<I18nProvider>{child}</I18nProvider>);
};

describe("sales language coverage", () => {
  it.each([
    ["fi-FI", "Uusi myynti-ilmoitus", "Tuotteen nimi *", "Julkaise ilmoitus"],
    ["sv-FI", "Ny försäljningsannons", "Produktnamn *", "Publicera annons"],
    ["en-GB", "New sales listing", "Product name *", "Publish listing"],
  ])("localizes the complete product form in %s", (language, title, field, action) => {
    const html = render(language, <ConsumerProductDialog profile={{ id: "seller" }} />);
    for (const label of [title, field, action]) expect(html).toContain(label);
    if (language !== "fi-FI") {
      for (const finnish of ["Tuotekuva", "Tuoteryhmä", "Hinta ja myyntimäärä", "Nouto ja maksaminen", "Ravintoarvot", "Olen tarkistanut"]) expect(html).not.toContain(finnish);
    }
  });

  it("renders the consumer browse and alert controls in English", () => {
    const html = render("en-GB", <ConsumerMarketplaceView listings={[]} orders={[]} speciesOptions={[]} loading={false} />);
    for (const label of ["On sale now", "All fish species", "All municipalities", "Open menu", "Refresh"]) expect(html).toContain(label);
    expect(displayCatchText("Kalaeräilmoitukset", "en")).toBe("Fish batch alerts");
    for (const label of ["Myynnissä nyt", "Kalaeräilmoitukset", "Kirjaudu", "Päivitä"]) expect(html).not.toContain(label);
  });

  it("translates reservation prices and actions into English", () => {
    for (const [finnish, english] of [
      ["sis. ALV / kg alkaen", "incl. VAT / kg, from"],
      ["Varaa ja sitoudu maksamaan", "Reserve with obligation to pay"],
      ["Peruuta varaus", "Cancel reservation"],
      ["Ilmoita uusista kalaeristä", "Notify me of new fish batches"],
    ]) {
      expect(displayCatchText(finnish, "en")).toBe(english);
      expect(displayCatchText(finnish, "fi")).toBe(finnish);
    }
  });

  it("uses English pickup wording while retaining Finnish wording and seller data", () => {
    expect(pickupWindow("2026-12-10T10:00:00Z", null, "en")).toContain(" at ");
    expect(pickupWindow("2026-12-10T10:00:00Z", null, "fi")).toContain(" klo ");
    expect(pickupPlace({}, "en")).toBe("Pickup location to be confirmed");
    expect(pickupPlace({ pickupLocation: "Kyläniemen satama" }, "en")).toBe("Kyläniemen satama");
  });

  it("renders both dispatch actions in English", () => {
    for (const [shipment_date, action] of [[null, "Mark as dispatched"], ["2026-12-10", "Save updated dispatch date"]]) {
      const html = render("en-GB", <ShipmentDateForm offer={{ id: "offer", shipment_date }} styles={{}} />);
      expect(html).toContain("Batch dispatch date");
      expect(html).toContain(action);
    }
  });

  it("translates product validation and inventory labels without changing Finnish", () => {
    for (const value of ["Anna tuotteen nimi (enintään 160 merkkiä).", "Anna myytävä määrä 0,1 kg:n tarkkuudella.", "Tarkista tuotetiedot ennen julkaisua.", "Jäljellä (kg)"]) {
      expect(displayCatchText(value, "fi")).toBe(value);
      for (const locale of ["sv", "en"]) expect(displayCatchText(value, locale)).not.toBe(value);
    }
  });
});

describe("consumer reservations and processor forms", () => {
  it.each([
    ["fi", "Käteinen, Korttimaksu", "0,3 kg", "klo", "Varausvahvistus", "Ainesosat", "Vahvistus lähetettiin sähköpostiin"],
    ["sv", "Kontant, Kortbetalning", "0,3 kg", "kl.", "Reservationsbekräftelse", "Ingredienser", "Bekräftelsen skickades till"],
    ["en", "Cash, Card payment", "0.3 kg", "at", "Reservation confirmation", "Ingredients", "Confirmation was sent to"],
  ])("localizes confirmation details in %s", (locale, payment, weight, time, confirmation, ingredients, email) => {
    expect(localizedPaymentMethods(["Käteinen", "Korttimaksu"], locale)).toBe(payment);
    expect(orderQuantityLabel({ sale_unit_type: "piece", variant_label: "0,1 kg (painotuote)", unit_count: 3 }, locale)).toBe(weight);
    expect(orderQuantityLabel({ sale_unit_type: "piece", variant_label: "100 g", unit_count: 2 }, locale)).toBe("2 × 100 g");
    expect(pickupWindow("2026-12-20T13:00:00Z", "2026-12-20T13:30:00Z", locale, true)).toContain(" " + time + " ");
    expect(displayCatchText("Varausvahvistus", locale)).toBe(confirmation);
    expect(displayCatchText("Ainesosat", locale)).toBe(ingredients);
    expect(displayCatchTemplate(locale, "Vahvistus lähetettiin sähköpostiin {0}.", "test@example.org")).toBe(email + " test@example.org.");
  });
});
