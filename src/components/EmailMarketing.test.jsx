import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { I18nProvider } from "../lib/i18n.jsx";
import { MARKETING_VERSION, SignupMarketing, signupMarketingMetadata } from "./EmailMarketing.jsx";

it.each([["fi-FI", "vapaaehtoinen"], ["sv-FI", "frivilligt"], ["en-GB", "optional"]])("keeps marketing optional even after accepting terms (%s)", (language, text) => {
  vi.stubGlobal("navigator", { language });
  try {
    const html = renderToStaticMarkup(<I18nProvider><SignupMarketing form={{ acceptedTerms: true }} /></I18nProvider>);
    expect(html).toContain(text);
    expect(html).toContain("Blue Saimaa Oy");
    expect(html).toContain('type="checkbox"');
    expect(html).not.toMatch(/checked|required/);
    expect(signupMarketingMetadata(false)).toEqual({});
    expect(signupMarketingMetadata("true")).toEqual({});
  } finally { vi.unstubAllGlobals(); }
});

const db = new PGlite();
const a = "00000000-0000-0000-0000-000000000001";
const b = "00000000-0000-0000-0000-000000000002";
const choice = (id, value = null, version = MARKETING_VERSION) =>
  db.query("select public.my_email_marketing_consent($1,$2,$3) as granted", [id, value, version]).then(r => r.rows[0].granted);

beforeAll(async () => {
  await db.exec(`create role anon; create role authenticated; create role service_role;
    create schema auth;
    create table auth.users(id uuid primary key, email text, raw_user_meta_data jsonb);
    create function auth.uid() returns uuid language sql stable as $f$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $f$;
    insert into auth.users values ('${a}','a@example.org','{}');`);
  await db.exec(readFileSync(new URL("../../supabase/migrations/2026121801_email_marketing_consent.sql", import.meta.url), "utf8"));
  await db.query("insert into auth.users values ($1,'b@example.org',$2)", [b, JSON.stringify(signupMarketingMetadata(true))]);
});
afterAll(() => db.close());

it("defaults existing accounts to off and restricts changes to the signed-in user", async () => {
  await db.exec(`set role anon`);
  await expect(choice(a)).rejects.toMatchObject({ code: "42501" });
  await db.exec(`reset role; set role authenticated; set request.jwt.claim.sub = '${a}'`);
  expect(await choice(a)).toBe(false);
  await expect(choice(b, false)).rejects.toMatchObject({ code: "42501" });
  await expect(db.query("select * from public.email_marketing_events")).rejects.toMatchObject({ code: "42501" });
  await expect(choice(a, true, "unknown")).rejects.toThrow("Invalid consent version");
  expect(await choice(a, true)).toBe(true);
  expect(await choice(a, true)).toBe(true);
  expect(await choice(a, false, null)).toBe(false);
  expect(await choice(a)).toBe(false);
  await db.exec("reset role");
  expect((await db.query("select granted from public.email_marketing_events where user_id=$1 order by id", [a])).rows).toEqual([{granted:true},{granted:false}]);
});

it("persists signup consent, clears it on email change and removes events on deletion", async () => {
  await db.exec(`reset role; set request.jwt.claim.sub = '${b}'`);
  expect(await choice(b)).toBe(true);
  await db.query("update auth.users set email = 'new@example.org' where id=$1", [b]);
  expect(await choice(b)).toBe(false);
  await db.query("update auth.users set raw_user_meta_data = $1 where id=$2", [JSON.stringify(signupMarketingMetadata(true)), b]);
  expect(await choice(b)).toBe(false);
  await db.query("delete from auth.users where id=$1", [b]);
  expect((await db.query("select * from public.email_marketing_events where user_id=$1", [b])).rows).toEqual([]);
});

it("creates no consent from a new user's terms acceptance alone", async () => {
  const id = "00000000-0000-0000-0000-000000000003";
  await db.exec("reset role");
  await db.query("insert into auth.users values ($1,'c@example.org',$2)", [id, JSON.stringify({
    legal_terms_version: "2026-12-18", ...signupMarketingMetadata(false),
  })]);
  await db.exec(`set request.jwt.claim.sub = '${id}'`);
  expect(await choice(id)).toBe(false);
  expect((await db.query("select * from public.email_marketing_events where user_id=$1", [id])).rows).toEqual([]);
});
