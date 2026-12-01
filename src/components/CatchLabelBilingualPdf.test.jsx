import { describe, expect, it, vi } from "vitest";
import { jsPDF } from "jspdf";
import { drawDirectThermalCatchLabel } from "../App.jsx";
import { bilingualCatchLabel, swedishCatchLabel, englishCatchLabel } from "../lib/catchLabelBilingual.js";

const original = { species: "Ahven", productForm: "", gearType: "Rysä", waterType: "makea", catchArea: "Suomi, Saimaa", catchDate: "25.11.2026", productState: "fresh", productStateText: "Tuotteen tila: Tuore", storageText: "0–2 °C", commercialFishingId: "1234567", batchId: "ABC123", supplier: "Blue Saimaa Oy", supplierAddress: "Kapteeninkatu 28", supplierContact: "info@example.fi", scientificName: "Perca fluviatilis", weightKg: "10" };

describe("bilingual thermal PDF labels", () => {
  it.each([[101.6, 76.2], [152, 102]])("fits headless gutted vendace and supplier details on %s × %s mm", (width, height) => {
    const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: [width, height] });
    const calls = vi.spyOn(doc, "text");
    const lines = vi.spyOn(doc, "line");
    const { label, missing } = bilingualCatchLabel({ ...original, species: "Muikku, perattu, päätön", productForm: "perattu, päätön", gearType: "Trooli", supplier: "Testi Kalastaja Oy", supplierAddress: "Rapukatu 1, 56350, Taipalsaari", supplierContact: "testikalastaja@suoraankalastajalta.fi · 040-987897987", scientificName: "Coregonus albula" });
    expect(missing).toEqual([]);
    expect(() => drawDirectThermalCatchLabel(doc, label, "", "", {}, { width, height })).not.toThrow();
    const printed = calls.mock.calls.flatMap(([value]) => Array.isArray(value) ? value : [value]).join(" ");
    expect(printed).toContain("Muikku");
    expect(printed).toContain("Siklöja");
    expect(printed).toContain("Testi Kalastaja Oy");
    const supplierCall = calls.mock.calls.findIndex(([value]) => typeof value === "string" && value.includes("Toimittaja"));
    const supplierBorder = lines.mock.calls[0][1];
    expect(supplierCall).toBeGreaterThan(0);
    expect(calls.mock.calls[supplierCall][2]).toBeGreaterThan(supplierBorder);
    expect(calls.mock.calls.slice(0, supplierCall).every(([, , y]) => y < supplierBorder)).toBe(true);
  });
  it.each([[101.6, 76.2], [152, 102]])("renders English labels on %s × %s mm", (width, height) => {
    const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: [width, height] });
    const calls = vi.spyOn(doc, "text");
    const { label, missing } = englishCatchLabel(original);
    expect(missing).toEqual([]);
    drawDirectThermalCatchLabel(doc, label, "", "", {}, { width, height });
    const printed = calls.mock.calls.flatMap(([text]) => Array.isArray(text) ? text : [text]).join(" ");
    expect(printed).toContain("Perch");
    expect(printed).toContain("Catch area");
    expect(printed).toContain("Fyke net");
    expect(printed).toContain("Storage");
    expect(printed).not.toContain("Ahven");
  });
  it.each([[101.6, 76.2], [152, 102]])("renders a Swedish-only label on %s × %s mm", (width, height) => {
    const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: [width, height] });
    const calls = vi.spyOn(doc, "text");
    const { label, missing } = swedishCatchLabel(original);
    expect(missing).toEqual([]);
    drawDirectThermalCatchLabel(doc, label, "", "", {}, { width, height });
    const printed = calls.mock.calls.flatMap(([text]) => Array.isArray(text) ? text : [text]).join(" ");
    expect(printed).toContain("Abborre");
    expect(printed).toContain("Fångstområde");
    expect(printed).toContain("Ryssja");
    expect(printed).not.toContain("Ahven");
    expect(printed).not.toContain("Pyyntialue");
  });
  it.each([[101.6, 76.2], [152, 102]])("renders Finnish and Swedish on %s × %s mm", (width, height) => {
    const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: [width, height] });
    const calls = vi.spyOn(doc, "text");
    const { label, missing } = bilingualCatchLabel(original);
    expect(missing).toEqual([]);
    drawDirectThermalCatchLabel(doc, label, "", "", {}, { width, height });
    const printed = calls.mock.calls.flatMap(([text]) => Array.isArray(text) ? text : [text]).join(" ");
    expect(printed).toContain("Ahven / Abborre");
    expect(printed).toContain("Fångstområde");
    expect(printed).toContain("Ryssja");
    expect(printed).toContain("Förvaring");
    expect(doc.internal.pageSize.getWidth()).toBeCloseTo(width, 1);
    expect(doc.internal.pageSize.getHeight()).toBeCloseTo(height, 1);
  });
  it("prevents a crowded bilingual label from silently overlapping supplier details", () => {
    const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: [101.6, 76.2] });
    const { label } = bilingualCatchLabel({ ...original, catchArea: `Suomi, ${"Pitkä kalastusalue ".repeat(30)}` });
    expect(() => drawDirectThermalCatchLabel(doc, label, "", "", {}, { width: 101.6, height: 76.2 })).toThrow(/eivät mahdu/);
  });
});
