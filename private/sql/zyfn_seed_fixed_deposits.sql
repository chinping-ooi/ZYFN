-- ZYFN FD seed, following sql/zyfn_create_tables_and_seed.sql.
-- Sources: user-supplied FD CSV and FD screenshots; withdrawal clarification in chat.
-- All 21 original IDs/receipts retained. Old account_id maps to sub_account_id.
-- Receipt PBE-CD-1 is the CSV identifier; the screenshot only displays CD No. 1.
-- Actual interest is copied from the CSV, NOT inferred from Murabahah Sale Price.
-- CSV interest values are supplied values, not independently verified bank credits.
-- Source status 1 -> active as of source update date, not necessarily active today.
-- IDs 18 and 20 -> redeemed per user clarification (early withdrawals).
-- Other status 0 -> unknown pending lifecycle evidence; no date-based guessing.
-- status_date uses the CSV record date, NOT the actual withdrawal date.
-- No placement/redemption transactions or monthly balances are invented here.
-- Safe re-run: identical IDs are skipped; differing records abort without overwriting.

begin;

create temporary table zyfn_fd_seed (
  like public.zyfn_fixed_deposits including defaults
) on commit drop;

insert into zyfn_fd_seed (
  id, sub_account_id, receipt_no, principal, rate, start_date, maturity_date,
  interest, status, status_date, created_at, updated_at
) values
  (1, 2, '183-68-17922-3', 2000.0000, 4.00, '2026-09-26', '2027-01-26', null, 'active', '2026-11-24', '2026-11-24 11:14:13.242325+08', '2026-11-24 11:14:13.242325+08'),
  (2, 2, '183-68-18021-8', 2000.0000, 4.05, '2026-10-03', '2027-04-03', null, 'active', '2026-11-24', '2026-11-24 11:14:13.242325+08', '2026-11-24 11:14:13.242325+08'),
  (3, 2, '183-68-18023-5', 2000.0000, 4.05, '2026-10-04', '2027-04-04', null, 'active', '2026-11-24', '2026-11-24 11:14:13.242325+08', '2026-11-24 11:14:13.242325+08'),
  (4, 2, '183-68-18187-1', 2000.0000, 3.88, '2026-11-03', '2027-05-03', null, 'active', '2026-11-24', '2026-11-24 11:14:13.242325+08', '2026-11-24 11:14:13.242325+08'),
  (5, 2, '183-68-18200-7', 2000.0000, 3.88, '2026-11-07', '2027-05-07', null, 'active', '2026-11-24', '2026-11-24 11:14:13.242325+08', '2026-11-24 11:14:13.242325+08'),
  (6, 3, '000000001E', 1000.0000, 3.40, '2025-11-03', '2026-02-03', 8.5700, 'unknown', '2026-11-24', '2026-11-24 11:20:34.780737+08', '2026-11-24 11:20:34.780737+08'),
  (7, 3, '000000002E', 2000.0000, 3.40, '2025-11-23', '2026-02-23', 17.1400, 'unknown', '2026-11-24', '2026-11-24 11:20:34.780737+08', '2026-11-24 11:20:34.780737+08'),
  (8, 3, '000000003E', 2000.0000, 3.40, '2025-12-22', '2026-03-22', 16.7700, 'unknown', '2026-11-24', '2026-11-24 11:20:34.780737+08', '2026-11-24 11:20:34.780737+08'),
  (9, 3, '000000004E', 2000.0000, 3.40, '2025-12-22', '2026-03-22', 16.7700, 'unknown', '2026-11-24', '2026-11-24 11:20:34.780737+08', '2026-11-24 11:20:34.780737+08'),
  (10, 3, '000000005E', 1000.0000, 3.40, '2025-12-23', '2026-03-23', 8.3800, 'unknown', '2026-11-24', '2026-11-24 11:20:34.780737+08', '2026-11-24 11:20:34.780737+08'),
  (11, 3, '000000006E', 2000.0000, 3.40, '2026-03-01', '2026-06-01', 17.1400, 'unknown', '2026-11-24', '2026-11-24 11:20:34.780737+08', '2026-11-24 11:20:34.780737+08'),
  (12, 3, '000000007E', 3000.0000, 3.55, '2026-03-26', '2026-09-26', 53.6900, 'unknown', '2026-11-24', '2026-11-24 11:20:34.780737+08', '2026-11-24 11:20:34.780737+08'),
  (13, 3, '000000008E', 2000.0000, 3.40, '2026-03-26', '2026-06-26', 17.1400, 'unknown', '2026-11-24', '2026-11-24 11:20:34.780737+08', '2026-11-24 11:20:34.780737+08'),
  (14, 3, '000000009E', 2000.0000, 3.40, '2026-03-27', '2026-06-27', 17.1400, 'unknown', '2026-11-24', '2026-11-24 11:20:34.780737+08', '2026-11-24 11:20:34.780737+08'),
  (15, 3, '000000010E', 2000.0000, 3.55, '2026-05-06', '2026-11-06', 35.7900, 'unknown', '2026-11-24', '2026-11-24 11:20:34.780737+08', '2026-11-24 11:20:34.780737+08'),
  (16, 3, '000000011E', 2000.0000, 3.60, '2026-06-03', '2026-12-03', null, 'active', '2026-11-24', '2026-11-24 11:20:34.780737+08', '2026-11-24 11:20:34.780737+08'),
  (17, 3, '000000012E', 1000.0000, 3.60, '2026-06-12', '2026-12-12', null, 'active', '2026-11-24', '2026-11-24 11:20:34.780737+08', '2026-11-24 11:20:34.780737+08'),
  (18, 3, '000000013E', 2000.0000, 3.60, '2026-07-04', '2027-01-04', null, 'redeemed', '2026-11-25', '2026-11-24 11:20:34.780737+08', '2026-11-25 11:10:16.548196+08'),
  (19, 3, '000000014E', 2000.0000, 3.60, '2026-07-04', '2027-01-04', null, 'active', '2026-11-24', '2026-11-24 11:20:34.780737+08', '2026-11-24 11:20:34.780737+08'),
  (20, 3, '000000015E', 2500.0000, 3.70, '2026-09-02', '2027-04-02', null, 'redeemed', '2026-11-25', '2026-11-24 11:20:34.780737+08', '2026-11-25 11:10:16.548196+08'),
  (21, 1, 'PBE-CD-1', 1000.0000, 1.95, '2025-11-03', '2026-02-03', 4.9200, 'unknown', '2026-11-24', '2026-11-24 11:24:39.299661+08', '2026-11-24 12:18:18.303277+08');

