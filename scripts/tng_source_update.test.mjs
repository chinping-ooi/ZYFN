import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const load = async (f) => JSON.parse(await readFile(`private/staging/${f}`, 'utf8'));
test('latest original TNG preserves all saved occurrences, adds only missing records, and deduplicates PDF', async () => {
  const u = await load('tng_source_update.json'), db = await load('dashboard_database_audit.json');
  const existing = db.zyfn_transactions.filter((r) => [4,5].includes(r.sub_account_id));
  const source = [...await load('transactions_reviewed.json'), ...await load('excluded_rows.json')]
    .filter((r) => [4,5].includes(r.sub_account_id) && r.evidence.file === 'data.txt');
  const key = (r) => [r.sub_account_id,r.date,r.direction,Number(r.amount).toFixed(4),Number(r.balance).toFixed(4)].join('|');
  const multiset = (rows) => rows.reduce((m,r) => (m.set(key(r),(m.get(key(r))??0)+1),m),new Map());
  assert.equal(u.preserved, 2539); assert.equal(u.corrections.length,3); assert.equal(u.additions.length,215); assert.equal(u.total,2757);
  const corrected = existing.map((r) => { const c=u.corrections.find((c)=>c.id===r.id); return c ? {...r,direction:c.direction}:r; });
  assert.deepEqual(multiset([...corrected,...u.additions]),multiset(source));
  assert(u.additions.every((r) => Number(r.balance) >= 0 && r.evidence.file === 'data.txt'));
  assert.equal((await load('tng_pdf_overlap.json')).matched,49);
  assert.equal(u.monthly.length,6);
  const sql = await readFile('private/sql/zyfn_update_tng_from_latest_source.sql','utf8');
  assert(!/delete from|truncate|insert into public\.zyfn_transfers/i.test(sql));
  assert(sql.includes('update public.zyfn_transactions saved set direction=seed.direction'));
  assert(sql.includes('on conflict(sub_account_id,import_key) do nothing'));
});
