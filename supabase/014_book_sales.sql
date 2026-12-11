-- Dec 11, 2026: KDP sales, Amazon Ads, and royalty payments for both books.
-- Apply this in the private database after review. The site does not run it.
-- Same pattern as 012_calendar_book.sql: RLS enabled and forced, owner-only
-- policies via private.family_is_owner(), security-invoker views in family_api,
-- select for the signed-in owner, writes for service_role. Schema and the public
-- edition catalog only. No sales units, royalties, ad spend, or other financial rows.
--
-- Books:
--   elite_mindset
--   signal_over_noise
--
-- Daily sales are upserted. sale_date is the marketplace order date, not the day
-- Amazon posted the royalty. Paperback orders often stay preliminary for a few days.
--   placed     open order, royalty may still be missing
--   processed  KDP has processed that order date
--   preorder   preorders, a different set of orders from placed/processed
-- When a placed order is processed, upsert kind 'processed' for the same
-- sale_date, edition_id, and marketplace, then delete the placed row. The summary
-- ignores a placed row when processed already exists for that key, so a missed
-- delete cannot double-count. Preorder rows are kept beside processed rows; move
-- a fulfilled preorder off kind 'preorder' or it will be counted twice.
--
-- book_sales_baselines.baseline_units is the lifetime copies from before daily
-- tracking. It is added to lifetime units only. Do not invent daily rows for it.
--
-- Windows use the America/Los_Angeles calendar date, which is the KDP report date
-- for Amazon.com. Last 7 days is that date and the six dates before it. Month to
-- date is the first of that month through that date. ACOS is spend divided by
-- attributed ad sales and is not stored.
--
-- List price is the public retail price, not a royalty.
-- Portuguese B0HQFZZ677 and Spanish B0HQR3Q34W are paperbacks. The journal ASIN
-- is B0H2YDC8K1. 015 renames any earlier Kindle ids for those two ASINs. A fresh
-- install of this seed already matches that result. Kindle translations, if added
-- later, are separate rows such as em-kindle-pt and em-kindle-es.

create schema if not exists family_private;
create schema if not exists family_api;

create table if not exists family_private.book_editions (
  edition_id text primary key check (edition_id ~ '^[a-z][a-z0-9-]{0,40}$'),
  book text not null check (book in ('elite_mindset', 'signal_over_noise')),
  format text not null check (format in ('kindle', 'paperback', 'journal', 'hardcover', 'audio')),
  language text not null check (language ~ '^[a-z]{2}$'),
  asin text check (asin is null or asin ~ '^B[0-9A-Z]{9}$'),
  list_price numeric(8,2) check (list_price is null or list_price >= 0),
  release_date date,
  ku_enrolled boolean not null default false,
  amazon_url text check (amazon_url is null or amazon_url ~ '^https://[^[:space:]]+$'),
  updated_at timestamptz not null default now()
);

create table if not exists family_private.book_sales_baselines (
  book text primary key check (book in ('elite_mindset', 'signal_over_noise')),
  baseline_units integer not null default 0 check (baseline_units >= 0),
  note text,
  rating numeric(3,2) check (rating is null or rating between 1 and 5),
  rating_count integer check (rating_count is null or rating_count >= 0),
  updated_at timestamptz not null default now()
);

create table if not exists family_private.book_sales_daily (
  sale_date date not null,
  edition_id text not null references family_private.book_editions (edition_id) on update cascade,
  marketplace text not null check (char_length(btrim(marketplace)) between 1 and 80),
  kind text not null check (kind in ('placed', 'processed', 'preorder')),
  units integer not null default 0 check (units between -1000000 and 1000000),
  kenp_pages integer not null default 0 check (kenp_pages between 0 and 100000000),
  royalty_usd numeric(14,2) not null default 0 check (royalty_usd between -1000000 and 1000000),
  is_preliminary boolean not null default true,
  source text not null default 'kdp' check (char_length(btrim(source)) between 1 and 80),
  captured_at timestamptz not null default now(),
  primary key (sale_date, edition_id, marketplace, kind)
);

