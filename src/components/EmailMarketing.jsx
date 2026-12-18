import React, { useEffect, useState } from "react";
import { useI18n } from "../lib/i18n.jsx";
import { supabase } from "../lib/supabase.js";

// Version separately from the service terms and consumer listing alerts.
export const MARKETING_VERSION = "2026-12-18";
export function signupMarketingMetadata(checked) {
  return checked === true ? { signup_marketing_opt_in: MARKETING_VERSION } : {};
}

const translations = {
  fi: {
    title: "Sähköpostimarkkinointi (vapaaehtoinen)",
    label: "Haluan saada Blue Saimaa Oy:ltä sähköpostitse Suoraan Kalastajalta -palvelun uutisia, käyttövinkkejä, tarjouksia ja tietoa uusista ominaisuuksista. Voin perua luvan milloin tahansa Omissa tiedoissa.",
    hint: "Valinta tallentuu heti. Se ei vaikuta palveluviesteihin eikä kalaeräilmoituksiin.",
    loading: "Haetaan valintaa…", saving: "Tallennetaan…", yes: "Markkinointilupa tallennettu.", no: "Markkinointilupa peruttu.",
    error: "Valintaa ei voitu varmistaa.", retry: "Hae valinta uudelleen",
  },
  sv: {
    title: "E-postmarknadsföring (frivilligt)",
    label: "Jag vill få nyheter, användningstips, erbjudanden och information om nya funktioner i Suoraan Kalastajalta via e-post från Blue Saimaa Oy. Jag kan när som helst återkalla mitt samtycke i Mina uppgifter.",
    hint: "Valet sparas genast. Det påverkar inte servicemeddelanden eller aviseringar om fiskpartier.",
    loading: "Hämtar valet…", saving: "Sparar…", yes: "Samtycket har sparats.", no: "Samtycket har återkallats.",
    error: "Valet kunde inte bekräftas.", retry: "Hämta valet igen",
  },
  en: {
    title: "Email marketing (optional)",
    label: "I would like to receive news, tips, offers and updates about new Suoraan Kalastajalta features by email from Blue Saimaa Oy. I can withdraw my consent at any time in My details.",
    hint: "Changes are saved immediately. This does not affect service messages or fish listing alerts.",
    loading: "Loading preference…", saving: "Saving…", yes: "Marketing consent saved.", no: "Marketing consent withdrawn.",
    error: "Could not confirm your preference.", retry: "Reload preference",
  },
};

function useCopy() {
  const { locale } = useI18n();
  return translations[locale] || translations.fi;
}

function Choice({ checked, onChange, disabled }) {
  const copy = useCopy();
  return <label style={{ display: "flex", gap: 10, alignItems: "flex-start", lineHeight: 1.45, cursor: "pointer" }}>
    <input type="checkbox" checked={checked} disabled={disabled}
      style={{ flex: "0 0 20px", width: 20, height: 20, margin: "2px 0 0" }}
      onChange={event => onChange(event.target.checked)} />
    <span><strong>{copy.title}</strong><br />{copy.label}</span>
  </label>;
}

export function SignupMarketing({ form, setForm, disabled }) {
  return <Choice checked={form.marketing === true} disabled={disabled}
    onChange={marketing => setForm(current => ({ ...current, marketing }))} />;
}

export function AccountMarketing({ user }) {
  return user?.id ? <Preference key={user.id + ":" + user.email} user={user} /> : null;
}

function Preference({ user }) {
  const copy = useCopy();
  const [checked, setChecked] = useState(false);
  const [status, setStatus] = useState("loading");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    async function read() {
      try {
        const { data, error } = await supabase.rpc("my_email_marketing_consent", { p_user_id: user.id });
        if (!active) return;
        if (error || typeof data !== "boolean") return setStatus("error");
        setChecked(data);
        setStatus("");
      } catch {
        if (active) setStatus("error");
      }
    }
    void read();
    return () => { active = false; };
  }, [user.id, attempt]);

  async function save(next) {
    setStatus("saving");
    try {
      const { data, error } = await supabase.rpc("my_email_marketing_consent", {
        p_user_id: user.id, p_granted: next, p_text_version: MARKETING_VERSION,
      });
      if (error || data !== next) return setStatus("error");
      setChecked(data);
      setStatus(data ? "yes" : "no");
    } catch {
      setStatus("error");
    }
  }

  return <div style={{ padding: 16, border: "1px solid #c9dbe6", borderRadius: 16, background: "#f6fbff", color: "#162d49", fontSize: 15 }}>
    {status === "loading" || status === "error" ? <strong>{copy.title}</strong> :
      <Choice checked={checked} onChange={save} disabled={status === "saving"} />}
    <div style={{ marginTop: 8, overflowWrap: "anywhere" }}>{user.email}</div>
    <small>{copy.hint}</small>
    <div role="status">{copy[status]}</div>
    {status === "error" && <button type="button" onClick={() => {
      setStatus("loading");
      setAttempt(n => n + 1);
    }}>{copy.retry}</button>}
  </div>;
}
