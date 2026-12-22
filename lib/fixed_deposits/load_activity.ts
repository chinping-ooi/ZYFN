import { create_supabase_data_client } from "@/lib/supabase/data_client";
import { map_transaction_row, type ZyfnTransactionRow } from "@/lib/supabase/transaction_rows";
import { decimal_myr_to_micro } from "@/lib/supabase/decimal_to_micro";
import { income_label } from "@/lib/transactions/summary_labels";
import type { FixedDepositRecord, FixedDepositActivity } from "@/lib/fixed_deposits/types";

type ActivityDbRow = ZyfnTransactionRow & { sub: { account: { ref: string } } };
export async function load_fd_activity(records: FixedDepositRecord[]) {
  const client = create_supabase_data_client();
  const activity: FixedDepositActivity[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await client.from("zyfn_transactions")
      .select("id,txn_at:date,txn_type:type,amount,balance_after:balance,direction,description,detail,fixed_deposit_id:fd_id,sort_no,sub:zyfn_sub_accounts!inner(account:zyfn_accounts!inner(ref))")
      .in("type", ["fd_placement", "fd_withdrawal", "interest"]).order("id").range(from, from + 999);
    if (error) return { activity: [], activity_error: "Could not load FD transaction history." };
    for (const raw of (data ?? []) as unknown as ActivityDbRow[]) {
      const row = map_transaction_row(raw, "bank");
      if (row.txn_type === "interest" ? income_label(row, "bank") !== "FD Interest" : !row.fixed_deposit_id) continue;
      const bank_code = records.find((fd) => fd.id === row.fixed_deposit_id)?.bank_code ?? raw.sub.account.ref.split("_")[0];
      activity.push({ row, bank_code, amount_micro: raw.direction === "in" ? decimal_myr_to_micro(raw.amount) : 0 });
    }
    if ((data?.length ?? 0) < 1000) break;
  }
  return { activity, activity_error: undefined };
}
