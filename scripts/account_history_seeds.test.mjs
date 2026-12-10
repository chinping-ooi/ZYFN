import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const load = async (name) => JSON.parse(await readFile(`private/staging/${name}`, 'utf8'));
const money = (v) => Number(v).toFixed(4);

test('each account exports every staged transaction exactly once with unchanged money and direction', async () => {
  const current = await load('transactions_reviewed.json');
  const earlier = (await load('excluded_rows.json')).filter((r) => [4, 5].includes(r.sub_account_id)
    && r.evidence.file === 'data.txt' && r.date < '2025-11-01');
  const expected = [...current, ...earlier];
  const groups = { tng: [4, 5], hlb: [2], mbb: [3, 8, 9], pbe: [1, 6, 7] };
  const counts = {};
  for (const [bank, ids] of Object.entries(groups)) {
    const sql = await readFile(`private/sql/zyfn_insert_${bank}_history.sql`, 'utf8');
    const block = sql.split('insert into account_history_txns')[1].split('create temporary table account_history_balances')[0];
    const lines = block.split('\n').filter((l) => l.startsWith('('));
    const seeds = expected.filter((r) => ids.includes(r.sub_account_id));
    assert.equal(lines.length, seeds.length, bank);
    const signatures = (list) => list.reduce((m, x) => (m.set(x, (m.get(x) ?? 0) + 1), m), new Map());
    const actual = lines.map((l) => {
      const head = l.match(/^\((\d+),'(\d{4}-\d{2}-\d{2})'/);
      const amount = l.match(/,'(in|out)',([\d.]+),/);
      assert(head && amount);
      counts[head[1]] = (counts[head[1]] ?? 0) + 1;
      return `${head[1]}|${head[2]}|${amount[1]}|${money(amount[2])}`;
    });
    assert.deepEqual(signatures(actual), signatures(seeds.map((r) =>
      `${r.sub_account_id}|${r.date}|${r.direction}|${money(r.amount)}`)));
    const keys = [...block.matchAll(/'history:\d+:\d{4}-\d{2}-\d{2}:\d+'/g)].map((m) => m[0]);
    assert.equal(new Set(keys).size, seeds.length);
    assert(!/insert into public\.zyfn_transfers|\bfd_id\b/i.test(sql));
    if (bank === 'pbe') {
      assert(sql.includes("set last4='4104'"));
      assert(sql.includes("where account_id=6 and last4='1416'"));
    }
    if (bank === 'mbb') {
      assert(sql.includes("set last4='1697'"));
      assert(sql.includes("where account_id=8 and last4='1617'"));
    }
    if (bank === 'pbe') for (const r of seeds.filter((r) => r.raw_detail)) {
      assert(sql.includes(`${r.description} | ${r.raw_detail}`.replace(/'/g, "''")));
    }
  }
  assert.equal(expected.length, 3516);
  console.log('Verified account transaction counts:', counts);
});

test('all printed TNG text records are represented exactly once; PDF overlap is not duplicated', async () => {
  const parsed = (await load('tng_text_source_parse.json')).rows
    .filter((r) => !r.review_reasons.includes('Derived from eWallet reload'));
  const rows = [...await load('transactions_reviewed.json'), ...await load('excluded_rows.json')]
    .filter((r) => r.evidence.file === 'data.txt');
  assert.equal(parsed.length, 2757);
  assert.equal(rows.length, parsed.length);
  const byId = new Map(rows.map((r) => [r.evidence.temp_id, r]));
  assert.equal(byId.size, parsed.length);
  for (const p of parsed) {
    const r = byId.get(p.temp_id);
    assert(r, p.temp_id);
    assert.equal(r.date, p.txn_at.slice(0, 10));
    assert.equal(r.direction, p.direction);
    assert.equal(r.amount, money(p.amount_major));
    assert.equal(r.balance, money(p.balance_after_major));
  }
  const pdf = (await load('tng-decrypt.pdf.parse.json')).result.rows
    .filter((r) => !r.review_reasons.includes('Derived from eWallet reload'));
  const pdfRows = (await load('transactions_reviewed.json')).filter((r) => r.evidence.file === 'tng-decrypt.pdf');
  assert.equal(pdfRows.length + (await load('tng_pdf_overlap.json')).matched, pdf.length);
  assert.equal(pdf.length, 49);
});
