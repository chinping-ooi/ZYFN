import { calculate_dashboard_month } from "@/lib/dashboard/calculate_month";
import { is_fixed_deposit_daily_chart_row } from "@/lib/dashboard/spending_donut_fd";
import type { MonthKey } from "@/lib/dashboard/metrics";
import { kl_month_key } from "@/lib/datetime/kl_month_key";
import type { AccountStatementFromDb } from "@/lib/supabase/types";
import type { InOutFlowBreakdown } from "@/lib/transactions/in_out_flow";
import { build_overview_flow_slices } from "@/lib/transactions/in_out_flow";

/**
 * Dashboard Overview donut: cash-flow in, cash-flow out (no FD), and FD placement out.
 * Centre net matches dashboard KPIs (in − spending, FD out shown only as its slice).
 */
export function dashboard_overview_flow_for_month(
  statements: AccountStatementFromDb[],
  month: MonthKey,
  in_label = "Total in",
  out_label = "Total out",
  fd_label = "FD",
): InOutFlowBreakdown {
  const calculated = calculate_dashboard_month(statements, month);
  let total_fd_out_micro = 0, fd_count = 0;
  for (const statement of statements) for (const row of statement.rows) {
    if (kl_month_key(row.date) !== month || row.txn_type === "interest" || !is_fixed_deposit_daily_chart_row(row)) continue;
    const amount = statement.amount_scale === "micro" ? row.out_micro : row.out_sen * 100;
    if (amount > 0) { total_fd_out_micro += amount; fd_count++; }
  }
  const total_in_sen = calculated.income_sen, total_out_sen = calculated.spending_sen;
  const total_in_micro = calculated.income_micro, total_out_micro = calculated.spending_micro;
  const total_fd_out_sen = Math.round(total_fd_out_micro / 100);
  const in_count = calculated.income_count, out_count = calculated.spending_count;

  return build_overview_flow_slices({
    scale: "sen",
    in_label,
    out_label,
    fd_label,
    total_in_sen,
    total_out_sen,
    total_fd_out_sen,
    total_in_micro,
    total_out_micro,
    total_fd_out_micro,
    in_count,
    out_count,
    fd_count,
  });
}