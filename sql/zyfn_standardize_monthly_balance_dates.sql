-- User-approved calendar month-end labeling for ALL saved monthly balances.
-- Changes dates only. Preserves amounts, provisional/final status, transactions and transfers.
-- February automatically ends on the 28th or 29th as appropriate.
begin;
lock table public.zyfn_monthly_balances in share row exclusive mode;
update public.zyfn_monthly_balances
set balance_date = (month + interval '1 month - 1 day')::date
where balance_date is distinct from (month + interval '1 month - 1 day')::date;
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.zyfn_monthly_balances'::regclass
      and conname = 'zyfn_monthly_balances_month_end'
  ) then
    alter table public.zyfn_monthly_balances
      add constraint zyfn_monthly_balances_month_end
      check (balance_date = (month + interval '1 month - 1 day')::date);
  end if;
end;
$$;
commit;
