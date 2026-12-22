-- UOB ONE savings account. Repeat-safe. Run once in Supabase SQL Editor.
-- IDs are reserved to match the application account registry; conflicts stop safely.
begin;
lock table public.zyfn_accounts, public.zyfn_sub_accounts in share row exclusive mode;
do $$
begin
  if exists(select 1 from public.zyfn_accounts where (id=10 or ref='UOB_SAVINGS') and
    (id<>10 or ref<>'UOB_SAVINGS' or type<>'bank')) then
    raise exception 'UOB account ID/ref conflict. Review before applying.';
  end if;
  insert into public.zyfn_accounts(id,ref,bank,name,type,active)
  values(10,'UOB_SAVINGS','United Overseas Bank (Malaysia) Bhd','UOB ONE Account','bank',true)
  on conflict(ref) do nothing;
  if exists(select 1 from public.zyfn_sub_accounts where (id=10 or (account_id=10 and code='savings'))
    and (id<>10 or account_id<>10 or code<>'savings' or decimals<>2)) then
    raise exception 'UOB sub-account conflict. Review before applying.';
  end if;
  insert into public.zyfn_sub_accounts(id,account_id,code,name,decimals)
  values(10,10,'savings','UOB ONE Account',2) on conflict(id) do nothing;
end;
$$;
select setval(pg_get_serial_sequence('public.zyfn_accounts','id'),greatest((select max(id) from public.zyfn_accounts),(select last_value from public.zyfn_accounts_id_seq)));
select setval(pg_get_serial_sequence('public.zyfn_sub_accounts','id'),greatest((select max(id) from public.zyfn_sub_accounts),(select last_value from public.zyfn_sub_accounts_id_seq)));
commit;
