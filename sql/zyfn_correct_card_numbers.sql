-- Screenshot-authoritative last4 corrections, user confirmed.
-- For a database where the earlier account/card seeds were already applied.
begin;
do $$
begin
  if (select count(*) from public.zyfn_credit_cards where account_id in (6, 8)) <> 2 then
    raise exception 'Expected PBE and MBB Visa card seeds are missing';
  end if;
  if exists (
    select 1 from public.zyfn_credit_cards
    where (account_id = 6 and last4 not in ('1416', '4104'))
       or (account_id = 8 and last4 not in ('1617', '1697'))
  ) then
    raise exception 'Unexpected card number: review before correcting';
  end if;
end;
$$;
update public.zyfn_credit_cards set last4 = '4104'
where account_id = 6 and last4 = '1416';
update public.zyfn_credit_cards set last4 = '1697'
where account_id = 8 and last4 = '1617';
commit;
