import React, { useEffect, useState } from "react";
import { supabase } from "../lib/supabase.js";
import { ALLOWED_AUCTION_IMAGE_TYPES, prepareAuctionImage } from "../lib/auctionImage.js";
import { appendRecognizedLabelText, extractProductLabelSuggestions, mergeProductLabelInfo } from "../lib/productLabelText.js";
import { validateConsumerProductDraft } from "../lib/consumerProductListing.js";
import { CONSUMER_PAYMENT_METHOD_OPTIONS } from "../lib/consumerMarketplace.js";
import { Capacitor, registerPlugin } from "@capacitor/core";
import { invokeEdgeFunctionAuthenticated } from "../services/edgeFunctions.js";
import { extractNutritionValues, formatNutritionValues, mergeNutritionValues, NUTRITION_FIELDS } from "../lib/nutritionLabel.js";
import "./consumer-product-dialog.css";

const ProductLabelText = registerPlugin("ProductLabelText");
async function readLabelImage(file) {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    if (Capacitor.isNativePlatform()) {
      const canvas = document.createElement("canvas");
      const scale = Math.min(1, 1920 / Math.max(bitmap.width, bitmap.height));
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext("2d", { alpha: false });
      if (!context) throw new Error("Kuvan käsittely ei onnistunut.");
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const base64 = canvas.toDataURL("image/jpeg", 0.9).split(",")[1];
      return (await ProductLabelText.recognize({ imageBase64: base64 })).text || "";
    }
    if ("TextDetector" in window) return (await new window.TextDetector().detect(bitmap)).map((item) => item.rawValue).filter(Boolean).join("\n");
    throw new Error("Tämän laitteen tekstintunnistusta ei ole vielä otettu käyttöön. Täytä tiedot käsin.");
  } finally { bitmap.close(); }
}

const initialDraft = {
  productName: "", category: "food", description: "", nutritionValues: {}, nutritionReference: "", foodInformationFi: "", foodInformationSv: "",
  price: "", quantity: "", vatPercent: "", unitLabel: "kpl",
  pickupMunicipality: "", pickupLocation: "", pickupStart: "", pickupEnd: "", orderDeadline: "",
  paymentMethods: [], detailsReviewed: false,
};

