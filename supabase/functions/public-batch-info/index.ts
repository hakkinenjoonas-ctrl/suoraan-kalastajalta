import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.8";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function jsonResponse(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });
}

function safeString(value: unknown) {
  return String(value || "").trim();
}

function isCrayfishSpecies(value: unknown) {
  const text = safeString(value).toLocaleLowerCase("fi-FI");
  return text.includes("täplärapu") ||
    text.includes("jokirapu") ||
    text.includes("pacifastacus leniusculus") ||
    text.includes("astacus astacus");
}

function getCatchQuantity(entry: Record<string, unknown>) {
  if (isCrayfishSpecies(entry.species)) {
    return { quantity: Number(entry.count || 0), unit: "kpl" };
  }
  return { quantity: Number(entry.kilos || 0), unit: "kg" };
}

function publicSpeciesSummary(rows: Array<Record<string, unknown>>) {
  return [...new Set(rows.map((row) => safeString(row.species)).filter(Boolean))].join("\n");
}

function buildCatchPayload(entry: Record<string, unknown>, offers: Array<Record<string, unknown>>) {
  return {
    // The QR view contains the traceability identifiers, but not the lot
    // quantity nor operational effort details such as gear count or duration.
    batch_id: safeString(entry.batch_id),
    status: "",
    species: safeString(entry.species),
    species_summary: safeString(entry.species),
    product_name: "",
    processing_method: "",
    catch_date: safeString(entry.date),
    production_date: "",
    best_before_date: "",
    area: safeString(entry.area),
    water_type: safeString(entry.water_type),
    ices_subdivision: safeString(entry.ices_subdivision),
    statistical_rectangle: safeString(entry.statistical_rectangle),
    marine_gear_code: safeString(entry.marine_gear_code),
    marine_gear_name: safeString(entry.marine_gear_name),
    fishing_day_id: safeString(entry.fishing_day_id),
    municipality: safeString(entry.municipality),
    spot: safeString(entry.spot),
    gear: safeString(entry.gear),
    quantity: "",
    unit: "",
    seller_name: safeString(entry.owner_name),
    notes: "",
    created_at: "",
    related_processing: null,
    sale_info: null,
  };
}

function buildCatchPayloadFromRows(rows: Array<Record<string, unknown>>, offers: Array<Record<string, unknown>>) {
  const first = rows[0] || {};
  const speciesRows = publicSpeciesSummary(rows).split("\n").filter(Boolean);

  return {
    batch_id: safeString(first.batch_id),
    status: "",
    species: speciesRows.length === 1 ? safeString(first.species) : `${speciesRows.length} lajia`,
    species_summary: publicSpeciesSummary(rows),
    product_name: "",
    processing_method: "",
    catch_date: safeString(first.date),
    production_date: "",
    best_before_date: "",
    area: safeString(first.area),
    water_type: safeString(first.water_type),
    ices_subdivision: safeString(first.ices_subdivision),
    statistical_rectangle: safeString(first.statistical_rectangle),
    marine_gear_code: safeString(first.marine_gear_code),
    marine_gear_name: safeString(first.marine_gear_name),
    fishing_day_id: safeString(first.fishing_day_id),
    municipality: safeString(first.municipality),
    spot: safeString(first.spot),
    gear: safeString(first.gear),
    quantity: "",
    unit: "",
    seller_name: safeString(first.owner_name),
    notes: "",
    created_at: "",
    related_processing: null,
    sale_info: null,
  };
}

function buildProcessedPayload(
  entry: Record<string, unknown>,
  offers: Array<Record<string, unknown>>,
  sourceBatches: Array<Record<string, unknown>>,
) {
  return {
    batch_id: safeString(entry.batch_id),
    status: "",
    species: safeString(entry.species_summary).split("\n").filter(Boolean)[0] || safeString(entry.product_name),
    species_summary: safeString(entry.species_summary),
    product_name: safeString(entry.product_name),
    processing_method: safeString(entry.processing_method),
    catch_date: "",
    production_date: safeString(entry.production_date),
    best_before_date: safeString(entry.best_before_date),
    area: safeString(entry.area),
    municipality: safeString(entry.municipality),
    spot: safeString(entry.spot),
    gear: "",
    quantity: "",
    unit: "",
    seller_name: safeString(entry.owner_name),
    notes: "",
    created_at: "",
    related_processing: {
      product_type: safeString(entry.product_type),
      package_size_g: entry.package_size_g ?? "",
      package_count: entry.package_count ?? "",
    },
    source_batches: [],
    sale_info: null,
  };
}

