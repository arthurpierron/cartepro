-- Journal d'audit inviolable (cahier des charges V1.0, section conformité) :
-- toute opération sensible (création de compte, validation ou refus d'un
-- partenaire, abondement, transaction validée/refusée, connexion échouée,
-- action d'administration) produit une écriture ici. Ajout seul — aucun
-- UPDATE, aucun DELETE, garanti par les droits du rôle applicatif ci-dessous,
-- pas seulement par le code : un développeur pressé contourne du code, il ne
-- contourne pas un GRANT.
--
-- Chaînage d'intégrité : row_hash est le SHA-256 de la ligne, calculé par
-- recordAuditLog() (back/src/lib/audit-log.ts, et sa contrepartie
-- back/scripts/lib/audit-log.mjs pour les scripts hors build TS) sur ses
-- champs concaténés avec "|", dans cet ordre exact :
--   id | occurred_at (ISO 8601, précision milliseconde) | actor_id ("" si null)
--   | actor_role ("" si null) | action | target_type | target_id ("" si null)
--   | payload (JSON canonique : clés triées récursivement, sans espaces)
--   | ip ("" si null) | prev_hash ("" pour la toute première ligne)
-- prev_hash d'une ligne = row_hash de la ligne qui la précède
-- (occurred_at, id) desc. Une ligne supprimée ou modifiée après coup casse
-- la chaîne dès la ligne suivante : recalculer row_hash à partir des
-- colonnes stockées et le comparer au prev_hash de la ligne suivante suffit
-- à le détecter.

create table audit_log (
  id           uuid primary key,
  occurred_at  timestamptz not null default clock_timestamp(),
  actor_id     uuid references users (id),
  actor_role   text,
  action       text not null,
  target_type  text not null,
  target_id    uuid,
  payload      jsonb not null default '{}',
  ip           text,
  prev_hash    char(64),
  row_hash     char(64) not null
);

create index audit_log_occurred_at_idx on audit_log (occurred_at desc);
create index audit_log_target_idx on audit_log (target_type, target_id);
create index audit_log_actor_idx on audit_log (actor_id);

-- Rôle applicatif : c'est lui que l'app utilise à l'exécution (DATABASE_URL),
-- jamais "postgres" qui fait tourner les migrations (voir MIGRATE_DATABASE_URL
-- dans .env). Un superuser ignore purement et simplement les GRANT/REVOKE —
-- sans ce rôle dédié, le revoke plus bas ne serait qu'un symbole. Mot de
-- passe de dev en clair, même niveau que postgres:postgres dans
-- .env.example : à remplacer par un secret réel avant tout déploiement.
do $$
begin
  if not exists (select from pg_roles where rolname = 'cartepro_app') then
    create role cartepro_app with login password 'cartepro_app_dev';
  end if;
end
$$;

do $$
begin
  execute format('grant connect on database %I to cartepro_app', current_database());
end
$$;

grant usage on schema public to cartepro_app;
grant select, insert, update, delete on all tables in schema public to cartepro_app;
alter default privileges in schema public grant select, insert, update, delete on tables to cartepro_app;

-- audit_log : ajout et lecture seulement. Le revoke est redondant avec le
-- grant ciblé qui suit (qui n'accorde déjà pas update/delete), mais rend
-- l'intention explicite pour la revue — et protège la table si un futur
-- "grant all" générique est ajouté par erreur.
revoke update, delete on audit_log from cartepro_app;
grant select, insert on audit_log to cartepro_app;
