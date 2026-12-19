import { isTenthsKgVariant } from "../lib/consumerMarketplace.js";
import React, { useCallback, useEffect, useState } from "react";
import { displayCatchText, useI18n } from "../lib/i18n.jsx";
import { Browser } from "@capacitor/browser";
import { Capacitor } from "@capacitor/core";
import { Directory, Filesystem } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";
import { supabase } from "../lib/supabase.js";
import { invokeConsumerOrderAction } from "../services/edgeFunctions.js";
import { CONSUMER_PAYMENT_METHOD_OPTIONS, formatConsumerListingSellerTitle, formatConsumerPaymentMethods, getConsumerListingUrl, isConsumerListingPickupEnded, normalizeConsumerPaymentMethods } from "../lib/consumerMarketplace.js";
import { buildConsumerCustomerCardsPdf, groupConsumerOrdersForCustomerCards } from "../lib/consumerCustomerCards.js";
import ConsumerProductDialog from "./ConsumerProductDialog.jsx";
import "./consumer-seller-panel.css";

const money = (value) => `${Number(value || 0).toLocaleString("fi-FI", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
const statusLabel = { reserved: "Varattu", confirmed: "Varattu", ready: "Varattu", collected: "Noudettu", cancelled: "Peruttu", expired: "Vanhentunut" };
const listingStatusLabel = { published: "Myynnissä", paused: "Keskeytetty", sold_out: "Loppuunmyyty", archived: "Arkistoitu", draft: "Luonnos" };
const listingStatusColor = { published: "#15803d", sold_out: "#b91c1c" };
const pickupTime = (start, end, locale) => start ? `${new Date(start).toLocaleString(locale, { dateStyle: "short", timeStyle: "short" })}${end ? `–${new Date(end).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" })}` : ""}` : "Noutoaika puuttuu";
const localDateTimeValue = (value) => {
  if (!value) return "";
  const date = new Date(value);
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
};
const decimalValue = (value) => String(value ?? "").replace(".", ",");
const numericValue = (value) => String(value ?? "").trim().replace(",", ".");

const blobToBase64 = (blob) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(String(reader.result || "").split(",")[1] || "");
  reader.onerror = () => reject(reader.error || new Error("PDF-tiedoston lukeminen epäonnistui."));
  reader.readAsDataURL(blob);
});

export default function ConsumerSellerPanel({ profile, refreshToken = 0 }) {
  const { locale } = useI18n();
  const [views, setViews] = useState({});
  const [orders, setOrders] = useState([]);
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [unavailable, setUnavailable] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [finalWeights, setFinalWeights] = useState({});
  const [editingListing, setEditingListing] = useState(null);
  const [creatingProduct, setCreatingProduct] = useState(false);
  const [currentTime, setCurrentTime] = useState(() => Date.now());

  const load = useCallback(async () => {
    if (!profile?.id) return;
    setLoading(true);
    const [ordersResult, listingsResult, stats] = await Promise.all([
      supabase
        .from("consumer_orders")
        .select("id, reservation_group_id, listing_id, variant_id, status, consumer_name, consumer_email, consumer_phone, consumer_note, sale_unit_type, variant_label, unit_count, package_count, estimated_weight_kg, final_weight_kg, total_including_vat, commission_amount, commission_status, created_at, consumer_listings(product_name, species, pickup_location, batch_id)")
        .eq("seller_user_id", profile.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("consumer_listings")
        .select("*, variants:consumer_listing_variants(id, sale_unit_type, label, package_size_kg, unit_price_including_vat, min_weight_kg, max_weight_kg, price_per_kg_including_vat, available_units, initial_units, sort_order)")
        .eq("seller_user_id", profile.id)
        .order("created_at", { ascending: false }),
      supabase.rpc("my_consumer_listing_views"),
    ]);
    setViews(Object.fromEntries((stats.data || []).map(row => [row.listing_id, row])));
    setUnavailable(Boolean(ordersResult.error || listingsResult.error));
    setOrders(ordersResult.error ? [] : (ordersResult.data || []).map((order) => ({ ...order, ...(order.consumer_listings || {}) })));
    setListings(listingsResult.error ? [] : (listingsResult.data || []));
    setLoading(false);
  }, [profile?.id]);

  useEffect(() => { void load(); }, [load, refreshToken]);

  useEffect(() => {
    const interval = window.setInterval(() => setCurrentTime(Date.now()), 60_000);
    return () => window.clearInterval(interval);
  }, []);

  const updateStatus = async (order, status) => {
    setBusyId(order.id);
    setMessage("");
    setErrorMessage("");
    const { data: sessionData } = await supabase.auth.getSession();
    const finalWeightKg = status === "collected" && order.sale_unit_type === "whole_fish"
      ? String(finalWeights[order.id] || "").replace(",", ".")
      : null;
    if (status === "collected" && order.sale_unit_type === "whole_fish" && !(Number(finalWeightKg) > 0)) {
      setErrorMessage("Täytä punnittu lopullinen paino ennen kuin merkitset tilauksen noudetuksi.");
      setBusyId("");
      return;
    }
    const result = await invokeConsumerOrderAction(sessionData?.session?.access_token, { action: "seller_update_order", orderId: order.id, status, finalWeightKg });
    if (result.error) setErrorMessage(result.error.message || "Tilauksen päivitys epäonnistui.");
    else {
      if (status === "cancelled" && result.data?.notificationWarning) {
        setErrorMessage(result.data.notificationWarning);
      } else if (status === "cancelled") {
        setMessage("Tilaus peruttiin ja asiakkaalle lähetettiin sähköposti.");
      } else {
        setMessage("Kuluttajatilauksen tila päivitettiin.");
      }
      await load();
    }
    setBusyId("");
  };

  const printCustomerCards = async (reservations, listing) => {
    const printKey = `print-${listing?.id || reservations?.[0]?.id || "customer-cards"}`;
    setBusyId(printKey);
    setMessage("");
    setErrorMessage("");
    try {
      let logoDataUrl = "";
      try {
        const logoResponse = await fetch("/logo.png");
        if (logoResponse.ok) {
          const logoBlob = await logoResponse.blob();
          logoDataUrl = `data:${logoBlob.type || "image/png"};base64,${await blobToBase64(logoBlob)}`;
        }
      } catch {
        // Kortti voidaan tulostaa myös ilman kuvaa, jos paikallinen logo ei lataudu.
      }
      const doc = buildConsumerCustomerCardsPdf(reservations, { logoDataUrl });
      const fileName = `asiakaskortit-${Date.now()}.pdf`;
      if (Capacitor.isNativePlatform()) {
        const base64Data = await blobToBase64(doc.output("blob"));
        const { uri } = await Filesystem.writeFile({ path: fileName, data: base64Data, directory: Directory.Cache, recursive: true });
        await Share.share({ title: "Tulosta asiakaskortit", text: `${reservations.length} asiakaskorttia`, url: uri, dialogTitle: "Tulosta tai jaa PDF" });
      } else {
        if (typeof doc.autoPrint === "function") doc.autoPrint();
        const pdfUrl = doc.output("bloburl");
        const opened = window.open(pdfUrl, "_blank", "noopener,noreferrer");
        if (!opened) throw new Error("Salli ponnahdusikkunat asiakaskortin avaamista varten.");
      }
      setMessage(locale === "sv" ? (reservations.length === 1 ? "Kundkortet är klart för utskrift." : `${reservations.length} kundkort är klara för utskrift.`) : locale === "en" ? (reservations.length === 1 ? "The customer card is ready to print." : `${reservations.length} customer cards are ready to print.`) : `${reservations.length === 1 ? "Asiakaskortti" : `${reservations.length} asiakaskorttia`} muodostettiin tulostettavaksi.`);
    } catch (error) {
      if (!String(error?.message || error || "").toLowerCase().includes("cancel")) {
        setErrorMessage(String(error?.message || error || "Asiakaskorttien muodostaminen epäonnistui."));
      }
    } finally {
      setBusyId("");
    }
  };

  const getOrderFinalPrice = (order) => {
    if (order.sale_unit_type !== "whole_fish") return null;
    const typedFinalWeight = Number(numericValue(finalWeights[order.id]));
    const savedFinalWeight = Number(order.final_weight_kg || 0);
    const finalWeightKg = typedFinalWeight > 0 ? typedFinalWeight : savedFinalWeight;
    if (!(finalWeightKg > 0)) return null;

    const listing = listings.find((candidate) => candidate.id === order.listing_id);
    const variant = (listing?.variants || []).find((candidate) => candidate.id === order.variant_id);
    const pricePerKg = Number(variant?.price_per_kg_including_vat || 0);
    if (!(pricePerKg > 0)) return null;

    return {
      finalWeightKg,
      pricePerKg,
      totalIncludingVat: Number((finalWeightKg * pricePerKg).toFixed(2)),
      isTyped: typedFinalWeight > 0,
    };
  };

  const withFinalPricesForCustomerCards = (sourceOrders) => sourceOrders.map((order) => {
    const finalPrice = getOrderFinalPrice(order);
    if (!finalPrice) return order;
    return {
      ...order,
      final_weight_kg: finalPrice.finalWeightKg,
      total_including_vat: finalPrice.totalIncludingVat,
    };
  });

  const startEditingListing = (listing) => {
    setMessage("");
    setErrorMessage("");
    setEditingListing({
      id: listing.id,
      productName: listing.product_name || listing.species || "",
      species: listing.species || "",
      productCategory: listing.product_category || "catch",
      description: listing.description || "",
      pickupMunicipality: listing.municipality || "",
      pickupLocation: listing.pickup_location || "",
      pickupStart: localDateTimeValue(listing.pickup_start),
      pickupEnd: localDateTimeValue(listing.pickup_end),
      orderDeadline: localDateTimeValue(listing.order_deadline),
      paymentMethods: normalizeConsumerPaymentMethods(listing.payment_methods),
      variants: (listing.variants || [])
        .slice()
        .sort((left, right) => Number(left.sort_order || 0) - Number(right.sort_order || 0))
        .map((variant) => ({
          ...variant,
          label: variant.label || "",
          package_size_kg: decimalValue(variant.package_size_kg),
          unit_price_including_vat: decimalValue(isTenthsKgVariant(variant) ? Number(variant.unit_price_including_vat) * 10 : variant.unit_price_including_vat),
          min_weight_kg: decimalValue(variant.min_weight_kg),
          max_weight_kg: decimalValue(variant.max_weight_kg),
          price_per_kg_including_vat: decimalValue(variant.price_per_kg_including_vat),
          available_units: String(isTenthsKgVariant(variant) ? Number(variant.available_units ?? 0) / 10 : variant.available_units ?? 0),
        })),
    });
  };

  const updateEditingVariant = (variantId, field, value) => {
    setEditingListing((current) => current ? ({
      ...current,
      variants: current.variants.map((variant) => variant.id === variantId ? { ...variant, [field]: value } : variant),
    }) : current);
  };

  const saveListing = async (event) => {
    event.preventDefault();
    if (!editingListing) return;
    setBusyId(editingListing.id);
    setMessage("");
    setErrorMessage("");
    const pickupStart = new Date(editingListing.pickupStart);
    const pickupEnd = new Date(editingListing.pickupEnd);
    const orderDeadline = new Date(editingListing.orderDeadline);
    if ([pickupStart, pickupEnd, orderDeadline].some((date) => Number.isNaN(date.getTime()))) {
      setErrorMessage("Tarkista noutoajat ja tilausten määräaika.");
      setBusyId("");
      return;
    }
    if (editingListing.variants.some((variant) => isTenthsKgVariant(variant) && (numericValue(variant.available_units) < 0 || Math.abs(numericValue(variant.available_units) * 10 - Math.round(numericValue(variant.available_units) * 10)) > 1e-8 || Math.abs(numericValue(variant.unit_price_including_vat) * 100 - Math.round(numericValue(variant.unit_price_including_vat) * 100)) > 1e-8))) {
      setErrorMessage("Anna määrä 0,1 kg:n ja kilohinta sentin tarkkuudella."); setBusyId(""); return;
    }
    const variants = editingListing.variants.map((variant) => ({
      id: variant.id,
      sale_unit_type: variant.sale_unit_type,
      label: String(variant.label || "").trim(),
      package_size_kg: variant.sale_unit_type === "package" ? numericValue(variant.package_size_kg) : null,
      unit_price_including_vat: variant.sale_unit_type === "package" || variant.sale_unit_type === "piece" ? numericValue(variant.unit_price_including_vat) / (isTenthsKgVariant(variant) ? 10 : 1) : null,
      min_weight_kg: variant.sale_unit_type === "whole_fish" ? numericValue(variant.min_weight_kg) : null,
      max_weight_kg: variant.sale_unit_type === "whole_fish" ? numericValue(variant.max_weight_kg) : null,
      price_per_kg_including_vat: variant.sale_unit_type === "whole_fish" ? numericValue(variant.price_per_kg_including_vat) : null,
      available_units: isTenthsKgVariant(variant) ? Math.round(numericValue(variant.available_units) * 10) : Number(variant.available_units),
    }));
    if (editingListing.paymentMethods.length < 1) {
      setErrorMessage("Valitse kuluttajaerälle vähintään yksi maksutapa.");
      setBusyId("");
      return;
    }
    if (!String(editingListing.pickupMunicipality || "").trim()) {
      setErrorMessage("Valitse noutopaikan paikkakunta.");
      setBusyId("");
      return;
    }
    const { error } = await supabase.rpc("update_consumer_listing", {
      p_listing_id: editingListing.id,
      p_product_name: editingListing.productName,
      p_description: editingListing.description,
      p_municipality: editingListing.pickupMunicipality,
      p_pickup_location: editingListing.pickupLocation,
      p_pickup_start: pickupStart.toISOString(),
      p_pickup_end: pickupEnd.toISOString(),
      p_order_deadline: orderDeadline.toISOString(),
      p_variants: variants,
      p_payment_methods: editingListing.paymentMethods,
    });
    if (error) {
      setErrorMessage(error.message || "Kuluttajaerän muokkaus epäonnistui.");
    } else {
      setEditingListing(null);
      setMessage("Kuluttajaerän tiedot päivitettiin.");
      await load();
    }
    setBusyId("");
  };

  const setListingSaleStatus = async (listing, nextStatus) => {
    setBusyId(listing.id);
    setMessage("");
    setErrorMessage("");
    const { error } = await supabase.rpc("set_consumer_listing_status", {
      p_listing_id: listing.id,
      p_status: nextStatus,
    });
    if (error) setErrorMessage(error.message || "Kuluttajaerän myyntitilan muuttaminen epäonnistui.");
    else {
      setMessage(nextStatus === "paused" ? "Kuluttajaerän myynti keskeytettiin." : "Kuluttajaerä palautettiin myyntiin.");
      await load();
    }
    setBusyId("");
  };

  const renderOrderCard = (order, listingOrders) => {
    const unitCount = Number(order.unit_count || order.package_count || 0);
    const unitLabel = order.variant_label || displayCatchText(order.sale_unit_type === "piece" ? "kpl" : order.sale_unit_type === "whole_fish" ? "kokonainen kala" : "pakkaus", locale);
    const reservationOrders = listingOrders.filter((candidate) => (candidate.reservation_group_id || candidate.id) === (order.reservation_group_id || order.id));
    const isFirstReservationLine = reservationOrders[0]?.id === order.id;
    const reservation = groupConsumerOrdersForCustomerCards(withFinalPricesForCustomerCards(reservationOrders))[0];
    const isCancelled = order.status === "cancelled";
    const finalPrice = getOrderFinalPrice(order);
    return (
      <div key={order.id} className="seller-order-card" style={{ borderRadius: 14, padding: 14, display: "grid", gap: 11 }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "start", flexWrap: "wrap" }}>
          <div>
            <div style={{ color: "#47705c", fontSize: 12, fontWeight: 800, textTransform: "uppercase", letterSpacing: ".06em" }}>{displayCatchText("Tilattu tuote", locale)}</div>
            <strong style={{ display: "block", marginTop: 3, fontSize: 18 }}>{order.product_name || order.species || "Kalaerä"}</strong>
            <div style={{ marginTop: 4, fontSize: 17, fontWeight: 800 }}>{isTenthsKgVariant({ sale_unit_type: order.sale_unit_type, label: order.variant_label }) ? `${(unitCount / 10).toLocaleString("fi-FI")} kg` : `${unitCount} × ${unitLabel}`}</div>
          </div>
          <span style={{ borderRadius: 999, padding: "6px 10px", background: isCancelled ? "#fee2e2" : "#dcfce7", color: isCancelled ? "#b91c1c" : "#166534", fontSize: 13, fontWeight: 800 }}>{displayCatchText(statusLabel[order.status] || order.status, locale)}</span>
        </div>
        <div style={{ border: "1px solid #d1e2f3", borderRadius: 12, padding: 12, background: "#f2f8ff" }}>
          <div style={{ color: "#47705c", fontSize: 12, fontWeight: 800, textTransform: "uppercase", letterSpacing: ".06em" }}>{displayCatchText("Tilaaja", locale)}</div>
          <strong style={{ display: "block", marginTop: 3, fontSize: 18 }}>{order.consumer_name || displayCatchText("Nimi puuttuu", locale)}</strong>
          <div style={{ marginTop: 4, color: "#315b4a", fontWeight: 650 }}>{order.consumer_phone || displayCatchText("Puhelinnumero puuttuu", locale)}</div>
          <div style={{ marginTop: 2, color: "#526b60", overflowWrap: "anywhere" }}>{order.consumer_email || displayCatchText("Sähköposti puuttuu", locale)}</div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap", color: "#315b4a" }}><span><strong>{displayCatchText("Tilauksen arvo:", locale)}</strong> {money(order.total_including_vat)}</span><span>{order.pickup_location || displayCatchText("Noutopaikka puuttuu", locale)}</span></div>
        {order.sale_unit_type === "whole_fish" && order.estimated_weight_kg ? <div style={{ color: "#526b60" }}>{displayCatchText("Arvioitu paino", locale)} {Number(order.estimated_weight_kg).toLocaleString("fi-FI")} kg · {displayCatchText("lopullinen paino vahvistetaan noudettaessa", locale)}</div> : null}
        {order.sale_unit_type === "whole_fish" && !["collected", "cancelled", "expired"].includes(order.status) ? (
          <label style={{ display: "grid", gap: 5, maxWidth: 260 }}>
            <span>{displayCatchText("Punnittu lopullinen paino (kg)", locale)}</span>
            <input inputMode="decimal" value={finalWeights[order.id] || ""} onChange={(event) => setFinalWeights((current) => ({ ...current, [order.id]: event.target.value }))} placeholder={displayCatchText("Esim. 2,65", locale)} />
          </label>
        ) : null}
        {finalPrice?.isTyped ? <div style={{ color: "#166534", fontWeight: 750 }}>{displayCatchText("Lopullinen hinta asiakaskortille:", locale)} {money(finalPrice.totalIncludingVat)} ({finalPrice.finalWeightKg.toLocaleString("fi-FI", { maximumFractionDigits: 3 })} kg × {money(finalPrice.pricePerKg)}/kg)</div> : null}
        {order.sale_unit_type === "whole_fish" && order.final_weight_kg ? <div style={{ color: "#526b60" }}>{displayCatchText("Lopullinen paino", locale)} {Number(order.final_weight_kg).toLocaleString("fi-FI")} kg</div> : null}
        {order.consumer_note ? <div style={{ borderLeft: "3px solid #86efac", paddingLeft: 10, color: "#526b60" }}><strong>{displayCatchText("Viesti:", locale)}</strong> {order.consumer_note}</div> : null}
        <div style={{ color: "#526b60", fontSize: 13 }}>{displayCatchText("Palvelukomissio:", locale)} {isCancelled ? (order.commission_status === "invoiced" || order.commission_status === "paid" ? (locale === "sv" ? "Avbokad – eventuell kreditering kontrolleras" : locale === "en" ? "Cancelled – credit to be reviewed" : "Peruttu – hyvitys tarkistetaan") : (locale === "sv" ? "Debiteras inte" : locale === "en" ? "Not charged" : "Ei veloiteta")) : <>{money(order.commission_amount)} · {order.commission_status === "unbilled" ? displayCatchText("laskuttamatta", locale) : order.commission_status}</>}</div>
        {order.reservation_group_id ? <div style={{ color: "#526b60", fontSize: 12 }}>{displayCatchText("Varaustunnus", locale)} {String(order.reservation_group_id).slice(0, 8).toUpperCase()}</div> : null}
        <div className="seller-card-actions" style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {isFirstReservationLine && reservation ? <button disabled={busyId.startsWith("print-")} onClick={() => printCustomerCards([reservation], order)}>{displayCatchText("Tulosta asiakaskortti 4×3", locale)}</button> : null}
          {["reserved", "confirmed", "ready"].includes(order.status) ? <button disabled={busyId === order.id} onClick={() => updateStatus(order, "collected")}>{displayCatchText("Merkitse noudetuksi", locale)}</button> : null}
          {!['collected', 'cancelled'].includes(order.status) ? <button disabled={busyId === order.id} onClick={() => updateStatus(order, "cancelled")}>{displayCatchText("Peru varaus", locale)}</button> : null}
        </div>
      </div>
    );
  };

  const renderListingCard = (listing, { ended = false } = {}) => {
    const link = getConsumerListingUrl(listing.id);
    const packageKilos = (listing.variants || []).filter((variant) => variant.sale_unit_type === "package").reduce((sum, variant) => sum + Number(variant.package_size_kg || 0) * Number(variant.available_units || 0), 0);
    const wholeFish = (listing.variants || []).filter((variant) => variant.sale_unit_type === "whole_fish");
    const pieceVariants = (listing.variants || []).filter((variant) => variant.sale_unit_type === "piece");
    const pieceCount = pieceVariants.reduce((sum, variant) => sum + Number(variant.available_units || 0), 0);
    const minKilos = wholeFish.reduce((sum, variant) => sum + Number(variant.min_weight_kg || 0) * Number(variant.available_units || 0), 0);
    const maxKilos = wholeFish.reduce((sum, variant) => sum + Number(variant.max_weight_kg || 0) * Number(variant.available_units || 0), 0);
    const balanceLabel = wholeFish.length > 0 ? "Arvioitu saldo" : "Saldo";
    const weightVariants = pieceVariants.filter(isTenthsKgVariant);
    const balanceValue = weightVariants.length > 0 && weightVariants.length === pieceVariants.length
      ? `${(pieceCount / 10).toLocaleString("fi-FI")} kg`
      : pieceVariants.length > 0
      ? `${pieceCount.toLocaleString("fi-FI")} ${listing.product_category && listing.product_category !== "catch" ? (locale === "sv" ? "st" : locale === "en" ? "pcs" : "kpl") : (locale === "sv" ? "kräftor" : locale === "en" ? "crayfish" : "rapua")}`
      : wholeFish.length > 0
        ? `${minKilos.toLocaleString("fi-FI")}–${maxKilos.toLocaleString("fi-FI")} kg`
        : `${packageKilos.toLocaleString("fi-FI")} kg`;
    const listingOrders = orders.filter((order) => order.listing_id === listing.id);
    const printableOrders = listingOrders.filter((order) => !["cancelled", "expired"].includes(order.status));
    const customerCards = groupConsumerOrdersForCustomerCards(withFinalPricesForCustomerCards(printableOrders));
    return (
      <div key={listing.id} className="seller-listing-card" style={{ borderRadius: 16, padding: 13, display: "grid", gap: 8 }}>
        <h3 className="seller-listing-title">{formatConsumerListingSellerTitle(listing)}</h3>
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <strong style={{ color: ended ? "#b91c1c" : listingStatusColor[listing.status] || "#475569" }}>{displayCatchText(ended ? "Päättynyt" : listingStatusLabel[listing.status] || listing.status, locale)}</strong>
          {ended ? <span style={{ borderRadius: 999, padding: "4px 8px", background: "#e2e8f0", color: "#475569", fontSize: 12, fontWeight: 800 }}>{displayCatchText("Noutoaika päättynyt", locale)}</span> : null}
        </div>
        <div className="seller-listing-balance" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap", borderRadius: 14, padding: "11px 14px" }}>
          <span style={{ fontSize: 12, fontWeight: 900, letterSpacing: ".08em", textTransform: "uppercase" }}>{displayCatchText(balanceLabel, locale)}</span>
          <strong style={{ fontSize: 21, lineHeight: 1.15 }}>{balanceValue}</strong>
        </div>
        <div style={{ color: "#526b60", fontSize: 13 }}>{displayCatchText("Nouto", locale)} {displayCatchText(pickupTime(listing.pickup_start, listing.pickup_end, locale), locale)} · {listing.pickup_location}</div>
        <div style={{ color: "#526b60", fontSize: 13 }}>{displayCatchText("Tilaukset viimeistään", locale)} {listing.order_deadline ? new Date(listing.order_deadline).toLocaleString(locale, { dateStyle: "short", timeStyle: "short" }) : "–"}</div>
        <div style={{ color: "#315b4a", fontSize: 13 }}><strong>{displayCatchText("Maksutavat:", locale)}</strong> {formatConsumerPaymentMethods(listing.payment_methods).split(", ").map((method) => displayCatchText(method, locale)).join(", ")}</div>
        <ListingStats stats={views[listing.id]} orders={printableOrders} locale={locale} />
        <div className="seller-card-actions" style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button type="button" onClick={() => openExternal(link)}>{displayCatchText("Avaa julkinen linkki", locale)}</button>
          <button type="button" onClick={async () => { await navigator.clipboard.writeText(link); setMessage("Kalaerän julkinen linkki kopioitiin."); }}>{displayCatchText("Kopioi linkki", locale)}</button>
          <button type="button" disabled={busyId === listing.id} onClick={() => startEditingListing(listing)}>{displayCatchText("Muokkaa erää", locale)}</button>
          {customerCards.length > 0 ? <button type="button" disabled={busyId.startsWith("print-")} onClick={() => printCustomerCards(customerCards, listing)}>{displayCatchText("Tulosta kaikki asiakaskortit 4×3", locale)} ({customerCards.length})</button> : null}
          {listing.status === "published" ? <button type="button" disabled={busyId === listing.id} onClick={() => setListingSaleStatus(listing, "paused")}>{displayCatchText("Keskeytä myynti", locale)}</button> : null}
          {listing.status === "paused" ? <button type="button" disabled={busyId === listing.id} onClick={() => setListingSaleStatus(listing, "published")}>{displayCatchText("Jatka myyntiä", locale)}</button> : null}
        </div>
        <div style={{ borderTop: ended ? "2px solid #e2e8f0" : "2px solid #dcf2e4", marginTop: 5, paddingTop: 12, display: "grid", gap: 9 }}>
          <strong style={{ fontSize: 17 }}>{locale === "sv" ? "Beställningar för detta parti" : locale === "en" ? "Orders for this batch" : "Tämän erän tilaukset"} ({listingOrders.length})</strong>
          {listingOrders.length > 0 ? listingOrders.map((order) => renderOrderCard(order, listingOrders)) : <div style={{ color: "#647a70", fontSize: 13 }}>{displayCatchText("Ei tilauksia tähän kuluttajaerään.", locale)}</div>}
        </div>
      </div>
    );
  };

  const openExternal = async (url) => {
    try {
      await Browser.open({ url });
    } catch {
      window.open(url, "_blank", "noopener,noreferrer");
    }
  };

  if (unavailable) {
    return <div style={{ border: "1px dashed #94a3b8", borderRadius: 18, padding: 16, color: "#64748b", background: "#f8fafc" }}><strong>{displayCatchText("Kuluttajamyynti", locale)}</strong><div style={{ marginTop: 5 }}>{displayCatchText("Kuluttajatilauksia ei voitu hakea. Nykyinen B2B-myynti toimii normaalisti.", locale)}</div></div>;
  }

  const activeListings = listings.filter((listing) => !isConsumerListingPickupEnded(listing, currentTime));
  const endedListings = listings.filter((listing) => isConsumerListingPickupEnded(listing, currentTime));

  return (
    <div className="consumer-seller-panel" style={{ borderRadius: 20, padding: 18, display: "grid", gap: 14 }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "start", flexWrap: "wrap" }}>
        <div><strong className="seller-panel-title">{displayCatchText("Kuluttajatilaukset", locale)}</strong><div className="seller-panel-subtitle">{locale === "sv" ? "Konsumentreservationerna är separata från företagskundernas erbjudanden. Totalt antal beställningar:" : locale === "en" ? "Consumer reservations are separate from offers to business buyers. Total orders:" : "B2C-varaukset ovat erillään yritysostajien tarjouksista. Tilauksia yhteensä"} {orders.length}.</div></div>
        <div className="seller-panel-actions">
          <button type="button" onClick={() => void load()} disabled={loading}>{locale === "sv" ? (loading ? "Uppdaterar…" : "Uppdatera beställningar") : locale === "en" ? (loading ? "Refreshing…" : "Refresh orders") : (loading ? "Päivitetään…" : "Päivitä tilaukset")}</button>
          <button type="button" className="seller-primary-action" disabled={loading} onClick={() => setCreatingProduct(true)}>{displayCatchText("Uusi myynti-ilmoitus", locale)}</button>
          <button type="button" onClick={() => openExternal(getConsumerListingUrl())}>{displayCatchText("Avaa kuluttajamarkkinapaikka", locale)}</button>
        </div>
      </div>
      {creatingProduct ? <ConsumerProductDialog profile={profile} previousListing={listings.find((listing) => listing.seller_user_id === profile?.id && listing.status !== "draft")} onClose={() => setCreatingProduct(false)} onPublished={async ({ continueCreating } = {}) => { setCreatingProduct(Boolean(continueCreating)); setMessage("Tuotteen myynti-ilmoitus julkaistiin."); await load(); }} /> : null}
      {loading ? <div>{displayCatchText("Haetaan kuluttajaeriä ja tilauksia…", locale)}</div> : null}
      {listings.length > 0 ? (
        <div style={{ display: "grid", gap: 9 }}>
          <strong>{locale === "sv" ? "Aktiva och kommande konsumentpartier" : locale === "en" ? "Active and upcoming consumer listings" : "Aktiiviset ja tulevat kuluttajaerät"} ({activeListings.length})</strong>
          {activeListings.length > 0
            ? activeListings.map((listing) => renderListingCard(listing))
            : <div style={{ color: "#647a70", fontSize: 13 }}>{displayCatchText("Ei aktiivisia tai tulevia kuluttajaeriä.", locale)}</div>}
          {endedListings.length > 0 ? (
            <details style={{ marginTop: 5, border: "1px solid #cbd5e1", borderRadius: 14, padding: "11px 13px", background: "rgba(248, 250, 252, 0.9)" }}>
              <summary style={{ cursor: "pointer", color: "#334155", fontWeight: 800, userSelect: "none" }}>{locale === "sv" ? "Avslutade partier" : locale === "en" ? "Ended listings" : "Päättyneet erät"} ({endedListings.length})</summary>
              <div style={{ display: "grid", gap: 9, marginTop: 12 }}>
                {endedListings.map((listing) => renderListingCard(listing, { ended: true }))}
              </div>
            </details>
          ) : null}
        </div>
      ) : null}
      {!loading && listings.length === 0 ? <div style={{ color: "#47705c" }}>{displayCatchText("Ei vielä kuluttajaeriä.", locale)}</div> : null}
      {editingListing ? (
        <div role="dialog" aria-modal="true" aria-label={displayCatchText("Muokkaa kuluttajaerää", locale)} style={{ position: "fixed", inset: 0, zIndex: 4000, display: "grid", placeItems: "center", padding: 14, background: "rgba(15, 35, 27, 0.66)" }} onMouseDown={(event) => { if (event.target === event.currentTarget && busyId !== editingListing.id) setEditingListing(null); }}>
          <form className="seller-edit-dialog" onSubmit={saveListing} style={{ width: "min(680px, 100%)", maxHeight: "calc(100dvh - 28px)", overflowY: "auto", borderRadius: 20, padding: 20, background: "white", display: "grid", gap: 14, boxShadow: "0 24px 80px rgba(0,0,0,.28)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
              <strong style={{ fontSize: 22 }}>{displayCatchText("Muokkaa kuluttajaerää", locale)}</strong>
              <button type="button" disabled={busyId === editingListing.id} onClick={() => setEditingListing(null)} aria-label={displayCatchText("Sulje", locale)}>×</button>
            </div>
            <label style={{ display: "grid", gap: 5 }}><span>{displayCatchText("Tuotteen nimi", locale)}</span><input required value={editingListing.productName} onChange={(event) => setEditingListing((current) => ({ ...current, productName: event.target.value }))} /></label>
            <label style={{ display: "grid", gap: 5 }}><span>{displayCatchText("Kuvaus kuluttajalle", locale)}</span><textarea rows="3" value={editingListing.description} onChange={(event) => setEditingListing((current) => ({ ...current, description: event.target.value }))} /></label>
            <label style={{ display: "grid", gap: 5 }}><span>{displayCatchText("Noutopaikan paikkakunta", locale)}</span><input required value={editingListing.pickupMunicipality} onChange={(event) => setEditingListing((current) => ({ ...current, pickupMunicipality: event.target.value }))} /></label>
            <label style={{ display: "grid", gap: 5 }}><span>{displayCatchText("Noutopaikka", locale)}</span><input required value={editingListing.pickupLocation} onChange={(event) => setEditingListing((current) => ({ ...current, pickupLocation: event.target.value }))} /></label>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 10 }}>
              <label style={{ display: "grid", gap: 5 }}><span>{displayCatchText("Noudettavissa alkaen", locale)}</span><input required type="datetime-local" value={editingListing.pickupStart} onChange={(event) => setEditingListing((current) => ({ ...current, pickupStart: event.target.value }))} /></label>
              <label style={{ display: "grid", gap: 5 }}><span>{displayCatchText("Noudettavissa asti", locale)}</span><input required type="datetime-local" value={editingListing.pickupEnd} onChange={(event) => setEditingListing((current) => ({ ...current, pickupEnd: event.target.value }))} /></label>
              <label style={{ display: "grid", gap: 5 }}><span>{displayCatchText("Tilaukset viimeistään", locale)}</span><input required type="datetime-local" value={editingListing.orderDeadline} onChange={(event) => setEditingListing((current) => ({ ...current, orderDeadline: event.target.value }))} /></label>
            </div>
            <div style={{ display: "grid", gap: 7 }}>
              <strong>{displayCatchText("Maksutavat", locale)}</strong>
              <div style={{ display: "flex", gap: 9, flexWrap: "wrap" }}>
                {CONSUMER_PAYMENT_METHOD_OPTIONS.map((method) => {
                  const selected = editingListing.paymentMethods.includes(method);
                  return (
                    <label key={method} style={{ border: selected ? "1px solid #2563eb" : "1px solid #cbd5e1", borderRadius: 12, padding: "9px 11px", background: selected ? "#dbeafe" : "#fff", color: selected ? "#1e3a8a" : "#334155", cursor: "pointer" }}>
                      <input
                        type="checkbox"
                        checked={selected}
                        onChange={() => setEditingListing((current) => ({
                          ...current,
                          paymentMethods: selected
                            ? current.paymentMethods.filter((item) => item !== method)
                            : [...current.paymentMethods, method],
                        }))}
                      />{" "}{displayCatchText(method, locale)}
                    </label>
                  );
                })}
              </div>
            </div>
            <strong>{displayCatchText("Myyntivaihtoehdot", locale)}</strong>
            {editingListing.variants.map((variant) => (
              <div key={variant.id} style={{ border: "1px solid #bbdec8", borderRadius: 14, padding: 12, display: "grid", gap: 10 }}>
                <label style={{ display: "grid", gap: 5 }}><span>{displayCatchText(isTenthsKgVariant(variant) ? "Myyntiyksikkö" : variant.sale_unit_type === "piece" ? ((editingListing.productCategory === "catch" && /rapu/i.test(editingListing.species)) ? "Rapujen kokoluokka" : "Myyntiyksikkö") : variant.sale_unit_type === "whole_fish" ? "Kokoluokan nimi" : "Pakkauksen nimi", locale)}</span><input required readOnly={isTenthsKgVariant(variant)} value={variant.label} onChange={(event) => updateEditingVariant(variant.id, "label", event.target.value)} /></label>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(145px, 1fr))", gap: 10 }}>
                  {variant.sale_unit_type === "package" ? (
                    <>
                      <label style={{ display: "grid", gap: 5 }}><span>{displayCatchText("Pakkauksen koko kg", locale)}</span><input required inputMode="decimal" value={variant.package_size_kg} onChange={(event) => updateEditingVariant(variant.id, "package_size_kg", event.target.value)} /></label>
                      <label style={{ display: "grid", gap: 5 }}><span>{displayCatchText("Hinta / pakkaus (€)", locale)}</span><input required inputMode="decimal" value={variant.unit_price_including_vat} onChange={(event) => updateEditingVariant(variant.id, "unit_price_including_vat", event.target.value)} /></label>
                    </>
                  ) : variant.sale_unit_type === "piece" ? (
                    <label style={{ display: "grid", gap: 5 }}><span>{(isTenthsKgVariant(variant) ? displayCatchText("Kilohinta (€ / kg)", locale) : editingListing.productCategory === "catch" && /rapu/i.test(editingListing.species) ? displayCatchText("Kappalehinta (€ / rapu)", locale) : locale === "sv" ? "Styckpris (€ / st)" : locale === "en" ? "Unit price (€ / item)" : "Kappalehinta (€ / kpl)")}</span><input required inputMode="decimal" value={variant.unit_price_including_vat} onChange={(event) => updateEditingVariant(variant.id, "unit_price_including_vat", event.target.value)} /></label>
                  ) : (
                    <>
                      <label style={{ display: "grid", gap: 5 }}><span>{displayCatchText("Pienin paino kg", locale)}</span><input required inputMode="decimal" value={variant.min_weight_kg} onChange={(event) => updateEditingVariant(variant.id, "min_weight_kg", event.target.value)} /></label>
                      <label style={{ display: "grid", gap: 5 }}><span>{displayCatchText("Suurin paino kg", locale)}</span><input required inputMode="decimal" value={variant.max_weight_kg} onChange={(event) => updateEditingVariant(variant.id, "max_weight_kg", event.target.value)} /></label>
                      <label style={{ display: "grid", gap: 5 }}><span>{displayCatchText("Kilohinta (€ / kg)", locale)}</span><input required inputMode="decimal" value={variant.price_per_kg_including_vat} onChange={(event) => updateEditingVariant(variant.id, "price_per_kg_including_vat", event.target.value)} /></label>
                    </>
                  )}
                  <label style={{ display: "grid", gap: 5 }}><span>{displayCatchText(isTenthsKgVariant(variant) ? "Jäljellä (kg)" : "Jäljellä (kpl)", locale)}</span><input required type="number" min="0" step={isTenthsKgVariant(variant) ? "0.1" : "1"} value={variant.available_units} onChange={(event) => updateEditingVariant(variant.id, "available_units", event.target.value)} /></label>
                </div>
              </div>
            ))}
            <div style={{ color: "#526b60", fontSize: 13 }}>{displayCatchText("Aiemmat varaukset säilyvät ennallaan. Jäljellä oleva määrä ei sisällä jo varattuja tuotteita.", locale)}</div>
            {errorMessage ? <div style={{ color: "#b91c1c" }}>{displayCatchText(errorMessage, locale)}</div> : null}
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, flexWrap: "wrap" }}>
              <button type="button" disabled={busyId === editingListing.id} onClick={() => setEditingListing(null)}>{displayCatchText("Peruuta", locale)}</button>
              <button type="submit" disabled={busyId === editingListing.id}>{displayCatchText(busyId === editingListing.id ? "Tallennetaan…" : "Tallenna muutokset", locale)}</button>
            </div>
          </form>
        </div>
      ) : null}
      {message ? <div style={{ color: "#166534" }}>{displayCatchText(message, locale)}</div> : null}
      {!editingListing && errorMessage ? <div style={{ color: "#b91c1c" }}>{displayCatchText(errorMessage, locale)}</div> : null}
    </div>
  );
}

export function ListingStats({ stats, orders, locale }) {
  if (!stats) return null;
  const count = new Set(orders.map(order => order.reservation_group_id || order.id)).size;
  const [views, purchases, today, week, note] = {
    fi: ["katselu", "tilaus", "Tänään", "Viimeiset 7 päivää", "Sama henkilö voi avata ilmoituksen useasti. Perutut ja vanhentuneet tilaukset on jätetty pois."],
    sv: ["visning", "beställning", "I dag", "Senaste 7 dagarna", "Samma person kan öppna annonsen flera gånger. Avbokade och utgångna beställningar räknas inte."],
    en: ["view", "order", "Today", "Last 7 days", "Repeat views count. Cancelled and expired orders are excluded."],
  }[locale];
  const plural = locale === "sv" ? "ar" : "s";
  const viewLabel = stats.total === 1 ? views : locale === "fi" ? "katselua" : views + plural;
  const orderLabel = count === 1 ? purchases : locale === "fi" ? "tilausta" : purchases + plural;
  return (
    <details style={{ color: "#315b4a", fontSize: 13, lineHeight: 1.6 }}>
      <summary style={{ cursor: "pointer", fontWeight: 700 }}>
        {stats.total} {viewLabel} · {count} {orderLabel}
      </summary>
      <div>{today} {stats.today} · {week} {stats.week}</div>
      <div>{note}</div>
    </details>
  );
}
