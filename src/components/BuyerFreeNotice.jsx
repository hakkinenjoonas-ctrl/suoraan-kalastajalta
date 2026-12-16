import React from "react";
import { useI18n } from "../lib/i18n.jsx";

export default function BuyerFreeNotice({ inverse = false }) {
  const { t } = useI18n();
  return (
    <div style={{
      marginTop: 16,
      padding: "13px 15px",
      borderRadius: 14,
      border: `1px solid ${inverse ? "rgba(255,255,255,.35)" : "#a7d9c6"}`,
      background: inverse ? "rgba(255,255,255,.12)" : "#effbf5",
      color: inverse ? "#fff" : "#075b47",
      maxWidth: 580,
    }}>
      <strong style={{ display: "block", fontSize: 16, lineHeight: 1.35 }}>
        {t("buyerHome.freeTitle")}
      </strong>
      <div style={{ marginTop: 5, fontSize: 14, lineHeight: 1.5, opacity: inverse ? 0.9 : 1 }}>
        {t("buyerHome.freeHelp")}
      </div>
    </div>
  );
}
