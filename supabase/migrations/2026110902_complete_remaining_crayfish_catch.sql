-- The profile email stored on this legacy row did not match the profile email
-- safeguard in the preceding migration. Target the one remaining incomplete
-- row by its immutable row id, batch id, species, piece count and original
-- zero-kilo value. This cannot overwrite a manually corrected catch.
update public.catch_entries
set kilos = 29
where id = '240c2bb1-208a-404e-aea5-bab974ce49a1'::uuid
  and batch_id = 'KAL2306260907PCL808-125'
  and species = 'Täplärapu 10+ cm'
  and count = 808
  and kilos = 0;
