-- Complete the historical inland catch-report fields for the records supplied
-- by the fisher. The original values were already present in the notes on the
-- catch entries; storing them in dedicated columns makes the official export
-- independent of legacy note parsing.
--
-- Rysä values (28 mm, 3.5 m, 90 m) were confirmed by the fisher for this
-- reporting period. Crayfish kilos use the editable average piece weights
-- used by the application: 10+ 36.07 g, 11+ 48.46 g and 12+ 65.42 g.

update public.catch_entries as entry
set
  gear_mesh_size = 28,
  gear_height = 3.5,
  gear_length = 90,
  gear_count = correction.gear_count,
  fishing_effort = correction.fishing_effort
from (
  values
    ('809153bc-fbd8-46ad-9e93-db3fe34fe1f4'::uuid, 'KAL2306260822FPE110-115', 2, 6),
    ('ac2efa7e-c89f-4059-bafc-f960d598b2b2'::uuid, 'KAL2306260826FPE80-114', 2, 5),
    ('023d5ada-9cf1-4608-ab8d-75f2c2a0fd67'::uuid, 'KAL2306260826FPE60-120', 3, 5),
    ('030a88a0-898b-43fd-848f-a43a49daff39'::uuid, 'KAL2306260830FRO5-119', 2, 6),
    ('49795fe8-b58c-461c-99ef-c5ae74fcd709'::uuid, 'KAL2306260830FPE60-119', 2, 6),
    ('1f33ab32-2887-4704-b0ba-1cf80d90a438'::uuid, 'KAL2306260830FPI10-119', 2, 6),
    ('ffaaea21-7792-488c-90d2-8086ad51e303'::uuid, 'KAL2306260902FRO15-123', 1, 5)
) as correction(id, batch_id, gear_count, fishing_effort)
where entry.id = correction.id
  and entry.batch_id = correction.batch_id
  and exists (
    select 1 from public.profiles profile
    where profile.id = entry.owner_user_id
      and lower(profile.email) = 'hakkinen.antti@gmail.com'
  );

update public.catch_entries as entry
set
  gear_mesh_size = 45,
  gear_height = 5,
  gear_length = 30,
  gear_count = 30,
  fishing_effort = 1
where (entry.id, entry.batch_id) in (
  ('2666a433-847e-4353-ac41-e9df6f2af4f6'::uuid, 'KAL2306260902FPE40-121'),
  ('20fee9a9-91af-4867-a4ef-35ad77517228'::uuid, 'KAL2306260902FPP10-122'),
  ('948f9ffb-6487-4b35-a44e-09954ebf6064'::uuid, 'KAL2306260911FPE40-128')
)
and exists (
  select 1 from public.profiles profile
  where profile.id = entry.owner_user_id
    and lower(profile.email) = 'hakkinen.antti@gmail.com'
);

update public.catch_entries as entry
set kilos = correction.kilos
from (
  values
    ('5401a457-c7af-4686-bcae-727b21bbf507'::uuid, 'KAL2306260830PCL1100-116', 40),
    ('5ff897ca-21e9-4c1b-8ad4-ae3157c539df'::uuid, 'KAL2306260830PCL550-117', 27),
    ('73428295-24c1-41b4-bc15-9cc6cc8012bb'::uuid, 'KAL2306260830PCL150-118', 10),
    ('240c2bb1-208a-404e-aea5-bab974ce49a1'::uuid, 'KAL2306260907PCL808-125', 29),
    ('f04a04ab-9b2a-4d5b-a611-28d58677ce3e'::uuid, 'KAL2306260907PCL245-126', 12),
    ('7206b548-5b3b-4817-bec4-ef1af4109d62'::uuid, 'KAL2306260907PCL159-127', 10)
) as correction(id, batch_id, kilos)
where entry.id = correction.id
  and entry.batch_id = correction.batch_id
  and exists (
    select 1 from public.profiles profile
    where profile.id = entry.owner_user_id
      and lower(profile.email) = 'hakkinen.antti@gmail.com'
  );
