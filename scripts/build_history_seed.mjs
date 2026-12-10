/** Emit a private SQL package from reviewed source staging; never connects to a DB. */
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { resolve } from "node:path";

const root=resolve("private/staging");
const load=async(name)=>JSON.parse(await readFile(resolve(root,name),"utf8"));
const rows=await load("transactions_reviewed.json");
const monthly=await load("monthly_balance_candidates.json");
const pairs=await load("transfer_candidates.json");
const unmatched=await load("unmatched_transfers.json");
const coverage=await load("coverage.json");
const fds=await load("fd_links.json");
const summary=await load("summary.json");
const classifications=(await load("classification_review.json")).unresolved;
const held=await load("held_rows.json");
const withheldGo=held.filter((r)=>r.kind.startsWith("derived_tng_")).length;
const feeCandidates=await load("transfer_fee_candidates.json");
const quote=(value)=>value===null||value===undefined?"null":`'${String(value).replace(/'/g,"''")}'`;
function money(value){
  if(value===null)return "null";
  if(!/^-?\d+\.\d{4}$/.test(value))throw new Error("Invalid decimal in SQL staging");
  return value;
}
function padMoney(value){
  const [whole,fraction=""]=String(value).split(".");
  if(!/^-?\d+$/.test(whole)||!/^\d{0,4}$/.test(fraction))throw new Error("Invalid source balance");
  return money(`${whole}.${fraction.padEnd(4,"0")}`);
}
const keys=new Set();
const ordered=[...rows].sort((a,b)=>a.sub_account_id-b.sub_account_id||a.date.localeCompare(b.date)||a.sort_no-b.sort_no);
for(const row of ordered){
  if(keys.has(row.import_key))throw new Error("Duplicate import key");keys.add(row.import_key);
  if(Number(row.amount)<=0)throw new Error("Nonpositive transaction amount");
}
const tempRows=ordered.map((r)=>`  (${r.sub_account_id}, ${quote(r.date)}, ${quote(r.posted_date)}, ${quote(r.time)}, ${r.sort_no}, ${quote(r.type)}, ${quote(r.description)}, ${quote(r.detail)}, ${quote(r.direction)}, ${money(r.amount)}, ${money(r.balance)}, ${quote(r.bank_ref)}, ${r.fd_id??"null"}, ${quote(r.import_key)})`);
const rowByKey=new Map(rows.map((r)=>[r.key,r]));
const transferSeeds=pairs.map((p)=>({
  out:rowByKey.get(p.out_key).import_key,in:rowByKey.get(p.in_key).import_key,
  status:p.confidence==="high"?"confirmed":"suggested",
  note:p.confidence==="high"?"Equal amount, same date, named account and unique counterpart in supplied sources"
    : `Review required: ${p.confidence}; date difference ${p.days} day(s)`,
}));
for(const item of unmatched.filter((r)=>r.expected_account!==null)) {
  const row=rowByKey.get(item.key);
  if(row.type===null)continue;
  transferSeeds.push({out:row.direction==="out"?row.import_key:null,in:row.direction==="in"?row.import_key:null,
    status:"incomplete",note:"Only one side supplied; counterpart not invented"});
}
for(const seed of transferSeeds){
  if(seed.out!==null&&!keys.has(seed.out)||seed.in!==null&&!keys.has(seed.in))throw new Error("Unknown transfer key");
}
const transferValues=transferSeeds.map((s)=>`  (${quote(s.out)}, ${quote(s.in)}, ${quote(s.status)}, ${quote(s.note)})`);
const balanceValues=monthly.map((m)=>`  (${m.sub_account_id}, ${quote(m.month)}, ${quote(m.balance_date)}, ${padMoney(m.balance)}, ${quote(m.status)})`);

