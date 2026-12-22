import { calculate_dashboard_month } from "@/lib/dashboard/calculate_month";
import type { TransactionDbRow, AmountScale } from "@/lib/supabase/transaction_rows";
import type { TransactionAccountKind } from "@/lib/accounts/types";
import type { AccountStatementFromDb } from "@/lib/supabase/types";

export function calculate_account_summary(rows: TransactionDbRow[], month: string,
  account_kind: TransactionAccountKind, amount_scale: AmountScale) {
  const statement: AccountStatementFromDb = { kind: "data", source: "supabase", account_ref: "summary",
    account_label: "Summary", account_kind, amount_scale, rows, row_count: rows.length,
    total_in_sen: 0, total_out_sen: 0, closing_sen: 0,
    total_in_micro: 0, total_out_micro: 0, closing_micro: 0 };
  return calculate_dashboard_month([statement], month);
}
