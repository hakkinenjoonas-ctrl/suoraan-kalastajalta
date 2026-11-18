export function parseMixedCounterOfferMessage(message) {
  const text = String(message || "").trim();
  const lines = text.split(/\r?\n/);
  if (!/^Lajikohtainen vastatarjous:\s*$/i.test(lines[0] || "")) return { prices: [], message: text };
  const prices = [];
  let index = 1;
  while (index < lines.length && lines[index].trim()) {
    const match = lines[index].trim().match(/^-\s+(.+?):\s*([0-9]+(?:[.,][0-9]+)?)\s*€\s*\/\s*(kg|kpl)\s*$/i);
    if (!match) return { prices: [], message: text };
    prices.push({ species: match[1].trim(), price: Number(match[2].replace(",", ".")), unit: match[3].toLowerCase() });
    index += 1;
  }
  if (!prices.length) return { prices: [], message: text };
  return { prices, message: lines.slice(index).join("\n").trim() };
}

export function getMixedAcceptedPrices(offer) {
  const countered = offer?.counter_price_per_kg !== null && offer?.counter_price_per_kg !== undefined && offer?.counter_price_per_kg !== "";
  const counterPrices = parseMixedCounterOfferMessage(offer?.buyer_message).prices;
  return String(offer?.species_summary || "").split(/\r?\n/).map((line) => line.trim()).filter(Boolean).map((line) => {
    const [description] = line.split(/\s*·\s*/);
    const species = (description.split(":")[0] || "").trim();
    const original = line.match(/Hinta(?:\s+ALV\s+0\s*%)?\s+([0-9]+(?:[.,][0-9]+)?)\s*€\s*\/\s*(kg|kpl)/i);
    const counter = counterPrices.find((row) => row.species.toLocaleLowerCase("fi-FI") === species.toLocaleLowerCase("fi-FI"));
    const price = countered ? counter?.price : original ? Number(original[1].replace(",", ".")) : null;
    const unit = countered ? counter?.unit : original?.[2]?.toLowerCase();
    return { description, species, price: price ?? null, unit: unit || "" };
  });
}

export function formatMixedAcceptedEmailSummary(offer) {
  return getMixedAcceptedPrices(offer).map((row) => {
    if (row.price == null || !row.unit) return `${row.description} · Hyväksytty hinta ei saatavilla`;
    const format = (value) => value.toLocaleString("fi-FI", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return `${row.description} · Hinta ALV 0 % ${format(row.price)} € / ${row.unit} · Hinta sis. ALV 13,5 % ${format(row.price * 1.135)} € / ${row.unit}`;
  }).join("\n");
}
