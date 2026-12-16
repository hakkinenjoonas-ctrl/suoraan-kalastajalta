import { nextConsumerProductDraft } from "../lib/consumerSellerProducts.js";
import React, { useEffect, useRef, useState } from "react";
import { displayCatchText, useI18n } from "../lib/i18n.jsx";
import { supabase } from "../lib/supabase.js";
import { ALLOWED_AUCTION_IMAGE_TYPES, prepareAuctionImage } from "../lib/auctionImage.js";
import { productTemplateData, applyProductTemplate } from "../lib/consumerProductTemplates.js";
import { previousPickupDefaults, validateConsumerProductDraft } from "../lib/consumerProductListing.js";
import { CONSUMER_PAYMENT_METHOD_OPTIONS } from "../lib/consumerMarketplace.js";
import { invokeEdgeFunctionAuthenticated } from "../services/edgeFunctions.js";
import { formatNutritionValues, NUTRITION_FIELDS } from "../lib/nutritionLabel.js";
import "./consumer-product-dialog.css";

function readImagePreview(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Tuotekuvan esikatselu epäonnistui."));
    reader.onerror = () => reject(new Error("Tuotekuvan lukeminen epäonnistui."));
    reader.readAsDataURL(file);
  });
}
const initialDraft = {
  productName: "", category: "food", packagingType: "", allergensFi: "", allergensSv: "", description: "", nutritionValues: {}, nutritionReference: "", foodInformationFi: "", foodInformationSv: "",
  price: "", quantity: "", vatPercent: "", unitLabel: "", saleQuantityMode: "unit",
  pickupMunicipality: "", pickupLocation: "", pickupStart: "", pickupEnd: "", orderDeadline: "",
  paymentMethods: [], detailsReviewed: false,
};

