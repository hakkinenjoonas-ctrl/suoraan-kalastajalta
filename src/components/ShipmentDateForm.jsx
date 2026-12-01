import React from "react";
import { displayCatchText, useI18n } from "../lib/i18n.jsx";

export default function ShipmentDateForm({ offer, onSave, styles }) {
  const { locale } = useI18n();
  const now = new Date();
  const localToday = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  return (
    <form key={`${offer.id}-${offer.shipment_date || ""}`} onSubmit={(event) => {
      event.preventDefault();
      onSave(offer, event.currentTarget.elements.shipmentDate.value);
    }} style={{ ...styles.stack, marginTop: 8 }}>
      <label>{displayCatchText("Erän lähetyspäivä", locale)}
        <input type="date" name="shipmentDate" required defaultValue={offer.shipment_date || localToday} style={styles.input} />
      </label>
      <button type="submit" style={styles.button}>{displayCatchText(offer.shipment_date ? "Tallenna muutettu lähetyspäivä" : "Merkitse lähetetyksi", locale)}</button>
      {!offer.shipment_date ? <span style={styles.small}>{displayCatchText("Tarkista päivä ennen tallennusta, erityisesti vanhoissa kaupoissa.", locale)}</span> : null}
    </form>
  );
}
