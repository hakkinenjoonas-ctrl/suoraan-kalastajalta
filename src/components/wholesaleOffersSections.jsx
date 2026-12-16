import {
  BUYER_OFFER_ACTION_REQUIRED_STATUSES,
  getBuyerOfferAcceptanceActionLabel,
  hasBuyerOfferStatus,
  isBuyerOfferAccepted,
  isBuyerOfferCountered,
  isBuyerOfferRejected,
  isBuyerOfferReserved,
} from "../lib/offerLogic.js";
import { FISH_VAT_RATE } from "../lib/pricing.js";
import { parseMixedCounterOfferMessage } from "../lib/mixedCounterOffer.js";
import ShipmentDateForm from "./ShipmentDateForm.jsx";
import { formatFinnishDate, formatFinnishDateList } from "../lib/dateFormat.js";
import { displayCatchText, displayOfferSpeciesText, displayOfferSummaryText, displaySpeciesName, useI18n } from "../lib/i18n.jsx";

function isCrayfishOfferSummary(summary) {
  const text = String(summary || "").toLowerCase();
  return text.includes("täplärapu") ||
    text.includes("jokirapu") ||
    text.includes("pacifastacus leniusculus") ||
    text.includes("astacus astacus");
}

function getCrayfishCountDisplay(summary, locale) {
  const countMatch = String(summary || "").match(/(\d+(?:[.,]\d+)?)\s*kpl/i);
  return countMatch ? `${String(countMatch[1]).replace(".", ",")} ${displayCatchText("kpl", locale)}` : null;
}

function getOfferAmountDisplay(offer, fallbackValue, locale) {
  if (isCrayfishOfferSummary(offer?.species_summary)) {
    return getCrayfishCountDisplay(offer?.species_summary, locale) || `${fallbackValue} kg`;
  }
  return `${fallbackValue} kg`;
}

function euro(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return "-";
  return `${number.toLocaleString("fi-FI")} €`;
}

function OfferHeadlineBlock({
  title,
  date,
  quantity,
  accent = "#0f172a",
  background = "#f8fafc",
}) {
  const { locale } = useI18n();
  return (
    <div
      style={{
        marginBottom: 10,
        padding: "14px 16px",
        borderRadius: 16,
        background,
        border: "1px solid #dbe4ee",
      }}
    >
      <div style={{ fontSize: 28, fontWeight: 900, lineHeight: 1.05, color: accent }}>
        {displayCatchText(displayOfferSummaryText(title, locale), locale) || displayCatchText("Kalaerä", locale)}
      </div>
      <div style={{ marginTop: 8, fontSize: 16, fontWeight: 700, color: "#334155" }}>
        {[date, quantity].filter(Boolean).join(" · ") || "-"}
      </div>
    </div>
  );
}

function WholesaleSectionHeading({ children }) {
  const { locale } = useI18n();
  return (
    <h2
      style={{
        margin: 0,
        color: "#0f172a",
        fontSize: "clamp(26px, 7vw, 32px)",
        lineHeight: 1.12,
        letterSpacing: "-0.025em",
      }}
    >
      {typeof children === "string" ? displayCatchText(children, locale) : children}
    </h2>
  );
}

