export const NUTRITION_FIELDS = [
  { key: "energyKj", label: "Energia (kJ)", unit: "kJ" },
  { key: "energyKcal", label: "Energia (kcal)", unit: "kcal" },
  { key: "fat", label: "Rasva (g)", unit: "g" },
  { key: "saturatedFat", label: "josta tyydyttynyttä rasvaa (g)", unit: "g" },
  { key: "carbohydrates", label: "Hiilihydraatit (g)", unit: "g" },
  { key: "sugars", label: "joista sokereita (g)", unit: "g" },
  { key: "protein", label: "Proteiini (g)", unit: "g" },
  { key: "salt", label: "Suola (g)", unit: "g" },
];

// Do not infer values across OCR columns: misplaced numbers are worse than empty fields.
export function extractNutritionValues(text) {
  const output = {};
  const rules = [
    ["saturatedFat", /^(?:(?:josta|joista|varav|of which)\s+)?(?:tyydyttyn|mättat|saturated)/i, "g"],
    ["sugars", /^(?:(?:joista|varav|of which)\s+)?(?:sokereit|sokerit|sockerarter|sugars)/i, "g"],
    ["protein", /^(?:proteiin|protein)/i, "g"],
    ["carbohydrates", /^(?:hiilihydraat|kolhydrat|carbohydrate)/i, "g"],
    ["salt", /^(?:suola|salt)/i, "g"],
    ["fat", /^(?:rasva|fett|fat\b)/i, "g"],
  ];
  for (const raw of String(text || "").split(/\r?\n/)) {
    const line = raw.trim();
    const energy = line.match(/^(?:energia|energi|energy)/i);
    if (energy) {
      const remainder = line.slice(energy.index + energy[0].length).replace(/(?:per|\/|kohden)\s*100\s*g\b/ig, "");
      for (const [key, unit] of [["energyKj", "kJ"], ["energyKcal", "kcal"]]) {
        const match = remainder.match(new RegExp(`(?:^|\\s)([<≤]?\\s*\\d+(?:[.,]\\d+)?)\\s*${unit}\\b`, "i"));
        if (match && !output[key]) output[key] = match[1].replace(/\s/g, "");
      }
      continue;
    }
    const matched = rules.find(([, pattern]) => pattern.test(line));
    if (!matched) continue;
    const [key, pattern, unit] = matched;
    const label = line.match(pattern);
    const remainder = line.slice(label.index + label[0].length).replace(/(?:per|\/|kohden)\s*100\s*g\b/ig, "");
    const match = remainder.match(new RegExp(`(?:^|\\s)([<≤]?\\s*\\d+(?:[.,]\\d+)?)\\s*${unit}\\b`, "i"));
    if (match && !output[key]) output[key] = match[1].replace(/\s/g, "");
  }
  return output;
}

export function mergeNutritionValues(existing, suggestions) {
  const result = { ...existing };
  for (const field of NUTRITION_FIELDS) {
    if (!String(result[field.key] || "").trim() && suggestions[field.key]) result[field.key] = suggestions[field.key];
  }
  return result;
}

export function formatNutritionValues(values, reference) {
  const lines = NUTRITION_FIELDS.filter(({ key }) => String(values[key] || "").trim()).map(({ key, label, unit }) => `${label.replace(/ \((?:kJ|kcal|g)\)$/, "")}: ${String(values[key]).trim()} ${unit}`);
  return lines.length ? [`Ravintoarvot${String(reference || "").trim() ? ` / ${String(reference).trim()}` : ""}:`, ...lines].join("\n") : "";
}