function buildOfferFallbackPayload(offer: Record<string, unknown>, offers: Array<Record<string, unknown>>) {
  const speciesSummary = safeString(offer.species_summary);
  return {
    batch_id: safeString(offer.batch_id),
    status: "",
    species: speciesSummary.split("\n").filter(Boolean)[0] || "Kalaerä",
    species_summary: speciesSummary,
    product_name: "",
    processing_method: "",
    catch_date: "",
    production_date: "",
    best_before_date: "",
    area: safeString(offer.area),
    municipality: "",
    spot: safeString(offer.spot),
    gear: safeString(offer.gear),
    quantity: "",
    unit: "",
    seller_name: safeString(offer.seller_name),
    notes: "",
    created_at: "",
    related_processing: null,
    sale_info: null,
    traceability_notice: "Erän tiedot näytetään tarjoukselta, koska alkuperäistä eräriviä ei löytynyt suoraan tietokannasta.",
  };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const batchId = safeString(new URL(req.url).searchParams.get("batchId"));
    if (!batchId) {
      return jsonResponse(400, { error: "Missing batchId" });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !serviceRoleKey) {
      return jsonResponse(500, { error: "Missing Supabase service credentials" });
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey);

    const [{ data: catchEntries, error: catchError }, { data: processedEntries, error: processedError }, { data: offers, error: offerError }] = await Promise.all([
      supabase
        .from("catch_entries")
        .select("*")
        .eq("batch_id", batchId)
        .order("created_at", { ascending: true }),
      supabase
        .from("processed_batches")
        .select("*")
        .eq("batch_id", batchId)
        .order("created_at", { ascending: true }),
      supabase
        .from("buyer_offers")
        .select("*")
        .eq("batch_id", batchId),
    ]);

    if (catchError) throw catchError;
    if (processedError) throw processedError;
    if (offerError) throw offerError;

    if (catchEntries && catchEntries.length > 0) {
      return jsonResponse(200, buildCatchPayloadFromRows(catchEntries, offers || []));
    }

    if (processedEntries && processedEntries.length > 0) {
      let sourceBatches: Array<Record<string, unknown>> = [];
      const { data: sourceData } = await supabase
        .from("processed_batch_sources")
        .select("*")
        .eq("processed_batch_id", processedEntries[0].id)
        .order("created_at", { ascending: true });
      sourceBatches = sourceData || [];

      if (sourceBatches.length > 0) {
        const sourceEntryIds = sourceBatches.map((source) => safeString(source.source_entry_id)).filter(Boolean);
        if (sourceEntryIds.length > 0) {
          const { data: sourceEntries } = await supabase
            .from("catch_entries")
            .select("id, date, species, kilos, count")
            .in("id", sourceEntryIds);
          const sourceEntryMap = Object.fromEntries((sourceEntries || []).map((row) => [safeString(row.id), row]));
          sourceBatches = sourceBatches.map((source) => ({
            ...source,
            ...(() => {
              const sourceEntry = sourceEntryMap[safeString(source.source_entry_id)] || {};
              const sourceQuantity = getCatchQuantity(sourceEntry);
              return {
                catch_date: safeString(sourceEntry.date),
                source_species: safeString(sourceEntry.species) || safeString(source.source_species),
                source_kilos: sourceEntry.kilos ?? source.source_kilos ?? "",
                source_count: sourceEntry.count ?? "",
                source_quantity: sourceQuantity.quantity,
                source_unit: sourceQuantity.unit,
              };
            })(),
          }));
        }
      }

      return jsonResponse(200, buildProcessedPayload(processedEntries[0], offers || [], sourceBatches));
    }

    if (offers && offers.length > 0) {
      return jsonResponse(200, buildOfferFallbackPayload(offers[0], offers));
    }

    return jsonResponse(404, { error: "Batch not found" });
  } catch (error) {
    return jsonResponse(500, { error: String(error instanceof Error ? error.message : error) });
  }
});
