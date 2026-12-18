import { expect, it } from "vitest";
import { displayCatchText } from "./i18n.jsx";
import { CONSUMER_PAYMENT_METHOD_OPTIONS } from "./consumerMarketplace.js";
import { NUTRITION_FIELDS } from "./nutritionLabel.js";

// Check literal translation calls without importing or mounting the app.
const sources = import.meta.glob(["../App.jsx", "../components/*.jsx", "../public/ConsumerApp.jsx", "!../components/*.test.jsx"], { query: "?raw", import: "default", eager: true });
const literals = new Set([
  ...CONSUMER_PAYMENT_METHOD_OPTIONS,
  ...NUTRITION_FIELDS.map(field => field.label),
  "Pyydetty merestä", "Pyydetty sisävesiltä", "Luonnonvarainen, pyydetty kala",
  "Varaus on vastaanotettu ja tallennettu Omiin varauksiin.",
  "Varaus on vastaanotettu. Saat varausvahvistuksen sähköpostiisi.",
]);
for (const source of Object.values(sources)) {
  for (const match of source.matchAll(/\b(?:displayCatchText\(|displayCatchTemplate\(locale,\s*|(?<!\.)text\()"([^"\n]+)"/g)) {
    if (/[a-zäö]{2}/i.test(match[1])) literals.add(match[1]);
  }
}
it.each(["sv", "en"])("provides %s translations for static app labels and preserves placeholders", locale => {
  const unchanged = new Set(["MobilePay", "Min kg", "Max kg"]);
  const missing = [];
  for (const label of literals) {
    const translated = displayCatchText(label, locale);
    if (!translated || (label === translated && !unchanged.has(label))) missing.push(label);
    if (label.includes("{")) expect(translated.match(/\{\d+\}/g)?.sort(), label).toEqual(label.match(/\{\d+\}/g)?.sort());
  }
  expect(missing).toEqual([]);
});
