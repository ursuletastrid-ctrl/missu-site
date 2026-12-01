-- FLOWA — schéma Supabase (projet dédié xyvhlbrdqezepmxyqbui)
-- Supabase > SQL Editor > coller > Run. Sans risque à relancer (idempotent).
-- Tables préfixées "flowa_". Architecture multi-établissements : chaque table métier
-- porte workspace_id ; l'accès est réservé aux membres de l'établissement (RLS).

-- gen_random_uuid() est intégré à PostgreSQL 13+ (aucune extension requise)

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
  foreach t in array array['flowa_clients','flowa_services','flowa_appointments','flowa_deposits']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "%s_member" on public.%I', t, t);
    execute format('create policy "%s_member" on public.%I for all to authenticated using (public.flowa_is_member(workspace_id)) with check (public.flowa_is_member(workspace_id))', t, t);
  end loop;
end $$;

-- Les membres peuvent lire l'abonnement. Seul le propriétaire peut modifier
-- les deux champs utilisés par l'interface, sous réserve du trigger ci-dessous.
alter table public.flowa_subscriptions enable row level security;
drop policy if exists flowa_subscriptions_member on public.flowa_subscriptions;
drop policy if exists flowa_subscriptions_read on public.flowa_subscriptions;
create policy flowa_subscriptions_read on public.flowa_subscriptions
  for select to authenticated using (public.flowa_is_member(workspace_id));

drop policy if exists flowa_subscriptions_owner_update on public.flowa_subscriptions;
create policy flowa_subscriptions_owner_update on public.flowa_subscriptions
  for update to authenticated
  using (exists (
    select 1 from public.flowa_members m
    where m.workspace_id = flowa_subscriptions.workspace_id
      and m.user_id = auth.uid() and m.role = 'owner'
  ))
  with check (exists (
    select 1 from public.flowa_members m
    where m.workspace_id = flowa_subscriptions.workspace_id
      and m.user_id = auth.uid() and m.role = 'owner'
  ));

revoke insert, update, delete, truncate on public.flowa_subscriptions
  from public, anon, authenticated;
grant select on public.flowa_subscriptions to authenticated;
grant update (plan, status) on public.flowa_subscriptions to authenticated;
grant select, insert, update, delete on public.flowa_subscriptions to service_role;

-- Réservation en ligne : colonnes de l'établissement
alter table public.flowa_workspaces add column if not exists timezone text not null default 'Europe/Paris';
alter table public.flowa_workspaces add column if not exists slug text;
alter table public.flowa_workspaces add column if not exists booking_enabled boolean not null default false;
alter table public.flowa_workspaces add column if not exists booking_note text;
alter table public.flowa_workspaces add column if not exists hours jsonb not null default
  '{"1":[["09:00","18:00"]],"2":[["09:00","18:00"]],"3":[["09:00","18:00"]],"4":[["09:00","18:00"]],"5":[["09:00","18:00"]],"6":[["09:00","13:00"]],"0":[]}'::jsonb;
create unique index if not exists flowa_workspaces_slug on public.flowa_workspaces(lower(slug));

-- Création d'un établissement + membre propriétaire + essai 14 jours (en une transaction)
drop function if exists public.flowa_create_workspace(text,text,text,text,text[]);
create or replace function public.flowa_create_workspace(p_name text, p_sector text, p_currency text, p_language text,
  p_modules text[], p_timezone text default 'Europe/Paris', p_slug text default null)
returns public.flowa_workspaces language plpgsql security definer set search_path = public as $$
declare w public.flowa_workspaces;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  insert into public.flowa_workspaces(owner_id, name, sector, currency, language, modules, timezone, slug)
    values (auth.uid(), p_name, coalesce(p_sector,'beauty'), coalesce(p_currency,'EUR'), coalesce(p_language,'fr'),
            coalesce(p_modules, array['copilot']), coalesce(p_timezone,'Europe/Paris'), nullif(lower(p_slug),''))
    returning * into w;
  insert into public.flowa_members(workspace_id, user_id, role) values (w.id, auth.uid(), 'owner');
  insert into public.flowa_subscriptions(workspace_id, plan, status, trial_ends) values (w.id, 'pro', 'trial', current_date + 14);
  return w;
end $$;
grant execute on function public.flowa_create_workspace(text,text,text,text,text[],text,text) to authenticated;

-- Page publique : informations minimales (jamais les noms des clients, seulement les créneaux occupés)
create or replace function public.flowa_public_workspace(p_slug text) returns json
language sql stable security definer set search_path = public as $$
  select json_build_object(
    'name', w.name, 'currency', w.currency, 'language', w.language, 'timezone', w.timezone,
    'hours', w.hours, 'booking_note', w.booking_note,
    'services', coalesce((select json_agg(json_build_object('id', s.id, 'name', s.name, 'category', s.category,
        'duration_min', s.duration_min, 'price', s.price, 'deposit', s.deposit) order by s.category, s.name)
      from public.flowa_services s where s.workspace_id = w.id and s.active), '[]'::json),
    'busy', coalesce((select json_agg(json_build_object('starts_at', a.starts_at, 'duration_min', a.duration_min))
      from public.flowa_appointments a where a.workspace_id = w.id and a.status in ('pending','confirmed')
        and a.starts_at > now() - interval '1 day' and a.starts_at < now() + interval '60 days'), '[]'::json))
  from public.flowa_workspaces w
  where lower(w.slug) = lower(p_slug) and w.booking_enabled and 'booking' = any(w.modules);