export default function ConsumerProductDialog({ profile, previousListing, onClose, onPublished }) {
  const { locale } = useI18n();
  const text = (value) => displayCatchText(value, locale);
  const [draft, setDraft] = useState(() => ({ ...initialDraft, ...previousPickupDefaults(previousListing) }));
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [publishedId, setPublishedId] = useState("");
  const [templates, setTemplates] = useState([]);
  const [selectedTemplate, setSelectedTemplate] = useState("");
  const [templateImageUrl, setTemplateImageUrl] = useState("");
  const [templateMessage, setTemplateMessage] = useState("");
  const [saveAsTemplate, setSaveAsTemplate] = useState(false);
  const errorRef = useRef(null);
  const formRef = useRef(null);
  useEffect(() => { if (error) errorRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, [error]);
  const [templatesLoading, setTemplatesLoading] = useState(true);
  useEffect(() => {
    let active = true;
    supabase.from("consumer_product_templates").select("id, name, data, image_url").eq("owner_user_id", profile.id).order("name")
      .then(({ data, error }) => {
        if (!active) return;
        if (error) setError("Tuotepohjien lataaminen epäonnistui. Yritä myöhemmin uudelleen.");
        else setTemplates(data || []);
        setTemplatesLoading(false);
      });
    return () => { active = false; };
  }, [profile.id]);
  const set = (key, value) => setDraft((previous) => ({ ...previous, [key]: value, detailsReviewed: false }));

  async function chooseImage(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      if (!ALLOWED_AUCTION_IMAGE_TYPES.includes(file.type)) throw new Error("Valitse JPG-, PNG- tai WebP-kuva.");
      const prepared = await prepareAuctionImage(file);
      const imagePreview = await readImagePreview(prepared);
      setImage(prepared);
      setPreview(imagePreview);
      setError("");
    } catch (e) { setError(e.message || "Tuotekuvan käsittely epäonnistui."); }
  }

  async function uploadProductImage() {
    if (!image) return { url: templateImageUrl, path: "" };
    const ext = image.type === "image/png" ? "png" : image.type === "image/webp" ? "webp" : "jpg";
    const path = `${profile.id}/${crypto.randomUUID()}.${ext}`;
    const { error } = await supabase.storage.from("consumer-listing-images").upload(path, image, { contentType: image.type });
    if (error) throw error;
    return { path, url: supabase.storage.from("consumer-listing-images").getPublicUrl(path).data.publicUrl };
  }

  function loadTemplate(id) {
    const template = templates.find((item) => item.id === id);
    if (!template) { setSelectedTemplate(""); return; }
    setDraft({ ...initialDraft, ...previousPickupDefaults(previousListing), ...applyProductTemplate(template.data) });
    setSelectedTemplate(id);
    setTemplateImageUrl(template.image_url || "");
    setImage(null);
    setPreview(template.image_url || "");
    setTemplateMessage("Tuotepohja ladattu. Täytä myytävä määrä ja tarkista noutoajat sekä tuotetiedot.");
    setError("");
  }

  async function publish(event) {
    event.preventDefault();
    const continueCreating = event.nativeEvent?.submitter?.value === "continue";
    const errors = validateConsumerProductDraft(draft);
    if (Object.keys(errors).length) { setError(Object.values(errors).map(text).join(" ")); return; }
    setBusy(true);
    setError("");
    let uploaded = "";
    let listingId = "";
    try {
      const imageResult = await uploadProductImage();
      uploaded = imageResult.path;
      const description = [draft.description.trim(), formatNutritionValues(draft.nutritionValues, draft.nutritionReference)].filter(Boolean).join("\n\n");
      const payload = { ...draft, description, foodInformationFi: [draft.allergensFi && `Allergeenit: ${draft.allergensFi.trim()}`, draft.foodInformationFi.trim()].filter(Boolean).join("\n"), foodInformationSv: [draft.allergensSv && `Allergener: ${draft.allergensSv.trim()}`, draft.foodInformationSv.trim()].filter(Boolean).join("\n"), price: String(draft.price).replace(",", "."), vatPercent: String(draft.vatPercent).replace(",", "."), pickupStart: new Date(draft.pickupStart).toISOString(), pickupEnd: new Date(draft.pickupEnd).toISOString(), orderDeadline: new Date(draft.orderDeadline).toISOString() };
      const result = await supabase.rpc("publish_consumer_product_with_template", {
        p_data: payload,
        p_template: saveAsTemplate ? productTemplateData(draft) : null,
        p_image_url: imageResult.url || null,
      });
      if (result.error) throw result.error;
      listingId = result.data.listingId;
      setPublishedId(listingId);
      // Notification delivery must not hold the completed listing open.
      void supabase.auth.getSession().then(({ data }) =>
        invokeEdgeFunctionAuthenticated("notify-consumer-listing", { listingId }, data?.session?.access_token)
      ).catch(() => {});
      if (result.data.templateId) setTemplates((current) => [...current, { id: result.data.templateId, name: draft.productName.trim(), data: productTemplateData(draft), image_url: imageResult.url || null }]);
      await onPublished({ continueCreating });
      if (continueCreating) {
        setDraft(nextConsumerProductDraft(initialDraft, draft));
        setImage(null); setPreview(""); setTemplateImageUrl(""); setSelectedTemplate(""); setSaveAsTemplate(false); setPublishedId("");
        setTemplateMessage("Ilmoitus julkaistiin. Lisää seuraava tuote; noutotiedot ja maksutavat säilyivät.");
        formRef.current?.scrollTo({ top: 0, behavior: "smooth" });
      }
    } catch (e) {
      if (uploaded && !listingId) await supabase.storage.from("consumer-listing-images").remove([uploaded]);
      setError(e.message || "Ilmoituksen julkaiseminen epäonnistui.");
    } finally { setBusy(false); }
  }

  const field = (key, label, type = "text", props = {}) => <label style={{ display: "grid", gap: 5 }}><span>{text(label)}</span><input type={type} value={draft[key]} onChange={(e) => set(key, e.target.value)} {...props} /></label>;
  const area = (key, label, minRows = 4) => {
    const rows = Math.min(16, Math.max(minRows, String(draft[key] || "").split("\n").reduce((total, line) => total + Math.max(1, Math.ceil(line.length / 55)), 0)));
    return <label style={{ display: "grid", gap: 5 }}><span>{text(label)}</span><textarea rows={rows} value={draft[key]} onChange={(e) => set(key, e.target.value)} /></label>;
  };
  return <div role="dialog" aria-modal="true" aria-label={text("Uusi myynti-ilmoitus")} className="product-dialog-overlay">
    <form ref={formRef} onSubmit={publish} className="product-dialog">
      <header className="product-dialog-header"><div><span className="product-dialog-kicker">{text("KULUTTAJAMYYNTI")}</span><h2>{text("Uusi myynti-ilmoitus")}</h2><p>{text("Myy esimerkiksi mätiä tai muita tuotteita.")}</p></div><button type="button" className="product-dialog-close" onClick={onClose} disabled={busy} aria-label={text("Sulje")}>×</button></header>
      <div className="product-dialog-info">{text("Kuluttajamyynnin komissio on ilmaisversiossa 8 % ja Premiumissa 5 % verottomasta myynnistä. Komissioon lisätään ALV.")}</div>
      <section className="product-dialog-section"><h3>{text("Tuotepohjat")}</h3>
        <p className="product-dialog-hint">{text("Valitse aiemmin tallennettu tuotepohja tai täytä uuden tuotteen tiedot. Voit tallentaa uuden pohjan julkaisun yhteydessä.")}</p>
        <label>{text("Valitse tuotepohja")}<select value={selectedTemplate} disabled={busy || templatesLoading || Boolean(publishedId)} onChange={(event) => loadTemplate(event.target.value)}><option value="">{text(templatesLoading ? "Ladataan tuotepohjia…" : "Valitse")}</option>{templates.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
        {templateMessage ? <p role="status" className="product-dialog-hint">{text(templateMessage)}</p> : null}
      </section>
      <section className="product-dialog-section"><h3>{text("Tuotteen tiedot")}</h3><p className="product-dialog-hint">{text("Täytä tuotteen nimi, pakkauskoko, hinta ja noutotiedot. Voit lisätä tarkemmat tuotetiedot alempana.")}</p>
      <label>{text("Tuoteryhmä")} <select value={draft.category} onChange={(e) => set("category", e.target.value)}><option value="food">{text("Elintarvike")}</option><option value="other">{text("Muu tuote")}</option></select></label>
      {field("productName", "Tuotteen nimi *", "text", { placeholder: text("Esim. muikun mäti") })}
</section>
      <section className="product-dialog-section"><h3>{text("Hinta ja myyntimäärä")}</h3>
      <label>{text("Myyntitapa")} <select value={draft.saleQuantityMode} onChange={(e) => setDraft((current) => ({ ...current, saleQuantityMode: e.target.value, unitLabel: e.target.value === "kg" ? "0,1 kg (painotuote)" : "", detailsReviewed: false }))}><option value="unit">{text("Kappale tai pakkaus")}</option><option value="kg">{text("Kilogrammoina")}</option></select></label>
      {draft.saleQuantityMode === "kg" ? <p className="product-dialog-hint">{text("Kuluttaja voi varata tuotetta 0,1 kg:n tarkkuudella.")}</p> : field("unitLabel", "Myyntiyksikkö tai pakkauskoko *, esimerkiksi 200 g purkki")}
      {field("price", draft.saleQuantityMode === "kg" ? "Hinta euroa / kg, sisältäen ALV" : "Hinta euroa / yksikkö, sisältäen ALV", "text", { inputMode: "decimal" })}{field("quantity", draft.saleQuantityMode === "kg" ? "Myytävä määrä (kg)" : "Myytävä määrä", "number", { min: draft.saleQuantityMode === "kg" ? 0.1 : 1, step: draft.saleQuantityMode === "kg" ? 0.1 : 1 })}{field("vatPercent", "Tuotteen ALV %", "text", { inputMode: "decimal" })}
      </section><section className="product-dialog-section"><h3>{text("Nouto ja maksaminen")}</h3>
      {previousListing ? <p className="product-dialog-hint">{text("Noutotiedot on esitäytetty edellisen ilmoituksen perusteella. Tarkista erityisesti päivämäärät ja kellonajat ennen julkaisua.")}</p> : null}
      {field("pickupMunicipality", "Noutopaikkakunta")}{field("pickupLocation", "Noutopaikka ja osoite")}{field("pickupStart", "Noudettavissa alkaen", "datetime-local")}{field("pickupEnd", "Noudettavissa asti", "datetime-local")}{field("orderDeadline", "Tilaukset viimeistään", "datetime-local")}
      <fieldset className="product-dialog-payment"><legend>{text("Maksutavat")}</legend>{CONSUMER_PAYMENT_METHOD_OPTIONS.map((option) => { const value = typeof option === "string" ? option : option.value; return <label key={value}><input type="checkbox" checked={draft.paymentMethods.includes(value)} onChange={(e) => set("paymentMethods", e.target.checked ? [...draft.paymentMethods, value] : draft.paymentMethods.filter((item) => item !== value))} /> {text(typeof option === "string" ? option : option.label)}</label>; })}</fieldset></section>
      <section className="product-dialog-section"><h3>{text("Tuotekuva")}</h3>
      <fieldset className="product-dialog-photo">
        <legend>{text("Tuotekuva (valinnainen)")}</legend>
        <p>{text("Lisää kuva, jonka kuluttaja näkee myynti-ilmoituksessa.")}</p>
        <div className="product-dialog-file-actions">
          <label className="product-dialog-file-button">{text("Ota kuva")} <input aria-label={text("Ota tuotekuva")} type="file" accept="image/jpeg,image/png,image/webp" capture="environment" onChange={chooseImage} /></label>
          <label className="product-dialog-file-button">{text("Valitse kuva tai tiedosto")} <input aria-label={text("Valitse tuotekuva")} type="file" accept="image/jpeg,image/png,image/webp" onChange={chooseImage} /></label>
        </div>
        {preview ? <div className="product-dialog-preview"><strong>{text("Valittu tuotekuva")}</strong><img src={preview} alt={text("Valittu tuotekuva")} className="product-dialog-product-preview" onError={() => { setImage(null); setTemplateImageUrl(""); setPreview(""); setError("Tuotekuvaa ei voitu näyttää. Valitse kuva uudelleen."); }} /></div> : null}
      </fieldset>
      </section>
      <section className="product-dialog-section"><h3>{text("Elintarviketiedot ja lisätiedot")}</h3>
      {draft.category === "food" ? <><label>{text("Onko tuote valmiiksi pakattu?")} <select value={draft.packagingType} onChange={(e) => set("packagingType", e.target.value)}><option value="">{text("Valitse")}</option><option value="packed">{text("Kyllä")}</option><option value="unpacked">{text("Ei")}</option></select></label>{draft.packagingType === "packed" ? <>{field("allergensFi", "Allergeenit suomeksi (pakollinen)")}{field("allergensSv", "Allergener på svenska (obligatorisk)")}<p className="product-dialog-hint">{text("Ilmoita allergeenit tai kirjoita, ettei tuotteessa ole ilmoitettavia allergeeneja. Tarkista tiedot pakkauksesta.")}</p></> : null}</> : null}
      {draft.category === "food" ? <p className="product-dialog-info">{text("Myyjä vastaa siitä, että kuluttaja saa tuotteesta vaadittavat tiedot, kuten allergeenit, ennen ostopäätöstä. Voit lisätä tiedot ilmoitukseen tai ilmoittaa selkeästi muun tavan saada ne ennen varausta. Pakatun elintarvikkeen tiedot tarvitaan Suomessa pääsääntöisesti suomeksi ja ruotsiksi.")}</p> : null}
      <details className="product-dialog-extra"><summary>{text("Lisätiedot")}</summary><div className="product-dialog-extra-content">
      {draft.category === "food" ? <>{area("foodInformationFi", "Tuotetiedot suomeksi (ainesosat, allergeenit ja muut tiedot)")}{area("foodInformationSv", "Tuotetiedot ruotsiksi / Produktinformation på svenska")}</> : null}
      {area("description", "Lisätiedot kuluttajalle", 5)}
      <fieldset className="product-dialog-nutrition"><legend>{text("Ravintoarvot")}</legend>
        <p>{text("Täytä ravintoarvot tuotteen pakkauksen tai muun luotettavan tuotetiedon perusteella.")}</p>
        {field("nutritionReference", "Arvot ilmoitettu määrää kohti (esim. 100 g)")}
        <div className="product-dialog-nutrition-grid">{NUTRITION_FIELDS.map(({ key, label }) => <label key={key}><span>{text(label)}</span><input inputMode="decimal" value={draft.nutritionValues[key] || ""} onChange={(e) => setDraft((current) => ({ ...current, nutritionValues: { ...current.nutritionValues, [key]: e.target.value }, detailsReviewed: false }))} /></label>)}</div>
      </fieldset>
      </div></details>
      </section>
      <label className="product-dialog-review"><input type="checkbox" checked={draft.detailsReviewed} onChange={(e) => setDraft((current) => ({ ...current, detailsReviewed: e.target.checked }))} /> {text("Olen tarkistanut tuotetiedot, mahdolliset allergeenit, hinnan ja tuotetta koskevat myyntiedellytykset.")}</label>
      {error ? <div ref={errorRef} role="alert" className="product-dialog-error">{text(error)}</div> : null}
      <label className="product-dialog-review"><input type="checkbox" checked={saveAsTemplate} disabled={busy || Boolean(publishedId)} onChange={(event) => setSaveAsTemplate(event.target.checked)} /> {text("Tallenna tuote tuotepohjaksi tulevia myyntejä varten")}</label>
      <p className="product-dialog-hint">{text("Tuotepohja tallentuu julkaisun yhteydessä. Tuotteen tiedot ja kuva säilyvät, mutta määrä ja myyntiajat täytetään seuraavalla kerralla uudelleen.")}</p>
      <div className="product-dialog-actions"><button type="submit" className="product-dialog-submit" disabled={busy || Boolean(publishedId)}>{text(busy ? "Julkaistaan…" : publishedId ? "Ilmoitus julkaistu" : "Julkaise ilmoitus")}</button> <button type="submit" name="publishAction" value="continue" className="product-dialog-cancel" disabled={busy || Boolean(publishedId)}>{text("Julkaise ja lisää seuraava tuote")}</button> <button type="button" className="product-dialog-cancel" disabled={busy} onClick={onClose}>{text(publishedId ? "Sulje" : "Peruuta")}</button></div>
    </form>
  </div>;
}
