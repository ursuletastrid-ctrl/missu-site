-- MYU Pro International — schéma Supabase (projet xyvhlbrdqezepmxyqbui)
-- À coller dans Supabase > SQL Editor > Run. Sans risque à relancer.
-- Tables préfixées "pro_" pour ne toucher à aucune table existante.
-- Chaque professionnelle ne voit que ses propres données (RLS : owner_id = auth.uid()).

create extension if not exists pgcrypto;

create table if not exists public.pro_clients (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  first_name text not null,
  last_name text,
  phone text,
  email text,
  birthday date,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.pro_services (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  category text,
  duration_min integer not null default 60 check (duration_min > 0),
  price numeric(10,2) not null default 0 check (price >= 0),
  deposit numeric(10,2) not null default 0 check (deposit >= 0),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.pro_appointments (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  client_id uuid references public.pro_clients(id) on delete set null,
  service_id uuid references public.pro_services(id) on delete set null,
  starts_at timestamptz not null,
  duration_min integer not null default 60 check (duration_min > 0),
  price numeric(10,2) not null default 0,
  deposit_required numeric(10,2) not null default 0,
  status text not null default 'pending'
    check (status in ('pending','confirmed','done','cancelled','no_show')),
  notes text,
  created_at timestamptz not null default now()
);
create index if not exists pro_appointments_owner_start on public.pro_appointments(owner_id, starts_at);

create table if not exists public.pro_deposits (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  appointment_id uuid references public.pro_appointments(id) on delete set null,
  client_id uuid references public.pro_clients(id) on delete set null,
  amount numeric(10,2) not null check (amount >= 0),
  method text not null default 'card'
    check (method in ('cash','card','transfer','online','other')),
  status text not null default 'pending'
    check (status in ('pending','paid','refunded')),
  paid_on date,
  note text,
  created_at timestamptz not null default now()
);

create table if not exists public.pro_subscriptions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade unique,
  plan text not null default 'pro_monthly',
  price numeric(10,2) not null default 19.00,
  currency text not null default 'EUR',
  status text not null default 'trial'
    check (status in ('trial','active','past_due','canceled')),
  trial_ends date,
  current_period_end date,
  provider text,            -- 'stripe' / 'sumup' une fois le paiement branché
  provider_ref text,
  created_at timestamptz not null default now()
);

create table if not exists public.pro_settings (
  owner_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  business_name text,
  language text default 'fr',
  created_at timestamptz not null default now()
);

-- Sécurité : RLS + une politique "propriétaire" par table
do $$
declare t text;
begin
  foreach t in array array['pro_clients','pro_services','pro_appointments','pro_deposits','pro_subscriptions','pro_settings']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "%s_owner" on public.%I', t, t);
    execute format(
      'create policy "%s_owner" on public.%I for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid())',
      t, t);
  end loop;
end $$;

-- Le statut d'abonnement "active" ne doit pas pouvoir être auto-attribué depuis le navigateur :
-- seule une fonction serveur (webhook du prestataire de paiement, clé service_role) peut le poser.
create or replace function public.pro_subscriptions_guard() returns trigger
language plpgsql as $$
begin
  if auth.role() = 'authenticated' and new.status in ('active','past_due')
     and (tg_op = 'INSERT' or old.status is distinct from new.status) then
    raise exception 'Le statut % est réservé au système de paiement', new.status;
  end if;
  return new;
end $$;
drop trigger if exists pro_subscriptions_guard on public.pro_subscriptions;
create trigger pro_subscriptions_guard before insert or update on public.pro_subscriptions
  for each row execute function public.pro_subscriptions_guard();
