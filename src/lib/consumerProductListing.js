// An independent product listing is not a catch entry. Never update catch stock
// implicitly when it is created; source and inventory must be reviewed separately.
const CATEGORIES = new Set(["food", "pet_food", "other"]);
const PAYMENT_METHODS = new Set(["MobilePay", "Korttimaksu", "Käteinen", "Tilisiirto", "Lasku"]);
const decimal = (value) => Number(String(value ?? "").trim().replace(",", "."));
const text = (value) => String(value ?? "").trim();

export function validateConsumerProductDraft(draft, now = new Date()) {
  const errors = {};
  const name = text(draft.productName);
  const category = text(draft.category);
  const price = decimal(draft.price);
  const quantity = Number(draft.quantity);
  const taxRate = decimal(draft.vatPercent);
  const start = new Date(draft.pickupStart);
  const end = new Date(draft.pickupEnd);
  const deadline = new Date(draft.orderDeadline);
  const methods = Array.isArray(draft.paymentMethods) ? [...new Set(draft.paymentMethods)] : [];

  if (!name || name.length > 160) errors.productName = "Anna tuotteen nimi (enintään 160 merkkiä).";
  if (!CATEGORIES.has(category)) errors.category = "Valitse tuoteryhmä.";
  if (!(price > 0 && Number.isFinite(price))) errors.price = "Anna tuotteen hinta.";
  if (!Number.isSafeInteger(quantity) || quantity < 1) errors.quantity = "Anna myytävä määrä kokonaislukuina.";
  if (text(draft.vatPercent) === "" || !Number.isFinite(taxRate) || taxRate < 0 || taxRate > 100) errors.vatPercent = "Anna tuotteeseen sovellettava ALV-prosentti.";
  if (!text(draft.pickupMunicipality)) errors.pickupMunicipality = "Anna noutopaikkakunta.";
  if (!text(draft.pickupLocation)) errors.pickupLocation = "Anna noutopaikka.";
  if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()) || end <= start) errors.pickupStart = "Anna noudon alkamis- ja päättymisaika.";
  if (!Number.isFinite(deadline.getTime()) || deadline <= now || deadline > start) errors.orderDeadline = "Tilausten määräajan on oltava tulevaisuudessa ja viimeistään noudon alussa.";
  if (!methods.length || methods.some((value) => !PAYMENT_METHODS.has(value))) errors.paymentMethods = "Valitse vähintään yksi sallittu maksutapa.";
  if (category === "food" && !text(draft.foodInformationFi)) errors.foodInformationFi = "Täydennä kuluttajalle annettavat tuotetiedot suomeksi.";
  if (category === "food" && !text(draft.foodInformationSv)) errors.foodInformationSv = "Täydennä kuluttajalle annettavat tuotetiedot ruotsiksi.";
  if (category === "pet_food" && !text(draft.petFoodInformation)) errors.petFoodInformation = "Täydennä lemmikkituotteen tiedot ja käyttötarkoitus.";
  const nutrition = Object.values(draft.nutritionValues || {}).map(text).filter(Boolean);
  if (nutrition.length && !text(draft.nutritionReference)) errors.nutritionReference = "Ilmoita, mitä määrää ravintoarvot koskevat, esimerkiksi 100 g.";
  if (nutrition.some((value) => !/^[<≤]?\s*\d+(?:[.,]\d+)?$/.test(value))) errors.nutritionValues = "Tarkista ravintoarvot: kirjoita kenttiin vain lukuarvo ilman yksikköä.";
  if (!draft.detailsReviewed) errors.detailsReviewed = "Tarkista tuotetiedot ennen julkaisua.";
  return errors;
}
