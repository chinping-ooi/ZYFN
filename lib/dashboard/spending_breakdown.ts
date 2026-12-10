import { calculate_dashboard_month } from "@/lib/dashboard/calculate_month";
import type { MonthKey } from "@/lib/dashboard/metrics";
import type { AccountStatementFromDb } from "@/lib/supabase/types";
import type { MinorAmount } from "@/lib/money";

export type SpendingAccountRow = {
  id: string;
  label: string;
  account_type: string;
  amount_sen: MinorAmount;
  count: number;
  pct: number;
};

export function spending_breakdown_for_month(statements: AccountStatementFromDb[], month: MonthKey): SpendingAccountRow[] {
  return calculate_dashboard_month(statements, month).breakdown;
}

export function spending_total_sen(rows: Pick<SpendingAccountRow, "amount_sen">[]): number {
  return rows.reduce((sum, row) => sum + row.amount_sen, 0);
}