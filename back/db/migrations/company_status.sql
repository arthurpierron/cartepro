-- Statut d'un employeur créé à la main (table companies, pas de compte/login
-- associé — cf. company.service.ts). Un admin peut le suspendre : bloque les
-- nouveaux rattachements de salariés (registerEmployee vérifie ce statut),
-- sans toucher aux salariés déjà affiliés — suspendables individuellement,
-- comme n'importe quel compte salarié (users.user_status). Réutilise le type
-- user_status (mêmes valeurs, même sémantique active/suspended).
alter table companies add column status user_status not null default 'active';
