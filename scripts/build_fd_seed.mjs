/** Build private, repeatable FD seed SQL from the supplied CSV. No DB access. */
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";

const [source, destination] = process.argv.slice(2);
if (!source || !destination) {
  throw new Error("Usage: node scripts/build_fd_seed.mjs <csv> <private-output.sql>");
}
const privateRoot = resolve("private");
const output = resolve(destination);
if (!output.startsWith(privateRoot + "/") && !output.startsWith(privateRoot + "\\")) {
  throw new Error("Financial SQL must stay inside the ignored private directory");
}

// This supplied export contains no quoted fields. Reject unsupported quoting
// explicitly rather than silently splitting quoted CSV values incorrectly.
const csv = (await readFile(source, "utf8")).replace(/^\uFEFF/, "").trim();
if (csv.includes('"')) throw new Error("Quoted CSV needs a CSV-aware reader");
const [header, ...lines] = csv.split(/\r?\n/).filter(Boolean);
const columns = header.split(",");
const required = ["id", "account_id", "principal", "interest_rate", "start_date",
  "maturity_date", "interest_earned", "status", "created_at", "updated_at", "receipt_no"];
if (required.some((column) => !columns.includes(column))) throw new Error("Missing CSV columns");
const rows = lines.map((line) => {
  const values = line.split(",");
  if (values.length !== columns.length) throw new Error("Invalid CSV column count");
  return Object.fromEntries(columns.map((column, i) => [column, values[i]]));
});

const ids = new Set();
const keys = new Set();
const quote = (value) => `'${value.replace(/'/g, "''")}'`;
function decimal(value, allowNull = false) {
  if (allowNull && value === "") return "null";
  if (!/^\d+(?:\.\d{1,4})?$/.test(value)) throw new Error("Invalid decimal value");
  return value;
}
function date(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(value))) {
    throw new Error("Invalid source date");
  }
  return quote(value);
}
const summary = { total: rows.length, by_bank: {}, by_status: {} };
const values = rows.map((row) => {
  if (!/^[1-9]\d*$/.test(row.id) || ids.has(row.id)) throw new Error("Invalid or duplicate FD ID");
  ids.add(row.id);
  const bank = { "1": "PBE", "2": "HLB", "3": "MBB" }[row.account_id];
  if (!bank) throw new Error("Unknown FD funding account");
  if (!row.receipt_no.trim()) throw new Error("Missing receipt number");
  const key = `${row.account_id}|${row.receipt_no}|${row.start_date}`;
  if (keys.has(key)) throw new Error("Duplicate deposit key");
  keys.add(key);
  if (row.maturity_date <= row.start_date) throw new Error("Invalid deposit dates");
  if (!['0', '1'].includes(row.status)) throw new Error("Unknown source status");
  // User clarified the two early withdrawals by principal; also pin their IDs,
  // receipts and account so unrelated deposits can never receive this mapping.
  const withdrawal = (row.id === "18" && row.receipt_no === "000000013E" && row.principal === "2000.0000")
    || (row.id === "20" && row.receipt_no === "000000015E" && row.principal === "2500.0000");
  if (withdrawal && (row.account_id !== "3" || row.status !== "0")) {
    throw new Error("Withdrawal source no longer matches user clarification");
  }
  const status = withdrawal ? "redeemed" : row.status === "1" ? "active" : "unknown";
  // A source-record date, not an inferred withdrawal or interest-payment date.
  const statusDate = row.updated_at.slice(0, 10);
  summary.by_bank[bank] = (summary.by_bank[bank] ?? 0) + 1;
  summary.by_status[status] = (summary.by_status[status] ?? 0) + 1;
  for (const timestamp of [row.created_at, row.updated_at]) {
    if (Number.isNaN(Date.parse(timestamp))) throw new Error("Invalid timestamp");
  }
  return `  (${row.id}, ${row.account_id}, ${quote(row.receipt_no)}, ${decimal(row.principal)}, ${decimal(row.interest_rate)}, ${date(row.start_date)}, ${date(row.maturity_date)}, ${decimal(row.interest_earned, true)}, ${quote(status)}, ${date(statusDate)}, ${quote(row.created_at)}, ${quote(row.updated_at)})`;
});
if (summary.total !== 21 || summary.by_status.redeemed !== 2) {
  throw new Error("Unexpected supplied deposit coverage; re-review source before generating");
}

const sql = `-- ZYFN FD seed, following sql/zyfn_create_tables_and_seed.sql.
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
${values.join(",\n")};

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
`;

await mkdir(dirname(output), { recursive: true });
await writeFile(output, sql, "utf8");
console.log(JSON.stringify(summary));
