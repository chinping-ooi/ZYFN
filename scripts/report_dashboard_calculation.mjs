/** Independently verify Dashboard money against a read-only DB snapshot + prepared source update. */
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createServer } from 'vite';
const load = async (name) => JSON.parse(await readFile(`private/staging/${name}`, 'utf8'));
const db = await load('dashboard_database_audit.json'), update = await load('tng_source_update.json');
const sourceInfo = await load('tng_source_info.json');
const text = await readFile(sourceInfo.path, 'utf8');
const printed = {};
for (const m of text.matchAll(/^(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(?:Success|Pending|Failed)\b/gm)) {
  const month = `${m[3]}-${m[2].padStart(2, '0')}`; printed[month] = (printed[month] ?? 0) + 1;
}
const supplemental = update.additions.map((r) => ({ ...r, fd_id: null }));
const after = [...db.zyfn_transactions.map((r) => {
  const corrected = update.corrections?.find((c) => c.id === r.id);
  return corrected ? { ...r, direction: corrected.direction } : r;
}), ...supplemental];
const balances = db.zyfn_monthly_balances.map((r) => ({ ...r }));
for (const b of update.monthly) {
  const index = balances.findIndex((r) => r.sub_account_id === b.sub_account_id && r.month === b.month);
  if (index < 0) balances.push(b); else balances[index] = b;
}
const parseMicro = (v) => {
  const m = String(v).match(/^(\d+)(?:\.(\d{1,4}))?$/);
  if (!m) throw Error('Invalid audit money');
  return BigInt(m[1]) * 10000n + BigInt((m[2] ?? '').padEnd(4, '0'));
};
const server = await createServer({ configFile: false, server: { middlewareMode: true },
  resolve: { alias: { '@': resolve('.') } }, appType: 'custom' });
try {
  const { calculate_dashboard_month } = await server.ssrLoadModule('/lib/dashboard/calculate_month.ts');
  const { map_transaction_row } = await server.ssrLoadModule('/lib/supabase/transaction_rows.ts');
  const { DASHBOARD_ACCOUNTS } = await server.ssrLoadModule('/lib/transactions/account_config.ts');
  const statements = (rows) => DASHBOARD_ACCOUNTS.map((c) => ({ account_ref: c.account_ref,
    account_label: c.account_label, account_kind: c.kind, amount_scale: [4,5].includes(c.account_id) ? 'micro' : 'sen',
    rows: rows.filter((r) => r.sub_account_id === c.account_id).map((r) => map_transaction_row({ ...r,
      txn_at: r.date, txn_type: r.type, balance_after: r.balance, fixed_deposit_id: r.fd_id }, c.kind)),
    monthly_balances: balances.filter((b) => b.sub_account_id === c.account_id).map((b) => ({
      month: b.month.slice(0,7), balance_micro: Number(parseMicro(b.balance)), balance_sen: Math.round(Number(parseMicro(b.balance)) / 100), status: b.status })),
  }));
  const beforeModels = statements(db.zyfn_transactions), afterModels = statements(after);
  const months = [...new Set(after.map((r) => r.date.slice(0,7)))].sort();
  const results = [];
  for (const month of months) {
    const calc = calculate_dashboard_month(afterModels, month);
    let independentIn = 0n, independentOut = 0n;
    for (const row of after.filter((r) => r.date.startsWith(month))) {
      if (!row.type || ['transfer', 'cc_payment', 'fd_placement', 'fd_withdrawal'].includes(row.type)) continue;
      if (row.direction === 'in') independentIn += parseMicro(row.amount);
      else independentOut += parseMicro(row.amount);
    }
    if (BigInt(calc.income_micro) !== independentIn || BigInt(calc.spending_micro) !== independentOut) throw Error(`Independent money check failed: ${month}`);
    const daily = calc.daily.spending_sen.reduce((a,b) => a+b,0);
    const categories = calc.breakdown.reduce((a,b) => a+b.amount_sen,0);
    if (daily !== calc.spending_sen || categories !== calc.spending_sen) throw Error(`Dashboard components disagree: ${month}`);
    const old = calculate_dashboard_month(beforeModels, month);
    results.push({ month, before: { income_sen: old.income_sen, spending_sen: old.spending_sen, net_sen: old.net_sen },
      after: { income_sen: calc.income_sen, spending_sen: calc.spending_sen, net_sen: calc.net_sen },
      daily_sum_sen: daily, category_sum_sen: categories, verified_against_independent_micro_sum: true });
  }
  const report = { source: sourceInfo, printed_records_by_month: printed, existing_transactions: db.zyfn_transactions.length,
    supplemental_transactions: supplemental.length, resulting_transactions: after.length, monthly_balances: balances.length,
    results, notes: ['No live database changes performed. After values require applying the prepared incremental TNG SQL.',
      'TNG printed balances are used for assets; missing unprinted GO+ debits are never fabricated.',
      'FD assets remain pending until actual linked placement transactions are available.',
      'Embedded reload fees remain deferred under the approved fee-structure decision; no fee amount is invented from ambiguous transfer matches.',
      'Refund credits are external cash receipts, not salary; card payments and reloads are excluded from external cash flow.'] };
  report.balance_rollforward = [];
  for (const sub of [1,2,3,4,5]) {
    const ordered = balances.filter((b) => b.sub_account_id === sub).sort((a,b) => a.month.localeCompare(b.month));
    for (let i = 1; i < ordered.length; i++) {
      const previous = ordered[i-1], current = ordered[i];
      const previousMonthEnd = new Date(`${current.month}T00:00:00Z`); previousMonthEnd.setUTCDate(0);
      if (previous.month.slice(0,7) !== previousMonthEnd.toISOString().slice(0,7)) continue;
      const movement = after.filter((r) => r.sub_account_id === sub && r.date.startsWith(current.month.slice(0,7)))
        .reduce((total,r) => total + (r.direction === 'in' ? 1n : -1n) * parseMicro(r.amount), 0n);
      const expected = parseMicro(previous.balance) + movement;
      const supplied = parseMicro(current.balance);
      report.balance_rollforward.push({ sub_account_id: sub, month: current.month.slice(0,7),
        opening_micro: String(parseMicro(previous.balance)), movement_micro: String(movement),
        expected_micro: String(expected), supplied_micro: String(supplied), difference_micro: String(supplied-expected),
        matches: expected === supplied,
        note: sub === 5 ? 'Original GO+ balances are retained; unprinted debit counterparts can prevent a full rollforward.' : 'Original source balance retained; discrepancies require source review.' });
    }
  }
  await writeFile('private/staging/dashboard_calculation_audit.json', JSON.stringify(report, null, 2));
  const rm = (sen) => (sen / 100).toFixed(2);
  await writeFile('private/staging/dashboard_calculation_audit.txt', ['DASHBOARD CALCULATION AUDIT / 计算核对',
    `Original TNG: ${sourceInfo.path}`, `TNG original transaction count: ${Object.values(printed).reduce((a,b)=>a+b,0)}`,
    'Month | External receipts RM | Spending RM | Net cash flow RM | Daily/categories agree',
    ...results.map((r) => `${r.month} | ${rm(r.after.income_sen)} | ${rm(r.after.spending_sen)} | ${rm(r.after.net_sen)} | YES`),
    '', 'BALANCE ROLLFORWARD / 期初加净流动与原文余额核对',
    ...report.balance_rollforward.map((r) => `account ${r.sub_account_id} | ${r.month} | ${r.matches ? 'MATCH' : `REVIEW: difference ${r.difference_micro} in 0.0001 RM units`} | ${r.note}`),
    '', ...report.notes].join('\n'));
  console.log(JSON.stringify({ verifiedMonths: results.length, resultingTransactions: after.length,
    TngSourceRecords: Object.values(printed).reduce((a,b)=>a+b,0), allMoneyChecksPassed: true,
    balanceSourceReviewRequired: report.balance_rollforward.filter((r) => !r.matches).reduce((counts,r) =>
      (counts[r.sub_account_id]=(counts[r.sub_account_id]??0)+1,counts),{}) }));
} finally { await server.close(); }
