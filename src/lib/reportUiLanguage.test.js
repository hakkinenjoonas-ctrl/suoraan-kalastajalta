import { describe, expect, it } from "vitest";
import { displayCatchReportIssue } from "./reportUiLanguage.js";

describe("catch report validation display", () => {
  it("translates missing fields while preserving the batch identifier", () => {
    const issue = "KAL123-125: solmuväli puuttuu, korkeus puuttuu, pituus puuttuu";
    expect(displayCatchReportIssue(issue, "sv")).toBe("KAL123-125: maskstorlek saknas, höjd saknas, längd saknas");
    expect(displayCatchReportIssue(issue, "fi")).toBe(issue);
  });
  it("translates crayfish quantities and keeps unknown values unchanged", () => {
    expect(displayCatchReportIssue("KAL123: lajilta vaaditaan sekä kilot että kappaleet", "sv"))
      .toBe("KAL123: arten kräver både kilogram och antal");
    expect(displayCatchReportIssue("KAL123: oma virhe", "sv")).toBe("KAL123: oma virhe");
  });
  it("handles an instruction that itself includes a comma", () => {
    expect(displayCatchReportIssue("KAL123: kerro, mikä muu pyydys on kyseessä, leveys puuttuu", "sv"))
      .toBe("KAL123: ange vilket annat redskap som används, bredd saknas");
  });
  it("shows missing technical fields and quantities in English without changing the source", () => {
    const issue = "KAL123-125: solmuväli puuttuu, korkeus puuttuu, pituus puuttuu, lajilta vaaditaan sekä kilot että kappaleet";
    expect(displayCatchReportIssue(issue, "en")).toBe("KAL123-125: mesh size missing, height missing, length missing, this species requires both kilograms and a piece count");
    expect(displayCatchReportIssue(issue, "fi")).toBe(issue);
    expect(displayCatchReportIssue("KAL123: oma virhe", "en")).toBe("KAL123: oma virhe");
  });
  it("handles English instructions with an embedded comma and fixed gear counts", () => {
    expect(displayCatchReportIssue("KAL123: kerro, mikä muu pyydys on kyseessä, rysä-pyydyksen määrän pitää olla 1", "en"))
      .toBe("KAL123: specify the other gear used, number of gear (rysä) must be 1");
  });
});

describe("coastal declaration validation language",()=>{
  it("translates marine fields and keeps the original batch identifier",()=>{
    const issue="KAL42: ICES-osa-alue, meripyydyskoodi, aluksen pituusluokka";
    expect(displayCatchReportIssue(issue,"sv")).toBe("KAL42: ICES-delområde saknas, redskapskod för havsområdet saknas, fartygets längdklass saknas");
    expect(displayCatchReportIssue(issue,"en")).toBe("KAL42: ICES subdivision missing, marine gear code missing, vessel length class missing");
    expect(displayCatchReportIssue(issue,"fi")).toBe(issue);
  });
});
