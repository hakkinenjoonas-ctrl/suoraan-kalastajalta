// OCR is an aid to data entry, not a source of verified product information.
// Only copy explicitly labelled values; never infer an allergen-free product.
const FIELDS = [
  ["productName", /^(?:tuotteen\s+nimi|produktnamn|product\s+name)\s*[:：]\s*(.+)$/i],
  ["ingredients", /^(?:ainesosat|ingredienser|ingredients)\s*[:：]\s*(.+)$/i],
  ["allergens", /^(?:allergeenit|allergener|allergens)\s*[:：]\s*(.+)$/i],
  ["storage", /^(?:säilytys(?:ohje)?|förvaring|storage)\s*[:：]\s*(.+)$/i],
  ["manufacturer", /^(?:valmistaja|tillverkare|manufacturer)\s*[:：]\s*(.+)$/i],
  ["netQuantity", /^(?:nettopaino|nettovikt|net\s+weight)\s*[:：]\s*(.+)$/i],
];

export function extractProductLabelSuggestions(text) {
  const result = {};
  const lines = String(text || "").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    for (const [key, pattern] of FIELDS) {
      const match = trimmed.match(pattern);
      if (match && !result[key]) result[key] = match[1].trim();
    }
  }
  const start = lines.findIndex((line) => /(?:^|\s)(?:ravintoarvo(?:t|\s*ilmoitus)?|ravintosisältö|näringsvärde(?:n)?|nutrition(?:al)?\s+(?:information|facts|values?))(?=\s|[:：/]|$)/i.test(line));
  if (start >= 0) {
    const selected = [];
    for (const line of lines.slice(start, start + 16)) {
      const value = line.trim();
      if (!value) { if (selected.length > 1) break; continue; }
      if (selected.length && /^(?:ainesosat|ingredienser|ingredients|allergeenit|allergener|allergens|säilytys|förvaring|storage|valmistaja|tillverkare|manufacturer|nettopaino|nettovikt)\s*[:：]/i.test(value)) break;
      selected.push(value);
    }
    if (selected.length > 1 || /\d/.test(selected[0] || "")) result.nutritionInformation = selected.join("\n");
  }
  return result;
}

export function appendRecognizedLabelText(existing, recognized) {
  const current = String(existing || "").trim();
  const text = String(recognized || "").trim();
  if (!text || current.includes(text)) return current;
  return [current, `Etiketistä tunnistettu teksti (tarkista):\n${text}`].filter(Boolean).join("\n\n");
}

export function mergeProductLabelInfo(existing, values) {
  const current = String(existing || "").trim();
  const candidates = [["Ainesosat", values.ingredients], ["Allergeenit", values.allergens], ["Nettopaino", values.netQuantity], ["Säilytys", values.storage], ["Valmistaja", values.manufacturer]];
  const headings = new Set(current.split(/\r?\n/).map((line) => line.split(":", 1)[0].trim().toLocaleLowerCase("fi-FI")));
  const additions = candidates.filter(([heading, value]) => value && !headings.has(heading.toLocaleLowerCase("fi-FI"))).map(([heading, value]) => `${heading}: ${value}`);
  return [current, ...additions].filter(Boolean).join("\n");
}