export default function ConsumerProductDialog({ profile, onClose, onPublished }) {
  const [draft, setDraft] = useState(initialDraft);
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [publishedId, setPublishedId] = useState("");
  const [ocrTexts, setOcrTexts] = useState(["", ""]);
  const [readingLabel, setReadingLabel] = useState(false);
  const set = (key, value) => setDraft((previous) => ({ ...previous, [key]: value, detailsReviewed: false }));
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  async function chooseImage(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      if (!ALLOWED_AUCTION_IMAGE_TYPES.includes(file.type)) throw new Error("Valitse JPG-, PNG- tai WebP-kuva.");
      const prepared = await prepareAuctionImage(file);
      setImage(prepared);
      setPreview(URL.createObjectURL(prepared));
      setError("");
    } catch (e) { setError(e.message || "Tuotekuvan käsittely epäonnistui."); }
  }

  async function readLabel(event, index) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setReadingLabel(true);
    setError("");
    try {
      const text = await readLabelImage(file);
      const values = extractProductLabelSuggestions(text);
      setOcrTexts((current) => current.map((item, slot) => slot === index ? text : item));
      setDraft((current) => ({ ...current, productName: current.productName || values.productName || "", description: appendRecognizedLabelText(current.description, text), nutritionValues: mergeNutritionValues(current.nutritionValues, extractNutritionValues(text)), foodInformationFi: current.category === "food" ? mergeProductLabelInfo(current.foodInformationFi, values) : current.foodInformationFi, detailsReviewed: false }));
      setError(text ? "" : "Etiketistä ei löytynyt tekstiä. Tarkista kuva tai täytä tiedot käsin.");
    } catch (e) { setError(e?.message || "Etiketin lukeminen epäonnistui. Kokeile selkeämpää kuvaa tai täytä tiedot käsin."); }
    finally { setReadingLabel(false); }
  }

  async function publish(event) {
    event.preventDefault();
    const errors = validateConsumerProductDraft(draft);
    if (Object.keys(errors).length) { setError(Object.values(errors).join(" ")); return; }
    setBusy(true);
    setError("");
    let uploaded = "";
    let listingId = "";
    try {
      if (image) {
        const ext = image.type === "image/png" ? "png" : image.type === "image/webp" ? "webp" : "jpg";
        uploaded = `${profile.id}/${crypto.randomUUID()}.${ext}`;
        const { error: uploadError } = await supabase.storage.from("consumer-listing-images").upload(uploaded, image, { contentType: image.type });
        if (uploadError) throw uploadError;
      }
      const description = [draft.description.trim(), formatNutritionValues(draft.nutritionValues, draft.nutritionReference)].filter(Boolean).join("\n\n");
      const payload = { ...draft, description, price: String(draft.price).replace(",", "."), vatPercent: String(draft.vatPercent).replace(",", "."), pickupStart: new Date(draft.pickupStart).toISOString(), pickupEnd: new Date(draft.pickupEnd).toISOString(), orderDeadline: new Date(draft.orderDeadline).toISOString() };
      const result = await supabase.rpc("publish_consumer_product", { p_data: payload });
      if (result.error) throw result.error;
      listingId = result.data;
      setPublishedId(listingId);
      if (uploaded) {
        const imageUrl = supabase.storage.from("consumer-listing-images").getPublicUrl(uploaded).data.publicUrl;
        const result = await supabase.from("consumer_listings").update({ image_url: imageUrl }).eq("id", listingId).eq("seller_user_id", profile.id).select("id").maybeSingle();
        if (result.error || !result.data) throw new Error("Ilmoitus julkaistiin, mutta kuvaa ei voitu liittää. Tarkista ilmoitus.");
      }
      const { data: sessionData } = await supabase.auth.getSession();
      await invokeEdgeFunctionAuthenticated("notify-consumer-listing", { listingId }, sessionData?.session?.access_token).catch(() => {});
      await onPublished();
    } catch (e) {
      if (uploaded && !listingId) await supabase.storage.from("consumer-listing-images").remove([uploaded]);
      setError(e.message || "Ilmoituksen julkaiseminen epäonnistui.");
    } finally { setBusy(false); }
  }

  const field = (key, label, type = "text", props = {}) => <label style={{ display: "grid", gap: 5 }}><span>{label}</span><input type={type} value={draft[key]} onChange={(e) => set(key, e.target.value)} {...props} /></label>;
  const area = (key, label, minRows = 4) => {
    const rows = Math.min(16, Math.max(minRows, String(draft[key] || "").split("\n").reduce((total, line) => total + Math.max(1, Math.ceil(line.length / 55)), 0)));
    return <label style={{ display: "grid", gap: 5 }}><span>{label}</span><textarea rows={rows} value={draft[key]} onChange={(e) => set(key, e.target.value)} /></label>;
  };
  return <div role="dialog" aria-modal="true" aria-label="Uusi myynti-ilmoitus" className="product-dialog-overlay">
    <form onSubmit={publish} className="product-dialog">
      <header className="product-dialog-header"><div><span className="product-dialog-kicker">KULUTTAJAMYYNTI</span><h2>Uusi myynti-ilmoitus</h2><p>Myy esimerkiksi mätiä tai muita tuotteita.</p></div><button type="button" className="product-dialog-close" onClick={onClose} disabled={busy} aria-label="Sulje">×</button></header>
      <div className="product-dialog-info">Kuluttajamyynnin komissio on ilmaisversiossa 8 % ja Premiumissa 5 % verottomasta myynnistä. Komissioon lisätään ALV.</div>
      <section className="product-dialog-section"><h3>Tuotteen tiedot</h3>
      <label>Tuoteryhmä <select value={draft.category} onChange={(e) => set("category", e.target.value)}><option value="food">Elintarvike</option><option value="other">Muu tuote</option></select></label>
      <fieldset className="product-dialog-scan">
        <legend>Lue tuotetiedot etiketistä</legend>
        <p>Lue halutessasi pakkauksen etu- ja takapuoli. Tarkista tunnistetut tiedot ennen julkaisua.</p>
        {["Kuva 1 – esimerkiksi etupuoli", "Kuva 2 – esimerkiksi takapuoli"].map((label, index) => <div key={label} className="product-dialog-scan-slot">
          <strong>{label}</strong>{ocrTexts[index] ? <span className="product-dialog-scan-status">Teksti luettu</span> : null}
          <div className="product-dialog-file-actions">
            <label className="product-dialog-file-button">Ota kuva <input aria-label={`Ota kuva etiketistä ${index + 1}`} type="file" accept="image/*" capture="environment" disabled={readingLabel} onChange={(event) => readLabel(event, index)} /></label>
            <label className="product-dialog-file-button">Valitse kuva tai tiedosto <input aria-label={`Valitse kuva tai tiedosto etiketistä ${index + 1}`} type="file" accept="image/*" disabled={readingLabel} onChange={(event) => readLabel(event, index)} /></label>
          </div>
          {ocrTexts[index] ? <label>Tunnistettu teksti – tarkista ja kopioi tarvittavat tiedot<textarea rows="4" value={ocrTexts[index]} onChange={(event) => setOcrTexts((current) => current.map((item, slot) => slot === index ? event.target.value : item))} /></label> : null}
        </div>)}
        {readingLabel ? <p role="status">Luetaan etiketin tekstiä…</p> : null}
      </fieldset>
      {field("productName", "Tuotteen nimi")}{area("description", "Lisätiedot kuluttajalle (myös tunnistettu teksti)", 8)}
      <fieldset className="product-dialog-nutrition"><legend>Ravintoarvot</legend>
        <p>Täydennä tai tarkista etiketistä tunnistetut arvot. Epäselviä arvoja ei täytetä automaattisesti.</p>
        {field("nutritionReference", "Arvot ilmoitettu määrää kohti (esim. 100 g)")}
        <div className="product-dialog-nutrition-grid">{NUTRITION_FIELDS.map(({ key, label }) => <label key={key}><span>{label}</span><input inputMode="decimal" value={draft.nutritionValues[key] || ""} onChange={(e) => setDraft((current) => ({ ...current, nutritionValues: { ...current.nutritionValues, [key]: e.target.value }, detailsReviewed: false }))} /></label>)}</div>
      </fieldset>
      {draft.category === "food" ? <><p className="product-dialog-info">Tarkista pakkauksesta kaikki tuotetta koskevat pakolliset tiedot, erityisesti allergioita aiheuttavat ainesosat. Tunnistus voi tehdä virheitä. Pakattujen elintarvikkeiden tiedot tarvitaan pääsääntöisesti suomeksi ja ruotsiksi ennen varausta.</p>{area("foodInformationFi", "Tuotetiedot suomeksi (ainesosat, allergeenit, määrä ja säilytys)")}{area("foodInformationSv", "Tuotetiedot ruotsiksi / Produktinformation på svenska")}</> : null}
      <fieldset className="product-dialog-scan">
        <legend>Tuotekuva</legend>
        <p>Lisää kuva, jonka kuluttaja näkee myynti-ilmoituksessa.</p>
        <div className="product-dialog-file-actions">
          <label className="product-dialog-file-button">Ota kuva <input aria-label="Ota tuotekuva" type="file" accept="image/jpeg,image/png,image/webp" capture="environment" onChange={chooseImage} /></label>
          <label className="product-dialog-file-button">Valitse kuva tai tiedosto <input aria-label="Valitse tuotekuva" type="file" accept="image/jpeg,image/png,image/webp" onChange={chooseImage} /></label>
        </div>
        {preview ? <img src={preview} alt="Tuotekuvan esikatselu" className="product-dialog-product-preview" /> : null}
      </fieldset></section>
      <section className="product-dialog-section"><h3>Hinta ja myyntimäärä</h3>
      {field("unitLabel", "Myyntiyksikkö, esimerkiksi 200 g purkki")}{field("price", "Hinta euroa / yksikkö, sisältäen ALV", "text", { inputMode: "decimal" })}{field("quantity", "Myytävä määrä", "number", { min: 1, step: 1 })}{field("vatPercent", "Tuotteen ALV %", "text", { inputMode: "decimal" })}
      </section><section className="product-dialog-section"><h3>Nouto ja maksaminen</h3>
      {field("pickupMunicipality", "Noutopaikkakunta")}{field("pickupLocation", "Noutopaikka ja osoite")}{field("pickupStart", "Noudettavissa alkaen", "datetime-local")}{field("pickupEnd", "Noudettavissa asti", "datetime-local")}{field("orderDeadline", "Tilaukset viimeistään", "datetime-local")}
      <fieldset className="product-dialog-payment"><legend>Maksutavat</legend>{CONSUMER_PAYMENT_METHOD_OPTIONS.map((option) => { const value = typeof option === "string" ? option : option.value; return <label key={value}><input type="checkbox" checked={draft.paymentMethods.includes(value)} onChange={(e) => set("paymentMethods", e.target.checked ? [...draft.paymentMethods, value] : draft.paymentMethods.filter((item) => item !== value))} /> {typeof option === "string" ? option : option.label}</label>; })}</fieldset></section>
      <label className="product-dialog-review"><input type="checkbox" checked={draft.detailsReviewed} onChange={(e) => setDraft((current) => ({ ...current, detailsReviewed: e.target.checked }))} /> Olen tarkistanut tuotetiedot, mahdolliset allergeenit, hinnan ja tuotetta koskevat myyntiedellytykset.</label>
      {error ? <div role="alert" className="product-dialog-error">{error}</div> : null}
      <div className="product-dialog-actions"><button type="submit" className="product-dialog-submit" disabled={busy || Boolean(publishedId)}>{busy ? "Julkaistaan…" : publishedId ? "Ilmoitus julkaistu" : "Julkaise ilmoitus"}</button> <button type="button" className="product-dialog-cancel" disabled={busy} onClick={onClose}>{publishedId ? "Sulje" : "Peruuta"}</button></div>
    </form>
  </div>;
}
