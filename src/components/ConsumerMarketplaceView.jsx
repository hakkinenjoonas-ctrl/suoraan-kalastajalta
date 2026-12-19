import { observeListingView } from "../lib/consumerViews.js";
import { supabase } from "../lib/supabase.js";
import { AccountMarketing } from "./EmailMarketing.jsx";
import { LEGAL_TERMS_URL, LEGAL_TERMS_VERSION } from "../lib/legalTerms.js";
import CompanyIntroduction from "./CompanyIntroduction.jsx";
import { consumerSellerKey, sameSellerProducts, calculateSellerReservationBasket } from "../lib/consumerSellerProducts.js";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { filterConsumerListings, formatConsumerPaymentMethods, getConsumerAppDeepLink, getConsumerListingPath, normalizeConsumerQuantityInput, isTenthsKgVariant } from "../lib/consumerMarketplace.js";
import { usePullToRefresh } from "../hooks/usePullToRefresh.js";
import { displayCatchText, displayGearName, displaySpeciesName, LanguageSelector, useI18n } from "../lib/i18n.jsx";

const money = (value) => `${Number(value || 0).toLocaleString("fi-FI", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
const quantity = (value) => Number(value || 0).toLocaleString("fi-FI", { maximumFractionDigits: 2 });
const dateTime = (value, locale = "fi") => value ? new Date(value).toLocaleString(locale === "en" ? "en-GB" : locale === "sv" ? "sv-FI" : "fi-FI", { dateStyle: "short", timeStyle: "short" }) : displayCatchText("Sovitaan myyjän kanssa", locale);
const time = (value) => value ? new Date(value).toLocaleTimeString("fi-FI", { hour: "2-digit", minute: "2-digit" }) : "";
export const localizedPaymentMethods = (values, locale) => formatConsumerPaymentMethods(values).split(", ").map((method) => displayCatchText(method, locale)).join(", ");

export function SellerDetails({ listing, locale = "fi" }) {
  return <div className="consumer-seller-details">
    <div><strong>{displayCatchText("Myyjä", locale)}:</strong> {listing.sellerName} ({displayCatchText("elinkeinonharjoittaja", locale)})</div>
    <CompanyIntroduction text={listing.sellerIntroduction} locale={locale} />
    <details>
      <summary>{locale === "sv" ? "Visa säljarens uppgifter" : locale === "en" ? "View seller details" : "Näytä myyjän tiedot"}</summary>
      <div className="consumer-seller-details-content">
        {listing.sellerBusinessId ? <span><strong>{displayCatchText("Y-tunnus", locale)}:</strong> {listing.sellerBusinessId}</span> : null}
        {listing.sellerAddress || listing.sellerCity ? <span><strong>{locale === "sv" ? "Säljarens adress" : locale === "en" ? "Seller address" : "Myyjän osoite"}:</strong> {[listing.sellerAddress, [listing.sellerPostcode, listing.sellerCity].filter(Boolean).join(" ")].filter(Boolean).join(", ")}</span> : null}
        {listing.sellerEmail ? <span><strong>{displayCatchText("Sähköposti", locale)}:</strong> <a href={`mailto:${listing.sellerEmail}`}>{listing.sellerEmail}</a></span> : null}
        {listing.sellerPhone ? <span><strong>{displayCatchText("Puhelin", locale)}:</strong> <a href={`tel:${listing.sellerPhone}`}>{listing.sellerPhone}</a></span> : null}
      </div>
    </details>
  </div>;
}

const isKilogramUnit = (variant) => variant?.unitType === "piece" && (String(variant?.label || "").trim() === "1 kg" || isTenthsKgVariant(variant));

export function variantOptionLabel(variant, locale = "fi") {
  const label = String(variant?.label || "").trim();
  if (isTenthsKgVariant(variant)) return `${money(variant.unitPrice * 10)}/kg`;
  const labelNumbers = [...label.matchAll(/\d+(?:[.,]\d+)?/g)].map((match) => Number(match[0].replace(",", ".")));
  const includesNumber = (value) => labelNumbers.some((number) => Math.abs(number - Number(value)) < 0.001);
  if (variant?.unitType === "whole_fish") {
    const detail = `${quantity(variant.minWeightKg)}–${quantity(variant.maxWeightKg)} kg/${displayCatchText("kpl", locale)} · ${money(variant.pricePerKg)}/kg`;
    return label && !(includesNumber(variant.minWeightKg) && includesNumber(variant.maxWeightKg)) ? `${label} · ${detail}` : detail;
  }
  if (variant?.unitType === "piece") {
    return `${label || displayCatchText("Tuote", locale)} · ${money(variant?.unitPrice)}/${isKilogramUnit(variant) ? "kg" : displayCatchText("kpl", locale)}`;
  }
  const detail = `${quantity(variant?.packageSizeKg)} kg · ${money(variant?.unitPrice)}`;
  return label && !includesNumber(variant?.packageSizeKg) ? `${label} · ${detail}` : detail;
}

export function orderQuantityLabel(order, locale) {
  const count = order.unit_count ?? order.package_count;
  if (isTenthsKgVariant(order)) return (count / 10).toLocaleString(locale) + " kg";
  const unit = order.variant_label || displayCatchText(order.sale_unit_type === "piece" ? "kpl" : order.sale_unit_type === "whole_fish" ? "kokonainen kala" : "pakkaus", locale);
  return count + " × " + unit;
}

export function pickupWindow(start, end, locale = "fi", fullDate = false) {
  if (!start) return displayCatchText("Sovitaan myyjän kanssa", locale);
  const startDate = new Date(start);
  const date = startDate.toLocaleDateString(locale === "sv" ? "sv-FI" : locale === "en" ? "en-GB" : "fi-FI", fullDate ? { weekday: "long", day: "numeric", month: "long", year: "numeric" } : { weekday: "short", day: "numeric", month: "numeric" });
  return `${date} ${locale === "sv" ? "kl." : locale === "en" ? "at" : "klo"} ${time(start)}${end ? `–${time(end)}` : ""}`;
}

export function pickupPlace(listing, locale = "fi") {
  const location = String(listing?.pickupLocation || listing?.pickup_location || "").trim();
  const municipality = String(listing?.municipality || "").trim();
  if (!location) return municipality || displayCatchText("Noutopaikka vahvistetaan", locale);
  if (!municipality || location.toLocaleLowerCase("fi-FI").includes(municipality.toLocaleLowerCase("fi-FI"))) return location;
  return `${location}, ${municipality}`;
}

export function reservationUnitLabel(variant) {
  return isKilogramUnit(variant) ? "kg" : variant?.unitType === "piece" || variant?.unitType === "whole_fish" ? "kpl" : "pakkausta";
}

function orderingClosed(listing) {
  const deadline = Date.parse(listing?.orderDeadline || "");
  return Number.isFinite(deadline) && deadline <= Date.now();
}

function groupOrderStatus(orders) {
  if (orders.every((order) => order.status === "collected")) return "Noudettu";
  if (orders.every((order) => order.status === "cancelled")) return "Peruttu";
  if (orders.every((order) => order.status === "expired")) return "Vanhentunut";
  return "Varattu";
}

function FishPlaceholder({ species }) {
  const { locale } = useI18n();
  return (
    <div className="consumer-fish-placeholder" aria-label={`${species} – ${displayCatchText("Kuva tulossa", locale)}`}>
      <span aria-hidden="true">🐟</span>
      <small>{displayCatchText("Kuva tulossa", locale)}</small>
    </div>
  );
}

function getStartingPrice(listing) {
  const prices = (listing.variants || [])
    .map((variant) => variant.unitType === "whole_fish" ? variant.pricePerKg : isTenthsKgVariant(variant) ? variant.unitPrice * 10 : variant.unitPrice)
    .filter((value) => Number(value) > 0);
  return prices.length > 0 ? Math.min(...prices) : 0;
}

function listingIsKilogram(listing) { return listing.variants?.length > 0 && listing.variants.every(isKilogramUnit); }

function listingUnitType(listing) {
  if ((listing.variants || []).some((variant) => variant.unitType === "piece")) return "piece";
  if ((listing.variants || []).some((variant) => variant.unitType === "whole_fish")) return "whole_fish";
  return "package";
}

export default function ConsumerMarketplaceView({
  listings,
  soldListings = [],
  orders,
  loading,
  error,
  user,
  consumerProfile,
  alertSubscriptions = [],
  busy,
  message,
  initialListingId = "",
  onOpenAuth,
  onReturnToMainApp,
  onSignOut,
  onSaveOwnDetails,
  onDeleteOwnAccount,
  onRefresh,
  onReserve,
  onCancelReservation,
  onSubscribe,
  onUnsubscribe,
}) {
  const { locale } = useI18n();
  const [search, setSearch] = useState("");
  const [sellerFilter, setSellerFilter] = useState(null);
  const [species, setSpecies] = useState("");
  const [municipality, setMunicipality] = useState("");
  const [soldOpen, setSoldOpen] = useState(false);
  const [selected, setSelected] = useState(null);
  const viewedId = selected?.id;
  useEffect(() => {
    if (!viewedId) return;
    return observeListingView(async () => {
      try {
        await supabase.rpc("record_consumer_listing_view", { p_listing_id: viewedId });
      } catch {
        // Analytics must never interrupt a reservation.
      }
    });
  }, [viewedId]);
  const listingDialogRef = useRef(null);
  useEffect(() => { listingDialogRef.current?.scrollTo({ top: 0 }); }, [selected?.id]);
  const [expandedImage, setExpandedImage] = useState(null);
  useEffect(() => {
    if (!expandedImage) return undefined;
    const onKeyDown = (event) => { if (event.key === "Escape") setExpandedImage(null); };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [expandedImage]);
  const [handledInitialListingId, setHandledInitialListingId] = useState("");
  const [variantQuantities, setVariantQuantities] = useState({});
  const [customerName, setCustomerName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [termsAcceptedAt, setTermsAcceptedAt] = useState("");
  const [reservationError, setReservationError] = useState("");
  const [alertsOpen, setAlertsOpen] = useState(() => typeof window !== "undefined" && window.location.hash === "#kalaerailmoitukset");
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [accountForm, setAccountForm] = useState({ displayName: "", phone: "" });
  const [alertSpecies, setAlertSpecies] = useState("");
  const [alertMunicipality, setAlertMunicipality] = useState("");
  const { pullDistance: pullRefreshDistance, refreshing: pullRefreshing, threshold: pullRefreshThreshold } = usePullToRefresh(onRefresh, {
    enabled: !selected && !alertsOpen && !menuOpen && !accountOpen,
  });

  const speciesOptions = useMemo(() => Array.from(new Set(listings.map((item) => item.species).filter(Boolean))).sort(), [listings]);
  const municipalityOptions = useMemo(() => Array.from(new Set(listings.map((item) => item.municipality).filter(Boolean))).sort(), [listings]);
  const visibleListings = useMemo(() => filterConsumerListings(sellerFilter ? sameSellerProducts(listings, sellerFilter) : listings, { search, species, municipality }), [listings, search, species, municipality, sellerFilter]);
  const sellerProductCounts = useMemo(() => {
    const counts = new Map();
    for (const item of filterConsumerListings(listings)) {
      const key = consumerSellerKey(item);
      counts.set(key, (counts.get(key) || 0) + 1);
    }
    return counts;
  }, [listings]);
  const otherSellerProducts = selected ? sameSellerProducts(listings, selected).filter((item) => item.id !== selected.id && !orderingClosed(item)) : [];
  const sellerProductsHeadingRef = useRef(null);
  useEffect(() => {
    if (!sellerFilter) return;
    sellerProductsHeadingRef.current?.focus({ preventScroll: true });
    sellerProductsHeadingRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [sellerFilter]);
  function showSellerProducts(listing) {
    setSellerFilter({ ...listing });
    setSelected(null);
    setSearch(""); setSpecies(""); setMunicipality("");
  }
  const groupedOrders = useMemo(() => {
    const groups = new Map();
    orders.forEach((order) => {
      const key = order.reservation_group_id || order.id;
      if (!groups.has(key)) groups.set(key, { id: key, orders: [], first: order });
      groups.get(key).orders.push(order);
    });
    return Array.from(groups.values());
  }, [orders]);
  const activeOrderGroups = useMemo(
    () => groupedOrders.filter((group) => group.orders.some((order) => ["reserved", "confirmed", "ready"].includes(order.status))),
    [groupedOrders],
  );
  const orderHistoryGroups = useMemo(
    () => groupedOrders.filter((group) => !group.orders.some((order) => ["reserved", "confirmed", "ready"].includes(order.status))),
    [groupedOrders],
  );
  const reservationProducts = selected ? [selected, ...otherSellerProducts] : [];
  const totals = selected ? calculateSellerReservationBasket(reservationProducts, variantQuantities) : null;

  useEffect(() => {
    const accountName = String(consumerProfile?.displayName || user?.user_metadata?.display_name || "").trim();
    if (accountName) setCustomerName((current) => current || accountName);
    const accountEmail = String(user?.email || "").trim();
    if (accountEmail) setEmail((current) => current || accountEmail);
    const accountPhone = String(consumerProfile?.phone || "").trim();
    if (accountPhone) setPhone((current) => current || accountPhone);
    setAccountForm({ displayName: accountName, phone: accountPhone });
  }, [consumerProfile, user]);

  useEffect(() => {
    if (!user) {
      setMenuOpen(false);
      setAccountOpen(false);
    }
  }, [user]);

  const openListing = (listing, updateUrl = true) => {
    setSelected(listing);
    setVariantQuantities({});
    setNote("");
    setAcceptedTerms(false);
    setTermsAcceptedAt("");
    setReservationError("");
    if (updateUrl && typeof window !== "undefined") {
      window.history.pushState({}, "", getConsumerListingPath(listing.id));
    }
  };

  const closeListing = () => {
    setSelected(null);
    if (typeof window !== "undefined") window.history.replaceState({}, "", getConsumerListingPath());
  };

  useEffect(() => {
    if (!initialListingId || initialListingId === handledInitialListingId || listings.length === 0) return;
    const linkedListing = listings.find((listing) => listing.id === initialListingId);
    if (linkedListing && selected?.id !== linkedListing.id) openListing(linkedListing, false);
    setHandledInitialListingId(initialListingId);
  }, [handledInitialListingId, initialListingId, listings, selected?.id]);

  const submitReservation = async () => {
    if (reservationProducts.flatMap((item) => item.variants).some((variant) => {
      if (!isTenthsKgVariant(variant) || !variantQuantities[variant.id]) return false;
      const value = Number(String(variantQuantities[variant.id]).replace(",", "."));
      return !Number.isFinite(value) || value <= 0 || Math.abs(value * 10 - Math.round(value * 10)) > 1e-8 || value * 10 > variant.availableUnits;
    })) {
      setReservationError(locale === "sv" ? "Ange mängden i steg om 0,1 kg inom tillgängligt saldo." : locale === "en" ? "Enter an available quantity in increments of 0.1 kg." : "Anna saatavilla oleva määrä 0,1 kg:n tarkkuudella.");
      return;
    }
    if (!totals?.lines.length) {
      setReservationError(displayCatchText("Valitse vähintään yksi myyntivaihtoehto ja määrä.", locale));
      return;
    }
    if (customerName.trim().length < 2) {
      setReservationError(displayCatchText("Täytä varaajan nimi.", locale));
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setReservationError(displayCatchText("Täytä voimassa oleva sähköpostiosoite.", locale));
      return;
    }
    if (phone.trim().length < 5) {
      setReservationError(displayCatchText("Täytä puhelinnumero noutoa varten.", locale));
      return;
    }
    if (!acceptedTerms || !termsAcceptedAt) {
      setReservationError(displayCatchText("Hyväksy käyttöehdot ennen maksullisen varauksen vahvistamista.", locale));
      return;
    }
    setReservationError("");
    const result = await onReserve({
      listing: selected,
      lines: totals?.lines || [],
      customerName,
      email,
      phone,
      note,
      consumerTermsVersion: LEGAL_TERMS_VERSION,
      consumerTermsAcceptedAt: termsAcceptedAt,
    });
    if (result.error) setReservationError(displayCatchText(result.error, locale));
    else closeListing();
  };

  return (
    <div className="consumer-marketplace">
      <style>{`
        :root { color-scheme: light; }
        * { box-sizing: border-box; }
        body { margin: 0; background: #eff6ff; }
        button, input, select, textarea { font: inherit; }
        .consumer-marketplace { min-height: 100dvh; color: #0f172a; font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: radial-gradient(circle at top left, rgba(191,219,254,.55) 0%, rgba(239,246,255,.96) 26%, rgba(219,234,254,.82) 54%, rgba(239,246,255,1) 100%); }
        .consumer-pull-indicator { position: fixed; z-index: 4000; top: max(8px, env(safe-area-inset-top)); left: 50%; padding: 8px 14px; border-radius: 999px; background: #1d4ed8; color: #fff; font-size: 13px; font-weight: 850; box-shadow: 0 8px 20px rgba(30,64,175,.28); pointer-events: none; white-space: nowrap; }
        .consumer-shell { width: min(1320px, 100%); margin: 0 auto; padding: 20px clamp(14px, 3vw, 36px) 96px; }
        .consumer-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; justify-content: flex-end; }
        .consumer-button { display: inline-flex; align-items: center; justify-content: center; gap: 8px; border: 1px solid rgba(147,197,253,.78); border-radius: 16px; background: rgba(255,255,255,.94); color: #1e3a8a; min-height: 46px; padding: 11px 17px; font-weight: 750; cursor: pointer; box-shadow: 0 10px 22px rgba(37,99,235,.08); }
        .consumer-button:hover { border-color: #60a5fa; background: #fff; }
        .consumer-primary { border-color: #2563eb; background: linear-gradient(135deg, #2563eb 0%, #0ea5e9 100%); color: #fff; box-shadow: 0 14px 28px rgba(37,99,235,.24); }
        .consumer-primary:disabled, .consumer-button:disabled { opacity: .58; cursor: wait; }
        .consumer-hero { display: flex; align-items: center; justify-content: space-between; gap: 24px; min-height: 154px; margin-bottom: 18px; padding: 24px clamp(22px, 4vw, 38px); border: 1px solid rgba(125,176,255,.38); border-radius: 30px; color: #fff; background: linear-gradient(135deg, #0f3d5e 0%, #087ea4 52%, #10a37f 115%); box-shadow: 0 22px 48px rgba(8,126,164,.24); overflow: visible; position: relative; }
        .consumer-hero:after { content: ""; position: absolute; width: 190px; height: 72px; border-radius: 190px 190px 0 0; right: 24%; bottom: 0; background: rgba(255,255,255,.08); pointer-events: none; }
        .consumer-hero-brand { display: flex; align-items: center; gap: clamp(20px, 3vw, 38px); min-width: 0; position: relative; z-index: 1; }
        .consumer-hero-brand img { width: clamp(112px, 13vw, 148px); height: clamp(112px, 13vw, 148px); object-fit: contain; flex: 0 0 auto; transform: scale(1.65); transform-origin: center; filter: drop-shadow(0 9px 18px rgba(0,0,0,.18)); }
        .consumer-hero-brand h1 { margin: 0; font-size: clamp(27px, 4vw, 40px); line-height: 1; letter-spacing: -.045em; }
        .consumer-hero-brand p { margin: 7px 0 0; color: rgba(255,255,255,.86); font-size: clamp(14px, 2vw, 17px); font-weight: 650; }
        .consumer-hero .consumer-actions { position: relative; z-index: 1; }
        .consumer-hero .consumer-button { border-color: rgba(255,255,255,.62); background: rgba(255,255,255,.94); color: #1e3a8a; }
        .consumer-hero .consumer-primary { border-color: #fff; background: #fff; color: #1d4ed8; box-shadow: 0 12px 26px rgba(15,23,42,.18); }
        .consumer-menu-wrap { position: relative; z-index: 5; }
        .consumer-menu-toggle { width: 52px; min-width: 52px; height: 52px; padding: 0; border: 1px solid rgba(255,255,255,.68); border-radius: 17px; background: rgba(255,255,255,.96); color: #0f3d5e; box-shadow: 0 12px 28px rgba(15,23,42,.2); cursor: pointer; font-size: 26px; font-weight: 900; line-height: 1; }
        .consumer-menu-backdrop { position: fixed; inset: 0; z-index: 4; border: 0; background: transparent; cursor: default; }
        .consumer-menu { position: absolute; z-index: 6; top: calc(100% + 10px); right: 0; width: min(300px, calc(100vw - 28px)); display: grid; gap: 6px; padding: 10px; border: 1px solid rgba(147,197,253,.72); border-radius: 20px; background: rgba(255,255,255,.98); box-shadow: 0 24px 58px rgba(15,23,42,.28); color: #0f172a; backdrop-filter: blur(16px); }
        .consumer-menu-account { padding: 8px 10px 11px; border-bottom: 1px solid #dbeafe; overflow-wrap: anywhere; }
        .consumer-menu-account strong { display: block; font-size: 15px; }
        .consumer-menu-account span { display: block; margin-top: 3px; color: #64748b; font-size: 12px; }
        .consumer-menu-item { width: 100%; min-height: 44px; display: flex; align-items: center; gap: 10px; padding: 10px 12px; border: 0; border-radius: 13px; background: transparent; color: #1e3a8a; text-align: left; font-weight: 800; cursor: pointer; }
        .consumer-menu-item:hover { background: #eff6ff; }
        .consumer-account-danger { margin-top: 8px; padding-top: 12px; border-top: 1px solid #e2e8f0; }
        .consumer-account-danger summary { color: #64748b; font-size: 13px; font-weight: 750; cursor: pointer; user-select: none; }
        .consumer-account-danger-content { display: grid; gap: 9px; margin-top: 11px; padding: 12px; border: 1px solid #fecaca; border-radius: 15px; background: #fff7f7; }
        .consumer-account-delete { min-height: 42px; border-color: #fca5a5; background: #fff; color: #b91c1c; box-shadow: none; }
        .consumer-kicker { text-transform: uppercase; letter-spacing: .13em; font-size: 12px; font-weight: 850; opacity: .82; }
        .consumer-filters { display: grid; grid-template-columns: minmax(220px, 1fr) repeat(2, minmax(170px, .42fr)); gap: 10px; padding: 12px; margin: 16px 0; border-radius: 22px; background: rgba(255,255,255,.78); border: 1px solid rgba(147,197,253,.48); box-shadow: 0 16px 36px rgba(37,99,235,.07); backdrop-filter: blur(10px); }
        .consumer-input { width: 100%; min-height: 48px; border: 1px solid rgba(147,197,253,.78); border-radius: 16px; padding: 12px 14px; background: rgba(255,255,255,.96); color: #0f172a; outline: none; box-shadow: inset 0 1px 0 rgba(255,255,255,.68); }
        .consumer-input:focus { border-color: #2563eb; box-shadow: 0 0 0 3px rgba(37,99,235,.14); }
        .consumer-list-heading { display: flex; align-items: end; justify-content: space-between; gap: 12px; margin: 20px 0 12px; }
        .consumer-list-heading h2 { margin: 0; font-size: clamp(25px, 4vw, 34px); letter-spacing: -.035em; }
        .consumer-list-heading span { color: #475569; font-weight: 650; }
        .consumer-list-controls { display: flex; align-items: center; justify-content: flex-end; gap: 9px; }
        .consumer-refresh { min-height: 38px; padding: 7px 12px; border-radius: 13px; box-shadow: none; }
        .consumer-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; }
        .consumer-sold-section { margin-top: 15px; }
        .consumer-sold-toggle { width: 100%; min-height: 58px; display: flex; align-items: center; justify-content: space-between; gap: 14px; padding: 14px 18px; border: 1px solid rgba(147,197,253,.72); border-radius: 19px; background: rgba(255,255,255,.78); color: #1e3a8a; box-shadow: 0 12px 28px rgba(37,99,235,.06); cursor: pointer; text-align: left; }
        .consumer-sold-toggle strong { font-size: 18px; }
        .consumer-sold-toggle span { color: #64748b; font-size: 13px; font-weight: 750; }
        .consumer-sold-grid { margin-top: 12px; }
        .consumer-card-sold { opacity: .62; filter: saturate(.52); }
        .consumer-card-sold .consumer-card-image { filter: grayscale(.28); }
        .consumer-sold-badge { display: inline-flex; align-items: center; align-self: flex-start; border: 1px solid #cbd5e1; border-radius: 999px; padding: 6px 10px; background: #f1f5f9; color: #475569; font-size: 12px; font-weight: 900; text-transform: uppercase; letter-spacing: .06em; }
        .consumer-card { display: flex; flex-direction: column; min-width: 0; border: 1px solid rgba(191,219,254,.9); border-radius: 24px; overflow: hidden; background: rgba(255,255,255,.9); box-shadow: 0 18px 38px rgba(37,99,235,.08); backdrop-filter: blur(10px); }
        .consumer-card-image, .consumer-fish-placeholder { height: 180px; width: 100%; object-fit: cover; background: linear-gradient(145deg, #dbeafe, #e0f2fe 55%, #ccfbf1); }
        .consumer-image-button { display: block; padding: 0; border: 0; cursor: zoom-in; overflow: hidden; flex-shrink: 0; }
        .consumer-image-button img { display: block; width: 100%; height: 100%; object-fit: cover; }
        .consumer-image-overlay { z-index: 3100; }
        .consumer-image-viewer { position: relative; display: flex; align-items: center; justify-content: center; width: min(100%, 1000px); height: min(90dvh, 900px); }
        .consumer-image-viewer img { max-width: 100%; max-height: 100%; width: auto; height: auto; object-fit: contain; border-radius: 12px; }
        .consumer-image-close { position: absolute; top: 8px; right: 8px; width: 44px; height: 44px; border: 0; border-radius: 50%; background: #fff; color: #0f172a; font-size: 30px; line-height: 1; cursor: pointer; }
        .consumer-fish-placeholder { display: grid; place-items: center; align-content: center; gap: 5px; color: #1e40af; }
        .consumer-fish-placeholder span { font-size: 58px; filter: grayscale(.2); }
        .consumer-card-body { display: flex; flex: 1; flex-direction: column; padding: 18px; gap: 12px; }
        .consumer-card h3 { margin: 0; font-size: 21px; letter-spacing: -.025em; }
        .consumer-meta { display: flex; gap: 7px; flex-wrap: wrap; }
        .consumer-pill { border: 1px solid rgba(147,197,253,.8); border-radius: 999px; padding: 6px 9px; background: rgba(239,246,255,.96); color: #1e3a8a; font-size: 12px; font-weight: 750; }
        .consumer-description { color: #475569; line-height: 1.45; font-size: 14px; flex: 1; white-space: pre-line; }
        .consumer-price-row { display: flex; align-items: end; justify-content: space-between; gap: 10px; }
        .consumer-price { font-size: 25px; font-weight: 900; letter-spacing: -.035em; }
        .consumer-price small { display: block; font-size: 12px; font-weight: 650; color: #64748b; letter-spacing: 0; }
        .consumer-notice, .consumer-empty { border: 1px solid rgba(191,219,254,.9); border-radius: 18px; padding: 16px; background: rgba(255,255,255,.88); color: #475569; box-shadow: 0 12px 28px rgba(37,99,235,.06); }
        .consumer-success { border-color: #91c9ac; background: #ebf8f0; color: #145c3d; }
        .consumer-orders { margin-top: 34px; padding-top: 26px; border-top: 1px solid rgba(147,197,253,.55); }
        .consumer-orders-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
        .consumer-order-card { min-width: 0; overflow: hidden; border: 1px solid rgba(147,197,253,.72); border-radius: 24px; background: rgba(255,255,255,.94); box-shadow: 0 18px 38px rgba(37,99,235,.09); }
        .consumer-order-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 13px 16px; color: #fff; background: linear-gradient(135deg, #0f3d5e 0%, #087ea4 70%, #10a37f 130%); }
        .consumer-order-head strong { font-size: 12px; letter-spacing: .08em; }
        .consumer-order-status { border: 1px solid rgba(255,255,255,.55); border-radius: 999px; padding: 5px 9px; background: rgba(255,255,255,.16); font-size: 12px; font-weight: 850; }
        .consumer-order-status.cancelled { border-color: #fecaca; background: #fee2e2; color: #b91c1c; }
        .consumer-order-body { display: grid; gap: 13px; padding: 17px; }
        .consumer-order-product { display: flex; justify-content: space-between; align-items: start; gap: 14px; }
        .consumer-order-product h3 { margin: 0 0 5px; font-size: 23px; letter-spacing: -.03em; }
        .consumer-order-price { flex: 0 0 auto; color: #1e3a8a; font-size: 23px; font-weight: 900; white-space: nowrap; }
        .consumer-order-lines { display: grid; gap: 3px; color: #475569; font-size: 14px; }
        .consumer-order-pickup { display: grid; gap: 10px; padding: 14px; border: 1px solid rgba(125,211,252,.68); border-radius: 18px; background: linear-gradient(140deg, #eff6ff 0%, #ecfeff 100%); }
        .consumer-order-pickup-label { color: #087ea4; font-size: 11px; font-weight: 900; letter-spacing: .11em; text-transform: uppercase; }
        .consumer-order-pickup-time { display: block; margin-top: 3px; color: #0f172a; font-size: 18px; line-height: 1.25; }
        .consumer-order-location { display: flex; align-items: flex-start; gap: 8px; color: #334155; font-size: 15px; font-weight: 700; line-height: 1.35; }
        .consumer-order-footer { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding-top: 2px; color: #64748b; font-size: 13px; }
        .consumer-alert-saved { display: grid; gap: 9px; padding: 14px; border: 1px solid rgba(125,211,252,.72); border-radius: 18px; background: linear-gradient(140deg, #eff6ff 0%, #ecfeff 100%); }
        .consumer-alert-saved-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
        .consumer-alert-saved-head strong { color: #0f3d5e; font-size: 16px; }
        .consumer-alert-count { border-radius: 999px; padding: 4px 8px; background: #dbeafe; color: #1e40af; font-size: 12px; font-weight: 850; }
        .consumer-alert-saved-list { display: grid; gap: 7px; }
        .consumer-alert-saved-item { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; padding: 10px 11px; border: 1px solid rgba(191,219,254,.9); border-radius: 14px; background: rgba(255,255,255,.92); color: #334155; font-size: 13px; font-weight: 750; }
        .consumer-alert-saved-item span { display: flex; align-items: center; gap: 6px; min-width: 0; }
        .consumer-overlay { position: fixed; inset: 0; z-index: 3000; display: grid; place-items: center; padding: 14px; background: rgba(15,23,42,.58); backdrop-filter: blur(8px); }
        .consumer-dialog { width: min(620px, 100%); max-height: calc(100dvh - 28px); overflow-y: auto; border: 1px solid rgba(147,197,253,.55); border-radius: 24px; background: rgba(255,255,255,.97); padding: clamp(19px, 4vw, 30px); box-shadow: 0 28px 90px rgba(30,64,175,.24); }
        .consumer-dialog-head { display: flex; justify-content: space-between; gap: 16px; align-items: start; }
        .consumer-dialog h2 { margin: 0; font-size: 28px; letter-spacing: -.04em; }
        .consumer-listing-detail-image { display: block; width: 100%; max-height: 300px; margin: 18px 0 0; border-radius: 18px; object-fit: cover; background: #eff6ff; }
        .consumer-close { width: 42px; height: 42px; border-radius: 16px; border: 1px solid rgba(147,197,253,.72); background: #eff6ff; color: #1e3a8a; cursor: pointer; }
        .consumer-summary { display: grid; gap: 7px; margin: 18px 0; padding: 15px; border: 1px solid rgba(191,219,254,.76); border-radius: 18px; background: linear-gradient(140deg, rgba(248,250,252,.98), rgba(239,246,255,.98)); }
        .consumer-related { margin: 20px 0; padding: 14px; background: #f0f9ff; border: 1px solid #bfdbfe; border-radius: 16px; }
        .consumer-related h3 { margin: 0 0 12px; }
        .consumer-related-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; }
        .consumer-related-product { min-width: 0; display: grid; gap: 8px; align-content: start; padding: 12px; border: 1px solid #cbd5e1; border-radius: 12px; background: white; color: #0f172a; font: inherit; text-align: left; }
        .consumer-related-product img { width: 100%; height: 110px; object-fit: cover; border-radius: 8px; }
        .consumer-related-product span, .consumer-related-product small { font-size: 13px; }
        .consumer-seller-details { display: grid; gap: 8px; margin: 16px 0; }
        .consumer-seller-details summary { color: #1e40af; font-weight: 700; cursor: pointer; }
        .consumer-seller-details-content { display: grid; gap: 7px; padding: 10px 0 0 18px; overflow-wrap: anywhere; }
        .consumer-pickup-details { border-color: #93c5fd; background: #eaf5ff; }
        .consumer-form { display: grid; gap: 13px; }
        .consumer-submit-bar { position: sticky; bottom: -1px; z-index: 3; display: grid; gap: 8px; margin: 0 -2px -2px; padding: 12px 2px max(2px, env(safe-area-inset-bottom)); border-top: 1px solid rgba(147,197,253,.5); background: linear-gradient(180deg, rgba(255,255,255,.88), #fff 24%); }
        .consumer-submit-bar .consumer-button { width: 100%; }
        /* Android WebView can occasionally inherit the plain button colours while
           the sticky reservation bar is being repainted. Keep this primary
           action self-contained so its label is always visible. */
        .consumer-submit-bar .consumer-reserve-button { display: inline-flex; width: 100%; min-height: 54px; align-items: center; justify-content: center; padding: 12px 18px; border: 1px solid #1d4ed8 !important; border-radius: 16px; background: linear-gradient(135deg, #2563eb 0%, #0ea5e9 100%) !important; color: #fff !important; -webkit-text-fill-color: #fff; font-weight: 850; line-height: 1.25; text-align: center; text-shadow: 0 1px 1px rgba(15,23,42,.18); opacity: 1; }
        .consumer-submit-bar .consumer-reserve-button:disabled { border-color: #64748b !important; background: #64748b !important; color: #fff !important; -webkit-text-fill-color: #fff; cursor: not-allowed; opacity: 1; }
        .consumer-form-error { border: 1px solid #fecaca; border-radius: 13px; padding: 9px 11px; background: #fff1f2; color: #b91c1c; font-size: 13px; font-weight: 750; }
        .consumer-variant-list { display: grid; gap: 10px; }
        .consumer-variant-row { display: grid; grid-template-columns: minmax(0, 1fr) 132px; align-items: center; gap: 12px; padding: 12px; border: 1px solid rgba(191,219,254,.76); border-radius: 16px; background: #fff; }
        .consumer-variant-row strong { display: block; color: #1e3a8a; }
        .consumer-variant-row .consumer-input { text-align: center; }
        .consumer-variant-price { display: block; margin-top: 3px; color: #0f172a; font-size: 14px; font-weight: 750; }
        .consumer-quantity-field { display: grid; gap: 5px; color: #334155; font-size: 12px; font-weight: 850; }
        .consumer-quantity-input { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 7px; }
        .consumer-quantity-input > span { color: #334155; font-size: 13px; font-weight: 850; }
        .consumer-field { display: grid; gap: 6px; }
        .consumer-field label { font-size: 13px; font-weight: 800; color: #334155; }
        .consumer-total { display: flex; justify-content: space-between; gap: 12px; font-size: 21px; font-weight: 900; }
        .consumer-small { font-size: 12px; color: #64748b; line-height: 1.45; }
        @media (max-width: 850px) { .consumer-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } .consumer-orders-grid { grid-template-columns: 1fr; } .consumer-hero { align-items: flex-start; } }
        @media (max-width: 620px) { .consumer-shell { padding-top: 8px; } .consumer-hero { min-height: 0; border-radius: 24px; padding: 18px; gap: 12px; } .consumer-hero-brand { display: grid; grid-template-columns: minmax(0, 1fr) clamp(112px, 31vw, 132px); width: calc(100% - 58px); gap: 8px; } .consumer-hero-brand img { width: 100%; height: auto; margin-top: -4px; transform: scale(1.3); } .consumer-hero-brand h1 { font-size: clamp(24px, 8vw, 32px); } .consumer-hero-brand p { margin-top: 5px; font-size: 13px; } .consumer-hero .consumer-actions { position: absolute; top: 14px; right: 14px; width: auto; } .consumer-menu-toggle { width: 48px; min-width: 48px; height: 48px; } .consumer-filters { grid-template-columns: 1fr; } .consumer-grid { grid-template-columns: 1fr; } .consumer-card { flex-direction: row; } .consumer-card-image, .consumer-fish-placeholder { width: 34%; min-width: 118px; height: auto; min-height: 210px; } .consumer-fish-placeholder span { font-size: 42px; } .consumer-card-body { padding: 15px; } .consumer-price-row { align-items: center; } .consumer-order-product { gap: 9px; } .consumer-order-product h3, .consumer-order-price { font-size: 21px; } .consumer-order-footer { align-items: flex-start; flex-direction: column; gap: 5px; } }
      `}</style>

      {(pullRefreshDistance > 0 || pullRefreshing) ? (
        <div
          className="consumer-pull-indicator"
          aria-live="polite"
          style={{ transform: `translate(-50%, ${pullRefreshing ? 0 : Math.min(16, pullRefreshDistance / 5)}px)` }}
        >
          {displayCatchText(pullRefreshing ? "Päivitetään…" : pullRefreshDistance >= pullRefreshThreshold ? "Vapauta päivittääksesi" : "Vedä alas päivittääksesi", locale)}
        </div>
      ) : null}

      <main className="consumer-shell">
        <section className="consumer-hero">
          <a className="consumer-hero-brand" href="/kuluttaja" style={{ color: "inherit", textDecoration: "none" }}>
            <div><h1>Suoraan Kalastajalta</h1><p>{displayCatchText("Tuoretta lähikalaa ilman välikäsiä", locale)}</p></div>
            <img src="/logo.png" alt="Suoraan Kalastajalta" />
          </a>
          <div className="consumer-actions">
            {onReturnToMainApp ? <button className="consumer-button consumer-primary" onClick={onReturnToMainApp}>{displayCatchText("Palaa kalastajanäkymään", locale)}</button> : null}
            <div className="consumer-menu-wrap">
              <button type="button" className="consumer-menu-toggle" aria-label={displayCatchText("Avaa valikko", locale)} aria-expanded={menuOpen} onClick={() => setMenuOpen((current) => !current)}>☰</button>
              {menuOpen ? (
                <>
                  <button type="button" className="consumer-menu-backdrop" aria-label={displayCatchText("Sulje valikko", locale)} onClick={() => setMenuOpen(false)} />
                  <nav className="consumer-menu" aria-label={displayCatchText("Kuluttajatilin valikko", locale)}>
                    {user ? <div className="consumer-menu-account"><strong>{consumerProfile?.displayName || user.user_metadata?.display_name || displayCatchText("Kuluttaja", locale)}</strong><span>{user.email}</span></div> : null}
                    {user ? <button type="button" className="consumer-menu-item" onClick={() => { setMenuOpen(false); setAccountOpen(true); }}>👤 {displayCatchText("Omat tiedot", locale)}</button> : null}
                    {user ? <button type="button" className="consumer-menu-item" onClick={() => { setMenuOpen(false); document.getElementById("tilaushistoria")?.scrollIntoView({ behavior: "smooth", block: "start" }); }}>🧾 {displayCatchText("Tilaushistoria", locale)}</button> : null}
                    <button type="button" className="consumer-menu-item" onClick={() => { setMenuOpen(false); setAlertsOpen(true); }}>🔔 {displayCatchText("Kalaeräilmoitukset", locale)}</button>
                    {user ? <button type="button" className="consumer-menu-item" onClick={() => { setMenuOpen(false); onSignOut(); }}>↪ {displayCatchText("Kirjaudu ulos", locale)}</button> : <button type="button" className="consumer-menu-item" onClick={() => { setMenuOpen(false); onOpenAuth({}); }}>↪ {displayCatchText("Kirjaudu", locale)}</button>}
                  </nav>
                </>
              ) : null}
            </div>
          </div>
        </section>

        {message ? <div className="consumer-notice consumer-success">{displayCatchText(message, locale)}</div> : null}
        {error ? <div className="consumer-notice">{displayCatchText(error, locale)}</div> : null}

        <section className="consumer-filters" aria-label={displayCatchText("Suodata kalaeriä", locale)}>
          <input className="consumer-input" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder={displayCatchText("Hae kalaa, tuotetta tai kalastajaa", locale)} />
          <select className="consumer-input" value={species} onChange={(event) => setSpecies(event.target.value)}>
            <option value="">{displayCatchText("Kaikki kalalajit", locale)}</option>
            {speciesOptions.map((item) => <option key={item} value={item}>{displaySpeciesName(item, locale)}</option>)}
          </select>
          <select className="consumer-input" value={municipality} onChange={(event) => setMunicipality(event.target.value)}>
            <option value="">{displayCatchText("Kaikki paikkakunnat", locale)}</option>
            {municipalityOptions.map((item) => <option key={item}>{item}</option>)}
          </select>
        </section>
        <p className="consumer-small">{locale === "sv" ? "Nyaste först enligt när annonsen skapades. Filtren begränsar resultaten. Premium påverkar inte ordningen." : locale === "en" ? "Newest listings first by creation date. Filters narrow the results. Premium does not affect the order." : "Uusimmat ilmoitukset ensin luontiajan mukaan. Suodattimet rajaavat tuloksia. Premium ei vaikuta järjestykseen."}</p>

        {sellerFilter ? <div className="consumer-notice"><strong>{sellerFilter.sellerName}</strong> · {displayCatchText("Myyjän kaikki tuotteet", locale)} <button type="button" className="consumer-button" onClick={() => setSellerFilter(null)}>{displayCatchText("Näytä kaikki myyjät", locale)}</button></div> : null}
        <div className="consumer-list-heading" ref={sellerProductsHeadingRef} tabIndex={-1} aria-live="polite"><h2>{sellerFilter ? `${sellerFilter.sellerName} · ${displayCatchText("Myyjän kaikki tuotteet", locale)}` : displayCatchText("Myynnissä nyt", locale)}</h2><div className="consumer-list-controls"><span>{visibleListings.length} {displayCatchText("kalaerää", locale)}</span><button type="button" className="consumer-button consumer-refresh" disabled={loading} onClick={onRefresh}>{displayCatchText(loading ? "Haetaan…" : "↻ Päivitä", locale)}</button></div></div>
        {loading ? <div className="consumer-empty">{displayCatchText("Haetaan tuoreita kalaeriä…", locale)}</div> : null}
        {!loading && visibleListings.length === 0 ? <div className="consumer-empty">{displayCatchText("Näillä rajauksilla ei löytynyt kalaeriä. Voit tilata ilmoituksen seuraavasta sopivasta erästä.", locale)}</div> : null}
        <section className="consumer-grid">
          {visibleListings.map((listing) => (
            <article className="consumer-card" key={listing.id}>
              {listing.imageUrl ? <button type="button" className="consumer-card-image consumer-image-button" aria-label={`${locale === "sv" ? "Visa hela bilden" : locale === "en" ? "View full image" : "Näytä koko kuva"}: ${listing.productName}`} onClick={() => setExpandedImage(listing)}><img src={listing.imageUrl} alt={listing.productName} loading="lazy" decoding="async" /></button> : <FishPlaceholder species={listing.species} />}
              <div className="consumer-card-body">
                <div><h3>{listing.productName}</h3><div className="consumer-small">{displayCatchText("Yritysmyyjä:", locale)} {listing.sellerName}{listing.sellerBusinessId ? ` · ${displayCatchText("Y-tunnus", locale)} ${listing.sellerBusinessId}` : ""}</div></div>
                <CompanyIntroduction text={listing.sellerIntroduction} locale={locale} />
                <button type="button" className="consumer-button" onClick={() => showSellerProducts(listing)}>{displayCatchText("Katso myyjän kaikki tuotteet", locale)} ({sellerProductCounts.get(consumerSellerKey(listing)) || 0})</button>
                <div className="consumer-meta"><span className="consumer-pill">{listing.municipality || displayCatchText("Paikkakunta sovitaan", locale)}</span>{listingUnitType(listing) !== "package" ? <span className="consumer-pill">{listingIsKilogram(listing) ? (listing.variants.every(isTenthsKgVariant) ? (locale === "sv" ? "Säljs per 0,1 kg" : locale === "en" ? "Sold in 0.1 kg increments" : "Myydään 0,1 kg:n tarkkuudella") : (locale === "sv" ? "Säljs per hela kilo" : locale === "en" ? "Sold in whole kilograms" : "Myydään kokonaisina kiloina")) : (listingUnitType(listing) === "piece" && !(/rapu/i.test(listing.species || "") && (!listing.productCategory || listing.productCategory === "catch")) ? (locale === "sv" ? "Styckvis" : locale === "en" ? "Sold individually" : "Kappaleittain") : displayCatchText(listingUnitType(listing) === "piece" ? "Rapuja kappaleittain" : "Kokonaisia kaloja", locale))}</span> : null}<span className="consumer-pill">{quantity(listing.variants.every(isTenthsKgVariant) ? listing.availableUnits / 10 : listing.availableUnits)} {listingIsKilogram(listing) ? "kg" : displayCatchText(listingUnitType(listing) === "piece" ? "kpl" : "jäljellä", locale)}</span></div>
                <div className="consumer-summary" style={{ margin: 0 }}><strong>{displayCatchText("Noudettavissa", locale)} {pickupWindow(listing.pickupStart, listing.pickupEnd, locale)}</strong><span>{pickupPlace(listing, locale)}</span><span className="consumer-small">{orderingClosed(listing) ? displayCatchText("Tilausaika on päättynyt", locale) : `${displayCatchText("Tilaa viimeistään", locale)} ${dateTime(listing.orderDeadline, locale)}`}</span></div>
                <div className="consumer-description">{listing.description}</div>
                <div className="consumer-price-row">
                  <div className="consumer-price">{money(getStartingPrice(listing))}<small>{displayCatchText(listingUnitType(listing) === "piece" && !listingIsKilogram(listing) ? "sis. ALV / kpl alkaen" : listingUnitType(listing) === "whole_fish" || listingIsKilogram(listing) ? "sis. ALV / kg alkaen" : "sis. ALV / pakkaus alkaen", locale)}</small></div>
                  <button className="consumer-button consumer-primary" disabled={orderingClosed(listing)} onClick={() => openListing(listing)}>{displayCatchText(orderingClosed(listing) ? "Tilausaika päättynyt" : "Varaa", locale)}</button>
                </div>
              </div>
            </article>
          ))}
        </section>

        {soldListings.length > 0 ? (
          <section className="consumer-sold-section" aria-label={displayCatchText("Päättyneet ilmoitukset", locale)}>
            <button type="button" className="consumer-sold-toggle" aria-expanded={soldOpen} onClick={() => setSoldOpen((current) => !current)}>
              <strong>{displayCatchText("Päättyneet ilmoitukset", locale)}</strong>
              <span>{soldListings.length} {displayCatchText(soldListings.length === 1 ? "erä" : "erää", locale)} {soldOpen ? "▲" : "▼"}</span>
            </button>
            {soldOpen ? (
              <div className="consumer-grid consumer-sold-grid">
                {soldListings.map((listing) => (
                  <article className="consumer-card consumer-card-sold" key={listing.id}>
                    {listing.imageUrl ? <button type="button" className="consumer-card-image consumer-image-button" aria-label={`${locale === "sv" ? "Visa hela bilden" : locale === "en" ? "View full image" : "Näytä koko kuva"}: ${listing.productName}`} onClick={() => setExpandedImage(listing)}><img src={listing.imageUrl} alt={listing.productName} loading="lazy" decoding="async" /></button> : <FishPlaceholder species={listing.species} />}
                    <div className="consumer-card-body">
                      <div><h3>{listing.productName}</h3><div className="consumer-small">{displayCatchText("Yritysmyyjä:", locale)} {listing.sellerName}</div></div>
                      <div className="consumer-meta"><span className="consumer-pill">{listing.municipality || displayCatchText("Paikkakunta ei tiedossa", locale)}</span></div>
                      <span className="consumer-sold-badge">{displayCatchText(listing.status === "sold_out" ? "Myyty loppuun" : "Päättynyt", locale)}</span>
                      <div className="consumer-price">{money(getStartingPrice(listing))}<small>{displayCatchText(listingUnitType(listing) === "piece" ? "sis. ALV / kpl" : listingUnitType(listing) === "whole_fish" ? "sis. ALV / kg" : "sis. ALV / pakkaus", locale)}</small></div>
                    </div>
                  </article>
                ))}
              </div>
            ) : null}
          </section>
        ) : null}

        {user ? (
          <section className="consumer-orders" id="tilaushistoria">
            <div className="consumer-list-heading"><h2>{displayCatchText("Omat varaukset", locale)}</h2><span>{groupedOrders.length}</span></div>
            {groupedOrders.length === 0 ? <div className="consumer-empty">{displayCatchText("Sinulla ei ole vielä tilauksia.", locale)}</div> : null}
            {activeOrderGroups.length > 0 ? (
              <>
                <h3 style={{ margin: "0 0 10px", fontSize: 18 }}>{displayCatchText("Voimassa olevat varaukset", locale)}</h3>
                <div className="consumer-orders-grid">
                {activeOrderGroups.map((group) => {
                  const status = groupOrderStatus(group.orders);
                  const total = group.orders.reduce((sum, order) => sum + Number(order.total_including_vat || 0), 0);
                  const canCancel = group.orders.every((order) => ["reserved", "confirmed"].includes(order.status))
                    && group.orders.every((order) => !order.order_deadline || Date.parse(order.order_deadline) > Date.now());
                  return (
                    <article className="consumer-order-card" key={group.id}>
                      <div className="consumer-order-head"><strong>{displayCatchText("VARAUS", locale)} {String(group.id).slice(0, 8).toUpperCase()}</strong><span className="consumer-order-status">{displayCatchText(status, locale)}</span></div>
                      <div className="consumer-order-body">
                        <div className="consumer-order-product">
                          <div><h3>{group.first.product_name || displaySpeciesName(group.first.species, locale) || displayCatchText("Kalaerä", locale)}</h3><div className="consumer-order-lines">{group.orders.map((order) => <span key={order.id}>{order.product_name || displaySpeciesName(order.species, locale)} · {orderQuantityLabel(order, locale)}</span>)}</div>{new Set(group.orders.map((order) => order.listing_id)).size > 1 ? <div className="consumer-small">{group.orders.map((order) => <p key={order.id}>{order.product_name || displaySpeciesName(order.species, locale)}: {order.pickup_location || order.municipality} · {pickupWindow(order.pickup_start, order.pickup_end, locale)}</p>)}</div> : null}</div>
                          <div className="consumer-order-price">{money(total)}</div>
                        </div>
                        <div className="consumer-order-pickup">
                          <div><div className="consumer-order-pickup-label">{displayCatchText("Noutoaika", locale)}</div><strong className="consumer-order-pickup-time">{pickupWindow(group.first.pickup_start, group.first.pickup_end, locale)}</strong></div>
                          <div><div className="consumer-order-pickup-label">{displayCatchText("Noutopaikka", locale)}</div><div className="consumer-order-location"><span aria-hidden="true">📍</span><span>{group.first.pickup_location || group.first.municipality || displayCatchText("Noutopaikka vahvistetaan", locale)}</span></div></div>
                        </div>
                        <div className="consumer-order-footer"><span>{displayCatchText("Maksutavat:", locale)} <strong>{localizedPaymentMethods(group.first.payment_methods, locale)}</strong></span>{group.first.seller_name ? <span>{displayCatchText("Myyjä:", locale)} <strong>{group.first.seller_name}</strong></span> : null}</div>
                        {canCancel ? <button type="button" className="consumer-button" disabled={busy} onClick={() => onCancelReservation(group.id)}>{displayCatchText(busy ? "Käsitellään…" : "Peruuta varaus", locale)}</button> : null}
                      </div>
                    </article>
                  );
                })}
                </div>
              </>
            ) : null}
            {orderHistoryGroups.length > 0 ? (
              <>
                <div className="consumer-list-heading" style={{ marginTop: 28 }}><h3 style={{ margin: 0, fontSize: 22 }}>{displayCatchText("Tilaushistoria", locale)}</h3><span>{orderHistoryGroups.length}</span></div>
                <div className="consumer-orders-grid">
                {orderHistoryGroups.map((group) => {
                  const status = groupOrderStatus(group.orders);
                  const total = group.orders.reduce((sum, order) => sum + Number(order.total_including_vat || 0), 0);
                  return (
                    <article className="consumer-order-card" key={group.id}>
                      <div className="consumer-order-head"><strong>{displayCatchText("TILAUS", locale)} {String(group.id).slice(0, 8).toUpperCase()}</strong><span className={`consumer-order-status${status === "Peruttu" ? " cancelled" : ""}`}>{displayCatchText(status, locale)}</span></div>
                      <div className="consumer-order-body">
                        <div className="consumer-order-product">
                          <div><h3>{group.first.product_name || displaySpeciesName(group.first.species, locale) || displayCatchText("Kalaerä", locale)}</h3><div className="consumer-order-lines">{group.orders.map((order) => <span key={order.id}>{order.product_name || displaySpeciesName(order.species, locale)} · {orderQuantityLabel(order, locale)}</span>)}</div>{new Set(group.orders.map((order) => order.listing_id)).size > 1 ? <div className="consumer-small">{group.orders.map((order) => <p key={order.id}>{order.product_name || displaySpeciesName(order.species, locale)}: {order.pickup_location || order.municipality} · {pickupWindow(order.pickup_start, order.pickup_end, locale)}</p>)}</div> : null}</div>
                          <div className="consumer-order-price">{money(total)}</div>
                        </div>
                        <div className="consumer-order-pickup"><div><div className="consumer-order-pickup-label">{displayCatchText("Noutopaikka", locale)}</div><div className="consumer-order-location"><span aria-hidden="true">📍</span><span>{group.first.pickup_location || group.first.municipality || displayCatchText("Noutopaikka vahvistetaan", locale)}</span></div></div><div><div className="consumer-order-pickup-label">{displayCatchText("Tilattu", locale)}</div><strong className="consumer-order-pickup-time">{dateTime(group.first.created_at, locale)}</strong></div></div>
                        <div className="consumer-order-footer">{group.first.seller_name ? <span>{displayCatchText("Myyjä:", locale)} <strong>{group.first.seller_name}</strong></span> : null}</div>
                      </div>
                    </article>
                  );
                })}
                </div>
              </>
            ) : null}
          </section>
        ) : null}
      </main>

      {accountOpen && user ? (
        <div className="consumer-overlay" role="dialog" aria-modal="true" aria-label={displayCatchText("Omat tiedot", locale)} onMouseDown={(event) => { if (event.target === event.currentTarget) setAccountOpen(false); }}>
          <form className="consumer-dialog consumer-form" onSubmit={async (event) => { event.preventDefault(); const ok = await onSaveOwnDetails(accountForm); if (ok) setAccountOpen(false); }}>
            <div className="consumer-dialog-head"><div><div className="consumer-kicker">{displayCatchText("Kuluttajatili", locale)}</div><h2>{displayCatchText("Omat tiedot", locale)}</h2></div><button type="button" className="consumer-close" onClick={() => setAccountOpen(false)} aria-label={displayCatchText("Sulje", locale)}>×</button></div>
            <LanguageSelector />
            <div className="consumer-field"><label>{displayCatchText("Nimi", locale)}</label><input className="consumer-input" autoComplete="name" required value={accountForm.displayName} onChange={(event) => setAccountForm((current) => ({ ...current, displayName: event.target.value }))} /></div>
            <div className="consumer-field"><label>{displayCatchText("Sähköposti", locale)}</label><input className="consumer-input" type="email" value={user.email || ""} readOnly /></div>
            <div className="consumer-small">{displayCatchText("Sähköpostiosoite on kirjautumistunnuksesi. Sen vaihtamiseen ota yhteyttä Suoraan Kalastajalta -palveluun.", locale)}</div>
            <div className="consumer-field"><label>{displayCatchText("Puhelinnumero (vapaaehtoinen)", locale)}</label><input className="consumer-input" type="tel" autoComplete="tel" value={accountForm.phone} onChange={(event) => setAccountForm((current) => ({ ...current, phone: event.target.value }))} placeholder="040 123 4567" /></div>
            <button className="consumer-button consumer-primary" disabled={busy}>{displayCatchText(busy ? "Tallennetaan…" : "Tallenna tiedot", locale)}</button>
            <AccountMarketing user={user} />
            <details className="consumer-account-danger">
              <summary>{displayCatchText("Tilin hallinta", locale)}</summary>
              <div className="consumer-account-danger-content">
                <div className="consumer-small">{displayCatchText("Käyttäjätilin poistaminen on pysyvä toiminto. Sinulta pyydetään vielä kaksi vahvistusta ennen poistamista.", locale)}</div>
                <button type="button" className="consumer-button consumer-account-delete" disabled={busy} onClick={async () => { const ok = await onDeleteOwnAccount(); if (ok) setAccountOpen(false); }}>{displayCatchText("Poista käyttäjätili pysyvästi", locale)}</button>
              </div>
            </details>
          </form>
        </div>
      ) : null}

      {selected ? (
        <div className="consumer-overlay" role="dialog" aria-modal="true" aria-label={displayCatchText("Varaa kalaerä", locale)} onMouseDown={(event) => { if (event.target === event.currentTarget) closeListing(); }}>
          <div ref={listingDialogRef} className="consumer-dialog">
            <div className="consumer-dialog-head"><div><div className="consumer-kicker">{displayCatchText("Varaa noudettavaksi", locale)}</div><h2>{selected.productName}</h2></div><button className="consumer-close" onClick={closeListing} aria-label={displayCatchText("Sulje", locale)}>×</button></div>
            {selected.imageUrl ? <button type="button" className="consumer-listing-detail-image consumer-image-button" aria-label={`${locale === "sv" ? "Visa hela bilden" : locale === "en" ? "View full image" : "Näytä koko kuva"}: ${selected.productName}`} onClick={() => setExpandedImage(selected)}><img src={selected.imageUrl} alt={selected.productName} /></button> : null}
            <div className="consumer-form">
              <div className="consumer-field">
                <label>{displayCatchText("Valitse haluamasi määrät", locale)}</label>
                <div className="consumer-variant-list">
                  {selected.variants.filter((variant) => variant.availableUnits > 0).map((variant) => (
                    <div className="consumer-variant-row" key={variant.id}>
                      <div>
                        {variant.unitType === "piece" ? <><strong>{isTenthsKgVariant(variant) ? selected.productName : variant.label || displayCatchText("Tuote", locale)}</strong><span className="consumer-variant-price">{displayCatchText("Hinta:", locale)} {money(isTenthsKgVariant(variant) ? variant.unitPrice * 10 : variant.unitPrice)} / {displayCatchText(reservationUnitLabel(variant), locale)}</span></> : <strong>{variantOptionLabel(variant, locale)}</strong>}
                        <span className="consumer-small">{displayCatchText("Saatavilla", locale)} {quantity(isTenthsKgVariant(variant) ? variant.availableUnits / 10 : variant.availableUnits)} {displayCatchText(reservationUnitLabel(variant), locale)}</span>
                      </div>
                      <label className="consumer-quantity-field">
                        <span>{displayCatchText("Määrä", locale)} ({displayCatchText(reservationUnitLabel(variant), locale)})</span>
                        <span className="consumer-quantity-input">
                          <input
                            className="consumer-input"
                            type="number"
                            inputMode={isTenthsKgVariant(variant) ? "decimal" : "numeric"}
                            min="0"
                            max={isTenthsKgVariant(variant) ? variant.availableUnits / 10 : variant.availableUnits}
                            step={isTenthsKgVariant(variant) ? "0.1" : "1"}
                            value={variantQuantities[variant.id] ?? ""}
                            placeholder="0"
                            aria-label={`${variant.label || displayCatchText("Tuote", locale)}, ${displayCatchText("määrä", locale)} ${displayCatchText(reservationUnitLabel(variant), locale)}`}
                            onChange={(event) => {
                              const value = isTenthsKgVariant(variant) ? event.target.value : normalizeConsumerQuantityInput(event.target.value, variant.availableUnits);
                              setVariantQuantities((current) => ({ ...current, [variant.id]: value }));
                              setReservationError("");
                            }}
                          />
                          <span>{displayCatchText(reservationUnitLabel(variant), locale)}</span>
                        </span>
                      </label>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="consumer-summary consumer-pickup-details">
              <span><strong>{locale === "sv" ? "Avhämtningsplats" : locale === "en" ? "Pickup location" : "Noutopaikka"}:</strong> {pickupPlace(selected, locale)}</span>
              <span><strong>{displayCatchText("Noudettavissa", locale)}:</strong> {pickupWindow(selected.pickupStart, selected.pickupEnd, locale)}</span>
              <span><strong>{displayCatchText("Tilaa viimeistään", locale)}:</strong> {dateTime(selected.orderDeadline, locale)}</span>
              <span><strong>{displayCatchText("Maksutavat", locale)}:</strong> {localizedPaymentMethods(selected.paymentMethods, locale)}</span>
            </div>
            <SellerDetails listing={selected} locale={locale} />

            {selected.description || selected.productCategory === "catch" ? <div className="consumer-summary">
              {selected.description ? <span className="consumer-description">{selected.description}</span> : null}
              {selected.productCategory === "catch" ? <><span><strong>{displayCatchText("Laji", locale)}:</strong> {displaySpeciesName(selected.species, locale)}{selected.scientificName ? ` (${selected.scientificName})` : ""}</span>
              <span><strong>{displayCatchText("Tuotantomenetelmä", locale)}:</strong> {displayCatchText(selected.productionMethod, locale)}</span>
              {selected.catchArea ? <span><strong>{displayCatchText("Pyyntialue", locale)}:</strong> {selected.catchArea}</span> : null}
              {selected.fishingGear ? <span><strong>{displayCatchText("Pyydys", locale)}:</strong> {displayGearName(selected.fishingGear, locale)}</span> : null}
              {selected.catchDate ? <span><strong>{displayCatchText("Pyyntipäivä", locale)}:</strong> {new Date(selected.catchDate).toLocaleDateString(locale, { timeZone: "Europe/Helsinki" })}</span> : null}
              {selected.isThawed === true ? <span><strong>{displayCatchText("Tuotteen tila", locale)}:</strong> {displayCatchText("Sulatettu", locale)}</span> : null}
              <span><strong>{displayCatchText("Säilytys", locale)}:</strong> {displayCatchText("Säilytä kylmässä ja noudata myyjän antamia säilytys- ja käyttöohjeita.", locale)}</span></> : null}
            </div> : null}
            <div className="consumer-form">
              <a className="consumer-button" href={getConsumerAppDeepLink(selected.id)} style={{ textAlign: "center", textDecoration: "none" }}>{displayCatchText("Avaa Suoraan Kalastajalta -sovelluksessa", locale)}</a>
              {otherSellerProducts.length ? <section className="consumer-related"><h3>{displayCatchText("Samalta kalastajalta myös", locale)}</h3><div className="consumer-related-grid">{otherSellerProducts.map((item) => <div className="consumer-related-product" key={item.id}>
                {item.imageUrl ? <img src={item.imageUrl} alt="" loading="lazy" /> : <FishPlaceholder species={item.species} />}
                <strong>{item.productName}</strong>
                <div className="consumer-variant-list">{item.variants.filter((variant) => variant.availableUnits > 0).map((variant) => <label className="consumer-quantity-field" key={variant.id}>
                  <span>{variantOptionLabel(variant, locale)}</span>
                  <span>{displayCatchText("Määrä", locale)} ({displayCatchText(reservationUnitLabel(variant), locale)})</span>
                  <input className="consumer-input" type="number" min="0" max={isTenthsKgVariant(variant) ? variant.availableUnits / 10 : variant.availableUnits} step={isTenthsKgVariant(variant) ? "0.1" : "1"} inputMode={isTenthsKgVariant(variant) ? "decimal" : "numeric"} value={variantQuantities[variant.id] ?? ""} placeholder="0" aria-label={`${item.productName}, ${variant.label}, ${displayCatchText("Määrä", locale)}`} onChange={(event) => { setVariantQuantities((current) => ({ ...current, [variant.id]: isTenthsKgVariant(variant) ? event.target.value : normalizeConsumerQuantityInput(event.target.value, variant.availableUnits) })); setReservationError(""); }} />
                </label>)}</div>
                <details><summary>{locale === "sv" ? "Mer information" : locale === "en" ? "More information" : "Lisätietoja"}</summary>
                  <p className="consumer-description">{item.description}</p>
                  {item.species ? <p>{item.productCategory === "catch" ? displaySpeciesName(item.species, locale) : displayCatchText(item.species, locale)}{item.scientificName ? ` (${item.scientificName})` : ""}</p> : null}
                  {item.catchArea ? <p>{displayCatchText("Pyyntialue", locale)}: {item.catchArea}</p> : null}
                  {item.fishingGear ? <p>{displayCatchText("Pyydys", locale)}: {displayGearName(item.fishingGear, locale)}</p> : null}
                  {item.catchDate ? <p>{displayCatchText("Pyyntipäivä", locale)}: {new Date(item.catchDate).toLocaleDateString(locale, { timeZone: "Europe/Helsinki" })}</p> : null}
                  {item.isThawed === true ? <p>{displayCatchText("Sulatettu", locale)}</p> : null}
                </details>
                <small>{displayCatchText("Nouto:", locale)} {pickupPlace(item, locale)} · {pickupWindow(item.pickupStart, item.pickupEnd, locale)}</small>
                <small>{displayCatchText("Tilaa viimeistään", locale)} {dateTime(item.orderDeadline, locale)}</small>
                <small>{displayCatchText("Maksutavat", locale)}: {localizedPaymentMethods(item.paymentMethods, locale)}</small>
              </div>)}</div></section> : null}
              <div className="consumer-field"><label>{displayCatchText("Varaajan nimi", locale)}</label><input className="consumer-input" autoComplete="name" value={customerName} onChange={(event) => { setCustomerName(event.target.value); setReservationError(""); }} placeholder={displayCatchText("Etunimi ja sukunimi", locale)} /></div>
              <div className="consumer-field"><label>{displayCatchText("Sähköposti varausvahvistusta varten", locale)}</label><input className="consumer-input" type="email" autoComplete="email" value={email} onChange={(event) => { setEmail(event.target.value); setReservationError(""); }} placeholder="nimi@esimerkki.fi" /></div>
              <div className="consumer-field"><label>{displayCatchText("Puhelinnumero noutoa varten", locale)}</label><input className="consumer-input" type="tel" value={phone} onChange={(event) => { setPhone(event.target.value); setReservationError(""); }} placeholder="040 123 4567" /></div>
              <div className="consumer-field"><label>{displayCatchText("Viesti kalastajalle (valinnainen)", locale)}</label><textarea className="consumer-input" rows="3" value={note} onChange={(event) => setNote(event.target.value)} placeholder={displayCatchText("Esimerkiksi arvioitu noutoaika", locale)} /></div>
              {totals?.lines.length ? <div className="consumer-summary">{totals.lines.map((line) => <span key={line.variant.id}><strong>{isTenthsKgVariant(line.variant) ? `${quantity(line.unitCount / 10)} kg ·` : `${line.unitCount} ×`}</strong> {line.listing.productName} · {variantOptionLabel(line.variant, locale)} · {money(line.grossTotal)}</span>)}{totals.lines.every((line) => line.variant.unitType === "piece") ? <span><strong>{displayCatchText("Yhteensä:", locale)}</strong> {quantity(totals.lines.every((line) => isTenthsKgVariant(line.variant)) ? totals.totalUnits / 10 : totals.totalUnits)} {totals.lines.every((line) => isKilogramUnit(line.variant)) ? "kg" : displayCatchText("kpl", locale)}</span> : <span><strong>{displayCatchText("Yhteispaino:", locale)}</strong> {totals.isEstimate ? displayCatchText("noin ", locale) : ""}{quantity(totals.estimatedWeightKg)} kg</span>}{totals.isEstimate ? <span>{displayCatchText("Lopullinen paino ja hinta vahvistetaan punnituksen jälkeen.", locale)}</span> : null}</div> : <div className="consumer-small">{displayCatchText("Syötä määrä vähintään yhdelle myyntivaihtoehdolle.", locale)}</div>}
              <div className="consumer-total"><span>{displayCatchText(totals?.isEstimate ? "Arviohinta" : "Yhteensä", locale)}</span><span>{money(totals?.grossTotal)}</span></div>
              <div className="consumer-notice"><strong>{displayCatchText("Maksutavat", locale)}:</strong> {localizedPaymentMethods(selected.paymentMethods, locale)}. {displayCatchText("Maksu suoritetaan suoraan kalastajalle.", locale)}</div>
              <div className="consumer-small">{(locale === "sv" ? "Priset inkluderar moms. Reservationen minskar antalet tillgängliga produkter. Du behöver inte logga in för att reservera." : locale === "en" ? "The price includes VAT. The reservation reduces the available stock. Signing in is not required." : "Hinta sisältää arvonlisäveron. Varaus vähentää valittujen tuotteiden saatavilla olevaa määrää. Varaaminen ei vaadi kirjautumista.")}</div>
              <div className="consumer-small">{locale === "sv" ? "I appen kan du avboka hela reservationen före den första beställningsfristen om alla produkter är reserverade eller bekräftade. Varor som snabbt försämras omfattas inte av 14 dagars ångerrätt. Kontakta säljaren vid avbeställning eller reklamation. Tidsfristen för att avboka i appen begränsar inte lagstadgad ångerrätt." : locale === "en" ? "You can cancel the entire reservation in the app before the earliest order deadline while all items are reserved or confirmed. The statutory 14-day right of withdrawal does not apply to rapidly perishable goods. Contact the seller to cancel or make a complaint. The in-app cancellation deadline does not limit statutory withdrawal rights." : "Sovelluksessa perut koko varauksen ennen ensimmäisen tilausajan päättymistä, kun kaikki tuotteet ovat varattuina tai vahvistettuina. Nopeasti pilaantuvilla tuotteilla ei ole lakisääteistä 14 päivän peruuttamisoikeutta. Ota peruutus- tai reklamaatioasiassa yhteyttä myyjään. Sovelluksen perumisen määräaika ei rajoita lakisääteistä peruuttamisoikeutta."}</div>
              <label className="consumer-small" style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
          <input type="checkbox" checked={acceptedTerms} onChange={(event) => {
            const checked = event.target.checked;
            setAcceptedTerms(checked);
            setTermsAcceptedAt(checked ? new Date().toISOString() : "");
            setReservationError("");
          }} />
          <span>{displayCatchText("Hyväksyn", locale)} <a href={LEGAL_TERMS_URL} target="_blank" rel="noreferrer">{displayCatchText("kuluttajamyynnin käyttöehdot", locale)}</a>{displayCatchText(". Olen tutustunut samalla sivulla olevaan tietosuojaselosteeseen, jossa kerrotaan varauksen yhteydessä kerättävien tietojen käsittelystä ja luovuttamisesta kalastajalle.", locale)}<br /><small>{displayCatchText("Hyväksyntäversio ja -ajankohta tallennetaan varauksen yhteyteen.", locale)}</small></span>
              </label>
              <div className="consumer-submit-bar">
                {reservationError ? <div className="consumer-form-error" role="alert">{reservationError}</div> : null}
                <button type="button" className="consumer-button consumer-primary consumer-reserve-button" disabled={busy || orderingClosed(selected)} onClick={submitReservation}>{displayCatchText(orderingClosed(selected) ? "Tilausaika on päättynyt" : busy ? "Varataan…" : "Varaa ja sitoudu maksamaan", locale)}</button>
              </div>
            </div>

          </div>
        </div>
      ) : null}

      {alertsOpen ? (
        <div className="consumer-overlay" role="dialog" aria-modal="true" aria-label={displayCatchText("Kalaeräilmoitukset", locale)} onMouseDown={(event) => { if (event.target === event.currentTarget) setAlertsOpen(false); }}>
          <div className="consumer-dialog">
            <div className="consumer-dialog-head"><div><div className="consumer-kicker">{displayCatchText("Pysy ajan tasalla", locale)}</div><h2>{displayCatchText("Ilmoita uusista kalaeristä", locale)}</h2></div><button className="consumer-close" onClick={() => setAlertsOpen(false)} aria-label={displayCatchText("Sulje", locale)}>×</button></div>
            <p className="consumer-description">{displayCatchText("Valitse kala ja paikkakunta. Tilaamalla annat vapaaehtoisen suostumuksen saada uusien kalaerien markkinointi-ilmoituksia sähköpostilla ja sovelluksessa myös push-ilmoituksina, jos push-ilmoitukset ovat käytössä. Voit perua suostumuksen milloin tahansa tästä näkymästä tai sähköpostiviestin lopetusohjeella.", locale)}</p>
            <div className="consumer-form">
              {user ? (
                <div className="consumer-alert-saved">
                  <div className="consumer-alert-saved-head"><strong>{displayCatchText("Tallennetut ilmoitukset", locale)}</strong><span className="consumer-alert-count">{alertSubscriptions.length}</span></div>
                  {alertSubscriptions.length > 0 ? (
                    <div className="consumer-alert-saved-list">
                      {alertSubscriptions.map((subscription) => (
                        <div className="consumer-alert-saved-item" key={subscription.id}>
                          <span>🐟 {subscription.species ? displaySpeciesName(subscription.species, locale) : displayCatchText("Kaikki kalalajit", locale)}</span>
                          <span>📍 {subscription.municipality || displayCatchText("Kaikki paikkakunnat", locale)}</span>
                        </div>
                      ))}
                    </div>
                  ) : <div className="consumer-small">{displayCatchText("Sinulla ei ole aktiivisia kalaeräilmoituksia.", locale)}</div>}
                </div>
              ) : null}
              <div className="consumer-field"><label>{displayCatchText("Kalalaji", locale)}</label><select className="consumer-input" value={alertSpecies} onChange={(event) => setAlertSpecies(event.target.value)}><option value="">{displayCatchText("Kaikki kalalajit", locale)}</option>{speciesOptions.map((item) => <option key={item} value={item}>{displaySpeciesName(item, locale)}</option>)}</select></div>
              <div className="consumer-field"><label>{displayCatchText("Paikkakunta", locale)}</label><select className="consumer-input" value={alertMunicipality} onChange={(event) => setAlertMunicipality(event.target.value)}><option value="">{displayCatchText("Kaikki paikkakunnat", locale)}</option>{municipalityOptions.map((item) => <option key={item}>{item}</option>)}</select></div>
              <button className="consumer-button consumer-primary" disabled={busy} onClick={async () => { if (!user) { setAlertsOpen(false); onOpenAuth({ subscribe: { species: alertSpecies, municipality: alertMunicipality } }); return; } const ok = await onSubscribe({ species: alertSpecies, municipality: alertMunicipality }); if (ok) setAlertsOpen(false); }}>{displayCatchText(user ? "Tallenna ilmoitus" : "Kirjaudu tilaamaan ilmoitus", locale)}</button>
              {user ? <button className="consumer-button" disabled={busy} onClick={async () => { const ok = await onUnsubscribe(); if (ok) setAlertsOpen(false); }}>{displayCatchText("Lopeta kaikki kalaeräilmoitukset", locale)}</button> : null}
              <div className="consumer-small">{displayCatchText("Suostumuksen antaminen tai peruuttaminen ei vaikuta kuluttajatilin tai varauspalvelun käyttöön. Katso lisätiedot", locale)} <a href={LEGAL_TERMS_URL} target="_blank" rel="noreferrer">{displayCatchText("tietosuojaselosteesta", locale)}</a>.</div>
            </div>
          </div>
        </div>
      ) : null}
      {expandedImage ? (
        <div className="consumer-overlay consumer-image-overlay" role="dialog" aria-modal="true" aria-label={expandedImage.productName} onMouseDown={(event) => { if (event.target === event.currentTarget) setExpandedImage(null); }}>
          <div className="consumer-image-viewer">
            <img src={expandedImage.imageUrl} alt={expandedImage.productName} />
            <button type="button" className="consumer-image-close" autoFocus aria-label={displayCatchText("Sulje", locale)} onClick={() => setExpandedImage(null)}>×</button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