create table if not exists family_private.book_ads_daily (
  ad_date date not null,
  book text not null check (book in ('elite_mindset', 'signal_over_noise')),
  campaign_name text not null check (char_length(btrim(campaign_name)) between 1 and 200),
  impressions integer not null default 0 check (impressions >= 0),
  clicks integer not null default 0 check (clicks >= 0),
  spend_usd numeric(14,2) not null default 0 check (spend_usd >= 0),
  ad_sales_usd numeric(14,2) not null default 0 check (ad_sales_usd >= 0),
  ad_orders integer not null default 0 check (ad_orders >= 0),
  captured_at timestamptz not null default now(),
  primary key (book, ad_date, campaign_name)
);

create table if not exists family_private.book_royalty_payments (
  book text not null check (book in ('elite_mindset', 'signal_over_noise')),
  paid_on date not null,
  marketplace text not null check (char_length(btrim(marketplace)) between 1 and 80),
  reference text not null check (char_length(btrim(reference)) between 1 and 120),
  amount numeric(14,2) not null,
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  amount_usd numeric(14,2),
  captured_at timestamptz not null default now(),
  primary key (book, paid_on, marketplace, reference)
);

comment on table family_private.book_editions is
  'Public catalog of formats, ASINs, and list prices. The journal ASIN stays null until it is confirmed.';
comment on column family_private.book_sales_baselines.baseline_units is
  'Lifetime copies from before the first daily row. Not a daily sale. Do not copy this number into book_sales_daily.';
comment on column family_private.book_sales_daily.kind is
  'placed, processed, or preorder. Upsert the same order date as a paperback order settles.';
comment on column family_private.book_sales_daily.is_preliminary is
  'True while KDP may still revise the day. Paperback orders are often preliminary for a few days.';
comment on table family_private.book_ads_daily is
  'One row per book, day, and campaign. ACOS is spend_usd / ad_sales_usd when ad sales are above zero.';

create or replace function family_private.book_editions_before_write()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.edition_id = trim(both '-' from lower(regexp_replace(btrim(new.edition_id), '[^a-z0-9-]+', '-', 'g')));
  new.book = trim(both '_' from lower(regexp_replace(btrim(new.book), '[^A-Za-z0-9]+', '_', 'g')));
  new.format = trim(both '_' from lower(regexp_replace(btrim(new.format), '[^A-Za-z0-9]+', '_', 'g')));
  new.language = lower(btrim(new.language));
  if new.asin is not null then
    new.asin = nullif(upper(btrim(new.asin)), '');
  end if;
  if new.amazon_url is not null then
    new.amazon_url = nullif(btrim(new.amazon_url), '');
  end if;
  new.updated_at = now();

  if new.edition_id !~ '^[a-z][a-z0-9-]{0,40}$' then
    raise exception 'book_editions.edition_id must be a short slug such as em-kindle';
  end if;
  if new.book not in ('elite_mindset', 'signal_over_noise') then
    raise exception 'book_editions.book must be elite_mindset or signal_over_noise';
  end if;
  if new.format not in ('kindle', 'paperback', 'journal', 'hardcover', 'audio') then
    raise exception 'book_editions.format must be kindle, paperback, journal, hardcover, or audio';
  end if;
  if new.language !~ '^[a-z]{2}$' then
    raise exception 'book_editions.language must be a two-letter code such as en';
  end if;
  if new.asin is not null and new.asin !~ '^B[0-9A-Z]{9}$' then
    raise exception 'book_editions.asin must be a 10-character ASIN or null';
  end if;
  if new.amazon_url is not null and new.amazon_url !~ '^https://[^[:space:]]+$' then
    raise exception 'book_editions.amazon_url must start with https://';
  end if;
  return new;
end;
$$;

