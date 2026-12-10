import { calculate_dashboard_month } from "@/lib/dashboard/calculate_month";
import { micro_to_sen_display } from "@/lib/tng/money_micro";
import type { TransactionDbRow } from "@/lib/supabase/transaction_rows";
import type { MonthKey } from "@/lib/dashboard/metrics";
import type { MinorAmount } from "@/lib/money";
import type { AccountStatementFromDb } from "@/lib/supabase/types";
import type { TransactionAccountKind } from "@/lib/transactions/account_config";

const KL = "Asia/Kuala_Lumpur";

export type DailySpendingSeries = {
  /** Category labels "1" … last day of month. */
  day_labels: string[];
  /** Spending per calendar day in KL, index 0 = day 1. */
  spending_sen: MinorAmount[];
  /** Included ledger rows per day (same inclusion rules as spending_sen). */
  txn_counts: number[];
  days_in_month: number;
  month_total_sen: MinorAmount;
};

export function daily_spending_txn_count_label(count: number): string {
  return count === 1 ? "1 txn" : `${count} txns`;
}

/** Ledger out column for bank/wallet rows. */
export function ledger_money_out_sen(
  row: TransactionDbRow,
  use_micro: boolean,
): number {
  if (use_micro) {
    return row.out_micro > 0 ? micro_to_sen_display(row.out_micro) : 0;
  }
  return row.out_sen > 0 ? row.out_sen : 0;
}

/**
 * Credit card bill payments (savings/wallet out plus matching card-side credits).
 * — Any account: `txn_type` is `card_payment`, `cc_payment`, or `credit_card_payment`.
 * — Credit card ledger: `txn_type` contains `payment` or `refund` (bill pay / credits).
 */
export function is_credit_card_payment_daily_chart_row(
  row: Pick<TransactionDbRow, "txn_type">,
  account_kind: TransactionAccountKind,
): boolean {
  const type = row.txn_type.trim().toLowerCase();
  if (
    type === "card_payment" ||
    type === "cc_payment" ||
    type === "credit_card_payment"
  ) {
    return true;
  }
  if (account_kind === "credit_card") {
    return type.includes("payment") || type.includes("refund");
  }
  return false;
}

/** Money counted toward the daily chart (purchases on card `in_sen` still included). */
export function daily_chart_money_out_sen(
  row: TransactionDbRow,
  account_kind: TransactionAccountKind,
  use_micro: boolean,
): number {
  if (use_micro) {
    return row.out_micro > 0 ? micro_to_sen_display(row.out_micro) : 0;
  }
  if (account_kind === "credit_card") {
    if (row.out_sen > 0) return row.out_sen;
    if (row.in_sen > 0) return row.in_sen;
    return 0;
  }
  return row.out_sen > 0 ? row.out_sen : 0;
}

export { is_fixed_deposit_daily_chart_row } from "@/lib/dashboard/spending_donut_fd";

/**
 * Daily totals for one dashboard month (excludes FD and card bill payments).
 */
export function daily_spending_for_month(
  statements: AccountStatementFromDb[],
  month: MonthKey,
): DailySpendingSeries {
  return calculate_dashboard_month(statements, month).daily;
}

/** Long date for chart tooltips (KL calendar day). */
export function daily_spending_tooltip_date(
  month: MonthKey,
  day: number,
): string {
  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: KL,
  }).format(new Date(`${month}-${String(day).padStart(2, "0")}T12:00:00+08:00`));
}
