-- FLOWA — schéma Supabase (projet dédié xyvhlbrdqezepmxyqbui)
-- Supabase > SQL Editor > coller > Run. Sans risque à relancer (idempotent).
-- Tables préfixées "flowa_". Architecture multi-établissements : chaque table métier
-- porte workspace_id ; l'accès est réservé aux membres de l'établissement (RLS).

create extension if not exists pgcrypto;

-- Établissements (espaces de travail)
create table if not exists public.flowa_workspaces (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  sector text not null default 'beauty'
    check (sector in ('beauty','wellness','tattoo','pmu','coaching','photography','consulting','services','coworking')),
  currency text not null default 'EUR',
  language text not null default 'fr',
  modules text[] not null default array['copilot'],
  pilot boolean not null default false,
  created_at timestamptz not null default now()
);

-- Membres (prépare le multi-collaborateurs de la formule Studio)
create table if not exists public.flowa_members (
  workspace_id uuid not null references public.flowa_workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'owner' check (role in ('owner','admin','staff')),
  created_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);

create or replace function public.flowa_is_member(ws uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.flowa_members m where m.workspace_id = ws and m.user_id = auth.uid());
$$;

create table if not exists public.flowa_clients (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.flowa_workspaces(id) on delete cascade,
  first_name text not null, last_name text, phone text, email text, birthday date, notes text,
  extra jsonb not null default '{}'::jsonb,   -- champs des modules métiers (PMU/SMP : peau, contre-indications, consentement…)
  created_at timestamptz not null default now()
);

create table if not exists public.flowa_services (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.flowa_workspaces(id) on delete cascade,
  name text not null, category text,
  duration_min integer not null default 60 check (duration_min > 0),
  price numeric(12,2) not null default 0 check (price >= 0),
  deposit numeric(12,2) not null default 0 check (deposit >= 0),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.flowa_appointments (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.flowa_workspaces(id) on delete cascade,
  client_id uuid references public.flowa_clients(id) on delete set null,
  service_id uuid references public.flowa_services(id) on delete set null,
  starts_at timestamptz not null,
  duration_min integer not null default 60 check (duration_min > 0),
  price numeric(12,2) not null default 0,
  deposit_required numeric(12,2) not null default 0,
  status text not null default 'pending' check (status in ('pending','confirmed','done','cancelled','no_show')),
  notes text,
  extra jsonb not null default '{}'::jsonb,   -- PMU/SMP : technique, pigments, aiguille, date de retouche…
  created_at timestamptz not null default now()
);
create index if not exists flowa_appointments_ws_start on public.flowa_appointments(workspace_id, starts_at);

create table if not exists public.flowa_deposits (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.flowa_workspaces(id) on delete cascade,
  appointment_id uuid references public.flowa_appointments(id) on delete set null,
  client_id uuid references public.flowa_clients(id) on delete set null,
  amount numeric(12,2) not null check (amount >= 0),
  method text not null default 'card' check (method in ('cash','card','transfer','online','other')),
  status text not null default 'pending' check (status in ('pending','paid','refunded')),
  paid_on date, note text,
  created_at timestamptz not null default now()
);

-- Abonnements : Starter 19 €, Pro 49 €, Studio 89 € / mois, essai 14 jours, options (addons)
create table if not exists public.flowa_subscriptions (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null unique references public.flowa_workspaces(id) on delete cascade,
  plan text not null default 'pro' check (plan in ('starter','pro','studio')),
  status text not null default 'trial' check (status in ('trial','active','past_due','canceled')),
  trial_ends date,
  current_period_end date,
  addons text[] not null default '{}',
  provider text, provider_ref text,   -- renseignés uniquement par le webhook du prestataire de paiement
  created_at timestamptz not null default now()
);

-- RLS
alter table public.flowa_workspaces enable row level security;
alter table public.flowa_members enable row level security;
drop policy if exists flowa_ws_select on public.flowa_workspaces;
create policy flowa_ws_select on public.flowa_workspaces for select to authenticated using (public.flowa_is_member(id));
drop policy if exists flowa_ws_update on public.flowa_workspaces;
create policy flowa_ws_update on public.flowa_workspaces for update to authenticated using (public.flowa_is_member(id)) with check (public.flowa_is_member(id));
drop policy if exists flowa_members_select on public.flowa_members;
create policy flowa_members_select on public.flowa_members for select to authenticated using (public.flowa_is_member(workspace_id));

do $$
declare t text;
begin
  foreach t in array array['flowa_clients','flowa_services','flowa_appointments','flowa_deposits','flowa_subscriptions']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "%s_member" on public.%I', t, t);
    execute format('create policy "%s_member" on public.%I for all to authenticated using (public.flowa_is_member(workspace_id)) with check (public.flowa_is_member(workspace_id))', t, t);
  end loop;
end $$;

-- Création d'un établissement + membre propriétaire + essai 14 jours (en une transaction)
create or replace function public.flowa_create_workspace(p_name text, p_sector text, p_currency text, p_language text, p_modules text[])
returns public.flowa_workspaces language plpgsql security definer set search_path = public as $$
declare w public.flowa_workspaces;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  insert into public.flowa_workspaces(owner_id, name, sector, currency, language, modules)
    values (auth.uid(), p_name, coalesce(p_sector,'beauty'), coalesce(p_currency,'EUR'), coalesce(p_language,'fr'), coalesce(p_modules, array['copilot']))
    returning * into w;
  insert into public.flowa_members(workspace_id, user_id, role) values (w.id, auth.uid(), 'owner');
  insert into public.flowa_subscriptions(workspace_id, plan, status, trial_ends) values (w.id, 'pro', 'trial', current_date + 14);
  return w;
end $$;
grant execute on function public.flowa_create_workspace(text,text,text,text,text[]) to authenticated;

-- Garde-fou paiement : depuis le navigateur, impossible de s'auto-attribuer un abonnement payé,
-- de prolonger l'essai ou de renseigner le prestataire. Seul le serveur (service_role / webhook) le peut.
create or replace function public.flowa_subscriptions_guard() returns trigger language plpgsql as $$
begin
  if auth.role() = 'authenticated' then
    if new.status in ('active','past_due') and (tg_op = 'INSERT' or old.status is distinct from new.status) then
      raise exception 'Statut % réservé au système de paiement', new.status; end if;
    if tg_op = 'UPDATE' and (new.trial_ends is distinct from old.trial_ends or new.provider is distinct from old.provider
        or new.provider_ref is distinct from old.provider_ref or new.current_period_end is distinct from old.current_period_end
        or new.addons is distinct from old.addons) then
      raise exception 'Champ réservé au système de paiement'; end if;
    if tg_op = 'UPDATE' and new.plan is distinct from old.plan and old.status <> 'trial' then
      raise exception 'Changement de formule via le paiement uniquement'; end if;
  end if;
  return new;
end $$;
drop trigger if exists flowa_subscriptions_guard on public.flowa_subscriptions;
create trigger flowa_subscriptions_guard before insert or update on public.flowa_subscriptions
  for each row execute function public.flowa_subscriptions_guard();
