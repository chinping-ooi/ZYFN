"use client";

import { useMemo } from "react";
import { useSearchParams } from "next/navigation";
import type { DashboardMetrics, MonthKey } from "@/lib/dashboard/metrics";
import { calculate_dashboard_month } from "@/lib/dashboard/calculate_month";
import { kl_month_key } from "@/lib/datetime/kl_month_key";
import { snapshot_for_month } from "@/lib/dashboard/metrics";
import { dashboard_account_balances } from "@/lib/dashboard/dashboard_balances";
import { compute_spending_change } from "@/lib/spending_change";
import { fd_balance_for_month } from "@/lib/dashboard/fd_balance_for_month";
import type { AccountStatementFromDb } from "@/lib/supabase/types";
import { KpiCard } from "@/components/kpi_card";
import { useWorkspaceMonthOptions } from "@/components/workspace_toolbar_context";
import { resolve_statement_month_from_query } from "@/lib/datetime/default_statement_month";
import { DailySpendingChart } from "@/components/daily_spending_chart";
import { SpendingBreakdownCard } from "@/components/spending_breakdown_card";
import { DashboardAccountBalancesCard } from "@/components/dashboard_account_balances_card";
import type { FixedDepositRecord } from "@/lib/fixed_deposits/types";

function spending_meta(change: ReturnType<typeof compute_spending_change>) {
  if (change.direction === "flat") {
    return change.label;
  }
  const pct = `${Math.abs(change.pct).toFixed(1)}%`;
  const word = change.direction === "down" ? "lower" : "higher";
  return (
    <>
      <span
        className={`font-semibold ${
          change.direction === "down" ? "text-zyfn-green" : "text-zyfn-red"
        }`}
      >
        {pct} {word}{" "}
      </span>
      vs. previous month
    </>
  );
}

export function DashboardView({
  metrics,
  fixed_deposits,
  fd_unavailable = false,
  statements,
}: {
  metrics: DashboardMetrics;
  fixed_deposits: FixedDepositRecord[];
  fd_unavailable?: boolean;
  statements: AccountStatementFromDb[];
}) {
  const searchParams = useSearchParams();
  const month_keys = useMemo(
    () => metrics.months.map((m) => m.value),
    [metrics.months],
  );
  const month = useMemo(
    () => {
      const selected = resolve_statement_month_from_query(searchParams.get("month"), month_keys);
      return (selected === "all" ? metrics.default_month : selected) as MonthKey;
    },
    [searchParams, month_keys, metrics.default_month],
  );

  useWorkspaceMonthOptions(metrics.months);

  const snapshot = snapshot_for_month(metrics, month);
  const previous_key = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)) - 1, 0)).toISOString().slice(0, 7);
  const previous = snapshot_for_month(metrics, previous_key);

  const calculated = useMemo(() => calculate_dashboard_month(statements, month), [statements, month]);
  const spending_sen = calculated.spending_sen;
  const net_cash_flow_sen = calculated.net_sen;
  const tng_missing = (key: string) => ["TNG_EWALLET", "TNG_GO_PLUS"].some((ref) => {
    const s = statements.find((s) => s.account_ref === ref);
    return !s || (!s.rows.some((r) => kl_month_key(r.date) === key) && !s.monthly_balances?.some((b) => b.month === key));
  });
  const incomplete_month = tng_missing(month);

  const spending_change = compute_spending_change(
    spending_sen,
    previous?.spending_sen ?? 0,
  );

  const fd_balance = useMemo(() => fd_balance_for_month(fixed_deposits, statements, month),
    [fixed_deposits, statements, month]);

  const balance_rows = useMemo(
    () =>
      dashboard_account_balances(
        statements,
        fd_balance.principal_sen,
        fd_balance.count,
        month,
        fd_balance.incomplete || fd_unavailable,
      ),
    [statements, fd_balance, month, fd_unavailable],
  );

  const spending_rows = calculated.breakdown;

  const month_label = snapshot?.label ?? month;

  const daily_spending = calculated.daily;

  return (
    <div className="dashboard-shell">
      <header className="dashboard-toolbar">
        <div className="min-w-0">
          <h2 className="m-0 text-[17px] font-semibold">Monthly summary</h2>
          <p className="m-0 mt-[3px] text-[13px] text-zyfn-muted">
            Cash in/out only · excludes FD and internal transfers · {month_label}
          </p>
          {incomplete_month || calculated.unclassified_count ? (
            <p className="m-0 mt-1 text-xs text-[#805e23]" role="status">
              Available records only.
              {incomplete_month ? " TNG source data is missing for this month." : ""}
              {calculated.unclassified_count ? ` ${calculated.unclassified_count} unclassified records excluded.` : ""}
            </p>
          ) : null}
        </div>
      </header>

      {metrics.monthly.length > 0 ? (
        <>
          <div className="dashboard-columns" data-gap-check="body">
            <div className="dashboard-column dashboard-column-left">
              <div
                className="dashboard-kpi-row"
                aria-label="Monthly financial summary"
              >
                <KpiCard
                  compact_amount
                  snug
                  label="Monthly spending"
                  amount_sen={spending_sen}
                  meta={incomplete_month || tng_missing(previous_key) ? "Month comparison unavailable: missing source data" : spending_meta(spending_change)}
                />
                <KpiCard
                  compact_amount
                  snug
                  label="Net cash flow"
                  amount_sen={net_cash_flow_sen}
                  meta={<>Excludes FD · {month_label}</>}
                />
              </div>
              <SpendingBreakdownCard
                content_sized
                column_fill
                className="min-h-0 flex-1"
                rows={spending_rows.length > 0 ? spending_rows : []}
              />
            </div>
            <div className="dashboard-column dashboard-column-right">
              <DailySpendingChart
                className="shrink-0"
                month={month}
                month_label={month_label}
                series={daily_spending}
              />
              <DashboardAccountBalancesCard
                column_fill
                className="min-h-0 flex-1"
                rows={balance_rows}
                month_label={month_label}
              />
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
