-- Catégories de partenaires, et les colonnes partenaire attendues par les
-- écrans agréments / catalogue / mon compte.
-- (companies existe déjà dans init.sql — design admin/employer_id retenu.)

create table categories (
  id   uuid primary key default gen_random_uuid(),
  name text not null unique
);

alter table partners
  add column category_id uuid references categories (id),
  add column iban        text,
  add column agreed_at   date,
  add column renewal_at  date,
  add column dossier_ref text,
  add column region      text;
