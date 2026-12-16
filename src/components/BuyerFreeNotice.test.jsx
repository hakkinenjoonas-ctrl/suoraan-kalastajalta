import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "../lib/i18n.jsx";
import BuyerFreeNotice from "./BuyerFreeNotice.jsx";
import AuthView from "./AuthView.jsx";

afterEach(() => vi.unstubAllGlobals());
const render = (language, child) => {
  vi.stubGlobal("navigator", { language });
  return renderToStaticMarkup(<I18nProvider>{child}</I18nProvider>);
};
const auth = (authMode, requestedRole) => <AuthView authMode={authMode} authForm={{ requestedRole, email: "", password: "", displayName: "" }} viewportWidth={390} />;

describe("buyer pricing notice", () => {
  it.each([
    ["fi-FI", "Sovellus on ostajille aina ilmainen.", "Ostokset ja mahdolliset toimituskulut"],
    ["sv-FI", "Appen är alltid gratis för köpare.", "Inköp och eventuella leveranskostnader"],
    ["en-GB", "The app is always free for buyers.", "Purchases and any delivery costs"],
  ])("states free access and separate purchase costs in %s", (language, title, costs) => {
    for (const inverse of [false, true]) {
      const html = render(language, <BuyerFreeNotice inverse={inverse} />);
      expect(html).toContain(title);
      expect(html).toContain(costs);
    }
  });
  it("shows the notice on sign-in and buyer registration", () => {
    for (const child of [auth("signin", "member"), auth("signup", "buyer")]) {
      expect(render("fi-FI", child)).toContain("Sovellus on ostajille aina ilmainen.");
    }
  });
  it("does not imply free Premium for fishers or interrupt password recovery", () => {
    for (const child of [auth("signup", "member"), auth("signup", "consumer"), auth("recovery", "buyer")]) {
      expect(render("fi-FI", child)).not.toContain("Sovellus on ostajille aina ilmainen.");
    }
  });
});
