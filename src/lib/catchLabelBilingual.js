import { displayGearName, displaySpeciesName } from "./i18n.jsx";

const headings = {
  "Pyyntialue": "Pyyntialue / Fångstområde", "Pyyntimenetelmä": "Pyyntimenetelmä / Fångstmetod", "Ravun koko": "Ravun koko / Kräftans storlek", "Pyyntipäivä": "Pyyntipäivä / Fångstdatum", "Pakastettu": "Pakastettu / Fryst", "Parasta ennen": "Parasta ennen / Bäst före", "Viimeinen käyttöpäivä": "Viimeinen käyttöpäivä / Sista förbrukningsdag", "Kaupallisen kalastajan tunnus": "Kaupallisen kalastajan tunnus / Yrkesfiskarens ID", "Säilytys": "Säilytys / Förvaring", "Toimittaja": "Toimittaja / Leverantör", "Paino": "Paino / Vikt", "Kpl": "Kpl / st", "Määrä": "Määrä / Antal",
};
const forms = { "": "", "perattu": "rensad", "perattu, päätön": "rensad, utan huvud", "avattu": "urtagen", "suomustettu": "fjällad", "filee": "filé", "nahallinen filee": "filé med skinn", "suomustettu nahallinen filee": "fjällad filé med skinn", "nahaton filee": "skinnfri filé", "nyljetty": "flådd", "mäti": "rom", "jauhettu": "malen" };
const state = { fresh: "Färsk", frozen: "Fryst", cooked: "Kokt och kyld", live: "Levande" };
const storage = { "-18 °C tai kylmemmässä": "-18 °C eller kallare", "0–3 °C": "0–3 °C", "Enintään 8 °C, viileässä ja kosteassa": "Högst 8 °C, svalt och fuktigt", "0–2 °C": "0–2 °C" };
// Older catch records and marine catches can contain more specific gear names.
const swedishGearVariants = {
  "Merta": "Kräftmjärde",
  "Muikkuverkko": "Siklöjenät",
  "Nuotta, korkeus yli 10 m": "Not, höjd över 10 m",
  "Nuotta, korkeus alle 10 m": "Not, höjd under 10 m",
  "Verkko, solmuväli alle 25 mm": "Nät, maskstorlek under 25 mm",
  "Verkko, solmuväli 25 - 40 mm": "Nät, maskstorlek 25–40 mm",
  "Verkko, solmuväli 41 - 54 mm": "Nät, maskstorlek 41–54 mm",
  "Verkko, solmuväli yli 54 mm": "Nät, maskstorlek över 54 mm",
  "Rysä / paunetti, korkeus yli 1,5 m": "Ryssja / bottengarn, höjd över 1,5 m",
  "Rysä / paunetti, korkeus alle 1,5 m": "Ryssja / bottengarn, höjd under 1,5 m",
  "Hoitokalastus troolilla": "Vårdfiske med trål",
  "Hoitokalastus nuotalla": "Vårdfiske med not",
  "Hoitokalastus rysällä, paunetilla, merralla ja katiskalla": "Vårdfiske med ryssja, bottengarn eller mjärde",
  "Hoitokalastus muulla pyydyksellä": "Vårdfiske med annat redskap",
  "Ankkuroitu verkko": "Förankrat nät", "Ajoverkko": "Drivnät", "Verkko, tarkentamaton": "Nät, ospecificerat",
  "Paunetti / isorysä": "Bottengarn / storryssja", "Katiska tai muu suljettu pyydys": "Mjärde eller annan sluten fälla",
  "Pohjatrooli": "Bottentrål", "Välivesitrooli": "Flyttrål", "Pohjaparitrooli": "Parbottentrål", "Välivesiparitrooli": "Parflyttrål",
  "Kurenuotta": "Ringnot", "Tanskalainen nuotta": "Snurrevad", "Pitkäsiima": "Långrev", "Vetosiima": "Släplina", "Käsisiima tai vapaväline": "Handlina eller spöredskap",
};
const englishHeadings = { Pyyntialue: "Catch area", Pyyntimenetelmä: "Fishing gear", "Ravun koko": "Crayfish size", Pyyntipäivä: "Catch date", Pakastettu: "Frozen", "Parasta ennen": "Best before", "Viimeinen käyttöpäivä": "Use by", "Kaupallisen kalastajan tunnus": "Commercial fisher ID", Säilytys: "Storage", Toimittaja: "Supplier", Paino: "Weight", Kpl: "pcs", Määrä: "Quantity" };
const englishForms = { "": "", perattu: "gutted", "perattu, päätön": "gutted, headless", avattu: "gutted", suomustettu: "scaled", filee: "fillet", "nahallinen filee": "skin-on fillet", "suomustettu nahallinen filee": "scaled skin-on fillet", "nahaton filee": "skinless fillet", nyljetty: "skinned", mäti: "roe", jauhettu: "minced" };
const englishStates = { fresh: "Fresh", frozen: "Frozen", cooked: "Cooked and chilled", live: "Live" };
const englishStorage = { "-18 °C tai kylmemmässä": "-18 °C or colder", "0–3 °C": "0–3 °C", "Enintään 8 °C, viileässä ja kosteassa": "At most 8 °C, cool and moist", "0–2 °C": "0–2 °C" };
const englishGearVariants = {
  Merta: "Crayfish trap", Muikkuverkko: "Vendace net", "Nuotta, korkeus yli 10 m": "Seine, height over 10 m", "Nuotta, korkeus alle 10 m": "Seine, height under 10 m",
  "Verkko, solmuväli alle 25 mm": "Net, mesh size under 25 mm", "Verkko, solmuväli 25 - 40 mm": "Net, mesh size 25–40 mm", "Verkko, solmuväli 41 - 54 mm": "Net, mesh size 41–54 mm", "Verkko, solmuväli yli 54 mm": "Net, mesh size over 54 mm",
  "Rysä / paunetti, korkeus yli 1,5 m": "Fyke net / pound net, height over 1.5 m", "Rysä / paunetti, korkeus alle 1,5 m": "Fyke net / pound net, height under 1.5 m",
  "Hoitokalastus troolilla": "Fisheries management fishing with trawl", "Hoitokalastus nuotalla": "Fisheries management fishing with seine", "Hoitokalastus rysällä, paunetilla, merralla ja katiskalla": "Fisheries management fishing with traps", "Hoitokalastus muulla pyydyksellä": "Fisheries management fishing with other gear",
  "Ankkuroitu verkko": "Set gillnet", Ajoverkko: "Driftnet", "Verkko, tarkentamaton": "Unspecified net", "Paunetti / isorysä": "Pound net / large fyke net", "Katiska tai muu suljettu pyydys": "Fish trap or other closed trap", Pohjatrooli: "Bottom trawl", Välivesitrooli: "Midwater trawl", Pohjaparitrooli: "Bottom pair trawl", Välivesiparitrooli: "Midwater pair trawl", Kurenuotta: "Purse seine", "Tanskalainen nuotta": "Danish seine", Pitkäsiima: "Longline", Vetosiima: "Trolling line", "Käsisiima tai vapaväline": "Handline or rod",
};
export const catchLabelHeading = (heading, bilingual) => bilingual === "en" ? (englishHeadings[heading] || heading) : bilingual === "sv" ? (headings[heading]?.split(" / ")[1] || heading) : bilingual ? (headings[heading] || heading) : heading;