create or replace function family_private.book_sales_baselines_before_write()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.book = trim(both '_' from lower(regexp_replace(btrim(new.book), '[^A-Za-z0-9]+', '_', 'g')));
  if new.note is not null then
    new.note = nullif(btrim(new.note), '');
  end if;
  new.updated_at = now();
  if new.book not in ('elite_mindset', 'signal_over_noise') then
    raise exception 'book_sales_baselines.book must be elite_mindset or signal_over_noise';
  end if;
  if new.baseline_units is null or new.baseline_units < 0 then
    raise exception 'book_sales_baselines.baseline_units cannot be negative';
  end if;
  if new.rating is not null and (new.rating < 1 or new.rating > 5) then
    raise exception 'book_sales_baselines.rating must be between 1 and 5';
  end if;
  return new;
end;
$$;

create or replace function family_private.book_sales_daily_before_write()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.marketplace = btrim(new.marketplace);
  new.kind = lower(btrim(new.kind));
  new.source = btrim(coalesce(new.source, 'kdp'));
  new.captured_at = now();
  if new.marketplace is null or new.marketplace = '' then
    raise exception 'book_sales_daily.marketplace is required';
  end if;
  if new.kind not in ('placed', 'processed', 'preorder') then
    raise exception 'book_sales_daily.kind must be placed, processed, or preorder';
  end if;
  if new.source is null or new.source = '' then
    raise exception 'book_sales_daily.source is required';
  end if;
  return new;
end;
$$;

create or replace function family_private.book_ads_daily_before_write()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.book = trim(both '_' from lower(regexp_replace(btrim(new.book), '[^A-Za-z0-9]+', '_', 'g')));
  new.campaign_name = btrim(new.campaign_name);
  new.captured_at = now();
  if new.book not in ('elite_mindset', 'signal_over_noise') then
    raise exception 'book_ads_daily.book must be elite_mindset or signal_over_noise';
  end if;
  if new.campaign_name is null or new.campaign_name = '' then
    raise exception 'book_ads_daily.campaign_name is required';
  end if;
  return new;
end;
$$;

create or replace function family_private.book_royalty_payments_before_write()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.book = trim(both '_' from lower(regexp_replace(btrim(new.book), '[^A-Za-z0-9]+', '_', 'g')));
  new.marketplace = btrim(new.marketplace);
  new.reference = btrim(new.reference);
  new.currency = upper(btrim(new.currency));
  new.captured_at = now();
  if new.book not in ('elite_mindset', 'signal_over_noise') then
    raise exception 'book_royalty_payments.book must be elite_mindset or signal_over_noise';
  end if;
  if new.marketplace is null or new.marketplace = '' then
    raise exception 'book_royalty_payments.marketplace is required';
  end if;
  if new.reference is null or new.reference = '' then
    raise exception 'book_royalty_payments.reference is required so a payment can be upserted';
  end if;
  if new.currency !~ '^[A-Z]{3}$' then
    raise exception 'book_royalty_payments.currency must be a 3-letter code such as USD';
  end if;
  return new;
end;
$$;

drop trigger if exists book_editions_before_write on family_private.book_editions;
create trigger book_editions_before_write
  before insert or update on family_private.book_editions
  for each row execute function family_private.book_editions_before_write();

drop trigger if exists book_sales_baselines_before_write on family_private.book_sales_baselines;
create trigger book_sales_baselines_before_write
  before insert or update on family_private.book_sales_baselines
  for each row execute function family_private.book_sales_baselines_before_write();

drop trigger if exists book_sales_daily_before_write on family_private.book_sales_daily;
create trigger book_sales_daily_before_write
  before insert or update on family_private.book_sales_daily
  for each row execute function family_private.book_sales_daily_before_write();

drop trigger if exists book_ads_daily_before_write on family_private.book_ads_daily;
create trigger book_ads_daily_before_write
  before insert or update on family_private.book_ads_daily
  for each row execute function family_private.book_ads_daily_before_write();

