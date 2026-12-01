import { describe, expect, it } from "vitest";
import { bilingualCatchLabel, swedishCatchLabel, englishCatchLabel, catchLabelHeading } from "./catchLabelBilingual.js";

const base = { species: "Ahven", productForm: "", gearType: "Rysä", waterType: "makea", catchArea: "Suomi, Saimaa", productState: "fresh", productStateText: "Tuotteen tila: Tuore", storageText: "0–2 °C", batchId: "BATCH-1", weightKg: "10", supplier: "Blue Saimaa Oy" };

describe("bilingual fish labels", () => {
  it("translates English species, gear and frozen information without changing the catch", () => {
    const input = { ...base, species: "Muikku, perattu", productForm: "perattu", gearType: "Pohjatrooli", productState: "frozen", storageText: "-18 °C tai kylmemmässä", refreezeWarningText: "Älä jäädytä uudelleen" };
    const { label, missing } = englishCatchLabel(input);
    expect(missing).toEqual([]);
    expect(label.species).toBe("Vendace, gutted");
    expect(label.gearType).toBe("Bottom trawl");
    expect(label.refreezeWarningText).toBe("Do not refreeze after thawing.");
    expect(input.species).toBe("Muikku, perattu");
    expect(englishCatchLabel({ ...base, gearType: "Tuntematon" }).missing).toContain("pyydys");
  });
  it.each([["Nuotta, korkeus yli 10 m", "Not, höjd över 10 m"], ["Muikkuverkko", "Siklöjenät"], ["Rysä / paunetti, korkeus yli 1,5 m", "Ryssja / bottengarn, höjd över 1,5 m"], ["Pohjatrooli", "Bottentrål"]])("translates the recorded gear %s", (gearType, swedish) => {
    expect(bilingualCatchLabel({ ...base, gearType }).missing).toEqual([]);
    expect(swedishCatchLabel({ ...base, gearType }).label.gearType).toBe(swedish);
  });
  it("adds Finnish and Swedish display values without changing the original data", () => {
    const { label, missing } = bilingualCatchLabel(base);
    expect(missing).toEqual([]);
    expect(label.species).toBe("Ahven / Abborre");
    expect(label.gearType).toBe("Rysä / Ryssja");
    expect(label.catchArea).toBe("Suomi / Finland, Saimaa");
    expect(label.harvestSourceText).toContain("Fångad i sötvatten");
    expect(label.productStateText).toContain("Färsk");
    expect(label.batchId).toBe("BATCH-1");
    expect(base.species).toBe("Ahven");
    expect(catchLabelHeading("Pyyntipäivä", true)).toBe("Pyyntipäivä / Fångstdatum");
  });
  it("translates processed forms and prevents unsupported species or gear from being silently published", () => {
    expect(bilingualCatchLabel({ ...base, species: "Ahven, perattu", productForm: "Perattu" }).label.species).toBe("Ahven, perattu / Abborre, rensad");
    const result = bilingualCatchLabel({ ...base, species: "Tuntematon", gearType: "Erikoispyydys" });
    expect(result.missing).toContain("kalalaji tai käsittelymuoto");
    expect(result.missing).toContain("pyydys");
  });
  it("provides both languages for frozen storage and refreezing warnings", () => {
    const { label, missing } = bilingualCatchLabel({ ...base, productState: "frozen", productStateText: "Tuotteen tila: Pakastettu", storageText: "-18 °C tai kylmemmässä", refreezeWarningText: "Ei saa jäädyttää uudelleen sulatuksen jälkeen." });
    expect(missing).toEqual([]);
    expect(label.storageText).toContain("-18 °C eller kallare");
    expect(label.refreezeWarningText).toContain("Får inte frysas om");
  });
});
