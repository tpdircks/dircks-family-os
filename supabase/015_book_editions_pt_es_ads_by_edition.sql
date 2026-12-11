-- Dec 11, 2026: PT and ES Elite Mindset listings B0HQFZZ677 / B0HQR3Q34W are paperbacks
-- (ISBNs 979-8-950358-03-6 / 04-3), not Kindle. Rename those editions, set journal ASIN,
-- and add per-advertised-edition ad results. book_ads_daily stays campaign totals.

update family_private.book_editions
   set edition_id = 'em-paperback-pt', format = 'paperback', list_price = 14.99, updated_at = now()
 where edition_id = 'em-kindle-pt'
   and not exists (select 1 from family_private.book_editions where edition_id = 'em-paperback-pt');
update family_private.book_editions
   set edition_id = 'em-paperback-es', format = 'paperback', list_price = 14.99, release_date = '2026-11-06', updated_at = now()
 where edition_id = 'em-kindle-es'
   and not exists (select 1 from family_private.book_editions where edition_id = 'em-paperback-es');
update family_private.book_editions set list_price = 14.99, updated_at = now() where edition_id = 'em-paperback' and list_price is null;
update family_private.book_editions
   set asin = 'B0H2YDC8K1', list_price = 14.99, amazon_url = 'https://www.amazon.com/dp/B0H2YDC8K1', updated_at = now()
 where edition_id = 'em-journal' and asin is null;

create table if not exists family_private.book_ads_edition_daily (
  ad_date date not null,
  book text not null check (book in ('elite_mindset', 'signal_over_noise')),
  campaign_name text not null check (char_length(btrim(campaign_name)) between 1 and 200),
  edition_id text not null references family_private.book_editions (edition_id) on update cascade,
  impressions integer not null default 0 check (impressions >= 0),
  clicks integer not null default 0 check (clicks >= 0),
  spend_usd numeric(14,2) not null default 0 check (spend_usd >= 0),
  ad_sales_usd numeric(14,2) not null default 0 check (ad_sales_usd >= 0),
  ad_orders integer not null default 0 check (ad_orders >= 0),
  captured_at timestamptz not null default now(),
  primary key (book, ad_date, campaign_name, edition_id)
);
comment on table family_private.book_ads_edition_daily is
  'Amazon Ads results split by advertised product (edition). Campaign totals stay in book_ads_daily; do not add the two together.';

alter table family_private.book_ads_edition_daily enable row level security;
alter table family_private.book_ads_edition_daily force row level security;
drop policy if exists owner_read on family_private.book_ads_edition_daily;
drop policy if exists owner_insert on family_private.book_ads_edition_daily;
drop policy if exists owner_update on family_private.book_ads_edition_daily;
drop policy if exists owner_delete on family_private.book_ads_edition_daily;
create policy owner_read on family_private.book_ads_edition_daily for select to authenticated using ((select private.family_is_owner()));
create policy owner_insert on family_private.book_ads_edition_daily for insert to authenticated with check ((select private.family_is_owner()));
create policy owner_update on family_private.book_ads_edition_daily for update to authenticated using ((select private.family_is_owner())) with check ((select private.family_is_owner()));
create policy owner_delete on family_private.book_ads_edition_daily for delete to authenticated using ((select private.family_is_owner()));
revoke all on family_private.book_ads_edition_daily from anon, public;
grant select on family_private.book_ads_edition_daily to authenticated;
grant select, insert, update, delete on family_private.book_ads_edition_daily to service_role;
create index if not exists book_ads_edition_daily_edition_idx on family_private.book_ads_edition_daily (edition_id, ad_date);

create or replace view family_api.book_ads_edition_daily with (security_invoker = true) as
  select ad_date, book, campaign_name, edition_id, impressions, clicks, spend_usd, ad_sales_usd, ad_orders, captured_at
  from family_private.book_ads_edition_daily;
revoke all on family_api.book_ads_edition_daily from anon, public;
grant select on family_api.book_ads_edition_daily to authenticated;
grant select, insert, update, delete on family_api.book_ads_edition_daily to service_role;

-- sales FK should follow renames too
alter table family_private.book_sales_daily drop constraint if exists book_sales_daily_edition_id_fkey;
alter table family_private.book_sales_daily add constraint book_sales_daily_edition_id_fkey
  foreign key (edition_id) references family_private.book_editions (edition_id) on update cascade;

notify pgrst, 'reload schema';
