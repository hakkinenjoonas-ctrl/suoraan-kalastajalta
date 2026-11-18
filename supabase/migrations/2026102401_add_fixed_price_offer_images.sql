-- Optional product photos for fixed-price business offers.
alter table public.buyer_offers
  add column if not exists image_url text;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'fixed-price-offer-images',
  'fixed-price-offer-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists fixed_price_offer_images_insert_own on storage.objects;
create policy fixed_price_offer_images_insert_own
on storage.objects for insert to authenticated
with check (
  bucket_id = 'fixed-price-offer-images'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists fixed_price_offer_images_update_own on storage.objects;
create policy fixed_price_offer_images_update_own
on storage.objects for update to authenticated
using (
  bucket_id = 'fixed-price-offer-images'
  and owner_id = auth.uid()::text
)
with check (
  bucket_id = 'fixed-price-offer-images'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists fixed_price_offer_images_delete_own on storage.objects;
create policy fixed_price_offer_images_delete_own
on storage.objects for delete to authenticated
using (
  bucket_id = 'fixed-price-offer-images'
  and owner_id = auth.uid()::text
);