drop trigger if exists book_royalty_payments_before_write on family_private.book_royalty_payments;
create trigger book_royalty_payments_before_write
  before insert or update on family_private.book_royalty_payments
  for each row execute function family_private.book_royalty_payments_before_write();

revoke all on function family_private.book_editions_before_write() from public, anon, authenticated;
revoke all on function family_private.book_sales_baselines_before_write() from public, anon, authenticated;
revoke all on function family_private.book_sales_daily_before_write() from public, anon, authenticated;
revoke all on function family_private.book_ads_daily_before_write() from public, anon, authenticated;
revoke all on function family_private.book_royalty_payments_before_write() from public, anon, authenticated;

do $$
declare t text;
begin
  foreach t in array array[
    'book_editions',
    'book_sales_baselines',
    'book_sales_daily',
    'book_ads_daily',
    'book_royalty_payments'
  ] loop
    execute format('alter table family_private.%I enable row level security', t);
    execute format('alter table family_private.%I force row level security', t);
    execute format('drop policy if exists owner_read on family_private.%I', t);
    execute format('drop policy if exists owner_insert on family_private.%I', t);
    execute format('drop policy if exists owner_update on family_private.%I', t);
    execute format('drop policy if exists owner_delete on family_private.%I', t);
    execute format('create policy owner_read on family_private.%I for select to authenticated using ((select private.family_is_owner()))', t);
    execute format('create policy owner_insert on family_private.%I for insert to authenticated with check ((select private.family_is_owner()))', t);
    execute format('create policy owner_update on family_private.%I for update to authenticated using ((select private.family_is_owner())) with check ((select private.family_is_owner()))', t);
    execute format('create policy owner_delete on family_private.%I for delete to authenticated using ((select private.family_is_owner()))', t);
    execute format('revoke all on family_private.%I from anon, public', t);
    execute format('grant select on family_private.%I to authenticated', t);
  end loop;
end $$;

create unique index if not exists book_editions_asin_idx
  on family_private.book_editions (asin)
  where asin is not null;
create index if not exists book_editions_book_idx
  on family_private.book_editions (book);
create index if not exists book_sales_daily_edition_idx
  on family_private.book_sales_daily (edition_id, sale_date);
create index if not exists book_ads_daily_book_idx
  on family_private.book_ads_daily (book, ad_date);
create index if not exists book_royalty_payments_book_idx
  on family_private.book_royalty_payments (book, paid_on desc);

create or replace view family_api.book_editions with (security_invoker = true) as
  select edition_id, book, format, language, asin, list_price, release_date, ku_enrolled, amazon_url, updated_at
  from family_private.book_editions;

create or replace view family_api.book_sales_baselines with (security_invoker = true) as
  select book, baseline_units, note, rating, rating_count, updated_at
  from family_private.book_sales_baselines;

create or replace view family_api.book_sales_daily with (security_invoker = true) as
  select sale_date, edition_id, marketplace, kind, units, kenp_pages, royalty_usd, is_preliminary, source, captured_at
  from family_private.book_sales_daily;

create or replace view family_api.book_ads_daily with (security_invoker = true) as
  select ad_date, book, campaign_name, impressions, clicks, spend_usd, ad_sales_usd, ad_orders, captured_at
  from family_private.book_ads_daily;

create or replace view family_api.book_royalty_payments with (security_invoker = true) as
  select book, paid_on, marketplace, reference, amount, currency, amount_usd, captured_at
  from family_private.book_royalty_payments;

