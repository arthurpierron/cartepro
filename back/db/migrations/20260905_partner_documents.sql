-- Pièces justificatives du dossier d'agrément partenaire.
-- Un type par partenaire au plus ; "complet" si le document fourni est
-- exploitable, "incomplet" sinon (illisible, périmé, mauvais document…).

create type partner_document_type as enum ('kbis', 'rib', 'urssaf');
create type partner_document_status as enum ('complet', 'incomplet');

create table partner_documents (
  id          uuid primary key default gen_random_uuid(),
  partner_id  uuid not null references partners (user_id) on delete cascade,
  type        partner_document_type not null,
  status      partner_document_status not null default 'incomplet',
  uploaded_at timestamptz not null default now(),
  unique (partner_id, type)
);
