// An independent product listing is not a catch entry. Never update catch stock
// implicitly when it is created; source and inventory must be reviewed separately.
const CATEGORIES = new Set(["food", "pet_food", "other"]);
const PAYMENT_METHODS = new Set(["MobilePay", "Korttimaksu", "Käteinen", "Tilisiirto", "Lasku"]);
const decimal = (value) => Number(String(value ?? "").trim().replace(",", "."));
const text = (value) => String(value ?? "").trim();

const localInputDate = (date) => {
  const pad = (number) => String(number).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

export function previousPickupDefaults(listing, now = new Date()) {
  if (!listing) return {};
  const defaults = { pickupMunicipality: listing.municipality || "", pickupLocation: listing.pickup_location || "" };
  if (!listing.pickup_start || !listing.pickup_end || !listing.order_deadline) return defaults;
  const start = new Date(listing.pickup_start);
  const end = new Date(listing.pickup_end);
  const deadline = new Date(listing.order_deadline);
  if ([start, end, deadline].some((date) => !Number.isFinite(date.getTime())) || end <= start || deadline > start) return defaults;
  // Keep the previous schedule only if it can still be used. Otherwise suggest
  // the same times tomorrow, retaining the relative pickup and deadline days.
  if (deadline <= now) {
    const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const oldDay = new Date(start.getFullYear(), start.getMonth(), start.getDate());
    const dayShift = Math.round((Date.UTC(tomorrow.getFullYear(), tomorrow.getMonth(), tomorrow.getDate()) - Date.UTC(oldDay.getFullYear(), oldDay.getMonth(), oldDay.getDate())) / 86400000);
    for (const date of [start, end, deadline]) date.setDate(date.getDate() + dayShift);
    if (deadline <= now) return defaults;
  }
  return { ...defaults, pickupStart: localInputDate(start), pickupEnd: localInputDate(end), orderDeadline: localInputDate(deadline) };
}

export function validateConsumerProductDraft(draft, now = new Date()) {
  const errors = {};
  const name = text(draft.productName);
  const category = text(draft.category);
  const price = decimal(draft.price);
  const quantity = decimal(draft.quantity);
  const taxRate = decimal(draft.vatPercent);
  const start = new Date(draft.pickupStart);
  const end = new Date(draft.pickupEnd);
  const deadline = new Date(draft.orderDeadline);
  const methods = Array.isArray(draft.paymentMethods) ? [...new Set(draft.paymentMethods)] : [];

  if (!name || name.length > 160) errors.productName = "Anna tuotteen nimi (enintään 160 merkkiä).";
  if (!CATEGORIES.has(category)) errors.category = "Valitse tuoteryhmä.";
  if (category === "food" && !["packed", "unpacked"].includes(draft.packagingType)) errors.packagingType = "Valitse, onko elintarvike valmiiksi pakattu.";
  if (category === "food" && draft.packagingType === "packed" && (!text(draft.allergensFi) || !text(draft.allergensSv))) errors.allergens = "Ilmoita pakatun tuotteen allergeenit suomeksi ja ruotsiksi. Jos niitä ei ole, kirjoita se molemmilla kielillä.";
  if (!text(draft.unitLabel)) errors.unitLabel = "Anna myyntiyksikkö tai pakkauskoko.";
  if (!(price > 0 && Number.isFinite(price))) errors.price = "Anna tuotteen hinta.";
  if (draft.saleQuantityMode === "kg") {
    if (!Number.isFinite(quantity) || quantity < 0.1 || !Number.isSafeInteger(Math.round(quantity * 10)) || Math.abs(quantity * 10 - Math.round(quantity * 10)) > 1e-8) errors.quantity = "Anna myytävä määrä 0,1 kg:n tarkkuudella.";
    if (Number.isFinite(price) && Math.abs(price * 100 - Math.round(price * 100)) > 1e-8) errors.price = "Anna kilohinta sentin tarkkuudella.";
  } else if (!Number.isSafeInteger(quantity) || quantity < 1) errors.quantity = "Anna myytävä määrä kokonaislukuina.";
  if (text(draft.vatPercent) === "" || !Number.isFinite(taxRate) || taxRate < 0 || taxRate > 100) errors.vatPercent = "Anna tuotteeseen sovellettava ALV-prosentti.";
  if (!text(draft.pickupMunicipality)) errors.pickupMunicipality = "Anna noutopaikkakunta.";
  if (!text(draft.pickupLocation)) errors.pickupLocation = "Anna noutopaikka.";
  if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()) || end <= start) errors.pickupStart = "Anna noudon alkamis- ja päättymisaika.";
  if (!Number.isFinite(deadline.getTime()) || deadline <= now || deadline > start) errors.orderDeadline = "Tilausten määräajan on oltava tulevaisuudessa ja viimeistään noudon alussa.";
  if (!methods.length || methods.some((value) => !PAYMENT_METHODS.has(value))) errors.paymentMethods = "Valitse vähintään yksi sallittu maksutapa.";
  if (category === "pet_food" && !text(draft.petFoodInformation)) errors.petFoodInformation = "Täydennä lemmikkituotteen tiedot ja käyttötarkoitus.";
  const nutrition = Object.values(draft.nutritionValues || {}).map(text).filter(Boolean);
  if (nutrition.length && !text(draft.nutritionReference)) errors.nutritionReference = "Ilmoita, mitä määrää ravintoarvot koskevat, esimerkiksi 100 g.";
  if (nutrition.some((value) => !/^[<≤]?\s*\d+(?:[.,]\d+)?$/.test(value))) errors.nutritionValues = "Tarkista ravintoarvot: kirjoita kenttiin vain lukuarvo ilman yksikköä.";
  if (!draft.detailsReviewed) errors.detailsReviewed = "Tarkista tuotetiedot ennen julkaisua.";
  return errors;
}
