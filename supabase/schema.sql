-- NoviDom Immo — Supabase-Schema
-- Im Supabase-Projekt unter "SQL Editor" komplett einfügen und ausführen.
-- Sicher erneut ausführbar (IF NOT EXISTS / DROP POLICY IF EXISTS).

-- ---------------------------------------------------------------------
-- profiles: ein Eintrag pro Auth-User, hält die Rolle (customer/admin)
-- ---------------------------------------------------------------------
create table if not exists profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'customer' check (role in ('customer', 'admin')),
  full_name text,
  created_at timestamptz not null default now()
);

alter table profiles enable row level security;

-- security definer: läuft mit Owner-Rechten und umgeht RLS - dadurch keine
-- Endlos-Rekursion, wenn eine profiles-Policy die Admin-Rolle prüfen muss.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin');
$$;

drop policy if exists "profiles_select_own_or_admin" on profiles;
create policy "profiles_select_own_or_admin" on profiles
  for select using (id = auth.uid() or public.is_admin());

drop policy if exists "profiles_update_own" on profiles;
create policy "profiles_update_own" on profiles
  for update using (id = auth.uid());

-- Legt automatisch ein profiles-Row an, sobald sich jemand registriert.
create or replace function handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data ->> 'full_name');
  return new;
end;
$$ language plpgsql security definer set search_path = public;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- ---------------------------------------------------------------------
-- listings: ein Inserat pro verkaufter/verkaufender Immobilie
-- ---------------------------------------------------------------------
create table if not exists listings (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references profiles (id) on delete set null,
  address text not null,
  city text not null,
  postal_code text,
  lat double precision,
  lng double precision,
  price_chf integer,
  status text not null default 'active' check (status in ('active', 'reserved', 'sold', 'draft')),
  views integer not null default 0,
  tour_views integer not null default 0,
  expose_downloads integer not null default 0,
  viewing_requests integer not null default 0,
  created_at timestamptz not null default now()
);

alter table listings enable row level security;

drop policy if exists "listings_select_own_or_admin" on listings;
create policy "listings_select_own_or_admin" on listings
  for select using (
    owner_id = auth.uid()
    or public.is_admin()
  );

drop policy if exists "listings_admin_write" on listings;
create policy "listings_admin_write" on listings
  for all using (
    public.is_admin()
  );

-- Öffentliche, nicht-personenbezogene Übersicht für die Karte auf der
-- Startseite (nur Lage + Status, keine Preise/Namen).
drop policy if exists "listings_public_map_view" on listings;
create policy "listings_public_map_view" on listings
  for select using (status in ('active', 'reserved', 'sold'));

-- V2: erweiterte Objektfelder (sicher mehrfach ausführbar)
alter table listings add column if not exists title text;
alter table listings add column if not exists property_type text not null default 'Haus';
alter table listings add column if not exists rooms numeric;
alter table listings add column if not exists living_area integer;
alter table listings add column if not exists description text;
alter table listings add column if not exists tour_url text;
alter table listings add column if not exists berater text;
alter table listings add column if not exists activated_at timestamptz;
alter table listings add column if not exists sale_deadline_months integer not null default 4;

alter table profiles add column if not exists phone text;
alter table profiles add column if not exists birthdate date;

drop policy if exists "profiles_admin_update" on profiles;
create policy "profiles_admin_update" on profiles
  for update using (public.is_admin());

-- Die Rolle darf nur ein Admin ändern (oder der Server mit Service-Key bzw.
-- der SQL Editor). Ohne diese Sperre könnte ein angemeldeter Kunde über
-- "profiles_update_own" seine eigene Rolle auf 'admin' setzen.
create or replace function public.protect_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role
     and coalesce(auth.role(), '') in ('anon', 'authenticated')
     and not public.is_admin() then
    raise exception 'Die Rolle kann nur von einem Admin geändert werden.';
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_protect_role on profiles;
create trigger profiles_protect_role
  before update on profiles
  for each row execute function public.protect_profile_role();

-- ---------------------------------------------------------------------
-- listing_photos: Objektfotos (Dateien liegen im Storage-Bucket
-- "listing-photos", hier nur die öffentlichen URLs + Reihenfolge)
-- ---------------------------------------------------------------------
create table if not exists listing_photos (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references listings (id) on delete cascade,
  url text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

alter table listing_photos enable row level security;

drop policy if exists "listing_photos_public_read" on listing_photos;
create policy "listing_photos_public_read" on listing_photos
  for select using (true);

drop policy if exists "listing_photos_admin_write" on listing_photos;
create policy "listing_photos_admin_write" on listing_photos
  for all using (public.is_admin());

-- ---------------------------------------------------------------------
-- user_documents: vom Kunden selbst hochgeladene Unterlagen (Dateien im
-- privaten Bucket "kunden-dokumente" unter <user_id>/<dateiname>)
-- ---------------------------------------------------------------------
create table if not exists user_documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles (id) on delete cascade,
  name text not null,
  storage_path text not null,
  created_at timestamptz not null default now()
);

alter table user_documents enable row level security;

drop policy if exists "user_documents_own_or_admin" on user_documents;
create policy "user_documents_own_or_admin" on user_documents
  for all using (user_id = auth.uid() or public.is_admin());