$$;

-- Demande de réservation publique : revérifie tout côté serveur
create or replace function public.flowa_public_book(p_slug text, p_service_id uuid, p_starts_at timestamptz,
  p_first_name text, p_last_name text, p_phone text, p_email text, p_note text) returns json
language plpgsql security definer set search_path = public as $$
declare w public.flowa_workspaces; s public.flowa_services; c_id uuid; a_id uuid;
        loc timestamp; dow text; t_start time; t_end time; ok boolean := false; r jsonb;
begin
  select * into w from public.flowa_workspaces where lower(slug) = lower(p_slug) and booking_enabled and 'booking' = any(modules);
  if not found then raise exception 'booking_unavailable'; end if;
  select * into s from public.flowa_services where id = p_service_id and workspace_id = w.id and active;
  if not found then raise exception 'service_unavailable'; end if;
  if coalesce(trim(p_first_name),'') = '' or coalesce(trim(p_phone),'') = '' then raise exception 'missing_fields'; end if;
  if length(p_first_name) > 80 or length(coalesce(p_last_name,'')) > 80 or length(p_phone) > 40
     or length(coalesce(p_email,'')) > 120 or length(coalesce(p_note,'')) > 1000 then raise exception 'too_long'; end if;
  if p_starts_at < now() + interval '2 hours' or p_starts_at > now() + interval '90 days' then raise exception 'out_of_range'; end if;
  -- horaires d'ouverture, dans le fuseau de l'établissement
  loc := p_starts_at at time zone w.timezone; dow := extract(dow from loc)::int::text;
  for r in select * from jsonb_array_elements(coalesce(w.hours -> dow, '[]'::jsonb)) loop
    t_start := (r ->> 0)::time; t_end := (r ->> 1)::time;
    if loc::time >= t_start and (loc + make_interval(mins => s.duration_min))::time <= t_end
       and (loc + make_interval(mins => s.duration_min))::date = loc::date then ok := true; end if;
  end loop;
  if not ok then raise exception 'closed'; end if;
  -- chevauchement
  perform 1 from public.flowa_appointments a where a.workspace_id = w.id and a.status in ('pending','confirmed')
    and tstzrange(a.starts_at, a.starts_at + make_interval(mins => a.duration_min)) &&
        tstzrange(p_starts_at, p_starts_at + make_interval(mins => s.duration_min));
  if found then raise exception 'slot_taken'; end if;
  -- anti-abus : 3 demandes en ligne en attente maximum par téléphone
  if (select count(*) from public.flowa_appointments a join public.flowa_clients c on c.id = a.client_id
      where a.workspace_id = w.id and c.phone = p_phone and a.status = 'pending' and a.extra ->> 'source' = 'online'
        and a.starts_at > now()) >= 3 then raise exception 'too_many_requests'; end if;
  select id into c_id from public.flowa_clients where workspace_id = w.id
    and (phone = p_phone or (p_email is not null and lower(email) = lower(p_email))) order by created_at limit 1;
  if c_id is null then
    insert into public.flowa_clients(workspace_id, first_name, last_name, phone, email, extra)
      values (w.id, trim(p_first_name), nullif(trim(p_last_name),''), trim(p_phone), nullif(trim(p_email),''), '{"source":"online"}')
      returning id into c_id;
  end if;
  insert into public.flowa_appointments(workspace_id, client_id, service_id, starts_at, duration_min, price, deposit_required, status, notes, extra)
    values (w.id, c_id, s.id, p_starts_at, s.duration_min, s.price, s.deposit, 'pending', nullif(trim(p_note),''), '{"source":"online"}')
    returning id into a_id;
  return json_build_object('ok', true, 'appointment_id', a_id);
end $$;
grant execute on function public.flowa_public_workspace(text) to anon, authenticated;
grant execute on function public.flowa_public_book(text,uuid,timestamptz,text,text,text,text,text) to anon, authenticated;

-- L'essai est initialisé par flowa_create_workspace. Le serveur de paiement
-- contrôle l'activation et les droits des abonnements payants.
create or replace function public.flowa_subscriptions_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  if auth.role() = 'authenticated' and tg_op = 'UPDATE' then
    if new.status is distinct from old.status and new.status <> 'canceled' then
      raise exception 'Statut réservé au système de paiement';
    end if;
    if new.plan is distinct from old.plan and (
      old.status <> 'trial' or old.trial_ends is null or old.trial_ends < current_date
    ) then
      raise exception 'Changement de formule via le paiement uniquement';
    end if;
  end if;
  return new;
end $$;

drop trigger if exists flowa_subscriptions_guard on public.flowa_subscriptions;
create trigger flowa_subscriptions_guard before update on public.flowa_subscriptions
  for each row execute function public.flowa_subscriptions_guard();