-- Same counting rule as bookDashboard in book-model.js.
-- Lifetime units include baseline_units. Month and last-7 totals do not.
create or replace view family_api.book_sales_summary with (security_invoker = true) as
with today as (
  select (timezone('America/Los_Angeles', now()))::date as day
),
counted as (
  select s.sale_date, s.edition_id, s.units, s.kenp_pages, s.royalty_usd, s.is_preliminary, s.captured_at
  from family_private.book_sales_daily s
  where s.kind is distinct from 'placed'
     or not exists (
       select 1
       from family_private.book_sales_daily processed
       where processed.sale_date = s.sale_date
         and processed.edition_id = s.edition_id
         and processed.marketplace = s.marketplace
         and processed.kind = 'processed'
     )
),
tracked as (
  select e.book,
         coalesce(sum(c.units), 0)::bigint as tracked_units,
         coalesce(sum(c.units) filter (
           where c.sale_date >= date_trunc('month', t.day::timestamp)::date
             and c.sale_date <= t.day
         ), 0)::bigint as month_units,
         coalesce(sum(c.units) filter (
           where c.sale_date >= (t.day - 6)
             and c.sale_date <= t.day
         ), 0)::bigint as last7_units,
         coalesce(sum(c.kenp_pages), 0)::bigint as kenp_pages,
         coalesce(sum(c.royalty_usd), 0)::numeric(14,2) as royalties_usd,
         max(c.captured_at) as sales_captured_at,
         coalesce(bool_or(c.is_preliminary), false) as has_preliminary
  from family_private.book_editions e
  cross join today t
  left join counted c on c.edition_id = e.edition_id
  group by e.book, t.day
),
ads as (
  select a.book,
         coalesce(sum(a.spend_usd), 0)::numeric(14,2) as ad_spend_usd,
         coalesce(sum(a.ad_sales_usd), 0)::numeric(14,2) as ad_sales_usd,
         coalesce(sum(a.ad_orders), 0)::bigint as ad_orders,
         coalesce(sum(a.impressions), 0)::bigint as impressions,
         coalesce(sum(a.clicks), 0)::bigint as clicks,
         min(a.ad_date) as ads_started_on,
         max(a.ad_date) as ads_ended_on,
         max(a.captured_at) as ads_captured_at
  from family_private.book_ads_daily a
  group by a.book
),
paid as (
  select p.book,
         coalesce(sum(coalesce(p.amount_usd, case when p.currency = 'USD' then p.amount else 0 end)), 0)::numeric(14,2) as payments_usd,
         max(p.captured_at) as payments_captured_at
  from family_private.book_royalty_payments p
  group by p.book
),
books as (
  select book from family_private.book_editions
  union
  select book from family_private.book_sales_baselines
  union
  select book from family_private.book_ads_daily
  union
  select book from family_private.book_royalty_payments
)
select b.book,
       coalesce(bl.baseline_units, 0) as baseline_units,
       coalesce(t.tracked_units, 0) as tracked_units,
       (coalesce(bl.baseline_units, 0) + coalesce(t.tracked_units, 0))::bigint as lifetime_units,
       coalesce(t.month_units, 0) as month_units,
       coalesce(t.last7_units, 0) as last7_units,
       coalesce(t.kenp_pages, 0) as kenp_pages,
       coalesce(t.royalties_usd, 0)::numeric(14,2) as royalties_usd,
       coalesce(a.ad_spend_usd, 0)::numeric(14,2) as ad_spend_usd,
       coalesce(a.ad_sales_usd, 0)::numeric(14,2) as ad_sales_usd,
       coalesce(a.ad_orders, 0) as ad_orders,
       coalesce(a.impressions, 0) as impressions,
       coalesce(a.clicks, 0) as clicks,
       (coalesce(t.royalties_usd, 0) - coalesce(a.ad_spend_usd, 0))::numeric(14,2) as net_usd,
       case
         when coalesce(a.ad_sales_usd, 0) > 0 then round(a.ad_spend_usd / a.ad_sales_usd, 4)
         else null
       end as acos,
       coalesce(p.payments_usd, 0)::numeric(14,2) as payments_usd,
       bl.rating,
       bl.rating_count,
       a.ads_started_on,
       a.ads_ended_on,
       (
         select max(stamp)
         from (values (t.sales_captured_at), (a.ads_captured_at), (p.payments_captured_at), (bl.updated_at)) as stamps(stamp)
       ) as last_captured_at,
       coalesce(t.has_preliminary, false) as has_preliminary
