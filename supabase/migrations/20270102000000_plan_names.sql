-- Names for the plans the owner proposed on 31.12.2026. On their own, because
-- Postgres cannot use a new enum value in the transaction that adds it.
alter type plan_id add value if not exists 'starter';
alter type plan_id add value if not exists 'creator';
