import type { AccountStatementFromDb } from "@/lib/supabase/types";
import { kl_month_key } from "@/lib/datetime/kl_month_key";
import { is_cash_flow_excluded } from "@/lib/dashboard/cash_flow_exclusion";
import { is_fixed_deposit_daily_chart_row } from "@/lib/dashboard/spending_donut_fd";
import { income_label, spending_label } from "@/lib/transactions/summary_labels";
import { cash_flow_income_sen, cash_flow_spending_sen } from "@/lib/dashboard/cash_flow_amounts";
import type { DailySpendingSeries } from "@/lib/dashboard/daily_spending";
import type { SpendingAccountRow } from "@/lib/dashboard/spending_breakdown";
const day_formatter = new Intl.DateTimeFormat("en", { timeZone: "Asia/Kuala_Lumpur", day: "numeric" });
export type SummaryCategory = SpendingAccountRow & { amount_micro: number };

/** Round once, then allocate cents by largest remainder so all subtotals reconcile. */
function allocate_sen(values: number[]): number[] {
  const target = Math.round(values.reduce((sum, v) => sum + v, 0) / 100);
  const rounded = values.map((v) => Math.floor(v / 100));
  const order = values.map((v, i) => ({ i, remainder: v % 100 }))
    .sort((a, b) => b.remainder - a.remainder || a.i - b.i);
  const extra = target - rounded.reduce((sum, v) => sum + v, 0);
  for (let i = 0; i < extra; i++) rounded[order[i].i]++;
  return rounded;
}

/** One source of truth for monthly KPIs, daily chart and spending categories. */
export function calculate_dashboard_month(statements: AccountStatementFromDb[], month: string) {
  const all = month === "all";
  if (!all && !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw Error("Invalid dashboard month");
  const days = all ? 1 : new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0)).getUTCDate();
  const daily_micro = Array<number>(days).fill(0), counts = Array<number>(days).fill(0);
  const categories = new Map<string, { label: string; micro: number; count: number }>();
  const income_categories = new Map<string, { label: string; micro: number; count: number }>();
  const add = (buckets: typeof categories, label: string, micro: number) => {
    const id = label.toLowerCase().replace(/[^a-z0-9]+/g, "_");
    const b = buckets.get(id) ?? { label, micro: 0, count: 0 };
    b.micro += micro; b.count++; buckets.set(id, b);
  };
  let income_micro = 0, spending_micro = 0, unclassified_count = 0, included_count = 0, income_count = 0, spending_count = 0;
  for (const s of statements) for (const row of s.rows) {
    if (!all && kl_month_key(row.date) !== month) continue;
    const type = row.txn_type.trim().toLowerCase();
    if (!type) { unclassified_count++; continue; }
    if (is_cash_flow_excluded(row, { account_kind: s.account_kind })) continue;
    if (type !== "interest" && is_fixed_deposit_daily_chart_row(row)) continue;
    const micro = s.amount_scale === "micro";
    const received = micro ? Math.max(0, row.in_micro) : cash_flow_income_sen(row, s.account_kind, false) * 100;
    const spent = micro ? Math.max(0, row.out_micro) : cash_flow_spending_sen(row, s.account_kind, false) * 100;
    if (!Number.isSafeInteger(received) || !Number.isSafeInteger(spent) || received < 0 || spent < 0) throw Error("Invalid money precision");
    income_micro += received;
    spending_micro += spent;
    if (received || spent) included_count++;
    if (received) income_count++;
    if (received) add(income_categories, income_label(row, s.account_kind), received);
    if (spent) spending_count++;
    if (!spent) continue;
    const day = all ? 0 : Number(day_formatter.format(new Date(row.date))) - 1;
    daily_micro[day] += spent;
    counts[day]++;
    add(categories, spending_label(row), spent);
  }
  if (!Number.isSafeInteger(income_micro) || !Number.isSafeInteger(spending_micro)) throw Error("Money total exceeds supported precision");
  const spending_sen = Math.round(spending_micro / 100);
  const summarize = (buckets: typeof categories, total: number): SummaryCategory[] => {
    const list = [...buckets.entries()], sen = allocate_sen(list.map(([, b]) => b.micro));
    return list.map(([id, b], i) => ({ id, label: b.label, account_type: "", amount_sen: sen[i],
      amount_micro: b.micro, count: b.count, pct: total ? b.micro / total * 100 : 0 }))
      .sort((a, b) => b.amount_micro - a.amount_micro);
  };
  const spending_categories = summarize(categories, spending_micro);
  const income_breakdown = summarize(income_categories, income_micro);
  const breakdown = spending_categories.filter((r) => r.amount_sen > 0);
  const daily: DailySpendingSeries = { day_labels: all ? ["All"] : Array.from({ length: days }, (_, i) => String(i + 1)),
    spending_sen: allocate_sen(daily_micro), txn_counts: counts, days_in_month: days, month_total_sen: spending_sen };
  const income_sen = Math.round(income_micro / 100);
  return { month, income_sen, spending_sen, net_sen: income_sen - spending_sen,
    income_micro, spending_micro, net_micro: income_micro - spending_micro, daily, breakdown,
    income_breakdown, spending_categories, unclassified_count, included_count, income_count, spending_count };
}
