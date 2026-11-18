import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.8";

const BACKUP_TABLES = [
  // Core catch records and traceability data.
  "catch_entries",
  "processed_products",
  "processed_batches",
  "processed_batch_sources",
  // Sales, auctions, and invoices.
  "wholesale_offers",
  "buyer_offers",
  "auctions",
  "auction_bids",
  "billing_invoices",
  // Consumer sales records.
  "consumer_listings",
  "consumer_listing_variants",
  "consumer_orders",
  "consumer_alert_subscriptions",
  // The user records needed to connect the above rows when restoring.
  "profiles",
  "buyers",
  "allowed_users",
] as const;

const PAGE_SIZE = 1_000;

function jsonResponse(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}

function secureEqual(left: string, right: string) {
  if (!left || !right || left.length !== right.length) return false;
  let difference = 0;
  for (let index = 0; index < left.length; index += 1) {
    difference |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return difference === 0;
}

function isMissingTableError(error: { code?: string } | null | undefined) {
  return error?.code === "42P01" || error?.code === "PGRST205";
}

async function readAllRows(adminClient: ReturnType<typeof createClient>, table: string) {
  const rows: Array<Record<string, unknown>> = [];

  for (let offset = 0; ; offset += PAGE_SIZE) {
    const { data, error } = await adminClient
      .from(table)
      .select("*")
      .range(offset, offset + PAGE_SIZE - 1);

    if (error) throw error;
    const page = (data || []) as Array<Record<string, unknown>>;
    rows.push(...page);
    if (page.length < PAGE_SIZE) return rows;
  }
}

Deno.serve(async (req) => {
  if (req.method !== "GET") return jsonResponse(405, { error: "Method not allowed" });

  const expectedToken = (Deno.env.get("BACKUP_TRIGGER_TOKEN") || "").trim();
  const providedToken = (req.headers.get("x-backup-token") || "").trim();
  if (!expectedToken || !secureEqual(providedToken, expectedToken)) {
    return jsonResponse(401, { error: "Unauthorized" });
  }

  const supabaseUrl = (Deno.env.get("SUPABASE_URL") || "").trim();
  const serviceRoleKey = (Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "").trim();
  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse(500, { error: "Supabase environment variables missing" });
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey);
  const tables: Record<string, Array<Record<string, unknown>>> = {};
  const unavailableTables: string[] = [];

  try {
    for (const table of BACKUP_TABLES) {
      try {
        tables[table] = await readAllRows(adminClient, table);
      } catch (error) {
        if (isMissingTableError(error as { code?: string })) {
          unavailableTables.push(table);
          continue;
        }
        throw error;
      }
    }
  } catch (error) {
    console.error("database-backup failed", error);
    return jsonResponse(500, {
      error: error instanceof Error ? error.message : "Backup export failed",
    });
  }

  const generatedAt = new Date().toISOString();
  const payload = {
    format: "suoraan-kalastajalta-critical-data-backup",
    version: 1,
    generated_at: generatedAt,
    project_ref: "exuqgemipmaqdkficlfn",
    tables,
    unavailable_tables: unavailableTables,
  };
  const fileDate = generatedAt.slice(0, 10);

  return new Response(JSON.stringify(payload), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename=suoraan-kalastajalta-${fileDate}.json`,
      "Cache-Control": "no-store",
    },
  });
});
