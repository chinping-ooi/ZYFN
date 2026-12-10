-- Destructive reset explicitly requested by the user.
-- Removes the six tables shown in the supplied screenshot, INCLUDING the backup.
-- All rows and table-owned constraints, indexes and triggers are removed.
-- No CASCADE: dependencies outside this list block the entire transaction.
-- Run deliberately in the intended Supabase project's SQL editor.

begin;

drop table if exists
  public.zyfn_transactions_backup_pbe_20261125,
  public.zyfn_transactions,
  public.zyfn_monthly_balances,
  public.zyfn_fixed_deposits,
  public.zyfn_credit_cards,
  public.zyfn_accounts
restrict;

commit;
