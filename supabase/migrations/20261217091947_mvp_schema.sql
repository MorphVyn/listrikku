create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

create type public.transaction_status as enum
  ('menunggu_bayar', 'dibayar', 'diproses', 'sukses', 'gagal', 'refund');

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  name text not null default '',
  wa_number text
);

create table public.properties (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 80),
  created_at timestamptz not null default now(),
  unique (id, owner_id),
  unique (owner_id, name)
);

create table public.meters (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users on delete cascade,
  property_id uuid,
  idpel text not null check (idpel ~ '^[0-9]{11,12}$'),
  customer_name text not null,
  tariff text not null,
  power_va integer not null,
  label text not null check (char_length(trim(label)) between 1 and 80),
  monthly_budget integer check (monthly_budget > 0),
  created_at timestamptz not null default now(),
  unique (owner_id, idpel),
  -- FK gabungan: meter tidak bisa ditempel ke properti milik orang lain.
  foreign key (property_id, owner_id) references public.properties (id, owner_id)
    on delete set null (property_id)
);
create index on public.meters (property_id, owner_id);

create table public.topup_rules (
  meter_id uuid primary key references public.meters on delete cascade,
  mode text not null default 'pengingat' check (mode = 'pengingat'),
  amount integer not null check (amount > 0),
  interval_days integer not null check (interval_days between 1 and 365),
  active boolean not null default true
);

create table public.meter_readings (
  id uuid primary key default gen_random_uuid(),
  meter_id uuid not null references public.meters on delete cascade,
  kwh_remaining numeric(10, 2) not null check (kwh_remaining >= 0),
  read_at timestamptz not null default now()
);
create index on public.meter_readings (meter_id, read_at desc);

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  meter_id uuid not null references public.meters on delete restrict,
  amount integer not null check (amount > 0),
  fee integer not null check (fee >= 0),
  status public.transaction_status not null default 'menunggu_bayar',
  idempotency_key uuid not null unique,
  payment_ref text unique,
  payment_url text,
  payment_expires_at timestamptz,
  payment_id text,
  provider_ref text unique,
  token_code text,
  kwh numeric(10, 2),
  simulated boolean not null default true,
  fail_reason text,
  refund_ref text unique,
  refund_status text,
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  processed_at timestamptz,
  completed_at timestamptz,
  filled_at timestamptz
);
create index on public.transactions (meter_id, created_at desc);
create index on public.transactions (status) where status in ('menunggu_bayar', 'dibayar', 'diproses', 'gagal');

create table public.webhook_events (
  id bigint generated always as identity primary key,
  provider text not null,
  event_id text not null,
  payload jsonb not null,
  received_at timestamptz not null default now(),
  unique (provider, event_id)
);

-- Profil dibuat otomatis saat pengguna mendaftar.
create schema if not exists private;
create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, name)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'name', ''), 80));
  return new;
end $$;
revoke execute on function private.handle_new_user() from public;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_user();

-- Hak akses: mulai dari nol, lalu buka hanya yang dibutuhkan browser.
revoke all on public.profiles, public.properties, public.meters, public.topup_rules,
  public.meter_readings, public.transactions, public.webhook_events from anon, authenticated;

grant select, update (name, wa_number) on public.profiles to authenticated;
grant select, delete, insert (name), update (name) on public.properties to authenticated;
grant select, delete, update (label, property_id, monthly_budget) on public.meters to authenticated;
grant select, insert, update, delete on public.topup_rules to authenticated;
grant select, insert, delete on public.meter_readings to authenticated;
grant select, update (filled_at) on public.transactions to authenticated;

grant all on public.profiles, public.properties, public.meters, public.topup_rules,
  public.meter_readings, public.transactions, public.webhook_events to service_role;

alter table public.profiles enable row level security;
alter table public.properties enable row level security;
alter table public.meters enable row level security;
alter table public.topup_rules enable row level security;
alter table public.meter_readings enable row level security;
alter table public.transactions enable row level security;
-- Tanpa policy: webhook_events hanya untuk server.
alter table public.webhook_events enable row level security;

create policy "profil sendiri: baca" on public.profiles for select to authenticated
  using (id = (select auth.uid()));
create policy "profil sendiri: ubah" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "properti sendiri" on public.properties for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

create policy "meter sendiri: baca" on public.meters for select to authenticated
  using (owner_id = (select auth.uid()));
create policy "meter sendiri: ubah" on public.meters for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "meter sendiri: hapus" on public.meters for delete to authenticated
  using (owner_id = (select auth.uid()));

create policy "aturan meter sendiri" on public.topup_rules for all to authenticated
  using (exists (select 1 from public.meters m where m.id = meter_id and m.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.meters m where m.id = meter_id and m.owner_id = (select auth.uid())));

create policy "angka meter sendiri" on public.meter_readings for all to authenticated
  using (exists (select 1 from public.meters m where m.id = meter_id and m.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.meters m where m.id = meter_id and m.owner_id = (select auth.uid())));

create policy "transaksi meter sendiri: baca" on public.transactions for select to authenticated
  using (exists (select 1 from public.meters m where m.id = meter_id and m.owner_id = (select auth.uid())));
create policy "transaksi sukses sendiri: tandai diisi" on public.transactions for update to authenticated
  using (status = 'sukses' and exists (select 1 from public.meters m where m.id = meter_id and m.owner_id = (select auth.uid())))
  with check (status = 'sukses' and exists (select 1 from public.meters m where m.id = meter_id and m.owner_id = (select auth.uid())));

-- Rekonsiliasi tiap 2 menit. Diam saja sampai secret project_url dan secret_key diisi di Vault.
select cron.schedule('listrikku-reconcile', '*/2 * * * *', $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url') || '/functions/v1/reconcile',
    headers := jsonb_build_object('Content-Type', 'application/json',
      'apikey', (select decrypted_secret from vault.decrypted_secrets where name = 'secret_key')),
    body := '{}'::jsonb
  )
  where (select count(*) from vault.decrypted_secrets where name in ('project_url', 'secret_key')) = 2;
$$);
