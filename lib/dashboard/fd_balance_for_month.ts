import type { FixedDepositRecord } from "@/lib/fixed_deposits/types";
import type { AccountStatementFromDb } from "@/lib/supabase/types";
import { major_to_minor } from "@/lib/money";

/** Historical known principal. Missing lifecycle dates never become invented withdrawals. */
export function fd_balance_for_month(
  records: FixedDepositRecord[], statements: Pick<AccountStatementFromDb, "rows">[], month: string,
) {
  const end = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0)).toISOString().slice(0, 10);
  const activity = statements.flatMap((s) => s.rows);
  // The register alone is not an account ledger. Wait for actual linked placements.
  if (!activity.some((r) => r.txn_type === "fd_placement" && r.fixed_deposit_id != null)) {
    return { principal_sen: 0, count: 0, incomplete: true };
  }
  let principal_sen = 0, count = 0, incomplete = false;
  for (const fd of records) {
    if (fd.start_date > end) continue;
    const placement = activity.find((r) => r.fixed_deposit_id === fd.id && r.txn_type === "fd_placement");
    if (!placement) { incomplete = true; continue; }
    if (placement.date.slice(0, 10) > end) continue;
    if (placement.out_sen !== major_to_minor(fd.principal_major)) { incomplete = true; continue; }
    const withdrawals = activity
      .filter((r) => r.fixed_deposit_id === fd.id && r.txn_type === "fd_withdrawal")
      .map((r) => r.date.slice(0, 10)).sort();
    if (withdrawals[0] && withdrawals[0] <= end) continue;
    const observed = fd.status_date;
    const inactive = fd.status === "redeemed" || fd.status === "matured" || fd.status === 0;
    if (inactive && observed && observed <= end) continue;
    const known_active = fd.status === "active" || fd.status === 1;
    // An actual later withdrawal proves the deposit was still held in this month.
    const later_withdrawal = !!withdrawals[0] && withdrawals[0] > end;
    if (later_withdrawal || (known_active && observed && (end <= observed || observed.startsWith(month)))) {
      principal_sen += major_to_minor(fd.principal_major);
      count++;
      if (!later_withdrawal && observed && end > observed) incomplete = true;
    } else {
      // Maturity is contractual, status_date an observation: neither proves redemption timing.
      incomplete = true;
    }
  }
  return { principal_sen, count, incomplete };
}