const sql=`-- AVAILABLE SOURCE DATA ONLY: historical coverage is incomplete.
-- Run after sql/zyfn_create_tables_and_seed.sql, sql/zyfn_correct_card_numbers.sql
-- and private/sql/zyfn_seed_fixed_deposits.sql. Does not create permanent staging tables.
-- ${rows.length} transactions, including 3 user-confirmed May monthly summaries pending breakdown.
-- ${classifications.length} unresolved purposes retain NULL type; old CSV categories are not treated as facts.
-- Card per-row balance is NULL when not printed; calculated balances do not replace source balances.
-- ${withheldGo} inferred GO+ debits are excluded per user decision. No balancing transactions.
-- Reload fees are user-confirmed; unequal-amount matches await the deferred fee structure.
-- Monthly balances: ${summary.monthly.final} final MBB screenshot closings; other supplied checkpoints provisional.
-- Card statement closings are not silently assigned to calendar month end.
-- Only unique same-day matches with named source evidence are confirmed.
-- Existing differing rows stop the transaction; reruns never overwrite edits.

begin;
select set_config('zyfn.actor', 'supplied-history-import', true);
select set_config('zyfn.reason', 'Historical source preparation with unresolved items retained for review', true);

create temporary table history_txns (
  sub_account_id bigint not null, date date not null, posted_date date, time timestamptz,
  sort_no bigint not null, type text, description text, detail text, direction text,
  amount numeric(20,4), balance numeric(20,4), bank_ref text, fd_id bigint,
  import_key text primary key
) on commit drop;
insert into history_txns values
${tempRows.join(",\n")};

create temporary table history_balances (
  sub_account_id bigint, month date, balance_date date, balance numeric(20,4), status text
) on commit drop;
insert into history_balances values
${balanceValues.join(",\n")};

lock table public.zyfn_transactions, public.zyfn_monthly_balances, public.zyfn_transfers
  in share row exclusive mode;

do $$
begin
  if exists (
    select 1 from (values (1,1,'savings'),(2,2,'savings'),(3,3,'savings'),
      (4,4,'wallet'),(5,4,'go_plus'),(6,6,'card'),(7,7,'card'),(8,8,'card'),(9,9,'card')) expected(id,account_id,code)
    left join public.zyfn_sub_accounts sub on sub.id=expected.id
    where (sub.account_id, sub.code) is distinct from (expected.account_id, expected.code)
  ) then raise exception 'Sub-account mapping differs from reviewed seeds'; end if;
  if exists (
    select 1 from history_txns seed left join public.zyfn_fixed_deposits fd on fd.id=seed.fd_id
    where seed.fd_id is not null and fd.id is null
  ) then raise exception 'Required FD rows missing: run the FD seed first'; end if;
  if (select count(*) from public.zyfn_credit_cards where
      (account_id=6 and last4='4104') or (account_id=8 and last4='1697'))<>2 then
    raise exception 'Run zyfn_correct_card_numbers.sql before importing history';
  end if;
  if exists (
    select 1 from history_txns seed join public.zyfn_transactions saved
      on saved.sub_account_id=seed.sub_account_id and saved.import_key=seed.import_key
    where (saved.date,saved.posted_date,saved.time,saved.sort_no,saved.type,saved.description,
      saved.detail,saved.direction,saved.amount,saved.balance,saved.bank_ref,saved.fd_id)
      is distinct from
      (seed.date,seed.posted_date,seed.time,seed.sort_no,seed.type,seed.description,
      seed.detail,seed.direction,seed.amount,seed.balance,seed.bank_ref,seed.fd_id)
  ) then raise exception 'Existing history differs; review instead of overwriting'; end if;
  if exists (
    select 1 from history_balances seed join public.zyfn_monthly_balances saved
      using (sub_account_id,month)
    where (saved.balance_date,saved.balance,saved.status)
      is distinct from (seed.balance_date,seed.balance,seed.status)
  ) then raise exception 'Existing monthly balance differs; review before importing'; end if;
end;
$$;

insert into public.zyfn_transactions (
  sub_account_id,date,posted_date,time,sort_no,type,description,detail,direction,
  amount,balance,bank_ref,fd_id,import_key
)
select sub_account_id,date,posted_date,time,sort_no,type,description,detail,direction,
  amount,balance,bank_ref,fd_id,import_key from history_txns
on conflict (sub_account_id,import_key) do nothing;

insert into public.zyfn_monthly_balances(sub_account_id,month,balance_date,balance,status)
select sub_account_id,month,balance_date,balance,status from history_balances
on conflict (sub_account_id,month) do nothing;

create temporary table history_transfers(out_key text,in_key text,status text,note text) on commit drop;
insert into history_transfers values
${transferValues.join(",\n")};

insert into public.zyfn_transfers(out_txn_id,in_txn_id,status,note)
select outgoing.id,incoming.id,seed.status,seed.note
from history_transfers seed
left join history_txns out_seed on out_seed.import_key=seed.out_key
left join history_txns in_seed on in_seed.import_key=seed.in_key
left join public.zyfn_transactions outgoing
  on outgoing.import_key=seed.out_key and outgoing.sub_account_id=out_seed.sub_account_id
left join public.zyfn_transactions incoming
  on incoming.import_key=seed.in_key and incoming.sub_account_id=in_seed.sub_account_id
where not exists (
  select 1 from public.zyfn_transfers saved
  where saved.out_txn_id is not distinct from outgoing.id
    and saved.in_txn_id is not distinct from incoming.id
)
and (seed.status<>'incomplete' or not exists (
  select 1 from public.zyfn_transfers saved
  where (outgoing.id is not null and saved.out_txn_id=outgoing.id)
     or (incoming.id is not null and saved.in_txn_id=incoming.id)
));

-- Aggregate verification only; these counts apply to this supplied-data package.
select seed.sub_account_id, count(*) as transactions, sum(seed.amount) as total_amount
from history_txns seed group by seed.sub_account_id order by seed.sub_account_id;
select status,count(*) as transfer_groups from history_transfers group by status order by status;
commit;
`;
await mkdir(resolve("private/sql"),{recursive:true});
await writeFile(resolve("private/sql/zyfn_seed_available_history.sql"),sql,"utf8");

