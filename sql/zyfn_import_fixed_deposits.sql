-- FD-only atomic import. Uses explicit duplicate checks and sub-account locking.
-- Existing UNIQUE constraints remain a final integrity safeguard.
begin;
create or replace function public.zyfn_import_fixed_deposits(p_bank text, p_status_date date, p_rows jsonb)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  sub_id bigint;
  item jsonb;
  existing public.zyfn_fixed_deposits%rowtype;
  inserted_count integer := 0;
  skipped_count integer := 0;
begin
  if p_bank is null or p_bank not in ('HLB','MBB','PBE') or p_status_date is null
     or p_rows is null or jsonb_typeof(p_rows) <> 'array' then
    raise exception 'Invalid FD import';
  end if;
  if jsonb_array_length(p_rows) not between 1 and 1000 then
    raise exception 'FD import requires 1 to 1000 rows';
  end if;
  if exists (select 1 from jsonb_array_elements(p_rows) r
    group by r->>'receipt_no', r->>'start_date' having count(*) > 1) then
    raise exception 'Duplicate FD references in uploaded rows';
  end if;
  select s.id into strict sub_id from public.zyfn_sub_accounts s
    join public.zyfn_accounts a on a.id = s.account_id
    where a.ref = case p_bank when 'HLB' then 'HLB' when 'MBB' then 'MBB_SAVINGS' else 'PBE_SAVINGS' end
      and s.code = 'savings';
  -- Serializes concurrent imports for this sub-account, including absent rows.
  perform id from public.zyfn_sub_accounts where id = sub_id for update;
  for item in select value from jsonb_array_elements(p_rows) loop
    if jsonb_typeof(item) <> 'object' or
      (jsonb_typeof(item->'receipt_no') = 'string'
       and (item->>'receipt_no') ~ '^[A-Za-z0-9-]{1,64}$'
       and jsonb_typeof(item->'principal') = 'string'
       and (item->>'principal') ~ '^\d{1,16}(\.\d{1,4})?$'
       and jsonb_typeof(item->'rate') = 'string'
       and (item->>'rate') ~ '^\d{1,3}(\.\d{1,6})?$'
       and jsonb_typeof(item->'start_date') = 'string'
       and (item->>'start_date') ~ '^\d{4}-\d{2}-\d{2}$'
       and jsonb_typeof(item->'maturity_date') = 'string'
       and (item->>'maturity_date') ~ '^\d{4}-\d{2}-\d{2}$') is not true then
      raise exception 'Invalid FD fields';
    end if;
    if (item->>'principal')::numeric <= 0
      or (item->>'rate')::numeric > 100
      or (item->>'start_date')::date > p_status_date
      or (item->>'maturity_date')::date <= (item->>'start_date')::date then
      raise exception 'Invalid FD principal, rate or dates';
    end if;
    select * into existing from public.zyfn_fixed_deposits
      where sub_account_id = sub_id and receipt_no = item->>'receipt_no'
        and start_date = (item->>'start_date')::date;
    if found then
      if existing.principal <> (item->>'principal')::numeric
        or existing.rate <> (item->>'rate')::numeric
        or existing.maturity_date <> (item->>'maturity_date')::date then
        raise exception 'FD % conflicts with saved values; review required', item->>'receipt_no';
      end if;
      skipped_count := skipped_count + 1;
    else
      insert into public.zyfn_fixed_deposits(sub_account_id,receipt_no,principal,rate,start_date,maturity_date,status,status_date)
      values(sub_id,item->>'receipt_no',(item->>'principal')::numeric,(item->>'rate')::numeric,
        (item->>'start_date')::date,(item->>'maturity_date')::date,'unknown',p_status_date);
      inserted_count := inserted_count + 1;
    end if;
  end loop;
  return jsonb_build_object('inserted',inserted_count,'skipped',skipped_count);
end;
$$;
revoke all on function public.zyfn_import_fixed_deposits(text,date,jsonb) from public,anon,authenticated;
grant execute on function public.zyfn_import_fixed_deposits(text,date,jsonb) to service_role;

commit;
