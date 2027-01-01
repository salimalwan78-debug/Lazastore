-- Run in the SQL editor of a dedicated Supabase project.
begin;
create table if not exists public.catalog_admins (user_id uuid primary key references auth.users(id) on delete cascade);
alter table public.catalog_admins enable row level security;
revoke all on public.catalog_admins from anon,authenticated;
create or replace function public.is_catalog_admin() returns boolean language sql stable security definer set search_path='' as $$ select exists(select 1 from public.catalog_admins where user_id=auth.uid()) $$;
revoke all on function public.is_catalog_admin() from public;
grant execute on function public.is_catalog_admin() to authenticated;
create table if not exists public.catalog (id integer primary key check(id=1), data jsonb not null check(jsonb_typeof(data)='object'), revision bigint not null default 0 check(revision>=0));
alter table public.catalog enable row level security;
revoke all on public.catalog from anon,authenticated;
grant select on public.catalog to anon,authenticated;
grant update(data,revision) on public.catalog to authenticated;
drop policy if exists catalog_read on public.catalog;
create policy catalog_read on public.catalog for select to anon,authenticated using(true);
drop policy if exists catalog_write on public.catalog;
create policy catalog_write on public.catalog for update to authenticated using(public.is_catalog_admin()) with check(public.is_catalog_admin());
insert into public.catalog(id,data) values (1,$seed${"products":[{"name":"حقيبة شانيل 25","price":14000,"country":0,"code":111,"tag":"رائج","images":["0","model","wine","colors"],"description":"تأتي بواجهة مبطنة بنقشة ماسية، مع سلسلتين ذهبيتين وإغلاق كبس وحلية متدلية على الجانب.","visible":true,"featured":true,"order":0},{"name":"شانيل ميني كيلي","price":8500,"country":0,"code":112,"tag":"الأكثر مبيعاً","images":["1"],"description":"","visible":true,"featured":true,"order":1},{"name":"شانيل كلاسيك روغان","price":15000,"country":1,"code":113,"tag":"رائج","images":["2"],"description":"","visible":true,"featured":false,"order":2},{"name":"شانيل كلاسيك","price":15000,"country":1,"code":114,"tag":"","images":["3"],"description":"","visible":true,"featured":false,"order":3},{"name":"سيلين رويال","price":15000,"country":1,"code":115,"tag":"","images":["4"],"description":"","visible":true,"featured":false,"order":4},{"name":"تودوس مات","price":10500,"country":0,"code":116,"tag":"","images":["5"],"description":"","visible":true,"featured":false,"order":5},{"name":"هيرميس كيلي 21 سم","price":11500,"country":1,"code":2605,"tag":"","images":["6","k4","k3","k2","k1","k0","kelly"],"description":"حقيبة صغيرة بمقبض علوي وقفل دوّار ذهبي وحزام مخطط قابل للفصل. الأبعاد 21 × 15 × 7 سم.","visible":true,"featured":true,"order":6},{"name":"حقيبة كلوي توت","price":13500,"country":1,"code":118,"tag":"كمية محدودة","images":["7"],"description":"","visible":true,"featured":false,"order":7},{"name":"حقيبة بولين صغيرة","price":7000,"country":2,"code":119,"tag":"","images":["8"],"description":"","visible":true,"featured":false,"order":8},{"name":"حقيبة هيكسيس","price":7000,"country":0,"code":120,"tag":"","images":["9"],"description":"","visible":true,"featured":false,"order":9}],"countries":["🇹🇷 تركيا","🇨🇳 الصين","🇮🇷 إيران"],"stories":["story","red","grey"],"phone":""}$seed$::jsonb) on conflict(id) do nothing;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values ('catalog-images','catalog-images',true,5242880,array['image/jpeg']) on conflict(id) do nothing;
drop policy if exists catalog_image_upload on storage.objects;
create policy catalog_image_upload on storage.objects for insert to authenticated with check(bucket_id='catalog-images' and public.is_catalog_admin());
commit;
-- After creating the administrator in Authentication > Users, run separately:
-- insert into public.catalog_admins(user_id) values ('ADMIN-USER-UUID');