export function englishCatchLabel(label) {
  const original = String(label.species || "").trim();
  const form = String(label.productForm || "").toLocaleLowerCase("fi-FI");
  const base = form ? original.split(/,\s*/)[0] : original;
  const species = displaySpeciesName(base, "en");
  const gear = label.gearType ? (englishGearVariants[label.gearType] || displayGearName(label.gearType, "en")) : "";
  const missing = [];
  if (!base || base.toLocaleLowerCase("fi") === "muu" || species === base || !(form in englishForms)) missing.push("kalalaji tai käsittelymuoto");
  if (label.gearType && gear === label.gearType) missing.push("pyydys");
  if (!englishStates[label.productState] || !englishStorage[label.storageText]) missing.push("tuotteen tila tai säilytys");
  if (!["makea", "meri"].includes(label.waterType)) missing.push("vesialueen tyyppi");
  if (missing.length) return { label, missing };
  const source = label.waterType === "makea" ? "Caught in freshwater" : "Caught at sea";
  return { missing, label: { ...label, bilingual: "en", species: species + (form ? `, ${englishForms[form]}` : ""), gearType: gear, catchArea: label.waterType === "makea" ? String(label.catchArea || "").replace(/^Suomi\b/i, "Finland") : label.catchArea, harvestSourceText: source, productionMethodText: source, productStateText: `Product condition: ${englishStates[label.productState]}`, storageText: englishStorage[label.storageText], refreezeWarningText: label.refreezeWarningText ? "Do not refreeze after thawing." : "" } };
}

