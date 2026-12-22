import type { MinorAmount } from "@/lib/money";
import type { AccountStatementFromDb } from "@/lib/supabase/types";
import { micro_to_sen_display } from "@/lib/tng/money_micro";
import { kl_month_key } from "@/lib/datetime/kl_month_key";
import {
  HLB_ACCOUNT,
  MBB_SAVINGS_ACCOUNT,
  PBE_SAVINGS_ACCOUNT,
  TNG_EWALLET_ACCOUNT,
  TNG_GO_PLUS_ACCOUNT,
} from "@/lib/transactions/account_config";

export type DashboardBalanceRow = {
  id: string;
  name: string;
  sub_label: string;
  balance_sen: MinorAmount;
  available?: boolean;
  provisional?: boolean;
  incomplete?: boolean;
};

function find_statement(
  statements: AccountStatementFromDb[],
  account_ref: string,
): AccountStatementFromDb | undefined {
  return statements.find((s) => s.account_ref === account_ref);
}

/** Savings, wallet, and fixed-deposit rows for the dashboard balance card. */
export function dashboard_account_balances(
  statements: AccountStatementFromDb[],
  fd_active_principal_sen: MinorAmount,
  fd_active_count: number,
  month: string,
  fd_incomplete = false,
): DashboardBalanceRow[] {
  const pbe = find_statement(statements, PBE_SAVINGS_ACCOUNT.account_ref);
  const hlb = find_statement(statements, HLB_ACCOUNT.account_ref);
  const mbb = find_statement(statements, MBB_SAVINGS_ACCOUNT.account_ref);
  const tng_wallet = find_statement(statements, TNG_EWALLET_ACCOUNT.account_ref);
  const tng_go = find_statement(statements, TNG_GO_PLUS_ACCOUNT.account_ref);

  const balance = (s: AccountStatementFromDb | undefined) => {
    const checkpoint = s?.monthly_balances?.find((b) => b.month === month);
    return { amount: checkpoint ? (s?.amount_scale === "micro" ? micro_to_sen_display(checkpoint.balance_micro) : checkpoint.balance_sen) : 0,
      micro: checkpoint?.balance_micro ?? 0,
      available: !!checkpoint, provisional: checkpoint?.status === "provisional" };
  };
  const tng_balance = (s: AccountStatementFromDb | undefined) => {
    const result = balance(s);
    if (result.available || !month || !s) return result;
    // If the monthly seed is absent, use only an actual printed balance IN this month.
    // Never carry an earlier/later month's balance across a missing source period.
    const last = s.rows.filter((r) => kl_month_key(r.date) === month && !r.balance_missing)
      .sort((a, b) => b.date.localeCompare(a.date) || b.sort_id - a.sort_id)[0];
    if (!last) return result;
    const micro = s.amount_scale === "micro" ? last.balance_micro : last.balance_sen * 100;
    return { amount: micro_to_sen_display(micro), micro, available: true, provisional: true };
  };
  const pbe_balance = balance(pbe), hlb_balance = balance(hlb), mbb_balance = balance(mbb);
  const wallet_balance = tng_balance(tng_wallet), go_balance = tng_balance(tng_go);
  const tng_sen = micro_to_sen_display(wallet_balance.micro + go_balance.micro);

  const fd_sub =
    fd_active_count > 0
      ? `${fd_active_count} active placement${fd_active_count === 1 ? "" : "s"}`
      : "No active placements";

  return [
    {
      id: "pbe_savings",
      name: "Public Bank",
      sub_label: "Savings account",
      balance_sen: pbe_balance.amount,
      available: pbe_balance.available, provisional: pbe_balance.provisional,
    },
    {
      id: "hlb",
      name: "Hong Leong Bank",
      sub_label: "Savings account",
      balance_sen: hlb_balance.amount,
      available: hlb_balance.available, provisional: hlb_balance.provisional,
    },
    {
      id: "mbb_savings",
      name: "Maybank",
      sub_label: "Savings account",
      balance_sen: mbb_balance.amount,
      available: mbb_balance.available, provisional: mbb_balance.provisional,
    },
    {
      id: "tng",
      name: "Touch 'n Go",
      sub_label: "eWallet + GO+",
      balance_sen: wallet_balance.available && go_balance.available ? tng_sen : 0,
      available: wallet_balance.available && go_balance.available,
      provisional: wallet_balance.provisional || go_balance.provisional || !wallet_balance.available || !go_balance.available,
      incomplete: !wallet_balance.available || !go_balance.available,
    },
    {
      id: "fixed_deposits",
      name: "Fixed deposits",
      sub_label: fd_sub,
      balance_sen: fd_active_principal_sen,
      provisional: fd_incomplete,
      incomplete: fd_incomplete,
      available: !fd_incomplete || fd_active_count > 0,
    },
  ];
}

/** Sum dashboard balance rows in integer sen (no float drift). */
export function sum_dashboard_balance_rows_sen(
  rows: DashboardBalanceRow[],
): MinorAmount {
  return rows.reduce((sum, row) => sum + (row.available === false ? 0 : row.balance_sen), 0);
}

/** A missing component makes the total unknown, not the sum of a partial account list. */
export function dashboard_assets_summary(rows: DashboardBalanceRow[]) {
  const missing = rows.filter((r) => r.available === false || r.incomplete).map((r) => r.name);
  return { amount_sen: missing.length ? null : sum_dashboard_balance_rows_sen(rows), missing,
    provisional: rows.some((r) => r.provisional) };
}
