import { describe, expect, it } from "vitest";
import {
  createInlandGearPreset,
  formatInlandGearPresetLabel,
  getInlandGearCode,
  getInlandGearValidationIssues,
  getCrayfishAverageWeightGrams,
  getEstimatedCrayfishKilos,
  isInlandDualQuantitySpecies,
  saveInlandGearPreset,
} from "./inlandCatch.js";

describe("vuoden 2025 sisävesipyydykset", () => {
  it("käyttää uusia koodeja", () => {
    expect(getInlandGearCode("Paritrooli")).toBe("19");
    expect(getInlandGearCode("Nuotta")).toBe("20");
    expect(getInlandGearCode("Verkko")).toBe("21");
    expect(getInlandGearCode("Rysä")).toBe("22");
    expect(getInlandGearCode("Paunetti / avorysä")).toBe("23");
  });

  it("vaatii nuotalta määrän 1, pyyntiajan, vedon pituuden ja tekniset tiedot", () => {
    expect(getInlandGearValidationIssues({ gear: "Nuotta", gearCount: "2" })).toEqual(expect.arrayContaining([
      "Nuotta-pyydyksen määrän pitää olla 1.",
      "Pyyntiaika puuttuu.",
      "Vedon pituus puuttuu.",
      "Solmuväli puuttuu.",
      "Korkeus puuttuu.",
      "Leveys puuttuu.",
    ]));
  });

  it.each(["Jokirapu", "Täplärapu 10+ cm", "Nahkiainen", "Lohi"])("vaatii kilot ja kappaleet lajille %s", (species) => {
    expect(isInlandDualQuantitySpecies(species)).toBe(true);
  });

  it("laskee rapukokoluokalle Luken keskipainoon perustuvan kokonaispainon", () => {
    expect(getCrayfishAverageWeightGrams("Täplärapu 10+ cm")).toBe(36.07);
    expect(getCrayfishAverageWeightGrams("Täplärapu 11+ cm")).toBe(48.46);
    expect(getCrayfishAverageWeightGrams("Täplärapu 12+ cm")).toBe(65.42);
    expect(getCrayfishAverageWeightGrams("Jokirapu 10+ cm")).toBe(38.32);
    expect(getCrayfishAverageWeightGrams("Jokirapu 11+ cm")).toBe(52.06);
    expect(getCrayfishAverageWeightGrams("Jokirapu 12+ cm")).toBe(69.49);
    expect(getEstimatedCrayfishKilos("Täplärapu 11+ cm", 200)).toBe(10);
    expect(getEstimatedCrayfishKilos("Jokirapu 12+ cm", 100)).toBe(7);
  });

  it("muodostaa verkon teknisistä tiedoista uudelleenkäytettävän pyydysvalinnan", () => {
    const preset = createInlandGearPreset({
      gear: "Verkko",
      netMeshSize: "55.0",
      netHeight: "5",
      gearLength: "30",
    });

    expect(preset).toMatchObject({
      gearCode: "21",
      gearName: "Verkko",
      netMeshSize: "55",
      netHeight: "5",
      gearLength: "30",
    });
    expect(formatInlandGearPresetLabel(preset)).toBe("Verkko (55 mm, 5 m, 30 m)");
    expect(formatInlandGearPresetLabel(preset, () => "Nät")).toBe("Nät (55 mm, 5 m, 30 m)");
    expect(preset.gearName).toBe("Verkko");
  });

  it("preserves a fisher's own gear name when localizing the gear type", () => {
    const preset = createInlandGearPreset({ gear: "Muu pyydys", otherGearName: "Oma erikoispyydys", netMeshSize: "30", netHeight: "2", gearLength: "20" });
    expect(formatInlandGearPresetLabel(preset, () => "Annat redskap")).toBe("Annat redskap: Oma erikoispyydys (30 mm, 2 m, 20 m)");
  });

  it("hyväksyy suomalaisen desimaalipilkun pyydyksen teknisissä tiedoissa", () => {
    expect(getInlandGearValidationIssues({
      gear: "Rysä",
      gearCount: "2",
      fishingDurationDays: "3",
      netMeshSize: "30",
      netHeight: "3,5",
      gearLength: "100",
    })).toEqual([]);
  });

  it("ei tallenna keskeneräistä pyydystä ja siirtää uudelleen käytetyn pyydyksen listan alkuun", () => {
    expect(createInlandGearPreset({ gear: "Verkko", netMeshSize: "55", netHeight: "5" })).toBeNull();

    const first = saveInlandGearPreset([], { gear: "Verkko", netMeshSize: "45", netHeight: "3", gearLength: "30" });
    const second = saveInlandGearPreset(first, { gear: "Verkko", netMeshSize: "55", netHeight: "5", gearLength: "30" });
    const reused = saveInlandGearPreset(second, { gear: "Verkko", netMeshSize: "45.0", netHeight: "3", gearLength: "30" });

    expect(reused).toHaveLength(2);
    expect(formatInlandGearPresetLabel(reused[0])).toBe("Verkko (45 mm, 3 m, 30 m)");
  });
});
