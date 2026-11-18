import React from "react";

export default function ShipmentDateForm({ offer, onSave, styles }) {
  const now = new Date();
  const localToday = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  return (
    <form key={`${offer.id}-${offer.shipment_date || ""}`} onSubmit={(event) => {
      event.preventDefault();
      onSave(offer, event.currentTarget.elements.shipmentDate.value);
    }} style={{ ...styles.stack, marginTop: 8 }}>
      <label>Erän lähetyspäivä
        <input type="date" name="shipmentDate" required defaultValue={offer.shipment_date || localToday} style={styles.input} />
      </label>
      <button type="submit" style={styles.button}>{offer.shipment_date ? "Tallenna muutettu lähetyspäivä" : "Merkitse lähetetyksi"}</button>
      {!offer.shipment_date ? <span style={styles.small}>Tarkista päivä ennen tallennusta, erityisesti vanhoissa kaupoissa.</span> : null}
    </form>
  );
}
