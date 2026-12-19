import { beginCheckout } from "../lib/consumerCheckout.js";
import { SignupMarketing, signupMarketingMetadata } from "../components/EmailMarketing.jsx";
import { LEGAL_TERMS_URL, LEGAL_TERMS_VERSION } from "../lib/legalTerms.js";
import React, { useCallback, useEffect, useState } from "react";
import { Capacitor } from "@capacitor/core";
import ConsumerMarketplaceView, { localizedPaymentMethods, pickupWindow, orderQuantityLabel } from "../components/ConsumerMarketplaceView.jsx";
import {
  getRequestedConsumerListingId,
  normalizeConsumerListing,
} from "../lib/consumerMarketplace.js";
import { supabase } from "../lib/supabase.js";
import { displayCatchTemplate, displayCatchText, useI18n } from "../lib/i18n.jsx";
import { fetchPublicConsumerListings, fetchPublicConsumerSoldListings, invokeConsumerOrderAction, invokeDeleteOwnAccount } from "../services/edgeFunctions.js";

const GOOGLE_PLAY_URL = String(import.meta.env?.VITE_GOOGLE_PLAY_URL || "https://play.google.com/store/apps/details?id=fi.suoraankalastajalta.app").trim();
const CONFIGURED_APP_STORE_URL = String(import.meta.env?.VITE_APP_STORE_URL || "").trim();
const APP_STORE_SEARCH_URL = "https://apps.apple.com/fi/search?term=Suoraan%20Kalastajalta";
const money = (value) => `${Number(value || 0).toLocaleString("fi-FI", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;

export default function ConsumerApp({ initialListingId = "", onLeaveListing }) {
  const { locale } = useI18n();
  const requestedListingId = initialListingId || getRequestedConsumerListingId();
  const [session, setSession] = useState(null);
  const [accountRole, setAccountRole] = useState("");
  const [consumerProfile, setConsumerProfile] = useState({ displayName: "", phone: "" });
  const [listings, setListings] = useState([]);
  const [soldListings, setSoldListings] = useState([]);
  const [orders, setOrders] = useState([]);
  const [alertSubscriptions, setAlertSubscriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState("signin");
  const [authPurpose, setAuthPurpose] = useState("account");
  const [authForm, setAuthForm] = useState({ email: "", password: "", name: "", acceptedTerms: false, marketing: false });
  const [authError, setAuthError] = useState("");
  const [reservationConfirmation, setReservationConfirmation] = useState(null);
  const [handledCancellationLink, setHandledCancellationLink] = useState(false);

  const loadListings = useCallback(async () => {
    setLoading(true);
    const [result, soldResult] = await Promise.all([
      fetchPublicConsumerListings(),
      fetchPublicConsumerSoldListings(),
    ]);
    if (result.error) {
      setError("Kalaerien hakeminen epäonnistui. Yritä hetken kuluttua uudelleen.");
      setListings([]);
    } else {
      setListings((result.data?.listings || []).map(normalizeConsumerListing));
      setError("");
    }
    if (!soldResult.error) {
      setSoldListings((soldResult.data?.listings || []).map(normalizeConsumerListing));
    }
    setLoading(false);
  }, []);

  const loadOrders = useCallback(async (activeSession) => {
    if (!activeSession?.user) {
      setOrders([]);
      return;
    }
    const { data, error: ordersError } = await supabase
      .from("consumer_orders")
      .select("id, reservation_group_id, listing_id, variant_id, status, sale_unit_type, variant_label, unit_count, package_count, estimated_weight_kg, total_including_vat, created_at, consumer_listings(product_name, species, pickup_location, municipality, pickup_start, pickup_end, order_deadline, payment_methods, seller_name)")
      .eq("consumer_user_id", activeSession.user.id)
      .order("created_at", { ascending: false });
    if (!ordersError) {
      setOrders((data || []).map((order) => ({ ...order, ...(order.consumer_listings || {}) })));
    }
  }, []);

  const loadConsumerProfile = useCallback(async (activeSession) => {
    if (!activeSession?.user?.id) {
      setAccountRole("");
      setConsumerProfile({ displayName: "", phone: "" });
      return;
    }
    const { data } = await supabase
      .from("profiles")
      .select("role, display_name, phone")
      .eq("id", activeSession.user.id)
      .maybeSingle();
    setAccountRole(String(data?.role || ""));
    setConsumerProfile({
      displayName: String(data?.display_name || activeSession.user.user_metadata?.display_name || ""),
      phone: String(data?.phone || ""),
    });
  }, []);

  const loadAlertSubscriptions = useCallback(async (activeSession) => {
    if (!activeSession?.user?.id) {
      setAlertSubscriptions([]);
      return;
    }
    const { data, error: subscriptionsError } = await supabase
      .from("consumer_alert_subscriptions")
      .select("id, species, municipality, is_active, created_at, updated_at")
      .eq("user_id", activeSession.user.id)
      .eq("is_active", true)
      .order("created_at", { ascending: true });
    if (!subscriptionsError) setAlertSubscriptions(data || []);
  }, []);

  const ensureConsumerAccount = useCallback(async (activeSession) => {
    if (!activeSession?.user?.id) return false;
    const { data: existingProfile, error: profileError } = await supabase
      .from("profiles")
      .select("id, role")
      .eq("id", activeSession.user.id)
      .maybeSingle();
    if (profileError) throw profileError;
    if (existingProfile && existingProfile.role !== "consumer") {
      throw new Error("Tämä tunnus kuuluu palvelun yritys- tai kalastajapuolelle. Kuluttajavarauksiin tarvitaan erillinen kuluttajatunnus.");
    }
    if (!existingProfile) {
      const { error: insertError } = await supabase.from("profiles").insert({
        id: activeSession.user.id,
        email: String(activeSession.user.email || "").trim().toLowerCase(),
        display_name: String(activeSession.user.user_metadata?.display_name || activeSession.user.email || "Kuluttaja").trim(),
        role: "consumer",
        is_active: true,
      });
      if (insertError) throw insertError;
    }
    return true;
  }, []);

  useEffect(() => {
    void loadListings();
    // INITIAL_SESSION also delivers the restored session on first load.
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession || null);
      void loadOrders(nextSession || null);
      void loadConsumerProfile(nextSession || null);
      void loadAlertSubscriptions(nextSession || null);
    });
    return () => listener.subscription.unsubscribe();
  }, [loadAlertSubscriptions, loadConsumerProfile, loadListings, loadOrders]);

  useEffect(() => {
    const refreshVisibleMarketplace = () => {
      if (typeof document === "undefined" || document.visibilityState === "visible") {
        void loadListings();
      }
    };
    window.addEventListener("focus", refreshVisibleMarketplace);
    document.addEventListener("visibilitychange", refreshVisibleMarketplace);
    return () => {
      window.removeEventListener("focus", refreshVisibleMarketplace);
      document.removeEventListener("visibilitychange", refreshVisibleMarketplace);
    };
  }, [loadListings]);

  const openAuth = (options = {}) => {
    setAuthError("");
    setAuthForm(current => ({ ...current, marketing: false, acceptedTerms: false }));
    setAuthPurpose(options.purpose === "post_reservation" ? "post_reservation" : "account");
    if (options.mode === "signup" || options.mode === "signin") setAuthMode(options.mode);
    if (options.email || options.name) {
      setAuthForm((current) => ({
        ...current,
        email: String(options.email || current.email || ""),
        name: String(options.name || current.name || ""),
        password: "",
      }));
    }
    setAuthOpen(true);
  };

  const submitAuth = async (event) => {
    event.preventDefault();
    setBusy(true);
    setAuthError("");
    const email = authForm.email.trim().toLowerCase();
    try {
      if (authMode === "signin") {
        const { data, error: signInError } = await supabase.auth.signInWithPassword({ email, password: authForm.password });
        if (signInError) throw signInError;
        await ensureConsumerAccount(data.session);
        await loadConsumerProfile(data.session);
        setSession(data.session || null);
        setAuthOpen(false);
        setMessage("Kirjautuminen onnistui.");
      } else {
        if (!authForm.name.trim() || !authForm.acceptedTerms) {
          throw new Error("Täytä nimi ja hyväksy käyttöehdot.");
        }
        const { data, error: signUpError } = await supabase.auth.signUp({
          email,
          password: authForm.password,
          options: { data: { display_name: authForm.name.trim(), requested_role: "consumer", ...signupMarketingMetadata(authForm.marketing), legal_terms_version: LEGAL_TERMS_VERSION, legal_terms_accepted_at: new Date().toISOString() } },
        });
        if (signUpError) throw signUpError;
        if (data.session) {
          await ensureConsumerAccount(data.session);
          await loadConsumerProfile(data.session);
          setSession(data.session);
          setAuthOpen(false);
          setMessage("Kuluttajatunnus luotiin. Voit nyt tallentaa kalaeräilmoituksia ja nähdä tulevat varauksesi sovelluksessa.");
        } else {
          setAuthMode("signin");
          setMessage("Tunnus luotiin. Vahvista sähköpostiosoite ja kirjaudu sen jälkeen.");
        }
      }
    } catch (authFailure) {
      setAuthError(String(authFailure?.message || authFailure || "Kirjautuminen epäonnistui."));
    } finally {
      setBusy(false);
    }
  };

  const saveOwnDetails = async ({ displayName, phone }) => {
    if (!session?.user?.id) return false;
    const normalizedName = String(displayName || "").trim();
    const normalizedPhone = String(phone || "").trim();
    if (normalizedName.length < 2) {
      setError("Täytä nimesi.");
      return false;
    }
    setBusy(true);
    setError("");
    const { error: profileUpdateError } = await supabase
      .from("profiles")
      .update({ display_name: normalizedName, phone: normalizedPhone })
      .eq("id", session.user.id);
    if (profileUpdateError) {
      setBusy(false);
      setError(profileUpdateError.message || "Omien tietojen tallentaminen epäonnistui.");
      return false;
    }
    const { error: authUpdateError } = await supabase.auth.updateUser({ data: { display_name: normalizedName } });
    setBusy(false);
    if (authUpdateError) {
      setError(authUpdateError.message || "Nimen päivittäminen kirjautumistietoihin epäonnistui.");
      return false;
    }
    setConsumerProfile({ displayName: normalizedName, phone: normalizedPhone });
    setMessage("Omat tiedot tallennettiin.");
    return true;
  };

  const deleteOwnAccount = async () => {
    if (!session?.access_token || busy) return false;
    if (!window.confirm(displayCatchText("Haluatko varmasti poistaa kuluttajatilisi? Poisto on pysyvä.", locale))) return false;
    if (!window.confirm(displayCatchText("Vahvista vielä käyttäjätilin pysyvä poistaminen.", locale))) return false;
    setBusy(true);
    setError("");
    const result = await invokeDeleteOwnAccount(session.access_token);
    setBusy(false);
    if (result.error) {
      setError(result.error.message || "Käyttäjätilin poistaminen epäonnistui.");
      return false;
    }
    await supabase.auth.signOut({ scope: "local" }).catch(() => {});
    setSession(null);
    setAccountRole("");
    setConsumerProfile({ displayName: "", phone: "" });
    setMessage("Käyttäjätilisi on poistettu pysyvästi.");
    return true;
  };

  const reserve = async ({ listing, lines, customerName, email, phone, note, consumerTermsVersion, consumerTermsAcceptedAt }) => {
    const normalizedCustomerName = String(customerName || "").trim();
    const normalizedEmail = String(email || "").trim().toLowerCase();
    if (normalizedCustomerName.length < 2) {
      return { error: "Täytä varaajan nimi." };
    }
    if (!/^\S+@\S+\.\S+$/.test(normalizedEmail)) {
      return { error: "Täytä voimassa oleva sähköpostiosoite." };
    }
    if (String(phone || "").trim().length < 5) {
      return { error: "Täytä puhelinnumero noutoa varten." };
    }
    if (!Array.isArray(lines) || lines.length < 1) {
      return { error: "Valitse vähintään yksi myyntivaihtoehto ja määrä." };
    }
    setBusy(true);
    setError("");
    const payload = {
      action: "reserve_seller_basket",
      listingId: listing.id,
      items: lines.map((line) => ({ listingId: line.listing?.id || listing.id, variantId: line.variant.id, unitCount: line.unitCount })),
      name: normalizedCustomerName,
      email: normalizedEmail,
      phone: String(phone).trim(),
      note: String(note || "").trim(),
      consumerTermsVersion,
      consumerTermsAcceptedAt,
    };
    let attempt;
    try {
      attempt = await beginCheckout(payload);
    } catch {
      setBusy(false);
      return { error: locale === "sv" ? "Öppna länken i en uppdaterad webbläsare." :
        locale === "en" ? "Open the link in an up-to-date browser." : "Avaa linkki ajantasaisessa selaimessa." };
    }
    const result = await invokeConsumerOrderAction(session?.access_token || "", { ...payload, requestId: attempt.requestId });
    if (result.error || !result.data?.reservationGroupId || !result.data?.orders?.length) {
      setBusy(false);
      if (result.error?.status === 409 && result.data?.inactiveReservation) {
        attempt.complete();
        return { error: locale === "sv" ? "Den tidigare reservationen är inte längre giltig. Du kan göra en ny reservation." :
          locale === "en" ? "The previous reservation is no longer active. You can make a new reservation." :
          "Aiempi varaus ei ole enää voimassa. Voit tehdä uuden varauksen." };
      }
      if (result.error?.status >= 400 && result.error.status < 500) {
        return { error: result.error.message || "Varaus epäonnistui." };
      }
      return { error: locale === "sv"
        ? "Vi kunde inte bekräfta bokningen. Kontrollera din e-post eller kontakta fiskaren innan du försöker igen."
        : locale === "en"
          ? "We couldn't confirm your reservation. Check your email or contact the fisher before trying again."
          : "Varauksen onnistumista ei voitu varmistaa. Tarkista sähköpostisi tai kysy kalastajalta ennen kuin yrität uudelleen." };
    }
    attempt.complete();
    const savedOrders = Array.isArray(result.data?.orders) ? result.data.orders : [];
    const savedOrder = savedOrders[0] || result.data?.order || {};
    setReservationConfirmation({
      id: result.data?.reservationGroupId || savedOrder.reservation_group_id || savedOrder.id || "",
      customerName: normalizedCustomerName,
      productName: [...new Set(lines.map((line) => line.listing?.productName || listing.productName))].join(", "),
      pickups: [...new Map(lines.map((line) => [line.listing?.id || listing.id, line.listing || listing])).values()],
      lines: lines.map((line) => ({
        productName: line.listing?.productName || listing.productName,
        sale_unit_type: line.variant.unitType,
        variant_label: line.variant.label,
        unit_count: line.unitCount,
        totalIncludingVat: savedOrders.find((order) => order.variant_id === line.variant.id)?.total_including_vat ?? line.grossTotal,
      })),
      totalIncludingVat: savedOrders.length > 0
        ? savedOrders.reduce((sum, order) => sum + Number(order.total_including_vat || 0), 0)
        : lines.reduce((sum, line) => sum + Number(line.grossTotal || 0), 0),
      pickupLocation: listing.pickupLocation || listing.municipality,
      pickupStart: listing.pickupStart,
      pickupEnd: listing.pickupEnd,
      paymentMethods: listing.paymentMethods,
      email: savedOrder.consumer_email || normalizedEmail,
      hasConsumerAccount: accountRole === "consumer",
      replayed: result.data.replayed === true,
      confirmationEmailSent: result.data?.confirmationEmailSent === true,
    });
    setMessage(accountRole === "consumer"
      ? "Varaus on vastaanotettu ja tallennettu Omiin varauksiin."
      : result.data.confirmationEmailSent === true
        ? "Varaus on vastaanotettu. Saat varausvahvistuksen sähköpostiisi."
        : "Tallenna varaustunnus. Kalastaja on saanut varauksesi tiedot.");
    setBusy(false);
    void Promise.allSettled([loadListings(), session ? loadOrders(session) : Promise.resolve()]);
    return { error: null };
  };

  const subscribe = async ({ species, municipality }) => {
    if (!session?.access_token) {
      openAuth();
      return false;
    }
    setBusy(true);
    try {
      await ensureConsumerAccount(session);
    } catch (accountError) {
      setError(String(accountError?.message || accountError));
      setBusy(false);
      return false;
    }
    const result = await invokeConsumerOrderAction(session.access_token, { action: "subscribe", species, municipality });
    setBusy(false);
    if (result.error) {
      setError(result.error.message || "Ilmoituksen tallennus epäonnistui.");
      return false;
    }
    await loadAlertSubscriptions(session);
    setMessage("Kalaeräilmoitus tallennettiin.");
    return true;
  };

  const unsubscribe = async () => {
    if (!session?.access_token) {
      openAuth();
      return false;
    }
    setBusy(true);
    const result = await invokeConsumerOrderAction(session.access_token, { action: "unsubscribe_all" });
    setBusy(false);
    if (result.error) {
      setError(result.error.message || "Ilmoitusten lopettaminen epäonnistui.");
      return false;
    }
    setAlertSubscriptions([]);
    setMessage("Kaikki kalaeräilmoitukset lopetettiin.");
    return true;
  };

  const cancelReservation = useCallback(async (reservationGroupId, cancellationToken = "") => {
    if (!reservationGroupId || busy) return false;
    const confirmed = window.confirm(displayCatchText("Haluatko varmasti perua koko varauksen? Vapautuneet tuotteet palautuvat myyntiin.", locale));
    if (!confirmed) return false;
    setBusy(true);
    setError("");
    const result = await invokeConsumerOrderAction(session?.access_token || "", {
      action: "consumer_cancel_reservation",
      reservationGroupId,
      cancellationToken,
    });
    setBusy(false);
    if (result.error) {
      setError(result.error.message || "Varauksen peruminen epäonnistui.");
      return false;
    }
    setMessage("Varaus on peruttu ja tuotteet palautettu myyntiin.");
    await Promise.all([loadListings(), session ? loadOrders(session) : Promise.resolve()]);
    return true;
  }, [busy, loadListings, loadOrders, session, locale]);

  useEffect(() => {
    if (handledCancellationLink || typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const reservationGroupId = String(params.get("cancelReservation") || "").trim();
    const cancellationToken = String(params.get("cancelToken") || "").trim();
    if (!reservationGroupId || !cancellationToken) return;
    setHandledCancellationLink(true);
    void cancelReservation(reservationGroupId, cancellationToken).finally(() => {
      params.delete("cancelReservation");
      params.delete("cancelToken");
      const nextSearch = params.toString();
      window.history.replaceState({}, "", `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ""}${window.location.hash}`);
    });
  }, [cancelReservation, handledCancellationLink]);

  return (
    <>
      <ConsumerMarketplaceView
        listings={listings}
        soldListings={soldListings}
        orders={orders}
        loading={loading}
        error={error}
        user={session?.user || null}
        consumerProfile={consumerProfile}
        alertSubscriptions={alertSubscriptions}
        initialListingId={requestedListingId}
        busy={busy}
        message={message}
        onOpenAuth={openAuth}
        onReturnToMainApp={onLeaveListing ?? (Capacitor.isNativePlatform() && accountRole && accountRole !== "consumer" ? () => window.location.replace("/") : null)}
        onSignOut={() => supabase.auth.signOut()}
        onSaveOwnDetails={saveOwnDetails}
        onDeleteOwnAccount={deleteOwnAccount}
        onRefresh={loadListings}
        onReserve={reserve}
        onCancelReservation={(groupId) => cancelReservation(groupId)}
        onSubscribe={subscribe}
        onUnsubscribe={unsubscribe}
      />
      {authOpen ? (
        <div className="consumer-overlay" role="dialog" aria-modal="true" aria-label={displayCatchText("Kuluttajan kirjautuminen", locale)}>
          <form className="consumer-dialog consumer-form" onSubmit={submitAuth}>
            <div className="consumer-dialog-head"><div><div className="consumer-kicker">{displayCatchText(authPurpose === "post_reservation" ? "Vapaaehtoinen – varaus on jo tehty" : "Kuluttajatili", locale)}</div><h2>{displayCatchText(authMode === "signin" ? "Kirjaudu" : "Luo kuluttajatunnus", locale)}</h2></div><button type="button" className="consumer-close" onClick={() => setAuthOpen(false)}>×</button></div>
            {authPurpose === "post_reservation" ? <div className="consumer-notice consumer-success">{displayCatchText("Varauksesi on jo tallennettu. Tilin avulla voit tilata ilmoituksia uusista kalaeristä ja käyttää sovellusta tulevilla ostokerroilla.", locale)}</div> : null}
            <div className="consumer-field"><label>{displayCatchText("Sähköposti", locale)}</label><input className="consumer-input" type="email" required value={authForm.email} onChange={(event) => setAuthForm((current) => ({ ...current, email: event.target.value, marketing: false }))} /></div>
            {authMode === "signup" ? <div className="consumer-field"><label>{displayCatchText("Nimi", locale)}</label><input className="consumer-input" required value={authForm.name} onChange={(event) => setAuthForm((current) => ({ ...current, name: event.target.value }))} /></div> : null}
            <div className="consumer-field"><label>{displayCatchText("Salasana", locale)}</label><input className="consumer-input" type="password" minLength="8" required value={authForm.password} onChange={(event) => setAuthForm((current) => ({ ...current, password: event.target.value }))} /></div>
            {authMode === "signup" ? <label className="consumer-small"><input type="checkbox" checked={authForm.acceptedTerms} onChange={(event) => setAuthForm((current) => ({ ...current, acceptedTerms: event.target.checked }))} /> {displayCatchText("Hyväksyn", locale)} <a href={LEGAL_TERMS_URL} target="_blank" rel="noreferrer">{displayCatchText("käyttöehdot", locale)}</a> {displayCatchText("ja olen tutustunut samalla sivulla olevaan tietosuojaselosteeseen.", locale)}</label> : null}
            {authMode === "signup" && <SignupMarketing form={authForm} setForm={setAuthForm} disabled={busy} />}
            {authError ? <div className="consumer-notice">{displayCatchText(authError, locale)}</div> : null}
            <button className="consumer-button consumer-primary" disabled={busy}>{displayCatchText(busy ? "Odota…" : authMode === "signin" ? "Kirjaudu" : "Luo tunnus", locale)}</button>
            <button type="button" className="consumer-button" onClick={() => { setAuthError(""); setAuthForm(current => ({ ...current, marketing: false, acceptedTerms: false })); setAuthMode((current) => current === "signin" ? "signup" : "signin"); }}>{displayCatchText(authMode === "signin" ? "Ei tunnusta? Rekisteröidy" : "Onko sinulla jo tunnus? Kirjaudu", locale)}</button>
          </form>
        </div>
      ) : null}
      {reservationConfirmation ? (
        <div className="consumer-overlay" role="dialog" aria-modal="true" aria-label={displayCatchText("Varausvahvistus", locale)} onMouseDown={(event) => { if (event.target === event.currentTarget) setReservationConfirmation(null); }}>
          <div className="consumer-dialog consumer-form">
            <div className="consumer-dialog-head">
              <div><div className="consumer-kicker">{displayCatchText("Varausvahvistus", locale)}</div><h2>{displayCatchText("Varaus meni perille", locale)}</h2></div>
              <button type="button" className="consumer-close" onClick={() => setReservationConfirmation(null)} aria-label={displayCatchText("Sulje", locale)}>×</button>
            </div>
            <p className="consumer-description"><strong>{reservationConfirmation.customerName}</strong>, {displayCatchText("varauksesi on tallennettu ja kalastaja on saanut siitä tiedon.", locale)}</p>
            <div className="consumer-summary">
              <span><strong>{displayCatchText("Tuote:", locale)}</strong> {reservationConfirmation.productName}</span>
              <span><strong>{displayCatchText("Määrät:", locale)}</strong></span>
              {reservationConfirmation.lines.map((line, index) => <span key={index}>{line.productName} · {orderQuantityLabel(line, locale)} · {money(line.totalIncludingVat)}</span>)}
              <span><strong>{displayCatchText("Yhteensä:", locale)}</strong> {money(reservationConfirmation.totalIncludingVat)}</span>
              {reservationConfirmation.pickups?.length > 1 ? reservationConfirmation.pickups.map((item) => <span key={item.id}><strong>{item.productName}:</strong> {item.pickupLocation || item.municipality} · {pickupWindow(item.pickupStart, item.pickupEnd, locale, true)} · {localizedPaymentMethods(item.paymentMethods, locale)}</span>) : <>
              <span><strong>{displayCatchText("Nouto:", locale)}</strong> {reservationConfirmation.pickupLocation}</span>
              <span><strong>{displayCatchText("Noudettavissa:", locale)}</strong> {pickupWindow(reservationConfirmation.pickupStart, reservationConfirmation.pickupEnd, locale, true)}</span>
              <span><strong>{displayCatchText("Maksutavat:", locale)}</strong> {localizedPaymentMethods(reservationConfirmation.paymentMethods, locale)}</span>
              </>}
              {reservationConfirmation.id ? <span><strong>{displayCatchText("Varaustunnus:", locale)}</strong> {reservationConfirmation.id.slice(0, 8).toUpperCase()}</span> : null}
            </div>
            <div className="consumer-notice consumer-success">{reservationConfirmation.replayed
              ? (locale === "sv" ? "Din tidigare reservation hittades. Ingen ny reservation gjordes." :
                locale === "en" ? "We found your original reservation. No new reservation was made." :
                "Aiempi varauksesi löytyi. Uutta varausta ei tehty.")
              : reservationConfirmation.confirmationEmailSent ? displayCatchTemplate(locale, "Vahvistus lähetettiin sähköpostiin {0}.", reservationConfirmation.email) : displayCatchText(reservationConfirmation.hasConsumerAccount ? "Varaus näkyy nyt Omat varaukset -kohdassa." : "Tallenna varaustunnus. Kalastaja on saanut varauksesi tiedot.", locale)}</div>
            {!reservationConfirmation.hasConsumerAccount ? (
              <button
                type="button"
                className="consumer-button consumer-primary"
                onClick={() => {
                  const confirmation = reservationConfirmation;
                  setReservationConfirmation(null);
                  openAuth({
                    purpose: "post_reservation",
                    mode: "signup",
                    email: confirmation.email,
                    name: confirmation.customerName,
                  });
                }}
              >
                {displayCatchText("Luo kuluttajatili (vapaaehtoinen)", locale)}
              </button>
            ) : null}
            {!Capacitor.isNativePlatform() ? (
              <>
                <p className="consumer-description">{displayCatchText("Voit käyttää samaa tiliä sovelluksessa ja saada puhelimeen ilmoituksia uusista kalaeristä.", locale)}</p>
                <button type="button" className="consumer-button consumer-primary" onClick={() => window.open(GOOGLE_PLAY_URL, "_blank", "noopener,noreferrer")}>{displayCatchText("Lataa Google Playsta", locale)}</button>
                <a className="consumer-button" href={CONFIGURED_APP_STORE_URL || APP_STORE_SEARCH_URL} target="_blank" rel="noreferrer" style={{ textAlign: "center", textDecoration: "none" }}>{displayCatchText(CONFIGURED_APP_STORE_URL ? "Lataa App Storesta" : "Etsi App Storesta", locale)}</a>
              </>
            ) : null}
            <button type="button" className="consumer-button" onClick={() => setReservationConfirmation(null)}>{displayCatchText(reservationConfirmation.hasConsumerAccount ? "Näytä omat varaukset" : "Sulje", locale)}</button>
          </div>
        </div>
      ) : null}
    </>
  );
}
