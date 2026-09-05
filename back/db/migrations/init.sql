create extension if not exists "pgcrypto";

create type user_role as enum ('employee', 'partner', 'admin');
create type user_status as enum ('active', 'suspended');
create type partner_status as enum ('pending', 'approved', 'rejected');

create table users (
  id            uuid primary key default gen_random_uuid(),
  email         text not null unique,
  password_hash text not null,
  role          user_role not null,
  user_status   user_status not null default 'active',
  created_at    timestamptz not null default now()
);

create table partners (
  user_id             uuid primary key references users (id) on delete cascade,
  company_name        text not null,
  company_tag         text,
  company_description  text not null,
  company_location     text not null,
  siren               char(9) not null unique,
  objet_social        text not null,
  partners_status     partner_status not null default 'pending'
);

create table employees (
  user_id         uuid primary key references users (id) on delete cascade,
  first_name      text not null,
  last_name       text not null,
  partner_id      uuid not null references partners (user_id) on delete cascade,
  employee_status partner_status not null default 'pending'
);

create table partner_validations (
  id         uuid primary key default gen_random_uuid(),
  partner_id uuid references partners (user_id) on delete cascade,
  agent_id   uuid not null references users (id),
  decision   partner_status not null check (decision in ('approved', 'rejected')),
  motif      text not null,
  decided_at timestamptz not null default now()
);

create table session (
  sid    varchar not null collate "default" primary key,
  sess   json not null,
  expire timestamp(6) not null
);

create index idx_session_expire on session (expire);
