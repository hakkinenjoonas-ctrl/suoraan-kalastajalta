import { describe, expect, it } from "vitest";
import { displayCatchText, displayEffortText, displayGearName, displayOfferPriceText, displayOfferSpeciesText, displayOfferSummaryText, displaySpeciesName, translations } from "./i18n.jsx";
import { fishSpecies, gearTypes, marineGearTypes } from "./constants.js";

describe("marine fishing gear translations", () => {
  it.each(marineGearTypes)("translates $name while retaining Finnish and the gear code", ({ name, code }) => {
    expect(code).toBeTruthy();
    expect(displayGearName(name, "fi")).toBe(name);
    expect(displayGearName(name, "sv")).not.toBe(name);
    expect(displayGearName(name, "en")).not.toBe(name);
  });
});

function leafKeys(value, prefix = "") {
  return Object.entries(value).flatMap(([key, entry]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return entry && typeof entry === "object" ? leafKeys(entry, path) : [path];
  });
}

describe("translation dictionaries", () => {
  const referenceKeys = leafKeys(translations.fi).sort();
  for (const language of ["sv", "en"]) {
    it(`${language} has every Finnish translation key`, () => {
      expect(leafKeys(translations[language]).sort()).toEqual(referenceKeys);
    });
  }
});

describe("localized catch labels", () => {
  it("translates report and invoicing controls without changing Finnish labels", () => {
    for (const [finnish, english] of [
      ["Laskutus", "Invoicing"],
      ["Avoimet laskut", "Open invoices"],
      ["Koontilaskut", "Consolidated invoices"],
      ["Lataa saalisraportti Exceliin", "Download catch report as Excel"],
    ]) {
      expect(displayCatchText(finnish, "en")).toBe(english);
      expect(displayCatchText(finnish, "fi")).toBe(finnish);
    }
  });
  it("translates report and invoicing controls into Swedish without changing Finnish labels", () => {
    for (const [finnish, swedish] of [
      ["Laskutus", "Fakturering"],
      ["Avoimet laskut", "Obetalda fakturor"],
      ["Koontilaskut", "Samlingsfakturor"],
      ["Lataa saalisraportti Exceliin", "Ladda ned fångstrapporten som Excel"],
    ]) {
      expect(displayCatchText(finnish, "sv")).toBe(swedish);
      expect(displayCatchText(finnish, "fi")).toBe(finnish);
    }
  });
  it("translates consumer and wholesale actions without changing Finnish or custom values", () => {
    for (const [finnish, english] of [
      ["Kuluttajatilaukset", "Consumer orders"],
      ["Punnittu lopullinen paino (kg)", "Final weighed weight (kg)"],
      ["Saapuneet tarjoukset", "Received offers"],
      ["Vastatarjous lajeittain", "Counteroffer by species"],
      ["Kalaerä on ilmoitettu lähetetyksi.", "The batch has been marked as sent."],
    ]) {
      expect(displayCatchText(finnish, "en")).toBe(english);
      expect(displayCatchText(finnish, "fi")).toBe(finnish);
    }
    expect(displayCatchText("Kyläniemen oma satama", "en")).toBe("Kyläniemen oma satama");
  });
  it("translates known species and offer prices into English while preserving stored values", () => {
    expect(displaySpeciesName("Kuha", "en")).toBe("Pike-perch");
    expect(displaySpeciesName("Täplärapu 12+ cm", "en")).toBe("Signal crayfish 12+ cm");
    expect(displaySpeciesName("Oma tuote", "en")).toBe("Oma tuote");
    expect(displayOfferSummaryText("Kuha: 50 kg · Hinta ALV 0 % 5,50 € / kg", "en"))
      .toBe("Pike-perch: 50 kg · Price excl. VAT 5,50 € / kg");
    expect(displayCatchText("Saalis tallennettu.", "en")).toBe("Catch saved.");
    expect(displayCatchText("Saalis tallennettu.", "fi")).toBe("Saalis tallennettu.");
  });
  it("translates known mixed-offer species and prices without changing values or custom text", () => {
    expect(displayOfferSpeciesText("Kuha: 50 kg", "sv")).toBe("Gös: 50 kg");
    expect(displayOfferSpeciesText("Hauki: 25 kg", "sv")).toBe("Gädda: 25 kg");
    expect(displayOfferSpeciesText("Oma tuote: 25 kg", "sv")).toBe("Oma tuote: 25 kg");
    expect(displayOfferSpeciesText("Kuha: 50 kg", "fi")).toBe("Kuha: 50 kg");
    expect(displayOfferPriceText("Hinta ALV 0 % 5,50 € / kg", "sv")).toBe("Pris exkl. moms 5,50 € / kg");
    expect(displayOfferPriceText("Hinta sis. ALV 13,5 % 6,24 € / kg", "fi")).toBe("Hinta sis. ALV 13,5 % 6,24 € / kg");
    const summary = "Kuha: 50 kg · Hinta ALV 0 % 5,50 € / kg\nHauki: 25 kg · Hinta ALV 0 % 2,50 € / kg";
    expect(displayOfferSummaryText(summary, "sv")).toBe("Gös: 50 kg · Pris exkl. moms 5,50 € / kg\nGädda: 25 kg · Pris exkl. moms 2,50 € / kg");
    expect(displayOfferSummaryText(summary, "fi")).toBe(summary);
  });
  it("translates marine catch fields without altering Finnish or unknown values", () => {
    expect(displayCatchText("Alle 10 m alus", "sv")).toBe("Fartyg under 10 m");
    expect(displayCatchText("Tahattomat sivusaaliit", "sv")).toBe("Oavsiktliga bifångster");
    expect(displayCatchText("Pyyntipäiviä (pakollinen)", "fi")).toBe("Pyyntipäiviä (pakollinen)");
    expect(displayCatchText("Oma kalastuspaikka", "sv")).toBe("Oma kalastuspaikka");
    expect(displayCatchText("Valitse tilastoruutu", "sv")).toBe("Välj statistikruta");
    expect(displayCatchText("Yrityksen osoite", "sv")).toBe("Företagets adress");
    expect(displayCatchText("Yrityksen osoite", "fi")).toBe("Yrityksen osoite");
    expect(displayCatchText("Luonnonvarainen, pyydetty kala", "sv")).toBe("Vildfångad fisk");
    expect(displayCatchText("Kalastajan oma tuotantomenetelmä", "sv")).toBe("Kalastajan oma tuotantomenetelmä");
  });
  it("translates consumer order statuses and errors without changing Finnish or user data", () => {
    expect(displayCatchText("Varattu", "sv")).toBe("Reserverat");
    expect(displayCatchText("Keskeytetty", "sv")).toBe("Pausad");
    expect(displayCatchText("Täytä punnittu lopullinen paino ennen kuin merkitset tilauksen noudetuksi.", "sv"))
      .toBe("Ange den slutliga vägda vikten innan du markerar beställningen som avhämtad.");
    expect(displayCatchText("Keskeytetty", "fi")).toBe("Keskeytetty");
    expect(displayCatchText("Kalastajan oma noutopaikka", "sv")).toBe("Kalastajan oma noutopaikka");
  });
  it("translates catch and consumer-sale validation without changing Finnish text", () => {
    const message = "Täytä jokaiselle pakkaukselle koko, hinta ja myyntiin tuleva pakkausmäärä.";
    expect(displayCatchText(message, "sv")).toBe("Ange storlek, pris och antal förpackningar till försäljning för varje förpackning.");
    expect(displayCatchText(message, "fi")).toBe(message);
    expect(displayCatchText("Rapukokoluokkien yhteenlaskettu kappalemäärä ylittää saaliin rapumäärän. Pienennä myyntimääriä.", "sv"))
      .toBe("Det sammanlagda antalet kräftor i storleksklasserna överstiger fångstens antal. Minska antalet till försäljning.");
    expect(displayCatchText("Ett eget felmeddelande", "sv")).toBe("Ett eget felmeddelande");
  });
  it("translates processed-product controls while preserving Finnish values", () => {
    for (const [finnish, swedish] of [
      ["Ainesosa", "Ingrediens"],
      ["Laita jaloste-erä myyntiin", "Lägg ut det förädlade partiet till försäljning"],
      ["Valitut toimituskaupungit", "Valda leveransorter"],
      ["josta tyydyttynytta", "varav mättat fett"],
      ["Vaihda roolia", "Byt roll"],
    ]) {
      expect(displayCatchText(finnish, "sv")).toBe(swedish);
      expect(displayCatchText(finnish, "fi")).toBe(finnish);
    }
  });
  it("localizes trade confirmations and catch edit errors without changing Finnish", () => {
    for (const [finnish, swedish] of [
      ["Vastatarjous lähetetty myyjälle.", "Moterbjudandet har skickats till säljaren."],
      ["Erä varattu. Myyjälle näkyy varaus.", "Partiet har reserverats. Säljaren ser reservationen."],
      ["Kalaerän tiedot päivitettiin.", "Fiskpartiets uppgifter har uppdaterats."],
      ["Saalis tallennettu.", "Fångsten har sparats."],
    ]) {
      expect(displayCatchText(finnish, "sv")).toBe(swedish);
      expect(displayCatchText(finnish, "fi")).toBe(finnish);
    }
  });
  it("translates known labels and preserves unknown or Finnish values", () => {
    expect(displaySpeciesName("Muikku, perattu", "sv")).toBe("Siklöja, urtagen");
    expect(displaySpeciesName("Ahven", "fi")).toBe("Ahven");
    expect(displayGearName("Verkko", "sv")).toBe("Nät");
    expect(displayGearName("Oma pyydys", "sv")).toBe("Oma pyydys");
    expect(displayEffortText("Pyyntiaika (hh:mm)", "sv")).toBe("Fisketid (tt:mm)");
    expect(displayCatchText("Noutopäivä", "sv")).toBe("Avhämtningsdag");
    expect(displayCatchText("Noutopäivä", "fi")).toBe("Noutopäivä");
    expect(displayCatchText("Tee sitova huuto", "sv")).toBe("Lägg ett bindande bud");
    expect(displayCatchText("Tee sitova huuto", "fi")).toBe("Tee sitova huuto");
  });
  it("preserves Finnish species and gear labels", () => {
    for (const species of fishSpecies) expect(displaySpeciesName(species, "fi")).toBe(species);
    for (const gear of gearTypes) expect(displayGearName(gear, "fi")).toBe(gear);
  });
});
