import { expect, it } from "vitest";
import { calculate_dashboard_month } from "@/lib/dashboard/calculate_month";
import { map_transaction_row } from "@/lib/supabase/transaction_rows";
import { dashboard_account_balances, dashboard_assets_summary } from "@/lib/dashboard/dashboard_balances";
import type { AccountStatementFromDb } from "@/lib/supabase/types";

const ledger = (kind: AccountStatementFromDb["account_kind"], rows: [string, "in"|"out", string, string?][]): AccountStatementFromDb => ({
  kind: "data", source: "supabase", account_ref: kind, account_kind: kind, account_label: kind,
  amount_scale: kind.startsWith('tng') ? "micro" : "sen", rows: rows.map(([type, direction, amount, date], i) =>
    map_transaction_row({ id: i + 1, sort_no: i + 1, txn_at: date ?? "2026-09-01", txn_type: type,
      direction, amount, balance_after: "0", description: type, detail: type }, kind)),
  total_in_sen: 0, total_out_sen: 0, closing_sen: 0, total_in_micro: 0, total_out_micro: 0, closing_micro: 0, row_count: rows.length,
});

it("counts actual expenses once across bank/cards/TNG, excluding reloads, bill payments and FD principal", () => {
  const rows = [ledger("bank", [["salary", "in", "1000"], ["purchase", "out", "7"],
    ["transfer", "out", "200"], ["cc_payment", "out", "300"], ["fd_placement", "out", "400"], ["fd_withdrawal", "in", "400"]]),
  ledger("credit_card", [["purchase", "out", "20"], ["refund", "in", "3"], ["cc_payment", "in", "300"],
    ["transfer", "out", "20"], ["interest", "out", "0.17"]]),
  ledger("tng_wallet", [["transfer", "in", "20"], ["purchase", "out", "12.50"]]),
  ledger("tng_go_plus", [["transfer", "in", "100"], ["interest", "in", "0.0036"], ["interest", "in", "0.0036"]])];
  const c = calculate_dashboard_month(rows, "2026-09");
  expect(c.spending_sen).toBe(3967);
  expect(c.income_sen).toBe(100301);
  expect(c.net_sen).toBe(96334);
  expect(c.daily.spending_sen.reduce((a,b) => a+b,0)).toBe(3967);
  expect(c.breakdown.reduce((a,b) => a+b.amount_sen,0)).toBe(3967);
  expect(c.breakdown.map((r) => r.label)).not.toContain("transfer");
});

it("keeps all component totals reconciled with sub-cent money and month/year boundaries", () => {
  const data = [ledger("tng_wallet", [["purchase", "out", "0.0050", "2026-09-01"],
    ["rental", "out", "0.0050", "2026-09-02"], ["purchase", "out", "100", "2026-10-01"]])];
  const c = calculate_dashboard_month(data, "2026-09");
  expect(c.spending_sen).toBe(1);
  expect(c.daily.spending_sen.reduce((a,b) => a+b,0)).toBe(1);
  expect(c.breakdown.reduce((a,b) => a+b.amount_sen,0)).toBe(1);
  expect(calculate_dashboard_month(data, "2026-10").spending_sen).toBe(10000);
  expect(calculate_dashboard_month(data, "2024-02").daily.days_in_month).toBe(29);
  expect(calculate_dashboard_month(data, "2026-02").daily.days_in_month).toBe(28);
});

it("includes linked FD interest, excludes unknown-purpose records, and never guesses card direction", () => {
  const data = ledger("credit_card", [["interest", "in", "1.23"], ["", "out", "500"], ["purchase", "in", "50"]]);
  data.rows[0].fixed_deposit_id = 1;
  const c = calculate_dashboard_month([data], "2026-09");
  expect(c.spending_sen).toBe(0);
  expect(c.unclassified_count).toBe(1);
  expect(c.income_sen).toBe(5123);
});

it("never declares incomplete asset balances complete or adds one TNG pocket as the whole wallet", () => {
  const s = ledger("bank", []);
  const models = ["PBE_SAVINGS", "HLB", "MBB_SAVINGS", "TNG_EWALLET", "TNG_GO_PLUS"].map((ref) => ({ ...s,
    account_ref: ref, monthly_balances: [{ month: "2026-09", balance_sen: 0, balance_micro: 0, status: "final" as const }] }));
  expect(dashboard_assets_summary(dashboard_account_balances(models, 0, 0, "2026-09")))
    .toMatchObject({ amount_sen: 0, missing: [] });
  models[4].monthly_balances = [];
  models[3].monthly_balances[0].balance_sen = 99999;
  const rows = dashboard_account_balances(models, 0, 0, "2026-09");
  expect(rows[3]).toMatchObject({ available: false, balance_sen: 0 });
  expect(dashboard_assets_summary(rows).amount_sen).toBeNull();
});
