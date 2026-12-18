import { SignupMarketing } from "./EmailMarketing.jsx";
import { LEGAL_TERMS_URL } from "../lib/legalTerms.js";
import BuyerFreeNotice from "./BuyerFreeNotice.jsx";
import React from "react";
import { styles } from "../lib/ui.js";
import { useI18n } from "../lib/i18n.jsx";


function isNativeIosApp() {
  if (typeof window === "undefined") return false;
  const maybeCapacitor = window.Capacitor;
  return typeof maybeCapacitor?.getPlatform === "function"
    && maybeCapacitor.getPlatform() === "ios";
}
function getHeaderBrandStyles(viewportWidth) {
  const compact = viewportWidth < 560;
  return {
    row: {
      display: "flex",
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: compact ? 12 : 2,
      flexWrap: "nowrap",
      width: "100%",
      marginTop: compact ? 0 : 12,
      marginBottom: compact ? 8 : 12,
      minWidth: 0,
    },
    title: {
      ...styles.title,
      marginRight: compact ? 0 : -2,
      minWidth: 0,
      flex: "1 1 auto",
      width: "auto",
      fontSize: compact ? "clamp(27px, 8vw, 34px)" : styles.title.fontSize,
      lineHeight: compact ? 1.02 : styles.title.lineHeight,
    },
    logo: {
      height: compact ? "auto" : viewportWidth < 768 ? 116 : viewportWidth < 1024 ? 170 : 196,
      width: compact ? 86 : "auto",
      maxWidth: compact ? 86 : viewportWidth < 768 ? "36vw" : "none",
      objectFit: "contain",
      display: "block",
      flex: "0 0 auto",
    },
  };
}

