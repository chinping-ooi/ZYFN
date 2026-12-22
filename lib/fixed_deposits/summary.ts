import type {
  FixedDepositRecord,
  FixedDepositSummary,
  FixedDepositActivity,
} from "@/lib/fixed_deposits/types";
import { fd_balance_for_month } from "@/lib/dashboard/fd_balance_for_month";
import { kl_month_key } from "@/lib/datetime/kl_month_key";

function days_until_maturity(maturity_date: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const mat = new Date(`${maturity_date}T00:00:00`);
  return Math.ceil((mat.getTime() - today.getTime()) / 86_400_000);
}

function format_days_left(days: number): number | string {
  if (days < 0) return "Overdue";
  if (days === 0) return "Due today";
  return days;
}

export function summarize_fixed_deposits(
  rows: FixedDepositRecord[],
): FixedDepositSummary {
  let active_principal_major = 0;
  let active_count = 0;
  let matured_count = 0;
  let total_interest_earned_major = 0;

  const active_rows: FixedDepositRecord[] = [];

  for (const row of rows) {
    if (row.status === 1 || row.status === "active") {
      active_count += 1;
      active_principal_major += row.principal_major;
      active_rows.push(row);
    } else if (row.status === 0 || row.status === "matured" || row.status === "redeemed") {
      if (row.status !== "redeemed") matured_count += 1;
      total_interest_earned_major += row.interest_earned_major ?? 0;
    }
  }

  active_rows.sort((a, b) => a.maturity_date.localeCompare(b.maturity_date));
  const next = active_rows[0];
  const next_days =
    next?.maturity_date != null
      ? format_days_left(days_until_maturity(next.maturity_date))
      : null;

  return {
    active_principal_major,
    active_count,
    matured_count,
    next_maturity_date: next?.maturity_date ?? null,
    next_maturity_receipt: next?.receipt_no ?? null,
    next_maturity_principal_major: next?.principal_major ?? null,
    next_maturity_days_left: next_days,
    total_interest_earned_major,
  };
}

/** Dated actual activity for period summaries; no register-interest allocation. */
export function summarize_fd_activity(records: FixedDepositRecord[], activity: FixedDepositActivity[],
  month: string, available: boolean): FixedDepositSummary {
  const observations = [...activity.map((a) => a.row.date.slice(0,10)),
    ...records.map((r) => r.status_date).filter((d): d is string => !!d)].sort();
  const observed = observations.at(-1) ?? new Date().toISOString().slice(0,10);
  const period = month === "all" ? kl_month_key(observed) : month;
  const end = month === "all" ? observed : new Date(Date.UTC(Number(period.slice(0,4)), Number(period.slice(5,7)),0)).toISOString().slice(0,10);
  const ledgers = [{ rows: activity.map((a) => a.row) }];
  const snapshot = records.length ? fd_balance_for_month(records, ledgers, period)
    : { principal_sen: 0, count: 0, incomplete: false };
  const known = records.filter((r) => fd_balance_for_month([r],ledgers,period).count > 0)
    .sort((a,b) => a.maturity_date.localeCompare(b.maturity_date));
  const next = known[0];
  const interest_micro = activity.filter((a) => a.row.txn_type === "interest" &&
    (month === "all" || kl_month_key(a.row.date) === month)).reduce((total,a) => total+a.amount_micro,0);
  const matured = new Set(activity.filter((a) => a.row.txn_type === "fd_withdrawal" && a.row.date.slice(0,10) <= end &&
    records.some((r) => r.id === a.row.fixed_deposit_id && r.maturity_date <= a.row.date.slice(0,10)))
    .map((a) => a.row.fixed_deposit_id));
  return { active_count: snapshot.count, active_principal_major: snapshot.principal_sen / 100,
    matured_count: matured.size, total_interest_earned_major: interest_micro / 10000,
    next_maturity_date: next?.maturity_date ?? null, next_maturity_receipt: next?.receipt_no ?? null,
    next_maturity_principal_major: next?.principal_major ?? null,
    next_maturity_days_left: next ? format_days_left(Math.ceil((Date.parse(next.maturity_date)-Date.parse(end))/86400000)) : null,
    incomplete: !available || snapshot.incomplete, interest_pending: !available };
}