const review=[
  "ZYFN supplied-history review / 待确认事项",
  "This report and SQL are local preparation only; no Supabase writes have been performed.",
  "Screenshots are authoritative. Old transaction CSV supplies hints only.",
  "", "AVAILABLE SOURCE COVERAGE (dates with supplied transaction rows, not proof of full periods)",
  ...coverage.map((r)=>`${r.name}: ${r.rows} rows; ${r.first} to ${r.last}`),
  "", "CONFIRMED USER DECISIONS",
  "PBE May Paid Card 400 / TNG Reload 750 / Spend 707.39 are monthly summaries: retain, mark pending breakdown, exclude from pairing.",
  "Annual fees/service tax use purchase; finance charges use interest.",
  "PBE Visa last4 is 4104; MBB Visa last4 is 1697; screenshots override old CSV.",
  "PBE 1 Jul 2026 receipt 64 is user-confirmed additional salary. The two 20 transactions remain unclassified/unpaired by user request.",
  "HLB 7 Nov FD funding remains unanswered; keep the source unknown. GO+ counterpart rows stay missing, not generated, per user.",
  "MBB FD IDs 18/20 are redeemed; source update dates are not actual withdrawal dates.",
  "data.txt is user-confirmed original TNG input and included. It ends Aug 2026, leaving Sep/Oct absent.",
  "1% MBB Amex/TNG reload differences are user-confirmed fees. Fee structure is deferred; these matches are not forced equal.",
  "", "UNRESOLVED PURPOSES (SQL stores NULL type, without guessing)",
  ...classifications.map((r)=>`${r.date} | account ${r.sub_account_id} | ${r.direction} ${r.amount} | ${r.description} | suggested ${r.suggested_type??r.type}`),
  "", "FD LINKS NEEDING REVIEW",
  ...fds.filter((f)=>!f.placement).map((f)=>`FD ${f.fd_id}: ${f.bank}, ${f.principal}, placed ${f.start_date}; source funding candidates: ${f.funding_accounts.join(", ")||"missing"}. ${f.placement_candidates.length>1?"Same-day same-amount transactions cannot be assigned to individual receipts safely.":"Need original funding transaction."}`),
  "", "TRANSFERS",
  `${summary.transfers.high} high-confidence unique same-day source matches; other ${summary.transfers.suggested-summary.transfers.high} candidate pairs need review.`,
  ...pairs.filter((p)=>p.confidence==="ambiguous").map((p)=>`Ambiguous: ${p.date} | ${p.from} -> ${p.to} | ${p.amount}`),
  `${feeCandidates.length} possible gross/net reload pairs require the deferred fee structure and disambiguation.`,
  "Missing counterpart records are not invented. External transfers may have no account in this system.",
  "", "SOURCE LIMITATIONS",
  "HLB original rows supplied only Sep-Nov 2026; earlier requested months have no authoritative transaction source here.",
  "TNG data.txt supplies Nov 2025-Aug 2026 and the PDF covers 1-15 Nov 2026. No source for Sep/Oct 2026 has been located. Old CSV rows are not imported as facts.",
  `${withheldGo} in-scope GO+ debit rows are parser-derived from wallet reloads, not printed as separate GO+ rows. They are excluded by user decision; mark missing counterpart.`,
  "PBE May dates mix month-end summaries and daily entries. Preserve printed/source balances; don't recalculate them after date sorting.",
  "MBB July footer nets a 250.54 payment/reversal pair, while the ledger shows both: preserve both and do not add a balancing entry.",
  "PBE supplementary sheet says Balance in column E, but it contains continuation text/reference values. It is not a balance column.",
  "PBE supplementary sheet row 180 has a corrupt amount character; the main PBE sheet already contains the corresponding transaction.",
  "Two supplementary PBE rows still have ambiguous matches; main-sheet transactions are retained once.",
  "Three TNG payments have no readable merchant name in the supplied PDF; detail explicitly leaves the merchant unnamed.",
  "MBB card statement transaction dates/posted dates are preserved separately. Card statement closing balances are not month-end balances.",
  `Only 12 MBB monthly closings are final; remaining ${summary.monthly.provisional} bank/TNG checkpoints stay provisional. Card month-end balances still need verification.`,
  "", "SQL PACKAGE",
  `private/sql/zyfn_seed_available_history.sql contains ${rows.length} available transactions, monthly checkpoints, transfers and 14 matched FD placement links.`,
  "Run it only after reviewing this coverage and the linked JSON files. It is not a full Nov 2025-Nov 2026 migration.",
  "It skips identical reruns and stops on conflicting transaction/monthly data. It never overwrites existing records.",
  "SQL has not been executed on PostgreSQL in this session.",
];
await writeFile(resolve(root,"review_questions.txt"),review.join("\n")+"\n","utf8");
const labels={1:"PBE",2:"HLB",3:"MBB",4:"TNG eWallet",5:"TNG GO+",6:"PBE Visa",7:"PBE Mastercard",8:"MBB Visa",9:"MBB Amex"};
const transferReview=["TRANSFER REVIEW - supplied records only", "",
  ...pairs.map((p)=>`${p.confidence==="high"?"CONFIRMED":"REVIEW"} | ${p.date} | ${p.from} -> ${p.to} | ${p.amount} | ${p.reference_match?"shared original reference":"named account / date evidence"}`),
  "", "RELOAD FEES - user confirmed fee meaning; structure deferred",
  ...feeCandidates.map((p)=>`${p.date} | Card ${p.gross} -> TNG ${p.net} | Fee ${p.fee} | Candidate, not confirmed`),
  "", "FD PLACEMENT FUNDING",
  ...fds.map((f)=>{
    const source=f.placement?rowByKey.get(f.placement):null;
    return `${f.start_date} | FD ${f.fd_id} (${f.bank}) | ${f.principal} | Funding: ${source?labels[source.sub_account_id]:f.funding_accounts.join(" / ")||"unknown"} | ${source?"linked":"individual receipt link pending"}`;
  }),
];
await writeFile(resolve(root,"transfer_review.txt"),transferReview.join("\n")+"\n","utf8");
const transactionReview=["TRANSACTION REVIEW - source date | account | type | direction | amount | printed balance | detail",
  "Unknown types are left blank. Monthly summaries are explicitly marked pending breakdown.", "",
  ...ordered.map((r)=>`${r.date} | ${labels[r.sub_account_id]} | ${r.type??"UNCLASSIFIED"} | ${r.direction} | ${r.amount} | ${r.balance??"not printed"} | ${r.detail}`),
];
await writeFile(resolve(root,"transaction_review.txt"),transactionReview.join("\n")+"\n","utf8");
console.log(JSON.stringify({transactions:rows.length,monthly:monthly.length,transfers:transferSeeds.length,
  confirmed:transferSeeds.filter((s)=>s.status==="confirmed").length,incomplete:transferSeeds.filter((s)=>s.status==="incomplete").length}));
