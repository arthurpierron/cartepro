-- Journal des actions admin (agréments, suspensions, abondements, IBAN…).
-- agent_user_id pointe toujours un admin individuel, jamais un compte partagé.

create table audit_log (
  id            uuid primary key default gen_random_uuid(),
  created_at    timestamptz not null default now(),
  agent_user_id uuid not null references users (id),
  action        text not null,
  target_type   text not null,
  target_id     uuid,
  motif         text,
  metadata      jsonb not null default '{}'
);

create index audit_log_created_at_idx on audit_log (created_at desc);
create index audit_log_target_idx on audit_log (target_type, target_id);
