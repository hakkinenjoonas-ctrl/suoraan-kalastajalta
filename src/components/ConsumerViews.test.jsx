import React from "react";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { PGlite } from "@electric-sql/pglite";
import { afterEach, expect, it, vi } from "vitest";
import { ListingStats } from "./ConsumerSellerPanel.jsx";
import { observeListingView } from "../lib/consumerViews.js";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("counts a foreground opening once and skips previews", () => {
  vi.useFakeTimers();
  const doc = Object.assign(new EventTarget(), { visibilityState: "visible" });
  vi.stubGlobal("document", doc);
  vi.stubGlobal("navigator", { userAgent: "facebookexternalhit/1.1" });
  const record = vi.fn();
  observeListingView(record);
  vi.advanceTimersByTime(1100);
  navigator.userAgent = "Mozilla FBAV";
  observeListingView(record);
  vi.advanceTimersByTime(500);
  doc.visibilityState = "hidden";
  doc.dispatchEvent(new Event("visibilitychange"));
  vi.advanceTimersByTime(1100);
  expect(record).not.toHaveBeenCalled();
  doc.visibilityState = "visible";
  doc.dispatchEvent(new Event("visibilitychange"));
  vi.advanceTimersByTime(2100);
  expect(record).toHaveBeenCalledTimes(1);
});

it("counts multiple variants in a reservation once", () => {
  const orders = [1,2].map(id => ({ id, reservation_group_id: "same" }));
  expect(renderToStaticMarkup(<ListingStats stats={{ total: 3, today: 1, week: 2 }} orders={orders} locale="fi" />)).toContain("3 katselua · 1 tilaus");
});

it("allows anonymous increments but restricts totals to the seller and ignores self views", async () => {
  const db = new PGlite();
  try {
    await db.exec(`
      create role anon;
      create role authenticated;
      create schema auth;
      create function auth.uid() returns uuid language sql as $$
        select current_setting('app.viewer', true)::uuid
      $$;
      create table consumer_listings(id uuid primary key, seller_user_id uuid, status text, pickup_end timestamptz);
      insert into consumer_listings values ('00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000002','published',now()+interval '1 day');
    `);
    await db.exec(readFileSync("supabase/migrations/2026121802_consumer_listing_views.sql", "utf8"));
    const record = "select record_consumer_listing_view('00000000-0000-0000-0000-000000000001')";
    const stats = "select * from my_consumer_listing_views()";
    await db.exec("set role anon");
    await db.exec(record);
    await expect(db.query(stats)).rejects.toThrow(/permission denied/);
    await db.exec("set role authenticated; set app.viewer = '00000000-0000-0000-0000-000000000003'");
    expect((await db.query(stats)).rows).toEqual([]);
    await db.exec(record);
    await db.exec("set app.viewer = '00000000-0000-0000-0000-000000000002'");
    await db.exec(record);
    expect((await db.query(stats)).rows[0]).toMatchObject({ total: 2, today: 2, week: 2 });
    await db.exec(`reset role;
      insert into consumer_listing_views
      select id, (now() at time zone 'Europe/Helsinki')::date - age_days, n
      from consumer_listings cross join (values (6,3), (7,5)) as history(age_days,n);
      update consumer_listings set status='paused';
      set role anon;`);
    await db.exec(record);
    await db.exec("reset role; update consumer_listings set status='published', pickup_end=now()-interval '1 minute'; set role anon");
    await db.exec(record);
    await db.exec("set role authenticated");
    expect((await db.query(stats)).rows[0]).toMatchObject({ total: 10, today: 2, week: 5 });
  } finally {
    await db.close();
  }
});
