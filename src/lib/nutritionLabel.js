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

export function formatNutritionValues(values, reference) {
  const lines = NUTRITION_FIELDS.filter(({ key }) => String(values[key] || "").trim()).map(({ key, label, unit }) => `${label.replace(/ \((?:kJ|kcal|g)\)$/, "")}: ${String(values[key]).trim()} ${unit}`);
  return lines.length ? [`Ravintoarvot${String(reference || "").trim() ? ` / ${String(reference).trim()}` : ""}:`, ...lines].join("\n") : "";
}
