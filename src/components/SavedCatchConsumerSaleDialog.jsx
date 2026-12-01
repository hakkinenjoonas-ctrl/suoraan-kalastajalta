import React, { useEffect, useMemo, useState } from "react";
import { ALLOWED_AUCTION_IMAGE_TYPES, prepareAuctionImage } from "../lib/auctionImage.js";
import { CONSUMER_PAYMENT_METHOD_OPTIONS, getConsumerListingUrl } from "../lib/consumerMarketplace.js";
import { calculateGrossPrice } from "../lib/pricing.js";
import { calculateSavedCatchConsumerAllocation, getSavedCatchUnallocatedKilos } from "../lib/savedCatchConsumerSale.js";
import { formatSpeciesForSale, getCrayfishSizeLabel, isCrayfishSpecies } from "../lib/species.js";
import { supabase } from "../lib/supabase.js";
import { styles } from "../lib/ui.js";
import { displayCatchText, displaySpeciesName, useI18n } from "../lib/i18n.jsx";
import { invokeEdgeFunctionAuthenticated } from "../services/edgeFunctions.js";
import { MunicipalitySelect } from "./FormInputs.jsx";

const CONSUMER_LISTING_IMAGE_BUCKET = "consumer-listing-images";

function localDateAfter(days) {
  const value = new Date();
  value.setDate(value.getDate() + days);
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}-${String(value.getDate()).padStart(2, "0")}`;
}

function decimal(value) {
  if (value == null || String(value).trim() === "") return null;
  const parsed = Number(String(value).trim().replace(",", "."));
  return Number.isFinite(parsed) ? parsed : null;
}

function priceInput(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0
    ? parsed.toLocaleString("fi-FI", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : "";
}

function newVariant(unitType, suggestedGrossPrice = null, species = "") {
  const suggestedPrice = priceInput(suggestedGrossPrice);
  return {
    id: crypto.randomUUID(),
    unitType,
    label: unitType === "package" ? "1 kg pakkaus" : unitType === "piece" ? getCrayfishSizeLabel(species) : "",
    packageSizeKg: unitType === "package" ? "1" : "",
    // Saaliin oletushinta on kilohinta, joten sitä ei saa kopioida ravun
    // kappalehinnaksi. Kalastaja antaa jokaiselle kokoluokalle oman hinnan.
    unitPrice: unitType === "package" ? suggestedPrice : "",
    minWeightKg: unitType === "whole_fish" ? "0,8" : "",
    maxWeightKg: unitType === "whole_fish" ? "1,2" : "",
    pricePerKg: unitType === "whole_fish" ? suggestedPrice : "",
    availableUnits: "1",
  };
}

function initialDraft(entry, defaultPickupLocation, defaultPickupMunicipality) {
  const netPrice = decimal(entry?.pricePerKg);
  const suggestedGrossPrice = netPrice && netPrice > 0 ? calculateGrossPrice(netPrice) : null;
  const unitType = isCrayfishSpecies(entry?.species) ? "piece" : "package";
  return {
    productName: formatSpeciesForSale(entry?.species) || "Kalaerä",
    description: "",
    isThawed: false,
    pickupMunicipality: defaultPickupMunicipality || "",
    pickupLocation: defaultPickupLocation || "",
    pickupDate: localDateAfter(1),
    pickupStartTime: "12:00",
    pickupEndTime: "13:00",
    orderDeadlineHours: "2",
    paymentMethods: [],
    unitType,
    variants: [newVariant(unitType, suggestedGrossPrice, entry?.species)],
    suggestedGrossPrice,
  };
}

export default function SavedCatchConsumerSaleDialog({ entry, profile, accessToken, defaultPickupLocation, defaultPickupMunicipality, publicAppBaseUrl, onClose, onPublished }) {
  const { locale } = useI18n();
  const [draft, setDraft] = useState(() => initialDraft(entry, defaultPickupLocation, defaultPickupMunicipality));
  const [imageFile, setImageFile] = useState(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [availableKilos, setAvailableKilos] = useState(null);
  const [availablePieces, setAvailablePieces] = useState(null);
  const [availabilityLoading, setAvailabilityLoading] = useState(true);
  const isCrayfish = isCrayfishSpecies(entry?.species);
  const hasBusinessOffer = Boolean(
    entry?.offerToShops || entry?.offer_to_shops
    || entry?.offerToRestaurants || entry?.offer_to_restaurants
    || entry?.offerToWholesalers || entry?.offer_to_wholesalers
    || entry?.offerRestricted || entry?.offer_restricted,
  );

  useEffect(() => () => {
    if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
  }, [imagePreviewUrl]);

  useEffect(() => {
    let active = true;
    if (hasBusinessOffer) {
      setAvailableKilos(0);
      setAvailablePieces(0);
      setAvailabilityLoading(false);
      setError("Kalaerä on jo yritysmyynnissä. Poista yritysmyynti ennen kuluttajamyynnin aloittamista.");
      return () => { active = false; };
    }
    setAvailabilityLoading(true);
    setError("");
    const functionName = isCrayfish ? "get_catch_remaining_pieces" : "get_catch_remaining_kilos";
    supabase.rpc(functionName, { p_catch_entry_id: entry.id }).then(({ data, error: availabilityError }) => {
      if (!active) return;
      if (availabilityError) {
        if (isCrayfish) setAvailablePieces(0);
        else setAvailableKilos(0);
        setError(availabilityError.message || "Saaliserän jäljellä olevaa määrää ei voitu tarkistaa.");
      } else {
        if (isCrayfish) setAvailablePieces(Math.max(0, Number(data || 0)));
        else setAvailableKilos(Math.max(0, Number(data || 0)));
      }
      setAvailabilityLoading(false);
    });
    return () => { active = false; };
  }, [entry.id, hasBusinessOffer, isCrayfish]);

  const allocation = useMemo(() => calculateSavedCatchConsumerAllocation(draft.unitType, draft.variants), [draft.unitType, draft.variants]);

  const catchKilos = Number(entry?.kilos || 0);
  const catchPieces = Number(entry?.count || 0);
  const remainingKilos = getSavedCatchUnallocatedKilos(availableKilos || 0, allocation);
  const remainingPieces = Math.max(0, Number(availablePieces || 0) - allocation.pieces);

  const updateVariant = (id, field, value) => {
    setDraft((current) => ({ ...current, variants: current.variants.map((variant) => variant.id === id ? { ...variant, [field]: value } : variant) }));
  };

  const selectUnitType = (unitType) => {
    setDraft((current) => ({ ...current, unitType, variants: [newVariant(unitType, current.suggestedGrossPrice, entry?.species)] }));
  };

  const selectImage = async (event) => {
    const selectedFile = event.target.files?.[0] || null;
    event.target.value = "";
    if (!selectedFile) return;
    if (!ALLOWED_AUCTION_IMAGE_TYPES.includes(selectedFile.type)) {
      setError("Valitse JPG-, PNG- tai WebP-kuva.");
      return;
    }
    try {
      const preparedFile = await prepareAuctionImage(selectedFile);
      if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
      setImageFile(preparedFile);
      setImagePreviewUrl(URL.createObjectURL(preparedFile));
      setError("");
    } catch (imageError) {
      setError(String(imageError?.message || imageError || "Kuvan käsittely epäonnistui."));
    }
  };

  const publish = async () => {
    if (saving || availabilityLoading) return;
    setError("");
    if (hasBusinessOffer) return setError("Kalaerä on jo yritysmyynnissä. Poista yritysmyynti ennen kuluttajamyynnin aloittamista.");
    const productName = String(draft.productName || "").trim();
    const pickupLocation = String(draft.pickupLocation || "").trim();
    const pickupMunicipality = String(draft.pickupMunicipality || "").trim();
    const paymentMethods = draft.paymentMethods.map((method) => String(method || "").trim()).filter(Boolean);
    const variants = draft.variants.map((variant) => ({
      sale_unit_type: draft.unitType,
      label: String(variant.label || "").trim(),
      package_size_kg: draft.unitType === "package" ? decimal(variant.packageSizeKg) : null,
      unit_price_including_vat: draft.unitType === "package" || draft.unitType === "piece" ? decimal(variant.unitPrice) : null,
      min_weight_kg: draft.unitType === "whole_fish" ? decimal(variant.minWeightKg) : null,
      max_weight_kg: draft.unitType === "whole_fish" ? decimal(variant.maxWeightKg) : null,
      price_per_kg_including_vat: draft.unitType === "whole_fish" ? decimal(variant.pricePerKg) : null,
      available_units: Math.floor(Number(variant.availableUnits || 0)),
    }));
    const pickupStart = new Date(`${draft.pickupDate || ""}T${draft.pickupStartTime || ""}:00`);
    const pickupEnd = new Date(`${draft.pickupDate || ""}T${draft.pickupEndTime || ""}:00`);
    const deadlineHours = Number(draft.orderDeadlineHours);
    const orderDeadline = new Date(pickupStart.getTime() - deadlineHours * 60 * 60 * 1000);

    if (!productName) return setError("Täytä tuotteen nimi.");
    if (!pickupMunicipality) return setError("Valitse noutopaikan paikkakunta.");
    if (!pickupLocation) return setError("Täytä noutopaikka.");
    if (paymentMethods.length < 1) return setError("Valitse vähintään yksi maksutapa.");
    if (!draft.pickupDate || !draft.pickupStartTime || !draft.pickupEndTime || Number.isNaN(pickupStart.getTime()) || Number.isNaN(pickupEnd.getTime())) return setError("Täytä noutopäivä ja noutoaika.");
    if (pickupEnd <= pickupStart) return setError("Noudon päättymisajan pitää olla alkamisajan jälkeen.");
    if (!Number.isFinite(deadlineHours) || deadlineHours < 0 || orderDeadline <= new Date()) return setError("Tilausten määräajan pitää olla tulevaisuudessa.");
    if (variants.length < 1 || variants.some((variant) => !variant.label || variant.available_units < 1)) return setError("Täytä jokaiselle myyntiyksikölle nimi ja myyntimäärä.");
    if (draft.unitType === "package" && variants.some((variant) => !(variant.package_size_kg > 0) || !(variant.unit_price_including_vat > 0))) return setError("Täytä jokaiselle pakkaukselle koko ja hinta.");
    if (draft.unitType === "piece" && variants.some((variant) => !(variant.unit_price_including_vat > 0))) return setError("Täytä jokaiselle rapukokoluokalle kappalehinta.");
    if (draft.unitType === "whole_fish" && variants.some((variant) => !(variant.min_weight_kg > 0) || !(variant.max_weight_kg >= variant.min_weight_kg) || !(variant.price_per_kg_including_vat > 0))) return setError("Täytä jokaiselle kokoluokalle painoväli ja kilohinta.");
    if (draft.unitType === "piece") {
      if (!(availablePieces > 0)) return setError("Saaliserästä ei ole enää vapaita rapuja myyntiin.");
      if (allocation.pieces > availablePieces) return setError("Kuluttajamyyntiin varattu kappalemäärä ylittää saaliserän vapaan rapumäärän.");
    } else {
      if (!(availableKilos > 0)) return setError("Saaliserästä ei ole enää vapaata määrää myyntiin.");
      if (allocation.maximum > availableKilos + 0.001) return setError("Kuluttajamyyntiin varattu enimmäispaino ylittää saaliserän vapaan määrän.");
    }

    setSaving(true);
    let uploadedImagePath = "";
    let imageAttached = false;
    let imageWarning = "";
    try {
      if (imageFile) {
        const extension = imageFile.type === "image/png" ? "png" : imageFile.type === "image/webp" ? "webp" : "jpg";
        uploadedImagePath = `${profile.id}/${crypto.randomUUID()}.${extension}`;
        const { error: uploadError } = await supabase.storage.from(CONSUMER_LISTING_IMAGE_BUCKET).upload(uploadedImagePath, imageFile, {
          cacheControl: "3600",
          contentType: imageFile.type,
          upsert: false,
        });
        if (uploadError) throw new Error(`Kuvan tallennus epäonnistui: ${uploadError.message}`);
      }

      const { data: listingId, error: listingError } = await supabase.rpc("publish_consumer_listing", {
        p_catch_entry_id: entry.id,
        p_batch_id: entry.batchId || "",
        p_species: formatSpeciesForSale(entry.species),
        p_product_name: productName,
        p_description: String(draft.description || "").trim(),
        p_seller_name: profile.company_name || profile.display_name || "Paikallinen kalastaja",
        p_municipality: pickupMunicipality,
        p_pickup_location: pickupLocation,
        p_catch_date: entry.date || null,
        p_cold_storage: false,
        p_pickup_start: pickupStart.toISOString(),
        p_pickup_end: pickupEnd.toISOString(),
        p_order_deadline: orderDeadline.toISOString(),
        p_variants: variants,
        p_payment_methods: paymentMethods,
      });
      if (listingError) throw listingError;

      {
        const listingUpdates = { is_thawed: Boolean(draft.isThawed) };
        if (uploadedImagePath) listingUpdates.image_url = supabase.storage.from(CONSUMER_LISTING_IMAGE_BUCKET).getPublicUrl(uploadedImagePath).data.publicUrl;
        const { data: attachedListing, error: attachError } = await supabase.from("consumer_listings")
          .update(listingUpdates)
          .eq("id", listingId)
          .eq("seller_user_id", profile.id)
          .select("id")
          .maybeSingle();
        if (attachError || !attachedListing) {
          imageWarning = "Kuluttajaerä julkaistiin, mutta kuvaa tai tuotteen tilatietoa ei voitu liittää ilmoitukseen.";
          try { await supabase.storage.from(CONSUMER_LISTING_IMAGE_BUCKET).remove([uploadedImagePath]); } catch { /* Listing itself remains valid. */ }
          uploadedImagePath = "";
        } else if (uploadedImagePath) {
          imageAttached = true;
        }
      }

      const notificationResult = await invokeEdgeFunctionAuthenticated("notify-consumer-listing", { listingId }, accessToken);
      onPublished({
        listingId,
        listingUrl: getConsumerListingUrl(listingId, publicAppBaseUrl),
        notificationError: notificationResult.error,
        recipients: Number(notificationResult.data?.recipients || 0),
        imageWarning,
        pickupMunicipality,
        pickupLocation,
      });
    } catch (publishError) {
      if (uploadedImagePath && !imageAttached) {
        try { await supabase.storage.from(CONSUMER_LISTING_IMAGE_BUCKET).remove([uploadedImagePath]); } catch { /* Preserve original error. */ }
      }
      setError(String(publishError?.message || publishError || "Kuluttajaerän julkaiseminen epäonnistui."));
      setSaving(false);
    }
  };

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 2700, padding: 16, background: "rgba(15, 23, 42, 0.55)", display: "flex", alignItems: "center", justifyContent: "center" }} onClick={() => { if (!saving) onClose(); }}>
      <div style={{ ...styles.card, ...styles.sectionCard, width: "min(880px, calc(100vw - 32px))", maxHeight: "calc(100dvh - 32px)", overflowY: "auto", boxSizing: "border-box", background: "#fff" }} onClick={(event) => event.stopPropagation()}>
        <div style={styles.rowBetween}>
          <div><div style={{ fontSize: 22, fontWeight: 800 }}>{displayCatchText("Myy suoraan kuluttajalle", locale)}</div><div style={styles.muted}>{displaySpeciesName(formatSpeciesForSale(entry.species), locale)} · {displayCatchText("saalis", locale)} {isCrayfish ? `${catchPieces.toLocaleString("fi-FI")} kpl` : `${catchKilos.toLocaleString("fi-FI")} kg`}</div><div style={styles.muted}>{hasBusinessOffer || availabilityLoading ? displayCatchText(hasBusinessOffer ? "Erä on jo yritysmyynnissä" : "Tarkistetaan vapaata määrää…", locale) : `${displayCatchText("Vapaana muuhun myyntiin", locale)} ${isCrayfish ? `${Number(availablePieces || 0).toLocaleString("fi-FI")} kpl` : `${Number(availableKilos || 0).toLocaleString("fi-FI", { maximumFractionDigits: 3 })} kg`}`}</div></div>
          <button style={styles.button} type="button" onClick={onClose} disabled={saving}>{displayCatchText("Sulje", locale)}</button>
        </div>

        {hasBusinessOffer ? (
          <div style={{ ...styles.noticeError, marginTop: 14 }}><strong>{displayCatchText("Kuluttajamyynti estetty.", locale)}</strong> {displayCatchText("Kalaerä on jo yritysmyynnissä. Poista yritysmyynti ennen kuluttajamyyntiä.", locale)}</div>
        ) : (
          <div style={{ ...styles.noticeInfo, marginTop: 14 }}><strong>{displayCatchText("Voit myydä koko saaliin tai vain osan siitä.", locale)}</strong> {displayCatchText(isCrayfish ? "Rapujen kokoluokat ja niiden kappalemäärät muodostavat erilliset saldot." : "Pakkauskoot ja niiden kappalemäärät määrittävät kuluttajamyyntiin tulevan kilomäärän.", locale)}</div>
        )}

        <div style={{ ...styles.stack, marginTop: 16 }}>
          <div style={styles.field}><label>{displayCatchText("Myyntiyksikkö", locale)}</label><div style={{ ...styles.row, flexWrap: "wrap" }}>{isCrayfish ? <button type="button" style={{ ...styles.button, background: draft.unitType === "piece" ? "#0f766e" : "#fff", color: draft.unitType === "piece" ? "#fff" : "#134e4a" }} onClick={() => selectUnitType("piece")}>{displayCatchText("Ravut kappaleittain", locale)}</button> : <><button type="button" style={{ ...styles.button, background: draft.unitType === "package" ? "#0f766e" : "#fff", color: draft.unitType === "package" ? "#fff" : "#134e4a" }} onClick={() => selectUnitType("package")}>{displayCatchText("Valmiit pakkaukset", locale)}</button><button type="button" style={{ ...styles.button, background: draft.unitType === "whole_fish" ? "#0f766e" : "#fff", color: draft.unitType === "whole_fish" ? "#fff" : "#134e4a" }} onClick={() => selectUnitType("whole_fish")}>{displayCatchText("Kokonaiset kalat", locale)}</button></>}</div></div>
          <div style={styles.field}><label>{displayCatchText("Tuotteen nimi", locale)}</label><input style={styles.input} value={draft.productName} onChange={(event) => setDraft((current) => ({ ...current, productName: event.target.value }))} /></div>

          <div style={{ ...styles.field, border: "1px solid #99f6e4", borderRadius: 14, padding: 12 }}>
            <label>{displayCatchText("Tuotteen tai saaliin kuva (valinnainen)", locale)}</label>
            <div style={{ ...styles.row, flexWrap: "wrap", marginTop: 8 }}><label style={{ ...styles.button, cursor: "pointer" }}>{displayCatchText(imageFile ? "Vaihda kuva" : "Valitse kuva", locale)}<input type="file" accept="image/jpeg,image/png,image/webp" style={{ display: "none" }} onChange={selectImage} /></label><label style={{ ...styles.button, cursor: "pointer" }}>{displayCatchText("Ota kuva", locale)}<input type="file" accept="image/*" capture="environment" style={{ display: "none" }} onChange={selectImage} /></label>{imageFile ? <button type="button" style={styles.button} onClick={() => { setImageFile(null); setImagePreviewUrl(""); }}>{displayCatchText("Poista kuva", locale)}</button> : null}</div>
            {imagePreviewUrl ? <img src={imagePreviewUrl} alt={displayCatchText("Kuvan esikatselu", locale)} style={{ display: "block", width: "100%", maxWidth: 520, maxHeight: 300, marginTop: 10, objectFit: "cover", borderRadius: 12 }} /> : null}
          </div>

          {draft.variants.map((variant, index) => (
            <div key={variant.id} style={{ ...styles.field, border: "1px solid #99f6e4", borderRadius: 14, padding: 12 }}>
              <div style={styles.rowBetween}><strong>{`${displayCatchText(draft.unitType === "piece" ? "Rapukokoluokka" : draft.unitType === "whole_fish" ? "Kokoluokka" : "Pakkauskoko", locale)} ${index + 1}`}</strong>{draft.variants.length > 1 ? <button type="button" style={styles.button} onClick={() => setDraft((current) => ({ ...current, variants: current.variants.filter((item) => item.id !== variant.id) }))}>{displayCatchText("Poista", locale)}</button> : null}</div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 10, marginTop: 10 }}>
                <div style={styles.field}><label>{displayCatchText("Nimi", locale)}</label><input style={styles.input} value={variant.label} onChange={(event) => updateVariant(variant.id, "label", event.target.value)} placeholder={displayCatchText(draft.unitType === "piece" ? "Esim. 12+ cm" : draft.unitType === "whole_fish" ? "Esim. Kuha 1,2–1,8 kg" : "Esim. 1 kg pakkaus", locale)} /></div>
                {draft.unitType === "package" ? <><div style={styles.field}><label>{displayCatchText("Pakkauksen koko kg", locale)}</label><input style={styles.input} inputMode="decimal" value={variant.packageSizeKg} onChange={(event) => updateVariant(variant.id, "packageSizeKg", event.target.value)} /></div><div style={styles.field}><label>{displayCatchText("Hinta / pakkaus sis. ALV (€)", locale)}</label><input style={styles.input} inputMode="decimal" value={variant.unitPrice} onChange={(event) => updateVariant(variant.id, "unitPrice", event.target.value)} /></div></> : draft.unitType === "piece" ? <div style={styles.field}><label>{displayCatchText("Kappalehinta sis. ALV (€ / rapu)", locale)}</label><input style={styles.input} inputMode="decimal" value={variant.unitPrice} onChange={(event) => updateVariant(variant.id, "unitPrice", event.target.value)} placeholder={displayCatchText("Esim. 3,50", locale)} /></div> : <><div style={styles.field}><label>{displayCatchText("Pienin paino kg / kala", locale)}</label><input style={styles.input} inputMode="decimal" value={variant.minWeightKg} onChange={(event) => updateVariant(variant.id, "minWeightKg", event.target.value)} /></div><div style={styles.field}><label>{displayCatchText("Suurin paino kg / kala", locale)}</label><input style={styles.input} inputMode="decimal" value={variant.maxWeightKg} onChange={(event) => updateVariant(variant.id, "maxWeightKg", event.target.value)} /></div><div style={styles.field}><label>{displayCatchText("Kilohinta sis. ALV (€ / kg)", locale)}</label><input style={styles.input} inputMode="decimal" value={variant.pricePerKg} onChange={(event) => updateVariant(variant.id, "pricePerKg", event.target.value)} /></div></>}
                <div style={styles.field}><label>{displayCatchText(draft.unitType === "piece" ? "Rapuja myyntiin (kpl)" : draft.unitType === "whole_fish" ? "Kaloja myyntiin (kpl)" : "Pakkauksia myyntiin (kpl)", locale)}</label><input style={styles.input} type="number" min="1" step="1" value={variant.availableUnits} onChange={(event) => updateVariant(variant.id, "availableUnits", event.target.value)} /></div>
              </div>
            </div>
          ))}
          <button type="button" style={{ ...styles.button, justifySelf: "start" }} onClick={() => setDraft((current) => ({ ...current, variants: [...current.variants, newVariant(current.unitType, current.suggestedGrossPrice, entry?.species)] }))}>+ {displayCatchText(draft.unitType === "piece" ? "Lisää rapukokoluokka" : draft.unitType === "whole_fish" ? "Lisää kokoluokka" : "Lisää pakkauskoko", locale)}</button>

          <div style={{ ...styles.noticeInfo, display: "grid", gap: 4 }}><strong>{displayCatchText("Kuluttajamyyntiin:", locale)} {draft.unitType === "piece" ? `${allocation.pieces.toLocaleString("fi-FI")} ${displayCatchText("kpl", locale)}` : `${allocation.minimum.toLocaleString("fi-FI", { maximumFractionDigits: 3 })}${allocation.maximum !== allocation.minimum ? `–${allocation.maximum.toLocaleString("fi-FI", { maximumFractionDigits: 3 })}` : ""} kg`}</strong><span>{availabilityLoading ? displayCatchText("Tarkistetaan saaliserän vapaata määrää…", locale) : draft.unitType === "piece" ? (locale === "sv" ? `Av den tillgängliga mängden återstår ${remainingPieces.toLocaleString("fi-FI")} kräftor utanför denna annons.` : locale === "en" ? `${remainingPieces.toLocaleString("fi-FI")} crayfish remain available outside this listing.` : `Vapaasta määrästä jää tämän listauksen ulkopuolelle ${remainingPieces.toLocaleString("fi-FI")} rapua.`) : (locale === "sv" ? `Av den tillgängliga mängden återstår minst ${remainingKilos.toLocaleString("fi-FI", { maximumFractionDigits: 3 })} kg utanför denna annons.` : locale === "en" ? `At least ${remainingKilos.toLocaleString("fi-FI", { maximumFractionDigits: 3 })} kg remains available outside this listing.` : `Vapaasta määrästä jää tämän listauksen ulkopuolelle vähintään ${remainingKilos.toLocaleString("fi-FI", { maximumFractionDigits: 3 })} kg.`)}</span></div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 10 }}><div style={styles.field}><label>{displayCatchText("Noutopaikan paikkakunta", locale)}</label><MunicipalitySelect value={draft.pickupMunicipality} onChange={(event) => setDraft((current) => ({ ...current, pickupMunicipality: event.target.value }))} /></div><div style={{ ...styles.field, gridColumn: "1 / -1" }}><label>{displayCatchText("Nouto-osoite tai tarkka noutopaikka", locale)}</label><input style={styles.input} value={draft.pickupLocation} onChange={(event) => setDraft((current) => ({ ...current, pickupLocation: event.target.value }))} /></div><div style={styles.field}><label>{displayCatchText("Noutopäivä", locale)}</label><input style={{ ...styles.input, ...styles.dateInput }} type="date" value={draft.pickupDate} onChange={(event) => setDraft((current) => ({ ...current, pickupDate: event.target.value }))} /></div><div style={styles.field}><label>{displayCatchText("Noudettavissa alkaen", locale)}</label><input style={styles.input} type="time" value={draft.pickupStartTime} onChange={(event) => setDraft((current) => ({ ...current, pickupStartTime: event.target.value }))} /></div><div style={styles.field}><label>{displayCatchText("Noudettavissa asti", locale)}</label><input style={styles.input} type="time" value={draft.pickupEndTime} onChange={(event) => setDraft((current) => ({ ...current, pickupEndTime: event.target.value }))} /></div><div style={styles.field}><label>{displayCatchText("Tilaukset viimeistään (tuntia ennen noutoa)", locale)}</label><input style={styles.input} type="number" min="0" step="0.5" value={draft.orderDeadlineHours} onChange={(event) => setDraft((current) => ({ ...current, orderDeadlineHours: event.target.value }))} /></div></div>

          <div style={styles.field}><label>{displayCatchText("Maksutavat (valitse vähintään yksi)", locale)}</label><div style={{ ...styles.row, flexWrap: "wrap" }}>{CONSUMER_PAYMENT_METHOD_OPTIONS.map((method) => { const selected = draft.paymentMethods.includes(method); return <label key={method} style={{ ...styles.button, cursor: "pointer", background: selected ? "#dbeafe" : "#fff" }}><input type="checkbox" checked={selected} onChange={() => setDraft((current) => ({ ...current, paymentMethods: selected ? current.paymentMethods.filter((item) => item !== method) : [...current.paymentMethods, method] }))} />{displayCatchText(method, locale)}</label>; })}</div></div>
          <div style={styles.field}><label>{displayCatchText("Kuluttajalle näkyvä kuvaus", locale)}</label><textarea style={styles.textarea} value={draft.description} onChange={(event) => setDraft((current) => ({ ...current, description: event.target.value }))} placeholder={displayCatchText("Kerro käsittelystä, tuoreudesta ja noudosta.", locale)} /></div>
          <label style={{ ...styles.field, display: "flex", flexDirection: "row", alignItems: "center", gap: 9 }}><input type="checkbox" checked={draft.isThawed} onChange={(event) => setDraft((current) => ({ ...current, isThawed: event.target.checked }))} /><span>{displayCatchText("Tuote on sulatettu ennen myyntiä", locale)}</span></label>
          <div style={styles.noticeInfo}>{displayCatchText("Kuluttaja maksaa suoraan kalastajalle. Kuluttajamyynnin palvelukomissio on Premiumissa 5 % + ALV ja ilmaisversiossa 8 % + ALV verottomasta myyntiarvosta. Komissio määräytyy varaushetkellä.", locale)}</div>
          {error ? <div style={styles.noticeError}>{displayCatchText(error, locale)}</div> : null}
          <div style={{ ...styles.row, flexWrap: "wrap" }}><button type="button" style={{ ...styles.button, background: "linear-gradient(135deg, #059669, #16a34a)", borderColor: "#047857", color: "#fff", fontWeight: 800 }} onClick={publish} disabled={hasBusinessOffer || saving || availabilityLoading || !(draft.unitType === "piece" ? availablePieces > 0 : availableKilos > 0)}>{displayCatchText(saving ? "Julkaistaan…" : hasBusinessOffer ? "Kuluttajamyynti estetty" : availabilityLoading ? "Tarkistetaan määrää…" : "Julkaise kuluttajamyyntiin", locale)}</button><button type="button" style={styles.button} onClick={onClose} disabled={saving}>{displayCatchText("Peruuta", locale)}</button></div>
        </div>
      </div>
    </div>
  );
}
