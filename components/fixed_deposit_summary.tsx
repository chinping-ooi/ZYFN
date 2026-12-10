import { format_calendar_date } from "@/lib/format/date";
import { format_money, major_to_minor } from "@/lib/format/money";
import type { FixedDepositSummary } from "@/lib/fixed_deposits/types";
import { KpiCard } from "@/components/kpi_card";

function next_maturity_meta(summary: FixedDepositSummary): string {
  if (!summary.next_maturity_date) return "—";
  const days = summary.next_maturity_days_left;
  const days_part =
    days === null
      ? ""
      : typeof days === "number"
        ? `in ${days} day${days === 1 ? "" : "s"}`
        : `in ${days}`;
  const principal_part =
    summary.next_maturity_principal_major != null
      ? `RM ${format_money(major_to_minor(summary.next_maturity_principal_major))}`
      : "";
  const receipt = summary.next_maturity_receipt ?? "";
  return [days_part, principal_part, receipt].filter(Boolean).join(" · ");
}

export function FixedDepositSummaryCards({
  summary,
}: {
  summary: FixedDepositSummary;
}) {
  return (
    <section
      className="statement-summary kpis mb-5 grid grid-cols-1 gap-[18px] sm:grid-cols-2 xl:grid-cols-4"
      aria-label="Fixed deposit summary"
    >
      <KpiCard
        compact_amount
        label="Active FDs"
        primary_value={summary.incomplete ? "Pending" : String(summary.active_count)}
        meta={summary.incomplete ? "Awaiting linked FD transactions" : `${summary.matured_count} matured`}
      />
      <KpiCard
        compact_amount
        label="Next maturity"
        primary_value={
          summary.incomplete ? "Pending" : summary.next_maturity_date
            ? format_calendar_date(summary.next_maturity_date)
            : "—"
        }
        meta={summary.incomplete ? "Transaction history incomplete" : next_maturity_meta(summary)}
      />
      <KpiCard
        compact_amount
        label="FD Interest"
        primary_value={summary.interest_pending ? "Pending" : undefined}
        amount_sen={summary.interest_pending ? null : major_to_minor(summary.total_interest_earned_major)}
        meta="Actual credits in selected period"
      />
      <KpiCard
        compact_amount
        label="Active principal"
        primary_value={summary.incomplete ? "Pending" : undefined}
        amount_sen={major_to_minor(summary.active_principal_major)}
      />
    </section>
  );
}
