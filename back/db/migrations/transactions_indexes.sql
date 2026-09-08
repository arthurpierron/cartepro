-- Le solde (SUM sur transactions.employee_id) et l'historique tapent cette
-- colonne à chaque appel de GET /employees/me/balance et /me/transactions.
-- Sans index, c'est un Seq Scan de toute la table à chaque fois.
create index transactions_employee_id_idx on transactions (employee_id);
create index transactions_partner_id_idx on transactions (partner_id);
