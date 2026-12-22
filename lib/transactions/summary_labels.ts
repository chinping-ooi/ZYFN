import type { TransactionDbRow } from "@/lib/supabase/transaction_rows";
import type { TransactionAccountKind } from "@/lib/accounts/types";

export function income_label(row: TransactionDbRow, kind: TransactionAccountKind): string {
  const type = row.txn_type.trim().toLowerCase();
  const text = `${row.description} ${row.detail}`;
  const cashback = /cash\s*back|cash\s+rebate|megabonus/i;
  // Source wording wins over historical generic hints such as "Cash rebate / refund".
  if (type === "cashback" || cashback.test(row.description)) return "Cashback";
  if (/\brefund\b/i.test(row.description)) return "Refund";
  if (cashback.test(row.detail) && !/\brefund\b/i.test(row.detail)) return "Cashback";
  if (type === "refund" || /\brefund\b/i.test(text)) return "Refund";
  if (type === "salary") return "Salary";
  if (type === "interest" || /go\+ daily/i.test(type)) {
    if (row.fixed_deposit_id || /\bFD\b|\bIFD|\bFRTD|fixed deposit|term deposit/i.test(text)) return "FD Interest";
    if (kind === "tng_go_plus" || row.tng_sub_account === "go_plus") return "GO+ Interest";
    return "Bank Interest";
  }
  return "Other Income";
}

export function spending_label(row: TransactionDbRow): string {
  const type = row.txn_type.trim().toLowerCase();
  const text = `${row.description} ${row.detail}`;
  if (/annual.*fee/i.test(text)) return "Annual Fee";
  if (/service tax|\bSST\b/i.test(text)) return "Service Tax";
  if (type === "interest" || /finance charge/i.test(text)) return "Finance Charges";
  if (type === "fee" || /\bbank fees?\b|fees for bankcard|handling chrg|service charge/i.test(text)) return "Bank Fees";
  return ({ purchase: "Purchase", payment: "Purchase", debit: "Purchase", retail: "Purchase", rental: "Rental", ptptn: "PTPTN", telco: "Telco",
    transport: "Transport", travel: "Travel" } as Record<string, string>)[type] ?? "Other Spending";
}
