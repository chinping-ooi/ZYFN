-- Monthly balances only: 68 supplied checkpoints.
-- Run after the approved table/account creation SQL. No transaction/transfer/FD inserts.
-- Safe after bank-specific imports: identical account/month records are skipped.
-- 12 verified calendar-month closings; 56 provisional observations.
-- Provisional is not proof of a complete month. November 2026 remains partial.
-- PBE/HLB Excel balances may be inaccurate; preserved for review, not certified.
-- Missing months and credit-card calendar-month balances are NOT invented.
-- balance_date is standardized calendar month-end, including February 28/29.
-- Existing old dates: run sql/zyfn_standardize_monthly_balance_dates.sql first.
begin;
create temporary table monthly_balance_seed (
  sub_account_id bigint not null, month date not null, balance_date date not null,
  balance numeric(20,4) not null, status text not null,
  primary key (sub_account_id,month)
) on commit drop;
insert into monthly_balance_seed values
(1,'2025-11-01','2025-11-30',3076.2100,'provisional'),
(1,'2025-12-01','2025-12-31',894.1100,'provisional'),
(1,'2026-01-01','2026-01-31',867.4200,'provisional'),
(1,'2026-02-01','2026-02-28',3413.0400,'provisional'),
(1,'2026-03-01','2026-03-31',494.9200,'provisional'),
(1,'2026-04-01','2026-04-30',2338.7700,'provisional'),
(1,'2026-05-01','2026-05-31',934.5300,'provisional'),
(1,'2026-06-01','2026-06-30',581.4800,'provisional'),
(1,'2026-07-01','2026-07-31',287.5300,'provisional'),
(1,'2026-08-01','2026-08-31',44.9900,'provisional'),
(1,'2026-09-01','2026-09-30',36.9900,'provisional'),
(1,'2026-10-01','2026-10-31',22.9900,'provisional'),
(1,'2026-11-01','2026-11-30',12.0000,'provisional'),
(2,'2026-09-01','2026-09-30',3670.7000,'provisional'),
(2,'2026-10-01','2026-10-31',3697.6700,'provisional'),
(2,'2026-11-01','2026-11-30',546.3400,'provisional'),
(3,'2025-11-01','2025-11-30',2298.0800,'final'),
(3,'2025-12-01','2025-12-31',49.1800,'final'),
(3,'2026-01-01','2026-01-31',3.6000,'final'),
(3,'2026-02-01','2026-02-28',945.6900,'final'),
(3,'2026-03-01','2026-03-31',435.5900,'final'),
(3,'2026-04-01','2026-04-30',235.6000,'final'),
(3,'2026-05-01','2026-05-31',42.8100,'final'),
(3,'2026-06-01','2026-06-30',4107.9300,'final'),
(3,'2026-07-01','2026-07-31',605.0200,'final'),
(3,'2026-08-01','2026-08-31',25.6000,'final'),
(3,'2026-09-01','2026-09-30',2930.2200,'final'),
(3,'2026-10-01','2026-10-31',48.8800,'final'),
(4,'2025-04-01','2025-04-30',0.0000,'provisional'),
(4,'2025-05-01','2025-05-31',0.0000,'provisional'),
(4,'2025-06-01','2025-06-30',0.0000,'provisional'),
(4,'2025-07-01','2025-07-31',0.0000,'provisional'),
(4,'2025-08-01','2025-08-31',0.0000,'provisional'),
(4,'2025-09-01','2025-09-30',0.0000,'provisional'),
(4,'2025-10-01','2025-10-31',0.0000,'provisional'),
(4,'2025-11-01','2025-11-30',0.0000,'provisional'),
(4,'2025-12-01','2025-12-31',0.0000,'provisional'),
(4,'2026-01-01','2026-01-31',0.2000,'provisional'),
(4,'2026-02-01','2026-02-28',8.0000,'provisional'),
(4,'2026-03-01','2026-03-31',0.0000,'provisional'),
(4,'2026-04-01','2026-04-30',3.2000,'provisional'),
(4,'2026-05-01','2026-05-31',0.0000,'provisional'),
(4,'2026-06-01','2026-06-30',0.0000,'provisional'),
(4,'2026-07-01','2026-07-31',0.0000,'provisional'),
(4,'2026-08-01','2026-08-31',0.0000,'provisional'),
(4,'2026-09-01','2026-09-30',0.0000,'provisional'),
(4,'2026-10-01','2026-10-31',7.2000,'provisional'),
(4,'2026-11-01','2026-11-30',3.4000,'provisional'),
(5,'2025-04-01','2025-04-30',80.2000,'provisional'),
(5,'2025-05-01','2025-05-31',91.2000,'provisional'),
(5,'2025-06-01','2025-06-30',81.1500,'provisional'),
(5,'2025-07-01','2025-07-31',114.8900,'provisional'),
(5,'2025-08-01','2025-08-31',40.0500,'provisional'),
(5,'2025-09-01','2025-09-30',70.5900,'provisional'),
(5,'2025-10-01','2025-10-31',120.2800,'provisional'),
(5,'2025-11-01','2025-11-30',285.6500,'provisional'),
(5,'2025-12-01','2025-12-31',30.1400,'provisional'),
(5,'2026-01-01','2026-01-31',106.7500,'provisional'),
(5,'2026-02-01','2026-02-28',237.9000,'provisional'),
(5,'2026-03-01','2026-03-31',107.6300,'provisional'),
(5,'2026-04-01','2026-04-30',33.4600,'provisional'),
(5,'2026-05-01','2026-05-31',42.7900,'provisional'),
(5,'2026-06-01','2026-06-30',84.3900,'provisional'),
(5,'2026-07-01','2026-07-31',13.5100,'provisional'),
(5,'2026-08-01','2026-08-31',7.9700,'provisional'),
(5,'2026-09-01','2026-09-30',24.2600,'provisional'),
(5,'2026-10-01','2026-10-31',15.1500,'provisional'),
(5,'2026-11-01','2026-11-30',21.0600,'provisional');
lock table public.zyfn_monthly_balances in share row exclusive mode;
do $$
declare conflict_account bigint; conflict_month date;
begin
  if exists (select 1 from monthly_balance_seed seed
    left join public.zyfn_sub_accounts sub on sub.id=seed.sub_account_id where sub.id is null)
  then raise exception 'Required sub-accounts are missing; run account seeds first'; end if;
  select seed.sub_account_id,seed.month into conflict_account,conflict_month
  from monthly_balance_seed seed join public.zyfn_monthly_balances saved using(sub_account_id,month)
  where (saved.balance_date,saved.balance,saved.status)
    is distinct from (seed.balance_date,seed.balance,seed.status)
  order by seed.sub_account_id,seed.month limit 1;
  if found then
    raise exception 'Monthly balance conflict: sub-account %, month %. Review existing and supplied values; nothing overwritten.',conflict_account,conflict_month;
  end if;
end;
$$;
insert into public.zyfn_monthly_balances(sub_account_id,month,balance_date,balance,status)
select sub_account_id,month,balance_date,balance,status from monthly_balance_seed
on conflict(sub_account_id,month) do nothing;
select sub_account_id,count(*) as supplied_months,
  count(*) filter(where status='final') as verified_months
from monthly_balance_seed group by sub_account_id order by sub_account_id;
commit;
