import { expect, it } from "vitest";
import { dashboard_account_balances, sum_dashboard_balance_rows_sen } from "@/lib/dashboard/dashboard_balances";
import { build_dashboard_metrics } from "@/lib/dashboard/metrics";
import { fd_balance_for_month } from "@/lib/dashboard/fd_balance_for_month";
import type { AccountStatementFromDb } from "@/lib/supabase/types";
import type { TransactionDbRow } from "@/lib/supabase/transaction_rows";
import type { FixedDepositRecord } from "@/lib/fixed_deposits/types";

const statement = (ref: string, balances: [string, number][], rows: TransactionDbRow[] = []): AccountStatementFromDb => ({
  kind: "data", account_ref: ref, account_label: ref, account_kind: "bank", amount_scale: "sen", source: "supabase",
  rows, total_in_sen: 0, total_out_sen: 0, closing_sen: 999999, total_in_micro: 0, total_out_micro: 0,
  closing_micro: 99999900, row_count: rows.length,
  monthly_balances: balances.map(([month, balance_sen]) => ({ month, balance_sen, balance_micro: balance_sen * 100, status: "final" })),
});
const fd: FixedDepositRecord = { id: 1, account_id: 2, bank_code: "HLB", bank_label: "HLB", receipt_no: "sample",
  principal_major: 2000, interest_rate: 3, start_date: "2026-01-01", maturity_date: "2026-06-01",
  status: "active", status_date: "2026-05-20", interest_earned_major: null };
const txn = (date: string, type: string): TransactionDbRow => ({ date, txn_type: type, description: "FD", detail: "FD",
  fixed_deposit_id: 1, in_sen: type === "fd_withdrawal" ? 200000 : 0, out_sen: type === "fd_placement" ? 200000 : 0,
  balance_sen: 0, in_micro: 0, out_micro: 0, balance_micro: 0, sort_id: 1 });

it("changes savings, combined TNG and asset totals to the exact selected month, never newest closing", () => {
  const sources = [statement("PBE_SAVINGS", [["2026-10", 10000], ["2026-11", 20000]]),
    statement("MBB_SAVINGS", [["2026-10", 30000], ["2026-11", 40000]]),
    statement("HLB", [["2026-10", 50000], ["2026-11", 60000]]),
    statement("TNG_EWALLET", [["2026-10", 100], ["2026-11", 200]]),
    statement("TNG_GO_PLUS", [["2026-10", 300], ["2026-11", 400]])];
  const oct = dashboard_account_balances(sources, 0, 0, "2026-10", true);
  const nov = dashboard_account_balances(sources, 0, 0, "2026-11", true);
  expect(oct.map((r) => r.balance_sen)).toEqual([10000, 50000, 30000, 400, 0]);
  expect(nov.map((r) => r.balance_sen)).toEqual([20000, 60000, 40000, 600, 0]);
  expect(sum_dashboard_balance_rows_sen(oct)).toBe(90400);
  expect(sum_dashboard_balance_rows_sen(nov)).toBe(120600);
});

it("distinguishes missing monthly data from a true zero; never borrows an earlier/future month", () => {
  const sources = [statement("PBE_SAVINGS", [["2026-10", 0], ["2026-12", 100000]])];
  expect(dashboard_account_balances(sources, 0, 0, "2026-10")[0]).toMatchObject({ balance_sen: 0, available: true });
  expect(dashboard_account_balances(sources, 0, 0, "2026-11")[0]).toMatchObject({ balance_sen: 0, available: false });
  const balances = dashboard_account_balances(sources, 0, 0, "2026-11");
  balances[0].balance_sen = 99999;
  expect(sum_dashboard_balance_rows_sen(balances)).toBe(0);
});

it("keeps months with only monthly balances or excluded FD activity selectable with zero cash flow", () => {
  const metrics = build_dashboard_metrics([statement("PBE_SAVINGS", [["2026-02", 0]], [txn("2026-03-01", "fd_placement")])]);
  expect(metrics.monthly.map((m) => [m.month, m.income_sen, m.spending_sen])).toEqual([
    ["2026-02", 0, 0], ["2026-03", 0, 0],
  ]);
});

it("does not display FD principal from the register until actual linked placement transactions exist", () => {
  expect(fd_balance_for_month([fd], [], "2026-03")).toEqual({ principal_sen: 0, count: 0, incomplete: true });
  expect(fd_balance_for_month([fd], [statement("HLB", [], [{ ...txn("2026-01-01", "fd_placement"), fixed_deposit_id: null }])], "2026-03").incomplete).toBe(true);
});

it("includes an inserted placement in historical months, excludes future placements and real withdrawals", () => {
  const activity = [statement("HLB", [], [txn("2026-01-01", "fd_placement"), txn("2026-04-10", "fd_withdrawal")])];
  expect(fd_balance_for_month([fd], activity, "2025-12")).toEqual({ principal_sen: 0, count: 0, incomplete: false });
  expect(fd_balance_for_month([fd], activity, "2026-03")).toEqual({ principal_sen: 200000, count: 1, incomplete: false });
  expect(fd_balance_for_month([fd], activity, "2026-04")).toEqual({ principal_sen: 0, count: 0, incomplete: false });
});

it("never treats status observation as the actual early withdrawal date", () => {
  const activity = [statement("HLB", [], [txn("2026-01-01", "fd_placement")])];
  expect(fd_balance_for_month([{ ...fd, status: "redeemed" }], activity, "2026-03"))
    .toEqual({ principal_sen: 0, count: 0, incomplete: true });
});

it("uses actual same-month TNG balances provisionally if monthly rows were not imported", () => {
  const wallet = statement("TNG_EWALLET", [], [{ ...txn("2026-08-31", "purchase"), balance_sen: 720 },
    { ...txn("2026-11-01", "purchase"), balance_sen: 99999 }]);
  const go = statement("TNG_GO_PLUS", [["2026-08", 1515]]);
  const tng = dashboard_account_balances([wallet, go], 0, 0, "2026-08")[3];
  expect(tng).toMatchObject({ balance_sen: 2235, available: true, provisional: true });
  expect(dashboard_account_balances([wallet, go], 0, 0, "2026-10")[3])
    .toMatchObject({ balance_sen: 0, available: false, incomplete: true });
});

it("combines TNG pocket balances at 4dp before rounding the dashboard total", () => {
  const wallet = statement("TNG_EWALLET", [["2026-08", 1]]);
  const go = statement("TNG_GO_PLUS", [["2026-08", 1]]);
  wallet.monthly_balances![0].balance_micro = 50;
  go.monthly_balances![0].balance_micro = 50;
  expect(dashboard_account_balances([wallet, go], 0, 0, "2026-08")[3].balance_sen).toBe(1);
});
