-- Schéma cœur : users (+ status), companies, partners, employees,
-- partner_validations, transactions, session.
-- audit_log arrive dans une migration séparée (audit_log.sql) — c'est une
-- vraie table nouvelle, pas une évolution d'une table existante.
-- Catégorie partenaire (partner_category) et région (french_region) sont
-- des enums fixes, pas des tables — la liste est courte et arrêtée par le
-- cahier des charges, pas besoin d'une table éditable pour ça.

create extension if not exists "pgcrypto";

create type user_role as enum ('employee', 'partner', 'admin');
create type user_status as enum ('active', 'suspended');
create type partner_status as enum ('pending', 'approved', 'rejected', 'archived');
create type transaction_type as enum ('debit', 'credit');
create type french_region as enum ('Auvergne-Rhône-Alpes', 'Bourgogne-Franche-Comté', 'Bretagne',
                            'Centre-Val de Loire', 'Corse', 'Grand Est', 'Hauts-de-France', 'Île-de-France',
                            'Normandie', 'Nouvelle-Aquitaine', 'Occitanie', 'Pays de la Loire',
                            'Provence-Alpes-Côte d''Azur', 'Guadeloupe', 'Guyane', 'Martinique', 'La Réunion', 'Mayotte');
create type partner_category as enum ('Restauration', 'Alimentation', 'Culture', 'Santé', 'Mobilité', 'Sport');

create table users (
  id            uuid primary key default gen_random_uuid(),
  email         text not null unique,
  password_hash text not null,
  role          user_role not null,
  user_status   user_status not null default 'active',
  created_at    timestamptz not null default now()
);

create table companies (
  company_id   uuid primary key default gen_random_uuid(),
  siren        char(9) not null unique,
  company_name text not null,
  created_at   timestamptz not null default now()
);

create table partners (
  user_id             uuid primary key references users (id) on delete cascade,
  company_id          uuid not null references companies (company_id) on delete cascade,
  company_name        text not null,
  company_tag         text,
  company_description text not null,
  location             french_region not null,
  siren               char(9) not null unique,
  social_purpose       text not null,
  partners_status     partner_status not null default 'pending',
  category             partner_category not null
);

create table employees (
  user_id         uuid primary key references users (id) on delete cascade,
  first_name      text not null,
  last_name       text not null,
  employer_id     uuid not null references companies (company_id) on delete cascade,
  employee_status partner_status not null default 'pending'
);

create index employees_employer_id_idx on employees (employer_id);

create table partner_validations (
  id         uuid primary key default gen_random_uuid(),
  partner_id uuid references partners (user_id) on delete cascade,
  agent_id   uuid not null references users (id),
  decision   partner_status not null check (decision in ('approved', 'rejected')),
  motif      text not null,
  decided_at timestamptz not null default now()
);

create table transactions (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references employees (user_id),
  partner_id uuid references partners (user_id),
  amount_cents bigint not null check (amount_cents > 0),
  type transaction_type not null,
  created_at timestamptz not null default now(),
  qr_jti uuid unique
);

create index transactions_employee_id_idx on transactions (employee_id);
create index transactions_partner_id_idx on transactions (partner_id);

-- Mode dégradé (cahier des charges V1.0) : un code à 8 chiffres, saisissable
-- à la main si le QR ne peut pas être scanné. Même jti, même fenêtre de
-- validité, même usage unique que le QR — pas un second mécanisme de
-- sécurité, juste une autre façon d'identifier la même session de paiement.
create table qr_codes (
  jti         uuid primary key,
  employee_id uuid not null references employees (user_id) on delete cascade,
  code        char(8) not null unique,
  expires_at  timestamptz not null
);

create table session (
  sid    varchar not null collate "default" primary key,
  sess   json not null,
  expire timestamp(6) not null
);

create index idx_session_expire on session (expire);