-- ---------------------------------------------------------------------
-- Storage-Buckets + Zugriffsregeln
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('listing-photos', 'listing-photos', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('kunden-dokumente', 'kunden-dokumente', false)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('listing-dokumente', 'listing-dokumente', false)
on conflict (id) do nothing;

-- Objektfotos: alle dürfen lesen, nur Admin lädt hoch/löscht
drop policy if exists "storage_listing_photos_read" on storage.objects;
create policy "storage_listing_photos_read" on storage.objects
  for select using (bucket_id = 'listing-photos');

drop policy if exists "storage_listing_photos_insert" on storage.objects;
create policy "storage_listing_photos_insert" on storage.objects
  for insert with check (bucket_id = 'listing-photos' and public.is_admin());

drop policy if exists "storage_listing_photos_delete" on storage.objects;
create policy "storage_listing_photos_delete" on storage.objects
  for delete using (bucket_id = 'listing-photos' and public.is_admin());

-- Kundendokumente: Kunde nur im eigenen Ordner (<user_id>/...), Admin überall
drop policy if exists "storage_kunden_docs_select" on storage.objects;
create policy "storage_kunden_docs_select" on storage.objects
  for select using (
    bucket_id = 'kunden-dokumente'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
  );

drop policy if exists "storage_kunden_docs_insert" on storage.objects;
create policy "storage_kunden_docs_insert" on storage.objects
  for insert with check (
    bucket_id = 'kunden-dokumente'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
  );

drop policy if exists "storage_kunden_docs_delete" on storage.objects;
create policy "storage_kunden_docs_delete" on storage.objects
  for delete using (
    bucket_id = 'kunden-dokumente'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
  );

-- Verkaufsdossiers etc.: Dateien liegen im privaten Bucket
-- "listing-dokumente" unter <listing_id>/<dateiname>. Admin lädt hoch/
-- löscht, der verknüpfte Kunde darf seine eigenen Objektdokumente nur lesen.
drop policy if exists "storage_listing_dokumente_select" on storage.objects;
create policy "storage_listing_dokumente_select" on storage.objects
  for select using (
    bucket_id = 'listing-dokumente'
    and (
      public.is_admin()
      or exists (
        select 1 from listings l
        where l.id::text = (storage.foldername(name))[1]
          and l.owner_id = auth.uid()
      )
    )
  );

drop policy if exists "storage_listing_dokumente_insert" on storage.objects;
create policy "storage_listing_dokumente_insert" on storage.objects
  for insert with check (bucket_id = 'listing-dokumente' and public.is_admin());

drop policy if exists "storage_listing_dokumente_delete" on storage.objects;
create policy "storage_listing_dokumente_delete" on storage.objects
  for delete using (bucket_id = 'listing-dokumente' and public.is_admin());

-- ---------------------------------------------------------------------
-- listing_documents / listing_activity: Inhalte des Verkaufs-Cockpits
-- ---------------------------------------------------------------------
create table if not exists listing_documents (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references listings (id) on delete cascade,
  name text not null,
  url text not null,
  created_at timestamptz not null default now()
);

alter table listing_documents enable row level security;

drop policy if exists "listing_documents_owner_or_admin" on listing_documents;
create policy "listing_documents_owner_or_admin" on listing_documents
  for select using (
    exists (
      select 1 from listings l
      where l.id = listing_documents.listing_id
        and (l.owner_id = auth.uid() or exists (
          select 1 from profiles p where p.id = auth.uid() and p.role = 'admin'
        ))
    )
  );

drop policy if exists "listing_documents_admin_write" on listing_documents;
create policy "listing_documents_admin_write" on listing_documents
  for all using (
    public.is_admin()
  );

create table if not exists listing_activity (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references listings (id) on delete cascade,
  text text not null,
  created_at timestamptz not null default now()
);

alter table listing_activity enable row level security;

drop policy if exists "listing_activity_owner_or_admin" on listing_activity;
create policy "listing_activity_owner_or_admin" on listing_activity
  for select using (
    exists (
      select 1 from listings l
      where l.id = listing_activity.listing_id
        and (l.owner_id = auth.uid() or exists (
          select 1 from profiles p where p.id = auth.uid() and p.role = 'admin'
        ))
    )
  );

drop policy if exists "listing_activity_admin_write" on listing_activity;
create policy "listing_activity_admin_write" on listing_activity
  for all using (
    public.is_admin()
  );

-- ---------------------------------------------------------------------
-- leads: Formular-Einsendungen (Bewertungsanfrage, Kontakt, Zugang)
-- ---------------------------------------------------------------------
create table if not exists leads (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('contact', 'valuation', 'access_request')),
  name text not null,
  email text not null,
  phone text,
  message text,
  listing_id uuid references listings (id) on delete set null,
  created_at timestamptz not null default now()
);

alter table leads enable row level security;

-- Formulare auf der öffentlichen Website dürfen Leads anlegen, aber nicht lesen.
drop policy if exists "leads_public_insert" on leads;
create policy "leads_public_insert" on leads
  for insert with check (true);

drop policy if exists "leads_admin_select" on leads;
create policy "leads_admin_select" on leads
  for select using (
    public.is_admin()
  );

drop policy if exists "leads_admin_update" on leads;
create policy "leads_admin_update" on leads
  for update using (
    public.is_admin()
  );

-- CRM-Erweiterung: Status-Pipeline, Finanzierungs-Flag (interne Weiterleitung
-- an hypotheken-analyse.ch), Newsletter-Opt-in, freies Admin-Notizfeld.
alter table leads add column if not exists status text not null default 'neu'
  check (status in ('neu', 'kontaktiert', 'termin', 'abgeschlossen', 'irrelevant'));
alter table leads add column if not exists wants_financing boolean not null default false;
alter table leads add column if not exists newsletter_opt_in boolean not null default false;
alter table leads add column if not exists admin_note text;
alter table leads add column if not exists follow_up_at date;
alter table leads add column if not exists source text;

-- Portal-Status pro Inserat: manuelle Checkliste, wo ein Objekt bereits
-- geschaltet ist (keine echte API-Automatisierung ohne Portal-Zugangsdaten).
alter table listings add column if not exists posted_portals text[] not null default '{}';