export function bilingualCatchLabel(label) {
  const original = String(label.species || "").trim();
  const parts = original.split(/,\s*/);
  const form = String(label.productForm || "").toLocaleLowerCase("fi-FI");
  const base = form ? parts[0] : original;
  const swedishSpecies = displaySpeciesName(base, "sv");
  const swedishGear = label.gearType ? (swedishGearVariants[label.gearType] || displayGearName(label.gearType, "sv")) : "";
  const missing = [];
  if (!base || base.toLocaleLowerCase("fi") === "muu" || swedishSpecies === base || !(form in forms)) missing.push("kalalaji tai käsittelymuoto");
  if (label.gearType && swedishGear === label.gearType && !["Trooli"].includes(label.gearType)) missing.push("pyydys");
  if (!state[label.productState] || !storage[label.storageText]) missing.push("tuotteen tila tai säilytys");
  if (!['makea', 'meri'].includes(label.waterType)) missing.push("vesialueen tyyppi");
  if (missing.length) return { label, missing };
  const suffix = form ? `, ${forms[form]}` : "";
  const translatedName = `${swedishSpecies}${suffix}`;
  const area = label.waterType === "makea" && /^Suomi\b/i.test(label.catchArea || "") ? label.catchArea.replace(/^Suomi\b/i, "Suomi / Finland") : label.catchArea;
  return { missing, label: { ...label, bilingual: true, species: `${original} / ${translatedName}`, catchArea: area, gearType: label.gearType && swedishGear !== label.gearType ? `${label.gearType} / ${swedishGear}` : label.gearType, harvestSourceText: label.waterType === "makea" ? "Pyydetty makeasta vedestä / Fångad i sötvatten" : "Pyydetty merestä / Fångad i havet", productionMethodText: label.waterType === "makea" ? "Pyydetty makeasta vedestä / Fångad i sötvatten" : "Pyydetty merestä / Fångad i havet", productStateText: `${label.productStateText} / Produktens tillstånd: ${state[label.productState]}`, storageText: storage[label.storageText] === label.storageText ? label.storageText : `${label.storageText} / ${storage[label.storageText]}`, refreezeWarningText: label.refreezeWarningText ? `${label.refreezeWarningText} Får inte frysas om efter upptining.` : "" } };
}

export function swedishCatchLabel(label) {
  const result = bilingualCatchLabel(label);
  if (result.missing.length) return result;
  const translated = result.label;
  const swedishPart = (value) => String(value || "").split(" / ").at(-1);
  const area = label.waterType === "makea" ? String(label.catchArea || "").replace(/^Suomi\b/i, "Finland") : label.catchArea;
  return { missing: [], label: { ...translated, bilingual: "sv", species: swedishPart(translated.species), catchArea: area, gearType: label.gearType ? (swedishGearVariants[label.gearType] || displayGearName(label.gearType, "sv")) : "", harvestSourceText: swedishPart(translated.harvestSourceText), productionMethodText: swedishPart(translated.productionMethodText), productStateText: `Produktens tillstånd: ${state[label.productState]}`, storageText: storage[label.storageText], refreezeWarningText: label.refreezeWarningText ? "Får inte frysas om efter upptining." : "" } };
}
