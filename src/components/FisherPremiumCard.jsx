import React from "react";
import { getAppleFisherPremiumManagementUrl } from "../services/appleStoreKit.js";
import { getFisherPremiumManagementUrl } from "../services/googlePlayBilling.js";

const copy = {
  fi: {
    freeAccess: "Tämä Premium-käyttöoikeus on maksuton. Siitä ei veloiteta mitään, eikä sitä tarvitse peruuttaa.",
    title: "Kalastajan Premium", free: "Ilmaisversio", active: "Aktiivinen",
    pilot: "Maksuton pilottijakso", pilotInfo: "Pilotti päättyy automaattisesti. Se ei muutu maksulliseksi ilman erillistä tilausta.",
    admin: "Ylläpitäjän myöntämä Premium", price: "12,99 €/kk (sis. ALV)",
    period: "Nykyinen tilausjakso päättyy", cancelled: "Tilaus irtisanottu. Käyttöoikeus päättyy",
    grace: "Tarkista maksutapa kaupassa. Käyttöoikeus on voimassa",
    manage: "Hallinnoi tai peruuta tilausta", view: "Näytä tilaus",
    terms: "Tilaus uusiutuu kuukausittain, kunnes peruutat sen sovelluskaupassa. Tarkista uusimisen tila ja mahdollinen seuraava veloitus kaupasta.",
    after: "Peruutuksen jälkeen Premium jatkuu maksetun kauden loppuun. Sen jälkeen käytössäsi on ilmaisversio, ellei sinulla ole muuta Premium-oikeutta.",
    benefits: "Premium sisältää tukkumyynnin, huutokaupat, jäljitettävyystunnukset, kalaetikettien tulostuksen ja virallisen sisävesikalastuksen saalisilmoituksen.",
    rates: "Premiumissa kuluttajamyynnin komissio on 5 % + ALV ja yritysmyynnin 3 % + ALV.",
    basic: "Voit kirjata, selata ja muokata saaliita, myydä kuluttajille ja tulostaa asiakaskortteja. Kuluttajamyynnin komissio on 8 % + ALV.",
    web: "Voit ostaa Premiumin Android- tai iPhone-sovelluksessa.",
    buy: "Osta Premium", restore: "Palauta ostos", busy: "Käsitellään…",
  },
  sv: {
    freeAccess: "Den här Premium-åtkomsten är gratis. Du debiteras inget för den och behöver inte säga upp den.",
    title: "Fiskarens Premium", free: "Gratisversion", active: "Aktiv",
    pilot: "Kostnadsfri pilot till och med", pilotInfo: "Pilotperioden upphör automatiskt. Den övergår inte i en betald prenumeration utan en separat beställning.",
    admin: "Premium beviljat av administratören", price: "12,99 €/mån (inkl. moms)",
    period: "Nuvarande period slutar", cancelled: "Prenumerationen är uppsagd. Åtkomsten upphör",
    grace: "Kontrollera betalningsmetoden i butiken. Åtkomsten gäller till",
    manage: "Hantera eller avsluta prenumerationen", view: "Visa prenumerationen",
    terms: "Prenumerationen förnyas varje månad tills du avslutar den i appbutiken. Kontrollera förnyelsen och eventuell nästa debitering i butiken.",
    after: "Efter uppsägningen har du kvar Premium till slutet av den betalda perioden. Sedan fortsätter du med gratisversionen om du inte har annan Premium-åtkomst.",
    benefits: "Premium omfattar grossistförsäljning, auktioner, spårbarhetskoder, utskrift av fisketiketter och den officiella fångstanmälan för insjöfiske.",
    rates: "Med Premium är provisionen 5 % + moms vid konsumentförsäljning och 3 % + moms vid företagsförsäljning.",
    basic: "Du kan registrera, visa och redigera fångster, sälja till konsumenter och skriva ut kundkort. Provisionen vid konsumentförsäljning är 8 % + moms.",
    web: "Du kan köpa Premium i appen för Android eller iPhone.",
    buy: "Köp Premium", restore: "Återställ köp", busy: "Bearbetar…",
  },
  en: {
    freeAccess: "This Premium access is free. You won’t be charged for it and don’t need to cancel it.",
    title: "Fisher Premium", free: "Free plan", active: "Active",
    pilot: "Free pilot through", pilotInfo: "The pilot ends automatically. You will only be charged if you subscribe separately.",
    admin: "Premium granted by an administrator", price: "€12.99/month (incl. VAT)",
    period: "Current period ends", cancelled: "Subscription cancelled. Access ends",
    grace: "Check your payment method in the store. Access continues until",
    manage: "Manage or cancel subscription", view: "View subscription",
    terms: "Your subscription renews monthly until you cancel it in the app store. Check the store for your renewal status and any upcoming payment.",
    after: "After cancellation, Premium continues until the end of the paid period. You then return to the free plan unless you have another Premium entitlement.",
    benefits: "Premium includes wholesale sales, auctions, traceability IDs, fish label printing and the official inland catch declaration.",
    rates: "With Premium, commission is 5% + VAT on consumer sales and 3% + VAT on business sales.",
    basic: "You can record, view and edit catches, sell to consumers and print customer cards. Commission on consumer sales is 8% + VAT.",
    web: "You can buy Premium in the Android or iPhone app.",
    buy: "Buy Premium", restore: "Restore purchase", busy: "Processing…",
  },
};