-- Kontakthistorie pro Lead (Anrufe, Besuche, Notizen) - fürs "Heute"-Dashboard
-- und die Lead-Detailansicht im Admin.
create table if not exists lead_activity (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references leads (id) on delete cascade,
  type text not null default 'notiz' check (type in ('email', 'anruf', 'besuch', 'notiz')),
  text text not null,
  created_at timestamptz not null default now()
);

alter table lead_activity enable row level security;

drop policy if exists "lead_activity_admin_all" on lead_activity;
create policy "lead_activity_admin_all" on lead_activity
  for all using (public.is_admin());

-- ---------------------------------------------------------------------
-- newsletter_subscribers: eigenständige Newsletter-Anmeldungen (Footer etc.)
-- ---------------------------------------------------------------------
create table if not exists newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  source text,
  created_at timestamptz not null default now()
);

alter table newsletter_subscribers enable row level security;

drop policy if exists "newsletter_subscribers_public_insert" on newsletter_subscribers;
create policy "newsletter_subscribers_public_insert" on newsletter_subscribers
  for insert with check (true);

drop policy if exists "newsletter_subscribers_admin_select" on newsletter_subscribers;
create policy "newsletter_subscribers_admin_select" on newsletter_subscribers
  for select using (
    public.is_admin()
  );

