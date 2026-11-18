import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import ThermalLabel4x3 from "./ThermalLabel4x3.jsx";
import ThermalLabel4x6Portrait from "./ThermalLabel4x6Portrait.jsx";

const crayfishLabel = {
  species: "Täplärapu 10+ cm",
  scientificName: "Pacifastacus leniusculus",
  batchId: "RAPU-001",
  publicLotCode: "L260925-001",
  catchArea: "Suur-Saimaa",
  crayfishSize: "10+ cm",
  isCrayfish: true,
  pieceCount: "25",
  productStateText: "Tuotteen tila: Elävä",
  storageText: "Enintään 8 °C, viileässä ja kosteassa",
  supplier: "Testikalastaja",
};

describe("crayfish catch labels", () => {
  it.each([
    ["MUNBYN 4x3", ThermalLabel4x3],
    ["MUNBYN 4x6", ThermalLabel4x6Portrait],
  ])("prints crayfish size and crayfish-specific details on %s", (_name, Component) => {
    const html = renderToStaticMarkup(<Component label={crayfishLabel} />);

    expect(html).toContain("Täplärapu 10+ cm");
    expect(html).toContain("Pacifastacus leniusculus");
    expect(html).toContain("Ravun koko");
    expect(html).toContain("10+ cm");
    expect(html).toContain("Tuotteen tila: Elävä");
    expect(html).toContain("Enintään 8 °C, viileässä ja kosteassa");
    expect(html).toContain("25");
    expect(html).toContain("kpl");
    expect(html).not.toContain("L260925-001");
    expect(html).toContain("-webkit-text-size-adjust:none");
    expect(html).toContain("text-size-adjust:none");
  });

  it("uses the horizontal 4x6 layout", () => {
    const html = renderToStaticMarkup(<ThermalLabel4x6Portrait label={{ ...crayfishLabel, eviraFacilityId: "12345" }} />);

    expect(html).toContain('data-label-orientation="landscape"');
    expect(html).toContain("width:152mm");
    expect(html).toContain("height:102mm");
  });
});

describe("frozen catch labels", () => {
  const frozenLabel = {
    species: "Hauki, filee",
    scientificName: "Esox lucius",
    batchId: "HAUKI-001",
    publicLotCode: "L260925-002",
    productStateText: "Tuotteen tila: Pakastettu",
    freezeDate: "25.09.2026",
    bestBeforeDate: "25.03.2027",
    storageText: "-18 °C tai kylmemmässä",
    refreezeWarningText: "Ei saa jäädyttää uudelleen sulatuksen jälkeen.",
    supplier: "Testikalastaja",
  };

  it.each([
    ["MUNBYN 4x3", ThermalLabel4x3],
    ["MUNBYN 4x6", ThermalLabel4x6Portrait],
  ])("prints every required frozen-product detail on %s", (_name, Component) => {
    const html = renderToStaticMarkup(<Component label={frozenLabel} />);

    expect(html).toContain("Tuotteen tila: Pakastettu");
    expect(html).toContain("Pakastettu");
    expect(html).toContain("25.09.2026");
    expect(html).toContain("Parasta ennen");
    expect(html).toContain("25.03.2027");
    expect(html).toContain("-18 °C tai kylmemmässä");
    expect(html).toContain("Ei saa jäädyttää uudelleen sulatuksen jälkeen.");
    expect(html).not.toContain("L260925-002");
  });

  it("uses the protected dense layout for a detailed frozen 4x6 label", () => {
    const html = renderToStaticMarkup(<ThermalLabel4x6Portrait label={{
      ...frozenLabel,
      productionMethodText: "Pyydetty makeasta vedestä",
      catchArea: "Suur-Saimaa",
      gearType: "Rysä",
      catchDate: "25.09.2026",
      commercialFishingId: "123456789",
    }} />);

    expect(html).toContain('data-label-density="compact"');
    expect(html).toContain('data-label-orientation="landscape"');
    expect(html).toContain('overflow:hidden');
  });
});