export default function FisherPremiumCard({ status, locale, styles, mobile, busy, onBuy, onRestore }) {
  const { active, admin, pilotEnd, subscriptions } = status;
  const t = copy[locale] || copy.fi;
  // The expiry timestamp is exclusive. A pilot ending at midnight covers the preceding day.
  const date = (time, withTime = false) => new Intl.DateTimeFormat(
    { fi: "fi-FI", sv: "sv-FI", en: "en-GB" }[locale] || "fi-FI",
    { timeZone: "Europe/Helsinki", day: "numeric", month: "numeric", year: "numeric", ...(withTime && { hour: "2-digit", minute: "2-digit", hour12: false }) }
  ).format(time);
  const action = { ...styles.button, whiteSpace: "normal", maxWidth: "100%", textAlign: "center", textDecoration: "none", boxSizing: "border-box" };
  return (
    <section aria-label={t.title} style={{ ...styles.noticeInfo, ...(active && styles.noticeSuccess), display: "grid", gap: 10, overflowWrap: "anywhere", lineHeight: 1.45 }}>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10 }}>
        <strong style={{ fontSize: 18 }}>{t.title}</strong>
        <span style={styles.badge}>{active ? t.active : t.free}</span>
      </div>
      {subscriptions.map(({ store, end, cancelled, grace }) => (
        <div key={store} style={{ display: "grid", gap: 8, justifyItems: "start" }}>
          <strong>{store} · {t.price}</strong>
          <div>{cancelled ? t.cancelled : grace ? t.grace : t.period} {date(end, true)}{grace && locale === "fi" ? " asti." : "."}</div>
          <a style={action} target="_blank" rel="noopener noreferrer"
            href={store === "Google Play" ? getFisherPremiumManagementUrl() : getAppleFisherPremiumManagementUrl()}>
            {cancelled ? t.view : t.manage} · {store}
          </a>
        </div>
      ))}
      {pilotEnd && <div>
        <strong>{t.pilot}{locale === "fi" ? " · " : " "}{date(pilotEnd - 1)}{locale === "fi" ? " asti" : ""}</strong>
        <div>{t.pilotInfo}</div>
      </div>}
      {admin && <strong>{t.admin}</strong>}
      {(pilotEnd || admin) && subscriptions.length === 0 && <div>{t.freeAccess}</div>}
      {!active && <><div>{t.basic}</div><strong>{t.title} · {t.price}</strong></>}
      <div>{t.benefits} {t.rates}</div>
      {(!active || subscriptions.some(s => !s.cancelled)) && <div>{t.terms}</div>}
      {subscriptions.length > 0 && <div>{t.after}</div>}
      {!active && (mobile ? (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
          <button type="button" disabled={busy} style={{ ...action, ...styles.primaryButton }} onClick={onBuy}>{busy ? t.busy : t.buy}</button>
          <button type="button" disabled={busy} style={action} onClick={onRestore}>{t.restore}</button>
        </div>
      ) : <div>{t.web}</div>)}
    </section>
  );
}
