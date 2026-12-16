// A template describes a product, never the stock or dates of a previous sale.
const PRODUCT_FIELDS = ["productName", "category", "packagingType", "allergensFi", "allergensSv", "description", "nutritionReference", "foodInformationFi", "foodInformationSv", "price", "vatPercent", "unitLabel", "saleQuantityMode"];
export function productTemplateData(draft = {}) {
  const data = Object.fromEntries(PRODUCT_FIELDS.map((key) => [key, typeof draft[key] === "string" ? draft[key] : ""]));
  data.category = data.category === "other" ? "other" : "food";
  data.saleQuantityMode = data.saleQuantityMode === "kg" ? "kg" : "unit";
  data.nutritionValues = Object.fromEntries(["energyKj", "energyKcal", "fat", "saturatedFat", "carbohydrates", "sugars", "protein", "salt"].map((key) => [key, String(draft.nutritionValues?.[key] ?? "")]));
  return data;
}
export function applyProductTemplate(data) {
  return { ...productTemplateData(data), quantity: "", pickupStart: "", pickupEnd: "", orderDeadline: "", detailsReviewed: false };
}
