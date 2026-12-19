create table public.consumer_listing_views (
  listing_id uuid not null references public.consumer_listings(id) on delete cascade,
  viewed_on date not null,
  views bigint not null default 1,
  primary key (listing_id, viewed_on)
);
alter table public.consumer_listing_views enable row level security;
revoke all on public.consumer_listing_views from public, anon, authenticated;

create function public.record_consumer_listing_view(p_listing_id uuid)
returns void language sql security definer set search_path = '' as $$
  insert into public.consumer_listing_views as counts (listing_id, viewed_on)
  select l.id, (now() at time zone 'Europe/Helsinki')::date
  from public.consumer_listings l
  where l.id = p_listing_id and l.status = 'published'
    and l.seller_user_id is distinct from auth.uid()
    and l.pickup_end > now()
  on conflict (listing_id, viewed_on) do update set views = counts.views + 1;
$$;
revoke all on function public.record_consumer_listing_view(uuid) from public;
grant execute on function public.record_consumer_listing_view(uuid) to anon, authenticated;

create function public.my_consumer_listing_views()
returns table(listing_id uuid, total bigint, today bigint, week bigint)
language sql stable security definer set search_path = '' as $$
  select l.id, coalesce(sum(v.views),0)::bigint,
    coalesce(sum(v.views) filter (where v.viewed_on = d.today),0)::bigint,
    coalesce(sum(v.views) filter (where v.viewed_on >= d.today - 6),0)::bigint
  from public.consumer_listings l
  left join public.consumer_listing_views v on v.listing_id = l.id
  cross join (select (now() at time zone 'Europe/Helsinki')::date as today) d
  where l.seller_user_id = auth.uid()
  group by l.id;
$$;
revoke all on function public.my_consumer_listing_views() from public, anon;
grant execute on function public.my_consumer_listing_views() to authenticated;