lock table public.zyfn_fixed_deposits in share row exclusive mode;

do $$
begin
  if exists (
    select 1 from (values (1, 'PBE_SAVINGS'), (2, 'HLB'), (3, 'MBB_SAVINGS')) expected(id, ref)
    left join public.zyfn_sub_accounts sub on sub.id = expected.id
    left join public.zyfn_accounts account on account.id = sub.account_id
    where account.ref is distinct from expected.ref or sub.code is distinct from 'savings'
  ) then
    raise exception 'FD sub-account mapping differs from the reviewed account seeds';
  end if;
  if exists (
    select 1 from zyfn_fd_seed seed
    join public.zyfn_fixed_deposits saved on saved.id = seed.id
    where (saved.sub_account_id, saved.receipt_no, saved.principal, saved.rate,
           saved.start_date, saved.maturity_date, saved.interest, saved.status, saved.status_date)
      is distinct from
          (seed.sub_account_id, seed.receipt_no, seed.principal, seed.rate,
           seed.start_date, seed.maturity_date, seed.interest, seed.status, seed.status_date)
  ) then
    raise exception 'An FD ID already exists with different values; review before importing';
  end if;
  if exists (
    select 1 from zyfn_fd_seed seed
    join public.zyfn_fixed_deposits saved using (sub_account_id, receipt_no, start_date)
    where saved.id <> seed.id
  ) then
    raise exception 'A deposit already exists under another ID; review before importing';
  end if;
end;
$$;

insert into public.zyfn_fixed_deposits (
  id, sub_account_id, receipt_no, principal, rate, start_date, maturity_date,
  interest, status, status_date, created_at, updated_at
)
select id, sub_account_id, receipt_no, principal, rate, start_date, maturity_date,
       interest, status, status_date, created_at, updated_at
from zyfn_fd_seed
on conflict (id) do nothing;

select setval(
  pg_get_serial_sequence('public.zyfn_fixed_deposits', 'id'),
  greatest((select max(id) from public.zyfn_fixed_deposits),
           (select last_value from public.zyfn_fixed_deposits_id_seq))
);

-- Aggregate-only verification of these 21 supplied deposits.
select account.bank, fd.status, count(*) as deposits, sum(fd.principal) as principal
from public.zyfn_fixed_deposits fd
join zyfn_fd_seed seed on seed.id = fd.id
join public.zyfn_sub_accounts sub on sub.id = fd.sub_account_id
join public.zyfn_accounts account on account.id = sub.account_id
group by account.bank, fd.status order by account.bank, fd.status;

commit;
