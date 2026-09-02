create extension if not exists "pgcrypto";

create type user_role as enum ('employee', 'partner', 'admin');
create type partner_status as enum ('pending', 'approved', 'rejected');
create type transaction_type as enum ('credit', 'debit');

create table users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  password_hash text not null,
  role user_role not null,
  created_at timestamptz not null default now()
);

create table employees (
  user_id uuid primary key references users (id) on delete cascade,
  employer_name text not null,
  balance_cents bigint not null default 0 check (balance_cents >= 0)
);

create table partners (
  user_id uuid primary key references users (id) on delete cascade,
  company_name text not null,
  company_tag text,
  company_description text not null,
  company_location text not null,
  siren char(9) not null,
  objet_social text not null,
  status partner_status not null default 'pending'
);

create table partner_validations (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid references partners (user_id) on delete cascade,
  agent_id uuid not null references users (id),
  decision partner_status not null check (decision in ('approved', 'rejected')),
  motif text not null,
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

-- Table attendue par connect-pg-simple (express-session).
create table session (
  sid varchar not null collate "default" primary key,
  sess json not null,
  expire timestamp(6) not null
);

create index idx_session_expire on session (expire);