export default function AuthView({ authMode, setAuthMode, authForm, setAuthForm, onSignIn, onSignUp, onForgotPassword, onResetRecoveredPassword, authError, authInfo, authSubmitting, viewportWidth }) {
  const { t } = useI18n();
  const headerBrandStyles = getHeaderBrandStyles(viewportWidth);
  const isMobile = viewportWidth < 560;
  const isIosMobileApp = isMobile && isNativeIosApp();
  const requestedRole = authForm.requestedRole || "member";
  const signupNameLabel = requestedRole === "buyer" ? t("auth.companyName") : t("auth.name");
  const signupNamePlaceholder = requestedRole === "buyer"
    ? "Esim. Kala Yritys Oy"
    : requestedRole === "consumer"
      ? "Esim. Maija Meikäläinen"
      : "Esim. Matti Kalastaja";
  const signupEmailPlaceholder = requestedRole === "buyer" ? "esim. nimi@yritys.fi" : "esim. nimi@esimerkki.fi";
  const authCardStyle = isMobile
    ? { borderRadius: 20, boxShadow: "0 14px 34px rgba(30, 64, 175, 0.08)" }
    : null;
  const authInputStyle = isMobile
    ? { ...styles.input, minHeight: 48, padding: "11px 14px", borderRadius: 14, fontSize: 16 }
    : styles.input;
  const authButtonStyle = isMobile
    ? { ...styles.button, minHeight: 48, padding: "10px 14px", borderRadius: 14 }
    : styles.button;

  return (
    <div style={{ ...styles.app, ...(isMobile ? { padding: `${isIosMobileApp ? 64 : 12}px 12px 24px`, minHeight: "100dvh" } : {}) }}>
      <div style={{ ...styles.container, maxWidth: 520 }}>
        <div style={{ ...styles.card, ...styles.headerCard, ...authCardStyle, marginBottom: isMobile ? 12 : 16, padding: isMobile ? "18px 18px 16px" : styles.headerCard.padding }}>
          <div style={headerBrandStyles.row}>
            <h1 style={headerBrandStyles.title}>Suoraan Kalastajalta</h1>
            <img
              src="/logo.png"
              alt=""
              style={{
                ...headerBrandStyles.logo,
                ...(isMobile
                  ? { width: "clamp(104px, 28vw, 124px)", maxWidth: "clamp(104px, 28vw, 124px)" }
                  : {}),
              }}
            />
          </div>
          <p style={{ ...styles.subtitle, ...(isMobile ? { marginTop: 4, fontSize: 15 } : {}) }}>
            {authMode === "signup"
              ? t("auth.signupIntro")
              : authMode === "recovery"
              ? t("auth.recoveryIntro")
              : t("auth.signInIntro")}
          </p>
          {authMode !== "recovery" && (authMode === "signin" || requestedRole === "buyer") ? <BuyerFreeNotice /> : null}
        </div>
        <form
          style={{ ...styles.card, ...styles.sectionCard, ...styles.stack, ...authCardStyle, ...(isMobile ? { padding: 16, gap: 12 } : {}) }}
          onSubmit={(e) => {
            e.preventDefault();
            if (authMode === "signin") {
              onSignIn();
            } else if (authMode === "recovery") {
              onResetRecoveredPassword();
            } else {
              onSignUp();
            }
          }}
        >
          {authMode !== "recovery" ? (
            <div style={{ ...styles.tabs6, gridTemplateColumns: "1fr 1fr", marginBottom: 0, ...(isMobile ? { padding: 5, gap: 4, borderRadius: 16 } : {}) }}>
              <button type="button" style={{ ...styles.tab, ...(isMobile ? { padding: "11px 8px", borderRadius: 12 } : {}), ...(authMode === "signin" ? styles.activeTab : {}) }} onClick={() => { setAuthForm(current => ({ ...current, marketing: false })); setAuthMode("signin"); }}>{t("auth.signIn")}</button>
              <button type="button" style={{ ...styles.tab, ...(isMobile ? { padding: "11px 8px", borderRadius: 12 } : {}), ...(authMode === "signup" ? styles.activeTab : {}) }} onClick={() => setAuthMode("signup")}>{t("auth.signUp")}</button>
            </div>
          ) : (
            <div style={{ ...styles.card, padding: "12px 16px", background: "#eff6ff", border: "1px solid #93c5fd" }}>
              <strong>{t("auth.setNewPassword")}</strong>
              <div style={styles.muted}>{t("auth.recoveryHelp")}</div>
            </div>
          )}

          {authMode === "signup" ? (
            <div style={styles.field}>
              <label>{t("auth.role")}</label>
              <select style={styles.input} value={authForm.requestedRole} onChange={(e) => setAuthForm((prev) => ({ ...prev, requestedRole: e.target.value }))}>
                <option value="member">{t("auth.fisher")}</option>
                <option value="buyer">{t("auth.businessBuyer")}</option>
                <option value="consumer">{t("auth.consumer")}</option>
              </select>
            </div>
          ) : null}

          <div style={styles.field}>
            <label>{t("auth.email")}</label>
            <input style={authInputStyle} type="email" value={authForm.email} onChange={(e) => setAuthForm((prev) => ({ ...prev, email: e.target.value, marketing: false }))} placeholder={authMode === "signup" ? signupEmailPlaceholder : t("auth.emailExample")} disabled={authMode === "recovery"} />
          </div>

          <div style={styles.field}>
            <label>{authMode === "recovery" ? t("auth.newPassword") : t("auth.password")}</label>
            <input style={authInputStyle} type="password" value={authForm.password} onChange={(e) => setAuthForm((prev) => ({ ...prev, password: e.target.value }))} placeholder={authMode === "recovery" ? t("auth.passwordMinimum") : t("auth.password").toLowerCase()} />
          </div>

          {authMode === "signup" ? (
            <>
              <div style={styles.field}>
                <label>{signupNameLabel}</label>
                <input style={styles.input} value={authForm.displayName} onChange={(e) => setAuthForm((prev) => ({ ...prev, displayName: e.target.value }))} placeholder={signupNamePlaceholder} />
              </div>
              <label style={{ display: "flex", alignItems: "flex-start", gap: 10, lineHeight: 1.4 }}>
                <input
                  type="checkbox"
                  checked={Boolean(authForm.acceptedTerms)}
                  onChange={(e) => setAuthForm((prev) => ({ ...prev, acceptedTerms: e.target.checked }))}
                  style={{ width: 20, height: 20, marginTop: 1, flexShrink: 0 }}
                />
                <span>
                  {t("auth.acceptTermsPrefix")}{" "}
                  <a href={LEGAL_TERMS_URL} target="_blank" rel="noreferrer">{t("auth.terms")}</a>{" "}{t("auth.acceptTermsSuffix")}
                </span>
              </label>
              <SignupMarketing form={authForm} setForm={setAuthForm} disabled={authSubmitting} />
            </>
          ) : null}

          {authMode === "recovery" ? (
            <div style={styles.field}>
              <label>{t("auth.repeatNewPassword")}</label>
              <input style={styles.input} type="password" value={authForm.confirmPassword} onChange={(e) => setAuthForm((prev) => ({ ...prev, confirmPassword: e.target.value }))} placeholder={t("auth.repeatNewPasswordPlaceholder")} />
            </div>
          ) : null}

          {authError ? <div style={styles.noticeError}>{authError}</div> : null}
          {authInfo ? <div style={styles.noticeSuccess}>{authInfo}</div> : null}

          {authMode === "signin" ? (
            <>
              <button type="submit" style={{ ...authButtonStyle, ...styles.primaryButton }} disabled={authSubmitting}>
                {authSubmitting ? t("auth.signingIn") : t("auth.signInButton")}
              </button>
              <button type="button" style={authButtonStyle} onClick={onForgotPassword} disabled={authSubmitting}>{t("auth.forgotPassword")}</button>
            </>
          ) : authMode === "recovery" ? (
            <button type="submit" style={{ ...styles.button, ...styles.primaryButton }} disabled={authSubmitting}>
              {authSubmitting ? t("auth.saving") : t("auth.saveNewPassword")}
            </button>
          ) : (
            <button type="submit" style={{ ...styles.button, ...styles.primaryButton }} disabled={authSubmitting}>
              {authSubmitting ? t("auth.creating") : t("auth.createAccount")}
            </button>
          )}

        </form>
      </div>
    </div>
  );
}
