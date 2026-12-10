import type { TransactionDbRow } from "@/lib/supabase/transaction_rows";
import { calculate_account_summary } from "@/lib/transactions/account_summary";
import { kl_month_key } from "@/lib/datetime/kl_month_key";
import type { AccountStatementFromDb } from "@/lib/supabase/types";
import type { MinorAmount } from "@/lib/money";
import {
  mbb_2_gold_card_href,
  type Mbb2GoldCardSegment,
} from "@/lib/credit_cards/mbb_2_gold_routes";

export type Mbb2GoldBreakdownRowKey = Mbb2GoldCardSegment | "combined";

export type Mbb2GoldCardBreakdownRow = {
  key: Mbb2GoldBreakdownRowKey;
  label: string;
  href: string | null;
  spending_sen: MinorAmount;
  payments_sen: MinorAmount;
  outstanding_sen: MinorAmount | null;
  outstanding_hint: string | null;
};

function card_row_metrics(
  rows: TransactionDbRow[], month: string, key: Mbb2GoldBreakdownRowKey, label: string, href: string | null,
  balances: AccountStatementFromDb["monthly_balances"] = [],
): Mbb2GoldCardBreakdownRow {
  const selected = rows.filter((r) => month === "all" || kl_month_key(r.date) === month);
  const calculated = calculate_account_summary(rows, month, "credit_card", "sen");
  const last = [...selected].sort((a,b) => b.date.localeCompare(a.date) || b.sort_id-a.sort_id)[0];
  const checkpoint = month === "all" ? [...balances].sort((a,b) => b.month.localeCompare(a.month))[0] : balances.find((b) => b.month === month);
  const owed = checkpoint?.balance_sen ?? last?.monthly_balance_sen ?? (last && !last.balance_missing ? last.balance_sen : null);
  return { key, label, href, spending_sen: calculated.spending_sen,
    payments_sen: selected.filter((r) => ["cc_payment", "card_payment", "credit_card_payment"].includes(r.txn_type.toLowerCase()))
      .reduce((total,r) => total+r.in_sen,0),
    outstanding_sen: owed, outstanding_hint: owed === null ? "No verified balance for this month" : null };
}

/** Month-level spending, payments, and closing balance per card and combined. */
export function mbb_2_gold_card_breakdown(
  month: string,
  visa_rows: TransactionDbRow[],
  amex_rows: TransactionDbRow[],
  combined_rows: TransactionDbRow[],
  _visa_closing_sen: MinorAmount,
  _amex_closing_sen: MinorAmount,
  monthly?: { visa: AccountStatementFromDb["monthly_balances"]; amex: AccountStatementFromDb["monthly_balances"] },
): Mbb2GoldCardBreakdownRow[] {
  const visa = card_row_metrics(
    visa_rows,
    month,
    "1697",
    "Visa 1697",
    mbb_2_gold_card_href("1697"),
    monthly?.visa,
  );
  const amex = card_row_metrics(
    amex_rows,
    month,
    "8060",
    "Amex 8060",
    mbb_2_gold_card_href("8060"),
    monthly?.amex,
  );

  const combined_outstanding =
    visa.outstanding_sen === null || amex.outstanding_sen === null ? null : visa.outstanding_sen + amex.outstanding_sen;

  const combined_slice = calculate_account_summary(combined_rows, month, "mbb_2_gold_combined", "sen");

  const combined: Mbb2GoldCardBreakdownRow = {
    key: "combined",
    label: "Combined",
    href: null,
    spending_sen: combined_slice.spending_sen,
    payments_sen: visa.payments_sen + amex.payments_sen,
    outstanding_sen: combined_outstanding,
    outstanding_hint:
      combined_outstanding === null
        ? "Combined balance unavailable: a card balance is missing"
        : null,
  };

  return [visa, amex, combined];
}

export function mbb_2_gold_used_limit_sen(
  breakdown: Mbb2GoldCardBreakdownRow[],
): MinorAmount | null {
  const combined = breakdown.find((r) => r.key === "combined");
  return combined?.outstanding_sen ?? null;
}

export function mbb_2_gold_limit_segment_sen(
  breakdown: Mbb2GoldCardBreakdownRow[],
): { visa_sen: MinorAmount | null; amex_sen: MinorAmount | null } {
  const visa = breakdown.find((r) => r.key === "1697");
  const amex = breakdown.find((r) => r.key === "8060");
  return {
    visa_sen: visa?.outstanding_sen ?? null,
    amex_sen: amex?.outstanding_sen ?? null,
  };
}