from books b
left join family_private.book_sales_baselines bl on bl.book = b.book
left join tracked t on t.book = b.book
left join ads a on a.book = b.book
left join paid p on p.book = b.book;

comment on view family_api.book_sales_summary is
  'Per-book KDP totals. Lifetime units include the pre-tracking baseline. Month and last 7 days do not. acos is null when attributed ad sales are zero.';

revoke all on family_api.book_editions, family_api.book_sales_baselines, family_api.book_sales_daily,
  family_api.book_ads_daily, family_api.book_royalty_payments, family_api.book_sales_summary
  from anon, public;
grant select on family_api.book_editions, family_api.book_sales_baselines, family_api.book_sales_daily,
  family_api.book_ads_daily, family_api.book_royalty_payments, family_api.book_sales_summary
  to authenticated;

-- Bots upsert through the service role. The summary view is not writable.
grant usage on schema family_api to service_role;
grant usage on schema family_private to service_role;
grant select, insert, update, delete on family_private.book_editions to service_role;
grant select, insert, update, delete on family_private.book_sales_baselines to service_role;
grant select, insert, update, delete on family_private.book_sales_daily to service_role;
grant select, insert, update, delete on family_private.book_ads_daily to service_role;
grant select, insert, update, delete on family_private.book_royalty_payments to service_role;
grant select, insert, update, delete on family_api.book_editions to service_role;
grant select, insert, update, delete on family_api.book_sales_baselines to service_role;
grant select, insert, update, delete on family_api.book_sales_daily to service_role;
grant select, insert, update, delete on family_api.book_ads_daily to service_role;
grant select, insert, update, delete on family_api.book_royalty_payments to service_role;
grant select on family_api.book_sales_summary to service_role;

-- Public catalog only. Matches the live rows after 015. Re-running updates these
-- ids and does not insert sales or ad rows.
insert into family_private.book_editions
  (edition_id, book, format, language, asin, list_price, release_date, ku_enrolled, amazon_url)
values
  ('em-kindle', 'elite_mindset', 'kindle', 'en', 'B0GYWWKXCB', 6.99, '2026-04-29', true, 'https://www.amazon.com/dp/B0GYWWKXCB'),
  ('em-paperback', 'elite_mindset', 'paperback', 'en', 'B0H2RWRQGP', 14.99, null, false, 'https://www.amazon.com/dp/B0H2RWRQGP'),
  ('em-paperback-pt', 'elite_mindset', 'paperback', 'pt', 'B0HQFZZ677', 14.99, null, false, 'https://www.amazon.com/dp/B0HQFZZ677'),
  ('em-paperback-es', 'elite_mindset', 'paperback', 'es', 'B0HQR3Q34W', 14.99, '2026-11-06', false, 'https://www.amazon.com/dp/B0HQR3Q34W'),
  ('em-journal', 'elite_mindset', 'journal', 'en', 'B0H2YDC8K1', 14.99, null, false, 'https://www.amazon.com/dp/B0H2YDC8K1'),
  ('son-kindle', 'signal_over_noise', 'kindle', 'en', 'B0HTT6VKPW', 6.99, '2026-12-11', true, 'https://www.amazon.com/dp/B0HTT6VKPW'),
  ('son-paperback', 'signal_over_noise', 'paperback', 'en', 'B0HV8Y528G', 14.99, '2026-12-11', false, 'https://www.amazon.com/dp/B0HV8Y528G')
on conflict (edition_id) do update set
  book = excluded.book,
  format = excluded.format,
  language = excluded.language,
  asin = excluded.asin,
  list_price = coalesce(excluded.list_price, family_private.book_editions.list_price),
  release_date = coalesce(excluded.release_date, family_private.book_editions.release_date),
  ku_enrolled = excluded.ku_enrolled,
  amazon_url = coalesce(excluded.amazon_url, family_private.book_editions.amazon_url);

notify pgrst, 'reload schema';
