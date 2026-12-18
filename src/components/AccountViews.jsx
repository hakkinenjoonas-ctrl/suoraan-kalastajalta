import { AccountMarketing } from "./EmailMarketing.jsx";
import React from "react";
import { displayCatchText, useI18n } from "../lib/i18n.jsx";
import {
  buildRoleOptionLabel,
  roleLabel,
  styles,
} from "../lib/ui.js";

export function RoleSelectionView({ roleOptions, buyers, onSelectRole }) {
  const { locale, t } = useI18n();
  return (
    <div style={styles.app}>
      <div style={{ ...styles.container, maxWidth: 560 }}>
        <div style={{ ...styles.card, ...styles.sectionCard, ...styles.stack }}>
          <h1 style={styles.title}>{displayCatchText("Valitse rooli", locale)}</h1>
          <div style={styles.muted}>{displayCatchText("Tällä sähköpostilla on useita rooleja. Valitse millä roolilla haluat jatkaa.", locale)}</div>
          <div style={{ ...styles.stack, marginTop: 8 }}>
            {roleOptions.map((option) => (
              <button
                key={option.id}
                style={{ ...styles.button, ...styles.primaryButton, justifyContent: "space-between", width: "100%" }}
                onClick={() => onSelectRole(option)}
              >
                <span>{(() => {
                  const label = buildRoleOptionLabel(option, buyers);
                  const originalRole = roleLabel(option.role);
                  return ["sv", "en"].includes(locale) && ["member", "owner", "buyer", "processor"].includes(option.role) && label.startsWith(originalRole)
                    ? `${t(`roles.${option.role}`)}${label.slice(originalRole.length)}`
                    : label;
                })()}</span>
                <span>{option.display_name || option.email}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function PendingApprovalView({ user, profile, onLogout, onDeleteAccount, accountDeletionBusy, showDeleteAccount }) {
  const { locale, t } = useI18n();
  return (
    <div style={styles.app}>
      <div style={{ ...styles.container, maxWidth: 560 }}>
        <div style={{ ...styles.card, ...styles.sectionCard, ...styles.stack }}>
          <h1 style={styles.title}>{displayCatchText("Odottaa hyväksyntää", locale)}</h1>
          <div style={styles.muted}>
            {displayCatchText("Tunnus on luotu sähköpostille", locale)} <strong>{profile?.email || "-"}</strong>, {displayCatchText("mutta valittu rooli tarvitsee vielä ylläpitäjän hyväksynnän ennen kuin tämä näkymä aukeaa kokonaan.", locale)}
          </div>
          <div style={styles.noticeInfo}>
            {displayCatchText("Valittu rooli", locale)}: <strong>{["member", "owner", "buyer", "processor"].includes(profile?.role || "member") ? t(`roles.${profile?.role || "member"}`) : roleLabel(profile.role)}</strong>
          </div>
          <AccountMarketing user={user} />
          <div style={{ ...styles.row, justifyContent: "flex-end" }}>
            <button style={styles.button} onClick={onLogout}>{displayCatchText("Kirjaudu ulos", locale)}</button>
          </div>
          {showDeleteAccount ? (
            <div style={{ ...styles.card, ...styles.sectionCard, ...styles.stack, background: "#fff1f2", borderColor: "#fecaca" }}>
              <strong style={{ color: "#991b1b" }}>{displayCatchText("Poista käyttäjätili", locale)}</strong>
              <div style={styles.muted}>{displayCatchText("Poisto on pysyvä. Tili ja siihen liittyvät henkilötiedot poistetaan tai lakisääteisesti säilytettävät kauppatiedot anonymisoidaan.", locale)}</div>
              <div style={{ ...styles.row, justifyContent: "flex-end" }}>
                <button
                  type="button"
                  style={{ ...styles.button, borderColor: "#fca5a5", color: "#b91c1c", background: "#fff" }}
                  onClick={onDeleteAccount}
                  disabled={accountDeletionBusy}
                >
                  {displayCatchText(accountDeletionBusy ? "Poistetaan…" : "Poista käyttäjätili", locale)}
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export function AccountDeletionCard({ onDeleteAccount, busy }) {
  const { locale } = useI18n();
  return (
    <div style={{ ...styles.card, ...styles.sectionCard, ...styles.stack, background: "#fff1f2", borderColor: "#fecaca" }}>
      <strong style={{ color: "#991b1b" }}>{displayCatchText("Poista käyttäjätili", locale)}</strong>
      <div style={styles.muted}>
        {displayCatchText("Poisto on pysyvä. Profiili ja käyttäjän omat tiedot poistetaan. Lakisääteisesti säilytettävät kauppatiedot voidaan säilyttää anonymisoituina.", locale)}
      </div>
      <div style={styles.muted}>
        {displayCatchText("Käyttäjätilin poistaminen ei lopeta mahdollista App Store- tai Google Play -tilausta. Tilaus lopetetaan erikseen kyseisen kaupan tilausten hallinnasta.", locale)}
      </div>
      <div style={{ ...styles.row, justifyContent: "flex-end" }}>
        <button
          type="button"
          style={{ ...styles.button, borderColor: "#fca5a5", color: "#b91c1c", background: "#fff" }}
          onClick={onDeleteAccount}
          disabled={busy}
        >
          {displayCatchText(busy ? "Poistetaan…" : "Poista käyttäjätili", locale)}
        </button>
      </div>
    </div>
  );
}