-- ---------------------------------------------------------------------
-- Admin: Inserat per E-Mail direkt einem Kundenkonto zuweisen, ohne den
-- Supabase Table Editor zu öffnen. SECURITY DEFINER, weil auth.users sonst
-- nicht über die normale Client-API abfragbar ist - die Funktion prüft
-- selbst is_admin(), bevor sie etwas tut.
-- ---------------------------------------------------------------------
create or replace function public.admin_assign_listing_owner(p_listing_id uuid, p_customer_email text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid;
begin
  if not public.is_admin() then
    raise exception 'Nicht berechtigt.';
  end if;

  select id into v_user_id from auth.users where lower(email) = lower(p_customer_email) limit 1;

  if v_user_id is null then
    raise exception 'Kein Kundenkonto mit dieser E-Mail-Adresse gefunden. Der Kunde muss sich zuerst unter /login registrieren.';
  end if;

  update listings set owner_id = v_user_id where id = p_listing_id;
end;
$$;

grant execute on function public.admin_assign_listing_owner(uuid, text) to authenticated;

-- ---------------------------------------------------------------------
-- Admin: Liste aller registrierten Kundenkonten (mit E-Mail) abrufen, damit
-- im Admin-UI aus einer Liste statt blind per E-Mail zugewiesen werden kann.
-- SECURITY DEFINER aus demselben Grund wie oben (auth.users-Zugriff).
-- DROP zuerst noetig: Postgres erlaubt CREATE OR REPLACE nicht, wenn sich
-- die Rueckgabespalten (OUT-Parameter) einer Funktion aendern.
-- ---------------------------------------------------------------------
drop function if exists public.admin_list_customers();

create or replace function public.admin_list_customers()
returns table (id uuid, email text, full_name text, phone text, birthdate date, role text, created_at timestamptz)
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Nicht berechtigt.';
  end if;

  return query
    select p.id, u.email::text, p.full_name, p.phone, p.birthdate, p.role, p.created_at
    from public.profiles p
    join auth.users u on u.id = p.id
    order by p.created_at desc;
end;
$$;

grant execute on function public.admin_list_customers() to authenticated;

-- ---------------------------------------------------------------------
-- Verkaufs-Cockpit: Zähler + Aktivitäts-Log für öffentliche Inserat-
-- Interaktionen (Aufruf, 3D-Rundgang, Exposé-Download, Besichtigungs-
-- anfrage). SECURITY DEFINER, weil anonyme Besucher sonst wegen RLS
-- nichts in listings/listing_activity schreiben dürften - jede Funktion
-- tut nur genau einen Zähler-Increment + optional einen Activity-Eintrag.
-- ---------------------------------------------------------------------
create or replace function public.log_listing_view(p_listing_id uuid)
returns void
language sql
security definer
set search_path = public
as $$
  update listings set views = views + 1 where id = p_listing_id;
$$;

grant execute on function public.log_listing_view(uuid) to anon, authenticated;

create or replace function public.log_listing_tour_view(p_listing_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update listings set tour_views = tour_views + 1 where id = p_listing_id;
  insert into listing_activity (listing_id, text) values (p_listing_id, '3D-Rundgang angesehen');
end;
$$;

grant execute on function public.log_listing_tour_view(uuid) to anon, authenticated;

create or replace function public.log_listing_expose_download(p_listing_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update listings set expose_downloads = expose_downloads + 1 where id = p_listing_id;
  insert into listing_activity (listing_id, text) values (p_listing_id, 'Exposé heruntergeladen');
end;
$$;

grant execute on function public.log_listing_expose_download(uuid) to anon, authenticated;

create or replace function public.log_listing_viewing_request(p_listing_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update listings set viewing_requests = viewing_requests + 1 where id = p_listing_id;
  insert into listing_activity (listing_id, text) values (p_listing_id, 'Neue Besichtigungsanfrage erhalten');
end;
$$;

grant execute on function public.log_listing_viewing_request(uuid) to anon, authenticated;

-- ---------------------------------------------------------------------
-- berater: wer in den Auswahlfeldern (Inserat, Akquise-E-Mail) zur
-- Verfügung steht - admin-gepflegt statt fest im Code verdrahtet.
-- ---------------------------------------------------------------------
create table if not exists berater (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now()
);

alter table berater enable row level security;

drop policy if exists "berater_admin_all" on berater;
create policy "berater_admin_all" on berater
  for all using (public.is_admin());

insert into berater (name) values ('Ruedi'), ('Kim'), ('Gregy')
on conflict (name) do nothing;

-- ---------------------------------------------------------------------
-- customers: die eigentliche Kunden-CRM-Akte - bewusst getrennt von
-- profiles/auth.users, weil nicht jeder Kunde (noch) einen Portal-Login
-- hat. portal_user_id wird erst gesetzt, sobald jemand eingeladen wurde
-- und sich angemeldet hat. listing_id verknüpft die Akte optional mit
-- einem Inserat (Verkäufer) - ein Kunde ohne Inserat ist ein Neukunde/
-- Käufer-Interessent.
-- ---------------------------------------------------------------------
create table if not exists customers (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text,
  phone text,
  address text,
  language text not null default 'Deutsch',
  typ text not null default 'neukunde' check (typ in ('neukunde', 'bestand', 'ex')),
  ziel text check (ziel in ('verkaufen', 'kaufen') or ziel is null),
  berater text,
  notes text,
  follow_up_at date,
  listing_id uuid references listings (id) on delete set null,
  portal_user_id uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

-- Suchprofil für Käufer (nur relevant, wenn ziel = 'kaufen') - Basis fürs
-- automatische Matching gegen aktive Inserate.
alter table customers add column if not exists budget_min integer;
alter table customers add column if not exists budget_max integer;
alter table customers add column if not exists wunsch_ort text;
alter table customers add column if not exists objekt_typ text;
alter table customers add column if not exists zimmer_min numeric;
alter table customers add column if not exists wohnflaeche_min integer;

alter table customers enable row level security;

drop policy if exists "customers_admin_all" on customers;
create policy "customers_admin_all" on customers
  for all using (public.is_admin());

create table if not exists customer_activity (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references customers (id) on delete cascade,
  type text not null default 'notiz',
  text text not null,
  created_at timestamptz not null default now()
);

alter table customer_activity enable row level security;

drop policy if exists "customer_activity_admin_all" on customer_activity;
create policy "customer_activity_admin_all" on customer_activity
  for all using (public.is_admin());

-- ---------------------------------------------------------------------
-- termine: eigene Termine (Erstgespräch, Besichtigung, Notartermin...),
-- getrennt vom extern eingebetteten Google-Kalender - erscheinen in
-- Heute, Dashboard und auf der Kalender-Seite.
-- ---------------------------------------------------------------------
create table if not exists termine (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  type text not null default 'besichtigung' check (type in ('erstgespraech', 'besichtigung', 'notartermin', 'sonstiges')),
  starts_at timestamptz not null,
  customer_id uuid references customers (id) on delete set null,
  listing_id uuid references listings (id) on delete set null,
  berater text,
  notes text,
  created_at timestamptz not null default now()
);

alter table termine enable row level security;

drop policy if exists "termine_admin_all" on termine;
create policy "termine_admin_all" on termine
  for all using (public.is_admin());

-- ---------------------------------------------------------------------
-- email_templates: eigene Mailvorlagen (Nachfassen, Unterlagen,
-- Hypotheken-Analyse ...) mit Platzhaltern wie {vorname} oder {objekt}.
-- follow_up_days setzt beim Versand automatisch die Wiedervorlage.
-- ---------------------------------------------------------------------
create table if not exists email_templates (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null default 'Allgemein',
  subject text not null,
  body text not null,
  follow_up_days integer check (follow_up_days is null or follow_up_days between 1 and 365),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table email_templates enable row level security;

drop policy if exists "email_templates_admin_all" on email_templates;
create policy "email_templates_admin_all" on email_templates
  for all using (public.is_admin());

-- ---------------------------------------------------------------------
-- Um dich selbst zum Admin zu machen: nach dem ersten Signup unter
-- /admin/login (der Signup legt automatisch ein Kundenprofil an) hier
-- deine E-Mail eintragen und ausführen:
--
-- update profiles set role = 'admin'
-- where id = (select id from auth.users where email = 'DEINE-EMAIL@example.com');
-- ---------------------------------------------------------------------

-- ---------------------------------------------------------------------
-- customer_plans: «Mein Immobilienplan» im Kundenportal. Jede Person
-- pflegt ihr Suchprofil, den Finanzierungs-Check, Favoriten und den
-- Versicherungs-Check selbst. Das Suchprofil wird zusätzlich in die
-- CRM-Kundenakte (customers) übernommen, damit Käufer-Radar, Matching
-- und Käufer-Alarm es kennen.
-- ---------------------------------------------------------------------
create table if not exists customer_plans (
  user_id uuid primary key references auth.users (id) on delete cascade,
  kauf_zeitpunkt text,
  wunsch_ort text,
  objekt_typ text,
  zimmer_min numeric,
  budget_max integer,
  alarm_opt_in boolean not null default false,
  finanz jsonb,
  versicherung jsonb,
  favorites uuid[] not null default '{}',
  updated_at timestamptz not null default now()
);

alter table customer_plans enable row level security;

drop policy if exists "customer_plans_own_or_admin" on customer_plans;
create policy "customer_plans_own_or_admin" on customer_plans
  for all using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());

alter table customers add column if not exists kauf_zeitpunkt text;
alter table customers add column if not exists alarm_opt_in boolean not null default false;

-- Käufer-Alarm: welches Objekt wurde schon an wen gemeldet (keine Doppel-Mails)
create table if not exists listing_alerts (
  listing_id uuid not null references listings (id) on delete cascade,
  customer_id uuid not null references customers (id) on delete cascade,
  sent_at timestamptz not null default now(),
  primary key (listing_id, customer_id)
);

alter table listing_alerts enable row level security;

drop policy if exists "listing_alerts_admin_all" on listing_alerts;
create policy "listing_alerts_admin_all" on listing_alerts
  for all using (public.is_admin());

-- ---------------------------------------------------------------------
-- Kundenrollen (mehrere möglich) und Herkunft aus einem Lead, dazu die
-- gespeicherten Einrichtungen aus dem Grundriss-Planer.
-- ---------------------------------------------------------------------
alter table customers add column if not exists rollen text[] not null default '{}';
alter table customers add column if not exists source_lead_id uuid references leads (id) on delete set null;
alter table customers add column if not exists quelle text;
alter table customer_plans add column if not exists layouts jsonb not null default '{}';

-- ---------------------------------------------------------------------
-- Off-Market-Vorverkauf, Finanzierungs-Pass, Wertmonitor,
-- Hypothekenwächter und Besichtigungsfeedback
-- ---------------------------------------------------------------------

-- Off-Market: bis zu diesem Zeitpunkt sehen nur angemeldete Käufer das Objekt.
alter table listings add column if not exists offmarket_until timestamptz;

-- Finanzierungs-Pass: vorgeprüft (Selbst-Check im Portal) oder bestätigt (HypoCasa)
alter table customers add column if not exists finanz_status text
  check (finanz_status in ('vorgeprueft', 'bestaetigt') or finanz_status is null);
alter table customers add column if not exists finanz_max integer;

-- Hypothekenwächter
alter table customers add column if not exists hypo_ablauf date;
alter table customers add column if not exists hypo_betrag integer;
alter table customers add column if not exists hypo_zins numeric;
alter table customers add column if not exists hypo_bank text;
alter table customers add column if not exists hypo_erinnert_at timestamptz;

-- Wertmonitor: Angaben zum eigenen Objekt plus letzter Versand
alter table customers add column if not exists wertmonitor jsonb;
alter table customer_plans add column if not exists eigentum jsonb;

-- Feedback nach der Besichtigung (per Link über WhatsApp, Instagram oder QR)
create table if not exists viewing_feedback (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references listings (id) on delete cascade,
  name text,
  rating int check (rating between 1 and 5),
  preis text check (preis in ('zu_tief', 'passt', 'zu_hoch') or preis is null),
  interesse text check (interesse in ('ja', 'vielleicht', 'nein') or interesse is null),
  positiv text,
  negativ text,
  kanal text,
  created_at timestamptz not null default now()
);

alter table viewing_feedback enable row level security;

drop policy if exists "viewing_feedback_public_insert" on viewing_feedback;
create policy "viewing_feedback_public_insert" on viewing_feedback
  for insert with check (true);

drop policy if exists "viewing_feedback_owner_or_admin_select" on viewing_feedback;
create policy "viewing_feedback_owner_or_admin_select" on viewing_feedback
  for select using (
    public.is_admin()
    or exists (select 1 from listings l where l.id = listing_id and l.owner_id = auth.uid())
  );

drop policy if exists "viewing_feedback_admin_delete" on viewing_feedback;
create policy "viewing_feedback_admin_delete" on viewing_feedback
  for delete using (public.is_admin());

-- ---------------------------------------------------------------------
-- Zinsbarometer: Richtzinsen, im Admin gepflegt, öffentlich lesbar
-- ---------------------------------------------------------------------
create table if not exists zinssaetze (
  laufzeit text primary key,
  zins numeric not null,
  vorwoche numeric,
  updated_at timestamptz not null default now()
);

-- Laufzeiten: SARON, 3, 5, 7 und 10 Jahre fest (auch für bestehende Tabellen)
alter table zinssaetze drop constraint if exists zinssaetze_laufzeit_check;
alter table zinssaetze add constraint zinssaetze_laufzeit_check check (laufzeit in ('saron', '2', '3', '5', '7', '10'));

alter table zinssaetze enable row level security;

drop policy if exists "zinssaetze_public_read" on zinssaetze;
create policy "zinssaetze_public_read" on zinssaetze
  for select using (true);

drop policy if exists "zinssaetze_admin_write" on zinssaetze;
create policy "zinssaetze_admin_write" on zinssaetze
  for all using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------
-- Leads archivieren (Fakes, Tests, anderweitig erledigt) und löschen
-- ---------------------------------------------------------------------
alter table leads add column if not exists archived_at timestamptz;

drop policy if exists "leads_admin_delete" on leads;
create policy "leads_admin_delete" on leads
  for delete using (public.is_admin());

-- ---------------------------------------------------------------------
-- Mietobjekte: Inserate zum Verkauf oder zur Miete (Preis = Miete/Monat)
-- ---------------------------------------------------------------------
alter table listings add column if not exists offer_type text not null default 'kauf'
  check (offer_type in ('kauf', 'miete'));

-- ---------------------------------------------------------------------
-- Objekt-Eckdaten: Verfügbar ab, Badezimmer, Etage, Baujahr, Renovation,
-- Highlights und Merkmale für die öffentliche Objektseite
-- ---------------------------------------------------------------------
alter table listings add column if not exists details jsonb not null default '{}'::jsonb;

-- ---------------------------------------------------------------------
-- Rollen: Partner (role 'admin') sehen alles; Mitarbeitende (role
-- 'mitarbeiter') sehen nur, was ihrem Berater-Namen zugeteilt ist.
-- Sicher mehrfach ausführbar.
-- ---------------------------------------------------------------------
alter table profiles drop constraint if exists profiles_role_check;
alter table profiles add constraint profiles_role_check check (role in ('customer', 'admin', 'mitarbeiter'));
alter table profiles add column if not exists berater_name text;
alter table leads add column if not exists berater text;

create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role in ('admin', 'mitarbeiter'));
$$;

create or replace function public.my_berater()
returns text language sql stable security definer set search_path = public as $$
  select berater_name from profiles where id = auth.uid() and role = 'mitarbeiter';
$$;

-- Leads: nur zugeteilte
drop policy if exists "leads_staff_select" on leads;
create policy "leads_staff_select" on leads for select using (public.my_berater() is not null and berater = public.my_berater());
drop policy if exists "leads_staff_update" on leads;
create policy "leads_staff_update" on leads for update
  using (public.my_berater() is not null and berater = public.my_berater())
  with check (berater = public.my_berater());

drop policy if exists "lead_activity_staff" on lead_activity;
create policy "lead_activity_staff" on lead_activity for all
  using (exists (select 1 from leads l where l.id = lead_id and l.berater = public.my_berater()))
  with check (exists (select 1 from leads l where l.id = lead_id and l.berater = public.my_berater()));

-- Kunden: nur zugeteilte
drop policy if exists "customers_staff_select" on customers;
create policy "customers_staff_select" on customers for select using (public.my_berater() is not null and berater = public.my_berater());
drop policy if exists "customers_staff_insert" on customers;
create policy "customers_staff_insert" on customers for insert with check (berater = public.my_berater());
drop policy if exists "customers_staff_update" on customers;
create policy "customers_staff_update" on customers for update
  using (public.my_berater() is not null and berater = public.my_berater())
  with check (berater = public.my_berater());

drop policy if exists "customer_activity_staff" on customer_activity;
create policy "customer_activity_staff" on customer_activity for all
  using (exists (select 1 from customers c where c.id = customer_id and c.berater = public.my_berater()))
  with check (exists (select 1 from customers c where c.id = customer_id and c.berater = public.my_berater()));

-- Portal-Angaben (Finanzierung, Eigentum, Versicherung) nur bei eigenen Kunden
drop policy if exists "customer_plans_staff_select" on customer_plans;
create policy "customer_plans_staff_select" on customer_plans for select
  using (exists (select 1 from customers c where c.portal_user_id = customer_plans.user_id and c.berater = public.my_berater()));

-- Objekte: alle sehen (ohne Eigentümerdaten, die liegen bei den Kunden), nur eigene bearbeiten
drop policy if exists "listings_staff_select" on listings;
create policy "listings_staff_select" on listings for select using (public.is_staff());
drop policy if exists "listings_staff_insert" on listings;
create policy "listings_staff_insert" on listings for insert with check (public.my_berater() is not null and berater = public.my_berater());
drop policy if exists "listings_staff_update" on listings;
create policy "listings_staff_update" on listings for update
  using (public.my_berater() is not null and berater = public.my_berater())
  with check (berater = public.my_berater());

drop policy if exists "listing_photos_staff_write" on listing_photos;
create policy "listing_photos_staff_write" on listing_photos for all
  using (exists (select 1 from listings l where l.id = listing_id and l.berater = public.my_berater()))
  with check (exists (select 1 from listings l where l.id = listing_id and l.berater = public.my_berater()));

drop policy if exists "storage_listing_photos_staff_insert" on storage.objects;
create policy "storage_listing_photos_staff_insert" on storage.objects
  for insert with check (bucket_id = 'listing-photos' and public.my_berater() is not null);

-- Termine: Firmenkalender für alle im Team, ändern nur eigene
drop policy if exists "termine_staff_select" on termine;
create policy "termine_staff_select" on termine for select using (public.is_staff());
drop policy if exists "termine_staff_write" on termine;
create policy "termine_staff_write" on termine for insert with check (berater = public.my_berater());
drop policy if exists "termine_staff_delete" on termine;
create policy "termine_staff_delete" on termine for delete using (public.my_berater() is not null and berater = public.my_berater());

-- Berater-Namen für Auswahllisten
drop policy if exists "berater_staff_select" on berater;
create policy "berater_staff_select" on berater for select using (public.is_staff());

-- Abschluss pro Objekt (vertraulich, nicht öffentlich): Verkaufspreis,
-- Provision, Eigenakquise. Basis für die Mitarbeiter-Übersicht.
create table if not exists listing_deals (
  listing_id uuid primary key references listings (id) on delete cascade,
  sold_price integer,
  commission_pct numeric,
  sold_at date,
  self_acquired boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table listing_deals enable row level security;
drop policy if exists "listing_deals_admin_all" on listing_deals;
create policy "listing_deals_admin_all" on listing_deals for all using (public.is_admin());
drop policy if exists "listing_deals_staff_own" on listing_deals;
create policy "listing_deals_staff_own" on listing_deals for select
  using (exists (select 1 from listings l where l.id = listing_id and l.berater = public.my_berater()));

-- ---------------------------------------------------------------------
-- Meine Versicherungen im Kundenportal: Policen pro Kunde (PDF im Bucket
-- kunden-dokumente). Kunde sieht und pflegt seine eigenen, Partner alle,
-- Mitarbeitende die ihrer Kunden.
-- ---------------------------------------------------------------------
create table if not exists customer_policies (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  sparte text not null,
  versicherer text,
  policennummer text,
  praemie_jahr numeric,
  ablauf date,
  kuendigungsfrist_monate integer,
  deckung text,
  storage_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table customer_policies enable row level security;
drop policy if exists "customer_policies_own" on customer_policies;
create policy "customer_policies_own" on customer_policies for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "customer_policies_admin" on customer_policies;
create policy "customer_policies_admin" on customer_policies for all using (public.is_admin());
drop policy if exists "customer_policies_staff_select" on customer_policies;
create policy "customer_policies_staff_select" on customer_policies for select
  using (exists (select 1 from customers c where c.portal_user_id = customer_policies.user_id and c.berater = public.my_berater()));

-- ---------------------------------------------------------------------
-- Nachfassen: Feedback-Mail nach Besichtigung nur einmal pro Termin
-- ---------------------------------------------------------------------
alter table termine add column if not exists feedback_sent_at timestamptz;

-- ---------------------------------------------------------------------
-- Karriere: Anstellungsart pro Berater/in und Erträge aus Versicherungen
-- und Hypotheken. Mitarbeitende erfassen ihre eigenen, ein Partner
-- bestätigt sie; erst bestätigte zählen für die Leistungsstaffel.
-- ---------------------------------------------------------------------
alter table berater add column if not exists anstellung text not null default 'freelancer'
  check (anstellung in ('freelancer', 'angestellt'));

create table if not exists staff_ertraege (
  id uuid primary key default gen_random_uuid(),
  berater text not null,
  art text not null check (art in ('versicherung', 'hypothek')),
  kunde text,
  volumen_chf numeric,
  ertrag_chf numeric,
  abgeschlossen_am date not null default current_date,
  notiz text,
  bestaetigt_am timestamptz,
  created_at timestamptz not null default now()
);
alter table staff_ertraege enable row level security;
drop policy if exists "staff_ertraege_admin_all" on staff_ertraege;
create policy "staff_ertraege_admin_all" on staff_ertraege for all using (public.is_admin());
drop policy if exists "staff_ertraege_staff_select" on staff_ertraege;
create policy "staff_ertraege_staff_select" on staff_ertraege for select
  using (public.my_berater() is not null and berater = public.my_berater());
drop policy if exists "staff_ertraege_staff_insert" on staff_ertraege;
create policy "staff_ertraege_staff_insert" on staff_ertraege for insert
  with check (public.my_berater() is not null and berater = public.my_berater() and bestaetigt_am is null);
drop policy if exists "staff_ertraege_staff_delete" on staff_ertraege;
create policy "staff_ertraege_staff_delete" on staff_ertraege for delete
  using (public.my_berater() is not null and berater = public.my_berater() and bestaetigt_am is null);

-- ---------------------------------------------------------------------
-- Bringer: wer ein Objekt gebracht hat, erhält 20 % der Provision.
-- Mitarbeitende sehen auch Abschlüsse, bei denen sie Bringer sind.
-- ---------------------------------------------------------------------
alter table listing_deals add column if not exists bringer text;
update listing_deals d set bringer = l.berater
  from listings l
  where l.id = d.listing_id and d.self_acquired and d.bringer is null;
drop policy if exists "listing_deals_staff_own" on listing_deals;
create policy "listing_deals_staff_own" on listing_deals for select
  using (
    bringer = public.my_berater()
    or exists (select 1 from listings l where l.id = listing_id and l.berater = public.my_berater())
  );

-- ---------------------------------------------------------------------
-- Verkaufsmandat online unterschreiben: NoviDom legt das Mandat ins
-- Kundenportal, der Kunde unterschreibt dort (Name, Unterschrift, Häkchen).
-- Unterschreiben läuft nur über /api/mandat/unterschreiben (Service-Key),
-- Kunden können ihr Mandat nur lesen. Das PDF liegt unter mandate/<user>/
-- im Bucket kunden-dokumente und wird nur per befristetem Link gezeigt.
-- ---------------------------------------------------------------------
create table if not exists mandate (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  customer_id uuid references customers (id) on delete set null,
  listing_id uuid references listings (id) on delete set null,
  berater text,
  objekt text not null,
  preis_chf integer,
  provision_pct numeric,
  provision_min_chf integer,
  laufzeit_monate integer not null default 6,
  exklusiv boolean not null default true,
  vereinbarungen text,
  storage_path text,
  status text not null default 'offen' check (status in ('offen', 'unterschrieben', 'zurueckgezogen')),
  created_at timestamptz not null default now(),
  signed_at timestamptz,
  signed_name text,
  signed_ip text,
  signed_ua text,
  signed_hash text,
  signatur_png text
);
alter table mandate enable row level security;
drop policy if exists "mandate_own_select" on mandate;
create policy "mandate_own_select" on mandate for select using (user_id = auth.uid());
drop policy if exists "mandate_admin_all" on mandate;
create policy "mandate_admin_all" on mandate for all using (public.is_admin());
drop policy if exists "mandate_staff_select" on mandate;
create policy "mandate_staff_select" on mandate for select
  using (public.my_berater() is not null and berater = public.my_berater());

-- ---------------------------------------------------------------------
-- Verkauf im Portal: Benachrichtigungen, Push, Kaufangebote,
-- Preisvorschläge und Besichtigungen für Verkäufer.
-- Verkäufer lesen Angebote und Preisvorschläge ihres Objekts; antworten
-- läuft über /api/verkauf/* mit dem Service-Key. Termine sehen Verkäufer
-- nur über den Server (ohne Namen oder Notizen der Interessenten).
-- ---------------------------------------------------------------------
alter table profiles add column if not exists portal_notified_at timestamptz;

create table if not exists push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);
alter table push_subscriptions enable row level security;
drop policy if exists "push_subscriptions_own" on push_subscriptions;
create policy "push_subscriptions_own" on push_subscriptions for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create table if not exists kaufangebote (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references listings (id) on delete cascade,
  betrag_chf integer not null,
  kaeufer text,
  finanzierung text,
  bedingungen text,
  gueltig_bis date,
  status text not null default 'neu' check (status in ('neu', 'angenommen', 'abgelehnt', 'gegenangebot', 'zurueckgezogen')),
  gegen_chf integer,
  antwort text,
  beantwortet_at timestamptz,
  created_at timestamptz not null default now()
);
alter table kaufangebote enable row level security;
drop policy if exists "kaufangebote_admin_all" on kaufangebote;
create policy "kaufangebote_admin_all" on kaufangebote for all using (public.is_admin());
drop policy if exists "kaufangebote_staff" on kaufangebote;
create policy "kaufangebote_staff" on kaufangebote for all
  using (exists (select 1 from listings l where l.id = listing_id and l.berater = public.my_berater()))
  with check (exists (select 1 from listings l where l.id = listing_id and l.berater = public.my_berater()));
drop policy if exists "kaufangebote_owner_select" on kaufangebote;
create policy "kaufangebote_owner_select" on kaufangebote for select
  using (exists (select 1 from listings l where l.id = listing_id and l.owner_id = auth.uid()));

create table if not exists preisvorschlaege (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references listings (id) on delete cascade,
  alt_chf integer,
  neu_chf integer not null,
  begruendung text,
  status text not null default 'offen' check (status in ('offen', 'freigegeben', 'abgelehnt', 'zurueckgezogen')),
  antwort text,
  beantwortet_at timestamptz,
  created_at timestamptz not null default now()
);
alter table preisvorschlaege enable row level security;
drop policy if exists "preisvorschlaege_admin_all" on preisvorschlaege;
create policy "preisvorschlaege_admin_all" on preisvorschlaege for all using (public.is_admin());
drop policy if exists "preisvorschlaege_staff" on preisvorschlaege;
create policy "preisvorschlaege_staff" on preisvorschlaege for all
  using (exists (select 1 from listings l where l.id = listing_id and l.berater = public.my_berater()))
  with check (exists (select 1 from listings l where l.id = listing_id and l.berater = public.my_berater()));
drop policy if exists "preisvorschlaege_owner_select" on preisvorschlaege;
create policy "preisvorschlaege_owner_select" on preisvorschlaege for select
  using (exists (select 1 from listings l where l.id = listing_id and l.owner_id = auth.uid()));

alter table termine add column if not exists verkaeufer_status text check (verkaeufer_status in ('bestaetigt', 'passt_nicht'));
alter table termine add column if not exists verkaeufer_notiz text;
alter table termine add column if not exists verkaeufer_at timestamptz;

-- ---------------------------------------------------------------------
-- Hypotheken-Cockpit: Tranchen des Kunden im Kundenportal (eigene Angaben
-- des Kunden, Lesen und Schreiben über customer_plans_own_or_admin).
-- ---------------------------------------------------------------------
alter table customer_plans add column if not exists hypotheken jsonb;

-- ---------------------------------------------------------------------
-- Willkommens-Mail: einmal nach der Registrierung (beim ersten Portal-Besuch)
-- ---------------------------------------------------------------------
alter table profiles add column if not exists welcome_sent_at timestamptz;

-- ---------------------------------------------------------------------
-- Nachrichten im Kundenportal: Kunde schreibt seinem Berater, das Team
-- antwortet im Admin unter «Nachrichten». Kunden lesen und schreiben nur
-- ihre eigenen (und nur als «kunde»), Antworten des Teams laufen über den
-- Server (/api/admin/nachrichten).
-- ---------------------------------------------------------------------
create table if not exists nachrichten (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  von text not null check (von in ('kunde', 'team')),
  text text not null check (char_length(text) between 1 and 4000),
  absender text,
  gelesen_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists nachrichten_user_idx on nachrichten (user_id, created_at);
alter table nachrichten enable row level security;
drop policy if exists "nachrichten_staff_all" on nachrichten;
create policy "nachrichten_staff_all" on nachrichten for all using (public.is_staff()) with check (public.is_staff());
drop policy if exists "nachrichten_own_select" on nachrichten;
create policy "nachrichten_own_select" on nachrichten for select using (user_id = auth.uid());
drop policy if exists "nachrichten_own_insert" on nachrichten;
create policy "nachrichten_own_insert" on nachrichten for insert with check (user_id = auth.uid() and von = 'kunde');

-- ---------------------------------------------------------------------
-- 2-Faktor-Login auch in der Datenbank: Wer einen zweiten Faktor
-- eingerichtet hat, bekommt Admin- und Teamrechte nur mit bestätigtem Code
-- (Stufe aal2). Konten ohne Faktor sind nicht betroffen, niemand wird
-- ausgesperrt. Die Funktionen ersetzen die Versionen weiter oben.
-- ---------------------------------------------------------------------
create or replace function public.mfa_ok()
returns boolean language sql stable security definer set search_path = public, auth as $$
  select coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2'
      or not exists (select 1 from auth.mfa_factors f where f.user_id = auth.uid() and f.status = 'verified');
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin') and public.mfa_ok();
$$;

create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role in ('admin', 'mitarbeiter')) and public.mfa_ok();
$$;

create or replace function public.my_berater()
returns text language sql stable security definer set search_path = public as $$
  select berater_name from profiles where id = auth.uid() and role = 'mitarbeiter' and public.mfa_ok();
$$;

-- ---------------------------------------------------------------------
-- Masterplan im CRM: Ziele (Kennzahlen mit Zielwert) und Aufgaben mit
-- Phase, Verantwortung, Termin, Status und Fortschritt. Das ganze Team liest
-- und bearbeitet, Kunden sehen nichts.
-- ---------------------------------------------------------------------
create table if not exists masterplan (
  id uuid primary key default gen_random_uuid(),
  art text not null default 'aufgabe' check (art in ('aufgabe', 'kennzahl')),
  phase text not null default 'Fundament',
  titel text not null,
  details text,
  verantwortlich text,
  faellig date,
  status text not null default 'offen' check (status in ('offen', 'laeuft', 'erledigt')),
  fortschritt integer not null default 0 check (fortschritt between 0 and 100),
  kennzahl text,
  zielwert integer,
  sort integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table masterplan enable row level security;
drop policy if exists "masterplan_staff_all" on masterplan;
create policy "masterplan_staff_all" on masterplan for all using (public.is_staff()) with check (public.is_staff());