function CounterOfferHighlight({ offer, netPriceLabel, grossPriceLabel }) {
  const { locale } = useI18n();
  if (offer?.counter_price_per_kg === "" || offer?.counter_price_per_kg == null) return null;

  const speciesCount = String(offer?.species_summary || "").split("\n").filter((line) => line.trim()).length;
  const mixed = speciesCount > 1;
  const { prices } = mixed ? parseMixedCounterOfferMessage(offer?.buyer_message) : { prices: [] };
  const vatLabel = (FISH_VAT_RATE * 100).toLocaleString("fi-FI", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  const isAccepted = isBuyerOfferAccepted(offer?.status);

  return (
    <div
      style={{
        marginTop: 10,
        marginBottom: 10,
        padding: "14px 16px",
        borderRadius: 14,
        background: isAccepted ? "#ecfdf5" : "#eff6ff",
        border: `2px solid ${isAccepted ? "#86efac" : "#93c5fd"}`,
      }}
    >
      <div
        style={{
          fontSize: 13,
          fontWeight: 800,
          letterSpacing: "0.03em",
          textTransform: "uppercase",
          color: isAccepted ? "#166534" : "#1d4ed8",
          marginBottom: 8,
        }}
      >
        {displayCatchText(isAccepted ? "Hyväksytty kauppahinta" : "Ostajan vastatarjous", locale)}
      </div>
      {mixed ? (
        <div style={{ display: "grid", gap: 10 }}>
          {prices.map((row, index) => (
            <div key={`${index}-${row.species}`} style={{ padding: "10px 12px", background: "#fff", borderRadius: 10 }}>
              <div style={{ fontSize: 19, fontWeight: 900, color: "#0f172a" }}>{displaySpeciesName(row.species, locale)}</div>
              <div style={{ fontSize: 19, fontWeight: 850, color: "#0f172a" }}>{locale === "sv" ? "Exkl. moms" : locale === "en" ? "Excl. VAT" : "ALV 0 %"}: {row.price.toLocaleString("fi-FI", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} € / {displayCatchText(row.unit, locale)}</div>
              <div style={{ fontSize: 15, fontWeight: 700, color: "#334155" }}>{locale === "sv" ? "Inkl. moms" : locale === "en" ? "Incl. VAT" : "Sis. ALV"} {vatLabel} %: {(row.price * (1 + FISH_VAT_RATE)).toLocaleString("fi-FI", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} € / {displayCatchText(row.unit, locale)}</div>
            </div>
          ))}
          {prices.length !== speciesCount ? <div style={{ color: "#92400e", fontWeight: 700 }}>{displayCatchText("Kaikkia lajikohtaisia vastatarjoushintoja ei voitu näyttää. Tarkista ostajan viesti ennen hyväksymistä.", locale)}</div> : null}
        </div>
      ) : <>
      <div style={{ fontSize: 24, fontWeight: 900, lineHeight: 1.15, color: "#0f172a", marginBottom: 6 }}>
        {displayCatchText("Vastatarjous ALV 0 %:", locale)} {netPriceLabel(offer.counter_price_per_kg)}
      </div>
      <div style={{ fontSize: 20, fontWeight: 800, lineHeight: 1.2, color: "#334155" }}>
        {locale === "sv" ? `Motbud inkl. moms ${vatLabel} %:` : locale === "en" ? `Counteroffer incl. ${vatLabel}% VAT:` : `Vastatarjous sis. ALV ${vatLabel} %:`} {grossPriceLabel(offer.counter_price_per_kg)}
      </div>
      </>}
    </div>
  );
}

export function WholesaleOffersOverviewSection({
  actionRequiredCount,
  openEntriesCount,
  acceptedCount,
  onOpenEntries,
  onOpenResponses,
  onOpenAccepted,
  styles,
}) {
  const { locale } = useI18n();
  const cards = [
    {
      title: "Myynnissä olevat erät",
      count: openEntriesCount,
      description: "Ostajille lähetetyt erät, joista ei ole vielä sovittua kauppaa.",
      color: "#1d4ed8",
      background: "#eff6ff",
      borderColor: "#93c5fd",
      onClick: onOpenEntries,
    },
    {
      title: "Saapuneet tarjoukset",
      count: actionRequiredCount,
      description: "Varaukset ja vastatarjoukset, joihin pitää reagoida.",
      color: "#c2410c",
      background: "#fff7ed",
      borderColor: "#fdba74",
      onClick: onOpenResponses,
    },
    {
      title: "Hyväksytyt kaupat",
      count: acceptedCount,
      description: "Sovitut kaupat, jotka etenevät toimitukseen ja laskutukseen.",
      color: "#166534",
      background: "#f0fdf4",
      borderColor: "#86efac",
      onClick: onOpenAccepted,
    },
  ];

  return (
    <div style={{ ...styles.card, ...styles.sectionCard, ...styles.stack }}>
      <WholesaleSectionHeading>{displayCatchText("Tukkumyynnin tilanne", locale)}</WholesaleSectionHeading>
      <div style={styles.muted}>{displayCatchText("Valitse kortti nähdäksesi erät ja kaupat tarkemmin.", locale)}</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 12 }}>
        {cards.map((card) => (
          <button
            key={card.title}
            type="button"
            onClick={card.onClick}
            style={{
              ...styles.button,
              minHeight: 128,
              padding: "16px",
              display: "flex",
              flexDirection: "column",
              alignItems: "flex-start",
              justifyContent: "space-between",
              textAlign: "left",
              background: card.background,
              borderColor: card.borderColor,
              color: card.color,
              boxShadow: "0 7px 18px rgba(15, 23, 42, 0.06)",
            }}
          >
            <span style={{ fontSize: 14, fontWeight: 850 }}>{displayCatchText(card.title, locale)}</span>
            <span style={{ fontSize: 34, fontWeight: 950, lineHeight: 1 }}>{card.count}</span>
            <span style={{ color: "#475569", fontSize: 12, fontWeight: 650, lineHeight: 1.3 }}>{displayCatchText(card.description, locale)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export function LinkedBuyerOfferCard({
  linkedBuyerOffer,
  buyerStatusLabel,
  shouldRevealBuyerIdentity,
  buyerTypeLabel,
  formatSpeciesSummaryText,
  getOfferSummaryCatchDates,
  isMixedOffer,
  getOfferSummaryBatchItems,
  getBatchQrImageUrl,
  styles,
}) {
  const { locale } = useI18n();
  if (!linkedBuyerOffer) return null;

  return (
    <div id={`linked-buyer-offer-${linkedBuyerOffer.id}`} style={{ ...styles.card, ...styles.sectionCard, ...styles.stack, background: "#eff6ff", border: "2px solid #2563eb", boxShadow: "0 0 0 4px rgba(37, 99, 235, 0.16), 0 10px 28px rgba(15,23,42,0.10)" }}>
      <div style={styles.rowBetween}>
        <strong>{displayCatchText("Avattu linkistä", locale)}</strong>
        <span style={{ ...styles.badge, background: "#dbeafe", borderColor: "#93c5fd", color: "#1d4ed8" }}>{displayCatchText(buyerStatusLabel(linkedBuyerOffer.status), locale)}</span>
      </div>
      <div style={styles.muted}><strong>{displayCatchText("Erä:", locale)}</strong> {displayOfferSummaryText(formatSpeciesSummaryText(linkedBuyerOffer.species_summary, { hideTraceability: true }) || "-", locale)}</div>
      {getOfferSummaryCatchDates(linkedBuyerOffer.species_summary).length > 0 ? <div style={styles.muted}><strong>{displayCatchText("Pyyntipäivämäärä:", locale)}</strong> {formatFinnishDateList(getOfferSummaryCatchDates(linkedBuyerOffer.species_summary))}</div> : null}
      {isMixedOffer(linkedBuyerOffer)
        ? getOfferSummaryBatchItems(linkedBuyerOffer.species_summary).map((item) => (
          <div key={`${linkedBuyerOffer.id}-${item.batchId || item.label}`} style={{ ...styles.entry, background: "#fff", padding: 12 }}>
            <div style={styles.muted}><strong>{displayCatchText(displayOfferSpeciesText(item.label || "Erä", locale), locale)}</strong></div>
            {item.catchDate ? <div style={styles.muted}><strong>{displayCatchText("Pyyntipäivämäärä:", locale)}</strong> {formatFinnishDate(item.catchDate)}</div> : null}
            {item.batchId ? <div style={{ ...styles.qrBlock, marginTop: 8 }}><img src={getBatchQrImageUrl(item.batchId)} alt={displayCatchText("QR-koodi erälle", locale)} style={styles.qrImage} /><div style={styles.small}>{displayCatchText("QR-koodi erälle", locale)}</div></div> : null}
          </div>
        ))
        : (
          <>
            {getOfferSummaryBatchItems(linkedBuyerOffer.species_summary)[0]?.catchDate ? <div style={styles.muted}><strong>{displayCatchText("Pyyntipäivämäärä:", locale)}</strong> {formatFinnishDate(getOfferSummaryBatchItems(linkedBuyerOffer.species_summary)[0].catchDate)}</div> : null}
          </>
        )}
      <div style={styles.muted}><strong>{displayCatchText("Ostaja:", locale)}</strong> {shouldRevealBuyerIdentity(linkedBuyerOffer.status) ? (linkedBuyerOffer.buyer_company_name || linkedBuyerOffer.buyer_email || displayCatchText("Ostaja", locale)) : buyerTypeLabel(linkedBuyerOffer.buyer_type)}</div>
      {linkedBuyerOffer.buyer_message ? <div style={styles.muted}><strong>{displayCatchText("Viesti:", locale)}</strong> {linkedBuyerOffer.buyer_message}</div> : null}
      <div style={styles.muted}>{displayCatchText("Tarjous näkyy myös alempana ostajien vastauksissa ja erän omassa tarjouslistassa.", locale)}</div>
    </div>
  );
}

export function OfferedEntriesSummarySection({
  offeredEntriesSummary,
  jumpToEntryOffer,
  onRemoveEntryFromSale,
  buyerStatusBadgeStyle,
  styles,
  title = "Myyntiin lähetetyt erät",
  infoText = "Tässä näkyvät kaikki myyntiin merkityt saaliit heti, vaikka yksikään ostaja ei olisi vielä vastannut tai tehnyt varausta.",
  emptyText = "Ei vielä myyntiin merkittyjä eriä.",
}) {
  const { locale } = useI18n();
  return (
    <div style={{ ...styles.card, ...styles.sectionCard, ...styles.stack }}>
      <WholesaleSectionHeading>{displayCatchText(title, locale)}</WholesaleSectionHeading>
      <div style={styles.noticeInfo}>{displayCatchText(infoText, locale)}</div>
      {offeredEntriesSummary.length === 0 ? (
        <div style={styles.muted}>{displayCatchText(emptyText, locale)}</div>
      ) : (
        offeredEntriesSummary.map((item) => (
          <div key={item.id} style={{ ...styles.entry, background: "#f8fafc" }}>
            <OfferHeadlineBlock
              title={item.species}
              date={item.date || "-"}
              quantity={item.kilos ? `${item.kilos} kg` : "-"}
            />
            <div style={styles.entryBadges}>
              {item.reservationStatus === "reserved" ? <span style={buyerStatusBadgeStyle("reserved", styles.badge)}>{displayCatchText("Varattu", locale)}</span> : null}
              {item.reservationStatus === "" ? <span style={styles.badge}>{displayCatchText("Odottaa ostajia", locale)}</span> : null}
              {item.reservationStatus === "reserved" ? (
                <button
                  type="button"
                  style={{ ...styles.button, padding: "8px 12px" }}
                  onClick={() => jumpToEntryOffer(item.id)}
                >
                  {displayCatchText("Siirry hyväksymään/hylkäämään varaus", locale)}
                </button>
              ) : null}
              {item.reservationStatus === "" ? (
                <button
                  type="button"
                  style={{ ...styles.button, padding: "8px 12px", background: "#fee2e2", borderColor: "#fca5a5", color: "#b91c1c" }}
                  onClick={() => onRemoveEntryFromSale(item.entryIds || [item.id])}
                >
                  {displayCatchText("Poista myynnistä", locale)}
                </button>
              ) : null}
            </div>
            <div style={styles.muted}>{item.date || "-"} · {item.area || "-"}</div>
            {item.mixedSummary ? <div style={styles.muted}>{locale === "sv" ? "Arter i samma parti" : locale === "en" ? "Species in this batch" : "Lajit samassa erässä"}: {displayOfferSummaryText(item.mixedSummary, locale)}</div> : null}
            <div style={styles.muted}>{locale === "sv" ? `Erbjudandet skickades till ${item.buyerCount} köpare` : locale === "en" ? `Offer sent to ${item.buyerCount} buyers` : `Tarjous lähetetty ${item.buyerCount} ostajalle`}</div>
          </div>
        ))
      )}
    </div>
  );
}

function grossPriceLabel(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return "-";
  return `${euro(number * (1 + FISH_VAT_RATE))} / kg`;
}

function netPriceLabel(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return "-";
  return `${euro(number)} / kg`;
}

function getEffectiveOfferPrice(offer) {
  if (offer?.counter_price_per_kg !== "" && offer?.counter_price_per_kg != null) {
    return offer.counter_price_per_kg;
  }
  if (offer?.price_per_kg !== "" && offer?.price_per_kg != null) {
    return offer.price_per_kg;
  }
  if (offer?.offer_price_per_kg !== "" && offer?.offer_price_per_kg != null) {
    return offer.offer_price_per_kg;
  }
  return null;
}

export function BuyerResponsesSection({
  prioritizedBuyerResponses,
  requestedOfferId,
  buyers,
  buyerStatusLabel,
  buyerStatusBadgeStyle,
  shouldRevealBuyerIdentity,
  buyerTypeLabel,
  formatSpeciesSummaryText,
  getOfferSummaryCatchDates,
  isMixedOffer,
  getOfferSummaryBatchItems,
  getBatchQrImageUrl,
  euro,
  canManageBuyerOffer,
  onUpdateBuyerOfferStatus,
  onCreateDeliveryNote,
  onSaveShipmentDate,
  styles,
  formatOfferDate,
  title = "Ostajien vastaukset ja varaukset",
  infoText = "Tässä näkyvät ensin ostajien varaukset ja vastatarjoukset. Näin näet heti, mihin eriin pitää reagoida. Hyväksytyt ja hylätyt näkyvät niiden jälkeen.",
  emptyText = "Ei vielä ostajien vastauksia.",
  maxItems = 20,
}) {
  const { locale } = useI18n();
  return (
    <div style={{ ...styles.card, ...styles.sectionCard, ...styles.stack }}>
      <WholesaleSectionHeading>{displayCatchText(title, locale)}</WholesaleSectionHeading>
      <div style={styles.noticeInfo}>{displayCatchText(infoText, locale)}</div>
      {prioritizedBuyerResponses.length === 0 ? (
        <div style={styles.muted}>{displayCatchText(emptyText, locale)}</div>
      ) : (
        prioritizedBuyerResponses.slice(0, maxItems).map((offer) => {
          const isAccepted = isBuyerOfferAccepted(offer.status);
          const isReserved = isBuyerOfferReserved(offer.status);
          const isCountered = isBuyerOfferCountered(offer.status);
          const revealIdentity = shouldRevealBuyerIdentity(offer.status);
          const isLinkedOffer = requestedOfferId && offer.id === requestedOfferId;
          const buyerProfile = buyers.find(
            (buyer) => buyer.id === offer.buyer_id || buyer.email === (offer.buyer_email || "").toLowerCase(),
          );
          const deliveryNoteOffer = {
            ...offer,
            buyer_delivery_address: offer.buyer_delivery_address || buyerProfile?.delivery_address || "",
            buyer_delivery_postcode: offer.buyer_delivery_postcode || buyerProfile?.delivery_postcode || "",
            buyer_delivery_city: offer.buyer_delivery_city || buyerProfile?.delivery_city || "",
            buyer_phone: offer.buyer_phone || buyerProfile?.phone || "",
            buyer_contact_name: offer.buyer_contact_name || buyerProfile?.contact_name || "",
            buyer_email: offer.buyer_email || buyerProfile?.email || "",
            buyer_business_id: offer.buyer_business_id || buyerProfile?.business_id || "",
          };
          const buyerDeliveryAddressText = [
            offer.buyer_delivery_address || buyerProfile?.delivery_address || "",
            offer.buyer_delivery_postcode || buyerProfile?.delivery_postcode || "",
            offer.buyer_delivery_city || buyerProfile?.delivery_city || "",
          ].filter(Boolean).join(", ");
          return (
            <div
              key={offer.id}
              style={{
                ...styles.entry,
                background: isLinkedOffer ? "#eff6ff" : isAccepted ? "#ecfeff" : isReserved ? "#eff6ff" : isCountered ? "#f8fbff" : "#fff",
                borderLeft: `4px solid ${isLinkedOffer ? "#1d4ed8" : isAccepted ? "#0891b2" : isReserved ? "#2563eb" : isCountered ? "#0ea5e9" : "#0f172a"}`,
              }}
            >
              <div style={{ ...styles.rowBetween, marginBottom: 8 }}>
                <strong>{formatOfferDate(offer.updated_at || offer.created_at)}</strong>
                <div style={styles.entryBadges}>
                  {isLinkedOffer ? <span style={{ ...styles.badge, background: "#dbeafe", borderColor: "#93c5fd", color: "#1d4ed8" }}>{displayCatchText("Avattu linkistä", locale)}</span> : null}
                  <span style={buyerStatusBadgeStyle(offer.status, styles.badge)}>{displayCatchText(buyerStatusLabel(offer.status), locale)}</span>
                  <span style={styles.badge}>{revealIdentity ? (offer.buyer_company_name || offer.buyer_email || displayCatchText("Ostaja", locale)) : buyerTypeLabel(offer.buyer_type)}</span>
                </div>
              </div>
              <div>
                <OfferHeadlineBlock
                  title={isMixedOffer(offer) ? "Monilajinen erä" : (formatSpeciesSummaryText(offer.species_summary, { hideCatchDate: true, hideTraceability: true }) || "Kalaerä")}
                  date={formatFinnishDateList(getOfferSummaryCatchDates(offer.species_summary)) || "-"}
                  quantity={getOfferAmountDisplay(offer, offer.total_kilos, locale)}
                  accent={isAccepted ? "#0f766e" : "#0f172a"}
                  background={isAccepted ? "#f0fdfa" : "#f8fafc"}
                />
                <div style={styles.muted}><strong>{displayCatchText("Erä:", locale)}</strong> {displayOfferSummaryText(formatSpeciesSummaryText(offer.species_summary, { hideTraceability: true }) || "-", locale)}</div>
                {getOfferSummaryCatchDates(offer.species_summary).length > 0 ? <div style={styles.muted}><strong>{displayCatchText("Pyyntipäivämäärä:", locale)}</strong> {formatFinnishDateList(getOfferSummaryCatchDates(offer.species_summary))}</div> : null}
                {isMixedOffer(offer)
                  ? getOfferSummaryBatchItems(offer.species_summary).map((item) => (
                    <div key={`${offer.id}-${item.batchId || item.label}`} style={{ ...styles.entry, background: "#fff", padding: 12, marginTop: 8, marginBottom: 8 }}>
                      <div style={styles.muted}><strong>{displayCatchText(displayOfferSpeciesText(item.label || "Erä", locale), locale)}</strong></div>
                      {item.catchDate ? <div style={styles.muted}><strong>{displayCatchText("Pyyntipäivämäärä:", locale)}</strong> {formatFinnishDate(item.catchDate)}</div> : null}
                      {item.batchId ? <div style={{ ...styles.qrBlock, marginTop: 8 }}><img src={getBatchQrImageUrl(item.batchId)} alt={displayCatchText("QR-koodi erälle", locale)} style={styles.qrImage} /><div style={styles.small}>{displayCatchText("QR-koodi erälle", locale)}</div></div> : null}
                    </div>
                  ))
                  : (
                    <>
                    </>
                  )}
                {!isMixedOffer(offer) && offer.batch_id ? <div style={{ ...styles.qrBlock, marginTop: 8, marginBottom: 8 }}><img src={getBatchQrImageUrl(offer.batch_id)} alt={displayCatchText("QR-koodi erälle", locale)} style={styles.qrImage} /><div style={styles.small}>{displayCatchText("QR-koodi erälle", locale)}</div></div> : null}
                <div style={styles.muted}><strong>{displayCatchText("Määrä:", locale)}</strong> {getOfferAmountDisplay(offer, offer.total_kilos, locale)}</div>
                <CounterOfferHighlight
                  offer={offer}
                  netPriceLabel={netPriceLabel}
                  grossPriceLabel={grossPriceLabel}
                />
                {offer.reserved_kilos !== "" && offer.reserved_kilos != null ? <div style={styles.muted}><strong>{displayCatchText("Varattu:", locale)}</strong> {getOfferAmountDisplay(offer, offer.reserved_kilos, locale)}</div> : null}
                {(isMixedOffer(offer) ? parseMixedCounterOfferMessage(offer.buyer_message).message : offer.buyer_message) ? <div style={{ ...styles.muted, whiteSpace: "pre-wrap" }}><strong>{displayCatchText("Viesti:", locale)}</strong> {isMixedOffer(offer) ? parseMixedCounterOfferMessage(offer.buyer_message).message : offer.buyer_message}</div> : null}
                {revealIdentity ? <div style={styles.muted}><strong>{displayCatchText("Ostaja:", locale)}</strong> {offer.buyer_company_name || offer.buyer_contact_name || offer.buyer_email || "-"}</div> : null}
                {revealIdentity && offer.buyer_business_id ? <div style={styles.muted}><strong>{displayCatchText("Y-tunnus:", locale)}</strong> {offer.buyer_business_id}</div> : null}
                {revealIdentity ? <div style={styles.muted}><strong>{displayCatchText("Yhteystiedot:", locale)}</strong> {offer.buyer_contact_name || "-"} · {offer.buyer_email || "-"}{offer.buyer_phone ? ` · ${offer.buyer_phone}` : ""}</div> : null}
                {revealIdentity && buyerDeliveryAddressText ? (
                  <div style={{ marginTop: 10, fontSize: 18, fontWeight: 800, lineHeight: 1.25, color: "#0f172a" }}>
                    {displayCatchText("Voit nyt toimittaa kalaerän osoitteeseen:", locale)} {buyerDeliveryAddressText}
                  </div>
                ) : null}
                {revealIdentity && buyerDeliveryAddressText ? (
                  <div style={styles.muted}><strong>{displayCatchText("Toimitusosoite:", locale)}</strong> {buyerDeliveryAddressText}</div>
                ) : null}
                {isBuyerOfferAccepted(offer.status) ? (
                  <div style={styles.muted}>
                    <strong>{displayCatchText("Laskutus:", locale)}</strong> {displayCatchText("Tiedot tästä kaupasta siirtyvät Laskutus-välilehdelle heti kun ostaja on vahvistanut erän vastaanotetuksi. Siellä voit muodostaa laskun ostajalle. Suoraan Kalastajalta perii hyväksytyistä yrityskaupoista 3 % komission + ALV. Komissiot laskutetaan käyttöehtojen mukaisesti.", locale)}
                  </div>
                ) : null}
                {isAccepted && canManageBuyerOffer(offer) && onCreateDeliveryNote ? (
                  <div style={{ ...styles.entry, background: "#eff6ff", padding: 12, marginTop: 12 }}>
                    <ShipmentDateForm offer={offer} onSave={onSaveShipmentDate} styles={styles} />
                    <strong>{displayCatchText("Luo lähetyslista", locale)}</strong>
                    <div style={styles.small}>{displayCatchText("A4 sisältää täydet jäljitettävyystiedot. Lämpötarrakoot sopivat lämpötulostimelle.", locale)}</div>
                    <div style={{ ...styles.row, marginTop: 8 }}>
                      <button
                        type="button"
                        style={{ ...styles.button, ...styles.primaryButton }}
                        onClick={() => onCreateDeliveryNote(deliveryNoteOffer, null, "a4")}
                      >
                        A4
                      </button>
                      <button type="button" style={styles.button} onClick={() => onCreateDeliveryNote(deliveryNoteOffer, null, "munbyn_4x3")}>{displayCatchText("Lämpötarra 4×3", locale)}</button>
                      <button type="button" style={styles.button} onClick={() => onCreateDeliveryNote(deliveryNoteOffer, null, "munbyn_4x6")}>{displayCatchText("Lämpötarra 4×6", locale)}</button>
                    </div>
                  </div>
                ) : null}
                {canManageBuyerOffer(offer) && !isBuyerOfferAccepted(offer.status) && !isBuyerOfferRejected(offer.status) ? (
                  <div style={{ ...styles.row, marginTop: 12 }}>
                    <button style={{ ...styles.button, ...styles.primaryButton }} onClick={() => onUpdateBuyerOfferStatus(offer, "accepted")}>
                      {displayCatchText(getBuyerOfferAcceptanceActionLabel(offer.status), locale)}
                    </button>
                    <button style={styles.button} onClick={() => onUpdateBuyerOfferStatus(offer, "rejected")}>{displayCatchText("Hylkää", locale)}</button>
                  </div>
                ) : null}
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}

export function OfferedEntriesDetailsSection({
  groupedBuyerOffers,
  openBuyerOfferStatuses,
  requestedOfferId,
  buyers,
  profile,
  buyerStatusLabel,
  buyerStatusBadgeStyle,
  shouldRevealBuyerIdentity,
  buyerTypeLabel,
  formatSpeciesSummaryText,
  getOfferSummaryCatchDates,
  isMixedOffer,
  getOfferSummaryBatchItems,
  getBatchQrImageUrl,
  formatCatchGearDisplay,
  formatDeliveryPrice,
  euro,
  calculateCommissionDetails,
  fulfillmentStatusLabel,
  onUpdateBuyerOfferStatus,
  onUpdateOfferStatus,
  updateFulfillmentStatus,
  onSaveShipmentDate,
  onCreateDeliveryNote,
  canManageBuyerOffer,
  styles,
  formatOfferDate,
  COMMISSION_RATE,
  formatSpeciesForSale,
  title = "Myyntiin merkityt erät",
}) {
  const { locale } = useI18n();
  return (
    <div style={{ ...styles.card, ...styles.sectionCard, ...styles.stack }}>
      <WholesaleSectionHeading>{displayCatchText(title, locale)}</WholesaleSectionHeading>

      {groupedBuyerOffers.length === 0 ? (
        <div style={styles.muted}>{displayCatchText("Ei vielä myyntiin merkittyjä eriä.", locale)}</div>
      ) : (
        groupedBuyerOffers.map(({ entry, reservation, entryOffers, buyerMatches }) => {
          const openBuyerOffers = buyerMatches.filter((offer) => openBuyerOfferStatuses.includes(offer.status));
          const answeredBuyerOffers = buyerMatches.filter((offer) => hasBuyerOfferStatus(offer.status, [...BUYER_OFFER_ACTION_REQUIRED_STATUSES, "accepted", "rejected"]));
          return (
            <div key={entry.id} id={`offer-entry-${entry.id}`} style={styles.entry}>
              <div style={styles.entryHeader}>
                <div>
                  <OfferHeadlineBlock
                    title={formatSpeciesForSale(entry.species)}
                    date={formatFinnishDate(entry.date, "-")}
                    quantity={entry.kilos !== "" && entry.kilos != null ? `${entry.kilos} kg` : "-"}
                  />
                  <div style={styles.entryBadges}>
                    <span style={styles.badge}>{entry.ownerName}</span>
                    {reservation?.status === "reserved" ? <span style={buyerStatusBadgeStyle("reserved", styles.badge)}>{displayCatchText("Varattu", locale)}</span> : null}
                    {reservation?.status === "accepted" ? <span style={buyerStatusBadgeStyle("accepted", styles.badge)}>{displayCatchText("Myyty", locale)}</span> : null}
                    {entry.offerToShops ? <span style={styles.badge}>{displayCatchText("Kauppoihin", locale)}</span> : null}
                    {entry.offerToRestaurants ? <span style={styles.badge}>{displayCatchText("Ravintoloihin", locale)}</span> : null}
                    {entry.offerToWholesalers ? <span style={styles.badge}>{displayCatchText("Tukkuihin", locale)}</span> : null}
                    {entry.offerRestricted ? <span style={{ ...styles.badge, background: "#fef3c7", borderColor: "#f59e0b", color: "#92400e" }}>{displayCatchText("Vain valituille ostajille", locale)}</span> : null}
                  </div>
                  <div style={styles.muted}>{formatFinnishDate(entry.date)} · {entry.area}{entry.municipality ? ` · ${entry.municipality}` : ""}{entry.spot ? ` / ${entry.spot}` : ""}</div>
                  {entry.landingPlace ? <div style={styles.muted}>{displayCatchText("Purkamispaikka:", locale)} {entry.landingPlace}</div> : null}
                  {entry.batchId ? <div style={styles.qrBlock}><img src={getBatchQrImageUrl(entry.batchId)} alt={displayCatchText("QR-koodi erälle", locale)} style={styles.qrImage} /><div style={styles.small}>{displayCatchText("QR-koodi erälle", locale)}</div></div> : null}
                  <div style={styles.muted}>{displayCatchText("Pyydys", locale)}: {formatCatchGearDisplay(entry, locale)}</div>
                  {entry.gearCount ? <div style={styles.muted}>{displayCatchText("Pyydysten määrä", locale)}: {entry.gearCount}</div> : null}
                  {entry.fishingDurationDays ? <div style={styles.muted}>{displayCatchText("Pyyntiaika", locale)}: {entry.fishingDurationDays}</div> : null}
                  {reservation ? (
                    <div style={styles.muted}>
                      {reservation.status === "reserved"
                        ? `${locale === "sv" ? "Partiet är reserverat. Reserverat av" : locale === "en" ? "Batch reserved. Reserved by" : "Erä on varattu. Varannut"}: ${shouldRevealBuyerIdentity(reservation.status) ? (reservation.buyer_company_name || reservation.buyer_email || (locale === "sv" ? "köpare" : locale === "en" ? "buyer" : "ostaja")) : displayCatchText(buyerTypeLabel(reservation.buyer_type), locale)}`
                        : `${locale === "sv" ? "Partiet är sålt. Köpare" : locale === "en" ? "Batch sold. Buyer" : "Erä on myyty. Ostaja"}: ${shouldRevealBuyerIdentity(reservation.status) ? (reservation.buyer_company_name || reservation.buyer_email || (locale === "sv" ? "köpare" : locale === "en" ? "buyer" : "ostaja")) : displayCatchText(buyerTypeLabel(reservation.buyer_type), locale)}`}
                    </div>
                  ) : null}
                  <div style={styles.muted}>{displayCatchText("Toimitus", locale)}: {displayCatchText(entry.deliveryMethod || "-", locale)} · {entry.deliveryArea || "-"} · {displayCatchText("Kulu", locale)} {entry.deliveryCost !== "" && entry.deliveryCost != null ? `${entry.deliveryCost} €` : "-"} · {displayCatchText("Aikaisin", locale)} {entry.earliestDeliveryDate || "-"}</div>
                  {entry.commercialFishingId ? <div style={styles.muted}>{displayCatchText("Kaupallisen kalastajan tunnus", locale)}: {entry.commercialFishingId}</div> : null}
                </div>
              </div>

              <div style={{ ...styles.stack, marginTop: 12 }}>
                <div style={styles.small}>{displayCatchText("Suorat tarjoukset tälle erälle:", locale)} {entryOffers.length}</div>
                <div style={styles.small}>{locale === "sv" ? `Erbjudandet skickades till ${buyerMatches.length} köpare` : locale === "en" ? `Offer sent to ${buyerMatches.length} buyers` : `Tarjous lähetetty ${buyerMatches.length} ostajalle`}</div>
                {reservation?.status === "reserved" ? <div style={styles.noticeInfo}>{displayCatchText("Erä on tällä hetkellä varattu. Voit hyväksyä varauksen tai hylätä sen ostajien vastauksista.", locale)}</div> : null}
                {reservation?.status === "reserved" ? <div style={styles.noticeInfo}>{displayCatchText("Ostajan nimi ja yhteystiedot näkyvät vasta, kun hyväksyt varauksen.", locale)}</div> : null}
                {reservation?.status === "accepted" ? <div style={styles.noticeSuccess}>{displayCatchText("Erä on merkitty myydyksi hyväksytyn varauksen perusteella.", locale)}</div> : null}
                <div style={styles.small}>{displayCatchText("Avoimia tarjouksia:", locale)} {openBuyerOffers.length}</div>
                {openBuyerOffers.length === 0 ? (
                  <div style={styles.muted}>{displayCatchText("Ei tällä hetkellä avoimia tarjouksia.", locale)}</div>
                ) : (
                  openBuyerOffers.map((offer) => (
                    <div key={offer.id} style={{ ...styles.entry, background: "#f8fafc" }}>
                      <div style={styles.entryHeader}>
                        <div>
                          <div style={styles.entryBadges}>
                            <span style={buyerStatusBadgeStyle(offer.status, styles.badge)}>{displayCatchText(buyerStatusLabel(offer.status), locale)}</span>
                            <span style={styles.badge}>{displayCatchText(buyerTypeLabel(offer.buyer_type), locale)}</span>
                            {offer.delivery_destination_city ? <span style={styles.badge}>{offer.delivery_destination_city}</span> : null}
                          </div>
                          <div style={styles.muted}>{formatOfferDate(offer.updated_at || offer.created_at)}</div>
                          <div style={styles.muted}>{displayCatchText("Tarjous on lähetetty ostajalle ja odottaa vastausta.", locale)}</div>
                          {offer.route_price_eur !== "" && offer.route_price_eur != null ? <div style={styles.muted}>{displayCatchText("Toimitushinta:", locale)} {formatDeliveryPrice(offer.route_price_eur)}</div> : null}
                        </div>
                      </div>
                    </div>
                  ))
                )}
                {entryOffers.map((offer) => (
                  <div key={offer.id} style={{ ...styles.entry, background: "#f8fafc" }}>
                    <div style={styles.entryHeader}>
                      <div>
                        <div style={styles.entryBadges}>
                          <span style={styles.badge}>{displayCatchText("Anonyymi ostajaehdokas", locale)}</span>
                          <span style={styles.badge}>{euro(getEffectiveOfferPrice(offer) || 0)} / kg {displayCatchText("ALV", locale)} 0 %</span>
                          <span style={styles.badge}>{grossPriceLabel(getEffectiveOfferPrice(offer) || 0)} {displayCatchText("sis. ALV", locale)} {(FISH_VAT_RATE * 100).toLocaleString("fi-FI", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %</span>
                          <span style={styles.badge}>{displayCatchText(buyerStatusLabel(offer.status), locale)}</span>
                        </div>
                        <div style={styles.muted}>{displayCatchText("Tarjous on tallennettu anonyymisti ilman vastaanottajan tunnistetietoja tähän näkymään.", locale)}</div>
                        {offer.message ? <div style={styles.muted}>{offer.message}</div> : null}
                      </div>
                      {profile?.role === "owner" || profile?.id === entry.ownerUserId ? (
                        <div style={styles.row}>
                          <button style={styles.button} onClick={() => onUpdateOfferStatus(offer, "accepted")}>{displayCatchText("Hyväksy", locale)}</button>
                          <button style={styles.button} onClick={() => onUpdateBuyerOfferStatus(offer, "rejected")}>{displayCatchText("Hylkää", locale)}</button>
                        </div>
                      ) : null}
                    </div>
                  </div>
                ))}

                <div style={styles.small}>{displayCatchText("Vastauksia:", locale)} {answeredBuyerOffers.length}</div>
                {answeredBuyerOffers.length === 0 ? (
                  <div style={styles.muted}>{displayCatchText("Ei vielä ostajien vastauksia.", locale)}</div>
                ) : (
                  answeredBuyerOffers
                    .sort((a, b) => {
                      if (requestedOfferId) {
                        if (a.id === requestedOfferId && b.id !== requestedOfferId) return -1;
                        if (b.id === requestedOfferId && a.id !== requestedOfferId) return 1;
                      }
                      return new Date(b.updated_at || b.created_at || 0).getTime() - new Date(a.updated_at || a.created_at || 0).getTime();
                    })
                    .map((offer) => {
                      const isAccepted = isBuyerOfferAccepted(offer.status);
                      const showTraceability = isAccepted;
                      const revealIdentity = shouldRevealBuyerIdentity(offer.status);
                      const buyerIdentity = revealIdentity ? (offer.buyer_company_name || offer.buyer_email || displayCatchText("Ostaja", locale)) : buyerTypeLabel(offer.buyer_type);
                      const isLinkedOffer = requestedOfferId && offer.id === requestedOfferId;
                      const buyerProfile = buyers.find(
                        (buyer) => buyer.id === offer.buyer_id || buyer.email === (offer.buyer_email || "").toLowerCase(),
                      );
                      const buyerDeliveryAddressText = [
                        offer.buyer_delivery_address || buyerProfile?.delivery_address || "",
                        offer.buyer_delivery_postcode || buyerProfile?.delivery_postcode || "",
                        offer.buyer_delivery_city || buyerProfile?.delivery_city || "",
                      ].filter(Boolean).join(", ");
                      const buyerBillingAddressText = [
                        offer.buyer_billing_address || buyerProfile?.billing_address || "",
                        offer.buyer_billing_postcode || buyerProfile?.billing_postcode || "",
                        offer.buyer_billing_city || buyerProfile?.billing_city || "",
                      ].filter(Boolean).join(", ");
                      const buyerBillingEmail = offer.buyer_billing_email || buyerProfile?.billing_email || "";
                      const buyerBusinessId = offer.buyer_business_id || buyerProfile?.business_id || "";

                      return (
                        <div
                          key={offer.id}
                          style={{
                            ...styles.entry,
                            background: isLinkedOffer ? "#eff6ff" : isAccepted ? "#ecfdf5" : "#f8fafc",
                            borderLeft: `4px solid ${isLinkedOffer ? "#1d4ed8" : isAccepted ? "#16a34a" : "#0f172a"}`,
                          }}
                        >
                          <div style={{ ...styles.rowBetween, marginBottom: 10 }}>
                            <strong>{formatOfferDate(offer.updated_at || offer.created_at)}</strong>
                            <div style={styles.entryBadges}>
                              {isLinkedOffer ? <span style={{ ...styles.badge, background: "#dbeafe", borderColor: "#93c5fd", color: "#1d4ed8" }}>{displayCatchText("Avattu linkistä", locale)}</span> : null}
                              <span style={buyerStatusBadgeStyle(offer.status, styles.badge)}>
                                {displayCatchText(buyerStatusLabel(offer.status), locale)}
                              </span>
                              <span style={styles.badge}>{buyerIdentity}</span>
                            </div>
                          </div>

                          <div style={{ ...styles.grid2, marginBottom: 10 }}>
                            <div>
                              <OfferHeadlineBlock
                                title={isMixedOffer(offer) ? "Monilajinen erä" : (formatSpeciesSummaryText(offer.species_summary, { hideCatchDate: true, hideTraceability: true }) || "Kalaerä")}
                                date={formatFinnishDateList(getOfferSummaryCatchDates(offer.species_summary)) || "-"}
                                quantity={getOfferAmountDisplay(offer, offer.total_kilos, locale)}
                                accent={isAccepted ? "#166534" : "#0f172a"}
                                background={isAccepted ? "#f0fdf4" : "#f8fafc"}
                              />
                              <div style={styles.muted}>
                                <strong>{displayCatchText("Erä:", locale)}</strong> {displayOfferSummaryText(formatSpeciesSummaryText(offer.species_summary, { hideCatchDate: !isMixedOffer(offer), hideTraceability: true }) || "-", locale)}
                              </div>
                              {getOfferSummaryCatchDates(offer.species_summary).length > 0 ? <div style={styles.muted}><strong>{displayCatchText("Pyyntipäivämäärä:", locale)}</strong> {formatFinnishDateList(getOfferSummaryCatchDates(offer.species_summary))}</div> : null}
                              {isMixedOffer(offer)
                                ? getOfferSummaryBatchItems(offer.species_summary).map((item) => (
                                  <div key={`${offer.id}-${item.batchId || item.label}`} style={{ ...styles.entry, background: "#fff", padding: 12, marginTop: 8, marginBottom: 8 }}>
                                    <div style={styles.muted}><strong>{displayCatchText(displayOfferSpeciesText(item.label || "Erä", locale), locale)}</strong></div>
                                    {item.catchDate ? <div style={styles.muted}><strong>{displayCatchText("Pyyntipäivämäärä:", locale)}</strong> {formatFinnishDate(item.catchDate)}</div> : null}
                                    {showTraceability && item.batchId ? <div style={{ ...styles.qrBlock, marginTop: 8 }}><img src={getBatchQrImageUrl(item.batchId)} alt={displayCatchText("QR-koodi erälle", locale)} style={styles.qrImage} /><div style={styles.small}>{displayCatchText("QR-koodi erälle", locale)}</div></div> : null}
                                  </div>
                                ))
                                : (
                                  <>
                                  </>
                                )}
                              {!isMixedOffer(offer) && showTraceability && offer.batch_id ? <div style={{ ...styles.qrBlock, marginTop: 8, marginBottom: 8 }}><img src={getBatchQrImageUrl(offer.batch_id)} alt={displayCatchText("QR-koodi erälle", locale)} style={styles.qrImage} /><div style={styles.small}>{displayCatchText("QR-koodi erälle", locale)}</div></div> : null}
                              <div style={styles.muted}><strong>{displayCatchText("Määrä:", locale)}</strong> {getOfferAmountDisplay(offer, offer.total_kilos, locale)}</div>
                              <div style={styles.muted}><strong>{displayCatchText("Alue:", locale)}</strong> {offer.area || "-"}{entry.municipality ? ` · ${entry.municipality}` : ""}{offer.spot ? ` / ${offer.spot}` : ""}</div>
                            </div>
                            <div>
                              <CounterOfferHighlight
                                offer={offer}
                                netPriceLabel={netPriceLabel}
                                grossPriceLabel={grossPriceLabel}
                              />
                              {isBuyerOfferAccepted(offer.status) ? <div style={styles.muted}><strong>{displayCatchText("Kaupan arvo:", locale)}</strong> {euro(calculateCommissionDetails(offer).tradeValue)}</div> : null}
                              {isBuyerOfferAccepted(offer.status) ? <div style={styles.muted}><strong>{displayCatchText("Komissio", locale)} ({(COMMISSION_RATE * 100).toFixed(1)} %):</strong> {euro(calculateCommissionDetails(offer).commissionValue)}</div> : null}
                              <div style={styles.muted}><strong>{displayCatchText("Varattu:", locale)}</strong> {offer.reserved_kilos !== "" && offer.reserved_kilos != null ? getOfferAmountDisplay(offer, offer.reserved_kilos, locale) : "-"}</div>
                              <div style={styles.muted}><strong>{displayCatchText("Pyydys:", locale)}</strong> {formatCatchGearDisplay(entry)}</div>
                            </div>
                          </div>

                          <div style={{ ...styles.entry, background: "#fff", padding: 12, marginBottom: 10 }}>
                            <div style={styles.muted}><strong>{displayCatchText("Toimitus", locale)}</strong></div>
                            <div style={styles.muted}>{displayCatchText("Tapa:", locale)} {entry.deliveryMethod || "-"}</div>
                            <div style={styles.muted}>{displayCatchText("Alue:", locale)} {entry.deliveryArea || "-"}</div>
                            <div style={styles.muted}>{displayCatchText("Kulu:", locale)} {entry.deliveryCost !== "" && entry.deliveryCost != null ? `${entry.deliveryCost} €` : "-"}</div>
                            <div style={styles.muted}>{displayCatchText("Aikaisin toimitus:", locale)} {entry.earliestDeliveryDate || "-"}</div>
                          </div>

                          {(isMixedOffer(offer) ? parseMixedCounterOfferMessage(offer.buyer_message).message : offer.buyer_message) ? (
                            <div style={{ ...styles.entry, background: "#fff", padding: 12, marginBottom: 10 }}>
                              <div style={styles.muted}><strong>{displayCatchText("Ostajan viesti", locale)}</strong></div>
                              <div style={{ whiteSpace: "pre-wrap" }}>{isMixedOffer(offer) ? parseMixedCounterOfferMessage(offer.buyer_message).message : offer.buyer_message}</div>
                            </div>
                          ) : null}

                          {!revealIdentity ? (
                            <div style={{ ...styles.noticeInfo, marginBottom: 10 }}>
                              {displayCatchText("Ostajan tiedot avautuvat vasta, kun hyväksyt varauksen tai vastatarjouksen.", locale)}
                            </div>
                          ) : null}

                          {revealIdentity ? (
                            <div style={{ ...styles.entry, background: "#fff", padding: 12, marginBottom: 10 }}>
                              <div>{offer.buyer_company_name || "-"}</div>
                              {buyerBusinessId ? <div style={styles.muted}>{displayCatchText("Y-tunnus:", locale)} {buyerBusinessId}</div> : null}
                              <div style={styles.muted}><strong>{displayCatchText("Yhteystiedot", locale)}</strong></div>
                              <div>{offer.buyer_contact_name || "-"}</div>
                              <div>{offer.buyer_email || "-"}{offer.buyer_phone ? ` · ${offer.buyer_phone}` : ""}</div>
                              {buyerDeliveryAddressText ? (
                                <div style={{ marginTop: 10, fontSize: 18, fontWeight: 800, lineHeight: 1.25, color: "#0f172a" }}>
                                  {displayCatchText("Voit nyt toimittaa kalaerän osoitteeseen:", locale)} {buyerDeliveryAddressText}
                                </div>
                              ) : null}
                              {buyerDeliveryAddressText ? (
                                <div style={styles.muted}>
                                  {displayCatchText("Toimitusosoite:", locale)} {buyerDeliveryAddressText}
                                </div>
                              ) : null}
                              {buyerBillingAddressText ? (
                                <div style={styles.muted}>
                                  {displayCatchText("Laskutusosoite:", locale)} {buyerBillingAddressText}
                                </div>
                              ) : null}
                              {buyerBillingEmail ? <div style={styles.muted}>{displayCatchText("Laskutussähköposti:", locale)} {buyerBillingEmail}</div> : null}
                              {buyerBusinessId ? <div style={styles.muted}>{displayCatchText("Y-tunnus:", locale)} {buyerBusinessId}</div> : null}
                              <div style={styles.muted}>{displayCatchText("Toimituksen tila:", locale)} {displayCatchText(fulfillmentStatusLabel(offer.fulfillment_status), locale)}</div>
                            </div>
                          ) : null}

                          {!revealIdentity && canManageBuyerOffer(offer) ? (
                            <div style={styles.row}>
                              {!isBuyerOfferAccepted(offer.status) ? <button style={{ ...styles.button, ...styles.primaryButton }} onClick={() => onUpdateBuyerOfferStatus(offer, "accepted")}>{displayCatchText(getBuyerOfferAcceptanceActionLabel(offer.status), locale)}</button> : null}
                              {!isBuyerOfferRejected(offer.status) ? <button style={styles.button} onClick={() => onUpdateBuyerOfferStatus(offer, "rejected")}>{displayCatchText("Hylkää", locale)}</button> : null}
                            </div>
                          ) : null}
                          {revealIdentity && canManageBuyerOffer(offer) ? (
                            <div style={{ ...styles.stack, marginTop: 10 }}>
                              {isAccepted ? (
                                <div style={{ ...styles.entry, background: "#eff6ff", padding: 12 }}>
                                  <ShipmentDateForm offer={offer} onSave={onSaveShipmentDate} styles={styles} />
                                  <strong>{displayCatchText("Luo lähetyslista", locale)}</strong>
                                  <div style={styles.small}>{displayCatchText("Valitse tulostuskoko. A4 sisältää täydet jäljitettävyystiedot, lämpötarrakoot sopivat lämpötulostimelle.", locale)}</div>
                                  <div style={styles.row}>
                                    <button type="button" style={{ ...styles.button, ...styles.primaryButton }} onClick={() => onCreateDeliveryNote(offer, entry, "a4")}>A4</button>
                                    <button type="button" style={styles.button} onClick={() => onCreateDeliveryNote(offer, entry, "munbyn_4x3")}>{displayCatchText("Lämpötarra 4×3", locale)}</button>
                                    <button type="button" style={styles.button} onClick={() => onCreateDeliveryNote(offer, entry, "munbyn_4x6")}>{displayCatchText("Lämpötarra 4×6", locale)}</button>
                                  </div>
                                </div>
                              ) : null}
                              <div style={styles.row}>
                                {offer.fulfillment_status !== "delivery_agreed" ? <button style={styles.button} onClick={() => updateFulfillmentStatus(offer, "delivery_agreed")}>{displayCatchText("Merkitse toimitus sovituksi", locale)}</button> : null}
                                {offer.fulfillment_status !== "delivered" ? <button style={{ ...styles.button, ...styles.primaryButton }} onClick={() => updateFulfillmentStatus(offer, "delivered")}>{displayCatchText("Merkitse toimitetuksi", locale)}</button> : null}
                              </div>
                            </div>
                          ) : null}
                        </div>
                      );
                    })
                )}

                {reservation?.status === "accepted" ? null : (
                  <div style={{ ...styles.card, ...styles.sectionCard, ...styles.stack, marginTop: 8 }}>
                    <strong></strong>
                  </div>
                )}
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}
