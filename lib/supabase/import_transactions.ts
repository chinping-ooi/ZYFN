import { account_config_by_ref } from "@/lib/accounts/registry";
import type { TransactionAccountKind } from "@/lib/accounts/types";
import { create_supabase_data_client } from "@/lib/supabase/data_client";
import { supabase_configured } from "@/lib/supabase/env";
import {
  create_supabase_service_client,
  supabase_service_configured,
} from "@/lib/supabase/service_client";
import { format_postgrest_error } from "@/lib/supabase/postgrest_error";
import { institution_for_account } from "@/lib/import/institutions/registry";
import type { ExistingTxnForDedupe } from "@/lib/import/institutions/hlb_savings/dedupe";

type TxnRowFromDedupeSelect = {
  id: number;
  txn_at: string;
  direction: string;
  amount: string | number;
  balance_after?: string | number | null;
  description: string | null;
  detail: string | null;
};
import type {
  ImportConfirmResult,
  ImportConfirmRow,
  ImportSourceKind,
  NormalizedImportRow,
} from "@/lib/import/types";

function balance_validation_mode(
  kind: TransactionAccountKind | undefined,
): "asset" | "liability" {
  return kind === "credit_card" ? "liability" : "asset";
}

export async function dedupe_import_rows(
  account_id: number,
  rows: NormalizedImportRow[],
  account_kind?: TransactionAccountKind,
  account_ref?: string,
): Promise<NormalizedImportRow[]> {
  if (!supabase_configured()) {
    throw new Error("Supabase is not configured");
  }
  const ref =
    account_ref ??
    rows.find((r) => r.account_ref)?.account_ref ??
    "";
  const institution = institution_for_account(
    ref,
    account_kind,
    account_id,
  );
  const bounds = institution.dedupe_query_bounds(rows);
  if (!bounds) return rows;

  const supabase = create_supabase_data_client();
  const data: TxnRowFromDedupeSelect[] = [];
  for (let from = 0; ; from += 1000) {
    const { data: page, error } = await supabase
      .from("zyfn_transactions")
      .select("id,txn_at:date,direction,amount,balance_after:balance,description,detail")
      .eq("sub_account_id", account_id)
      .gte("date", bounds.min).lte("date", bounds.max)
      .order("id", { ascending: true }).range(from, from + 999);
    if (error) throw new Error(`Could not load existing transactions for dedupe: ${format_postgrest_error(error).message}`);
    data.push(...(page ?? []) as unknown as TxnRowFromDedupeSelect[]);
    if ((page?.length ?? 0) < 1000) break;
  }

  const existing: ExistingTxnForDedupe[] = (
    (data ?? []) as unknown as TxnRowFromDedupeSelect[]
  ).map((row) => ({
    id: Number(row.id),
    txn_at: String(row.txn_at),
    direction: row.direction === "in" ? "in" : "out",
    amount: row.amount,
    ...(row.balance_after !== undefined
      ? { balance_after: row.balance_after ?? null }
      : {}),
    description: row.description,
    detail: row.detail,
  }));
  const working = rows.map((r) => ({ ...r, review_reasons: [...r.review_reasons] }));
  institution.mark_duplicate_matches(working, existing, account_id);
  institution.validate_running_balance(
    working,
    balance_validation_mode(account_kind),
  );
  return working;
}

export async function confirm_import_rows(input: {
  account_id: number;
  account_ref: string;
  source_filename: string;
  source_kind: ImportSourceKind;
  rows: ImportConfirmRow[];
}): Promise<ImportConfirmResult> {
  if (!supabase_configured()) {
    return {
      inserted: 0,
      skipped_duplicates: 0,
      batch_id: null,
      error: "Supabase is not configured",
    };
  }
  if (!supabase_service_configured()) {
    return {
      inserted: 0,
      skipped_duplicates: 0,
      batch_id: null,
      error:
        "Import insert requires SUPABASE_SERVICE_ROLE_KEY on the server (.env).",
    };
  }

  const account_kind = account_config_by_ref(input.account_ref)?.kind;
  const institution = institution_for_account(
    input.account_ref,
    account_kind,
    input.account_id,
  );
  const preview_like: NormalizedImportRow[] = input.rows.map((row, i) => {
    const money = institution.row_money_from_direction(
      row.direction,
      row.amount_major,
      row.balance_after_major,
    );
    return {
      ...row,
      temp_id: row.temp_id || `c-${i}`,
      ...money,
      status: "new" as const,
      review_reasons: [] as string[],
    };
  });
  const deduped = await dedupe_import_rows(
    input.account_id,
    preview_like,
    account_kind,
    input.account_ref,
  );
  const insert_rows = deduped.filter((r) => r.status === "new");
  const skipped = deduped.length - insert_rows.length;

  if (insert_rows.length === 0) {
    return {
      inserted: 0,
      skipped_duplicates: skipped,
      batch_id: null,
    };
  }

  const service = create_supabase_service_client();
  // Reserve the next source order per date. A concurrent collision fails the whole insert
  // under the database's unique constraint instead of overwriting an existing transaction.
  const dates = [...new Set(insert_rows.map((r) => r.txn_at.slice(0, 10)))];
  const { data: orders, error: order_error } = await service.from("zyfn_transactions")
    .select("date,sort_no").eq("sub_account_id", input.account_id)
    .in("date", dates).order("sort_no", { ascending: false }).limit(1);
  if (order_error) return { inserted: 0, skipped_duplicates: skipped, batch_id: null,
    error: "Could not determine transaction order; retry the import." };
  let next_order = Number(orders?.[0]?.sort_no ?? 0);
  const import_id = crypto.randomUUID();
  const payload = insert_rows.map((row, index) => ({
    sub_account_id: input.account_id,
    date: row.txn_at.slice(0, 10),
    sort_no: ++next_order,
    import_key: `upload:${import_id}:${index}`,
    type: row.txn_type || null,
    description: row.description,
    direction: row.direction,
    amount: row.amount_major,
    balance: row.balance_after_major,
    detail: row.detail || "",
  }));

  const { data: inserted, error: insert_error } = await service
    .from("zyfn_transactions")
    .insert(payload)
    .select("id");

  if (insert_error) {
    const formatted = format_postgrest_error(insert_error);
    return {
      inserted: 0,
      skipped_duplicates: skipped,
      batch_id: null,
      error:
        `Insert failed (${formatted.message}). Check SUPABASE_SERVICE_ROLE_KEY and database permissions.`,
    };
  }

  return {
    inserted: inserted?.length ?? 0,
    skipped_duplicates: skipped,
    batch_id: null,
  };
}
