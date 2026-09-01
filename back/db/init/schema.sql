create extension if not exists "pgcrypto";

create type user_role as enum ('employee', 'partner', 'admin');
create type partner_status as enum ('pending', 'approved', 'rejected');
create type transaction_status as enum ('pending', 'validated', 'cancelled');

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
    balance_cents bigint not null default 0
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
    partner_id uuid not null references partners (user_id) on delete cascade,
    agent_id uuid not null references users (id),
    decision partner_status not null check (decision in ('approved', 'rejected')),
    motif text not null,
    decided_at timestamptz not null default now()
);

create table transactions (
    id uuid primary key default gen_random_uuid(),
    employee_id uuid not null references employees (user_id),
    partner_id uuid not null references partners (user_id),
    amount_cents bigint not null check (amount_cents > 0),
    status transaction_status not null default 'pending',
    qr_token uuid not null default gen_random_uuid(),
    qr_expires_at timestamptz not null,
    created_at timestamptz not null default now(),
    validated_at timestamptz,
    cancelled_at timestamptz,
    cancelled_by uuid references users (id),
    cancel_reason text
);

create unique index transactions_qr_token_idx on transactions (qr_token);
create index transactions_employee_id_idx on transactions (employee_id);
create index transactions_partner_id_idx on transactions (partner_id);
create index catalogue_items_partner_id_idx on catalogue_items (partner_id);