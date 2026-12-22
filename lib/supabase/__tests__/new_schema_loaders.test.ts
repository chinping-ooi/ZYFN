import { beforeEach, describe, expect, it, vi } from "vitest";
import { display_cell } from "@/components/data_table/display";
import { map_transaction_row } from "@/lib/supabase/transaction_rows";
import { tng_balance_pocket } from "@/lib/tng/pocket";
import { build_transaction_statement } from "@/lib/supabase/transaction_statement";
import { to_table_rows } from "@/lib/fixed_deposits/transform";
import { summarize_fixed_deposits } from "@/lib/fixed_deposits/summary";

const db = vi.hoisted(() => ({ responses: [] as unknown[], calls: [] as unknown[][] }));
vi.mock("next/cache", () => ({ unstable_noStore: () => {} }));
vi.mock("@/lib/supabase/env", () => ({ supabase_configured: () => true }));
vi.mock("@/lib/supabase/data_client", () => ({ create_supabase_data_client: () => ({
  from: (table: string) => {
    db.calls.push(["from", table]);
    const query: Record<string, unknown> = {};
    for (const method of ["select", "eq", "order", "range", "gte", "lte", "in", "limit", "insert"]) {
      query[method] = (...args: unknown[]) => { db.calls.push([method, ...args]); return query; };
    }
    query.then = (resolve: (result: unknown) => void) => resolve(db.responses.shift());
    return query;
  },
}) }));
vi.mock("@/lib/supabase/service_client", async () => {
  const { create_supabase_data_client } = await import("@/lib/supabase/data_client");
  return { supabase_service_configured: () => true, create_supabase_service_client: create_supabase_data_client };
});
import { load_account_transactions } from "@/lib/supabase/load_account_transactions";
import { load_fixed_deposits } from "@/lib/fixed_deposits/load";
import { confirm_import_rows } from "@/lib/supabase/import_transactions";

const record = { id: 999, txn_at: "2026-11-01", txn_type: "interest", description: "Daily interest",
  direction: "in" as const, amount: "0.0072", balance_after: "67.2000", detail: "GO+ daily interest", sort_no: 1 };

beforeEach(() => { db.calls.length = 0; db.responses.length = 0; });
describe("new-schema rendering", () => {
  it("inserts through the new transaction fields without creating a declined batch-tracking table", async () => {
    db.responses.push({ data: [], error: null }, { data: [{ sort_no: 7 }], error: null },
      { data: [{ id: 42 }], error: null });
    const result = await confirm_import_rows({ account_id: 2, account_ref: "HLB", source_filename: "sample.pdf",
      source_kind: "pdf", rows: [{ temp_id: "row-0", txn_at: "2026-11-01T00:00:00Z", description: "Payment",
        detail: "Payment to merchant", txn_type: "purchase", direction: "out", amount_major: "10.00", balance_after_major: "90.00" }] });
    expect(result).toMatchObject({ inserted: 1, batch_id: null });
    const payload = db.calls.find((c) => c[0] === "insert")?.[1] as Record<string, unknown>[];
    expect(payload[0]).toMatchObject({ sub_account_id: 2, date: "2026-11-01", sort_no: 8,
      type: "purchase", amount: "10.00", balance: "90.00" });
    expect(payload[0]).not.toHaveProperty("txn_at");
    expect(db.calls.filter((c) => c[0] === "from").every((c) => c[1] === "zyfn_transactions")).toBe(true);
  });
  it("loads beyond the 1000-row API limit and uses sub-account/date/source-order queries", async () => {
    db.responses.push({ data: Array.from({ length: 1000 }, (_, i) => ({ ...record, id: i + 1 })), error: null },
      { data: [record], error: null },
      { data: [{ month: "2026-11-01", balance_date: "2026-11-15", balance: "70.1234", status: "provisional" }], error: null });
    const result = await load_account_transactions("TNG_GO_PLUS", "GO+", "tng_go_plus", 5, null);
    expect(result.kind).toBe("data");
    if (result.kind !== "data") throw Error("Expected data");
    expect(result.row_count).toBe(1001);
    expect(result.rows[0].in_micro).toBe(72);
    expect(result.closing_micro).toBe(701234);
    expect(result.rows[0].balance_micro).toBe(672000);
    expect(tng_balance_pocket(result.rows[0])).toBe("go_plus");
    expect(build_transaction_statement(result.rows, "2026-11", 0, 0).closing_micro).toBe(701234);
    expect(db.calls).toContainEqual(["eq", "sub_account_id", 5]);
    expect(db.calls).toContainEqual(["range", 1000, 1999]);
    expect(db.calls).toContainEqual(["order", "sort_no", { ascending: false }]);
    expect(db.calls.find((c) => c[0] === "select")?.[1]).toContain("txn_at:date");
  });
  it("keeps missing card balances blank while retaining actual zero balances", () => {
    const row = map_transaction_row({ ...record, balance_after: null }, "credit_card");
    expect(Number.isNaN(row.balance_sen)).toBe(false);
    expect(display_cell(row as unknown as Record<string, unknown>, { key: "balance_sen", label: "Owed", type: "money" })).toBe("");
    const zero = map_transaction_row({ ...record, balance_after: "0" }, "credit_card");
    expect(zero.balance_missing).toBe(false);
  });
  it("loads FD through sub-accounts and preserves unknown/redemption lifecycle status", async () => {
    db.responses.push({ error: null, data: ["unknown", "redeemed", "active"].map((status, i) => ({
      id: i + 1, account_id: 2, receipt_no: `FD-${i}`, principal: "2000", interest_rate: "3.5",
      start_date: "2026-01-01", maturity_date: "2027-01-01", interest_earned: null, status,
      sub: { account: { code: "HLB", institution: "Hong Leong Bank", account_name: "Savings" } },
    })) }, { data: [], error: null });
    const loaded = await load_fixed_deposits("HLB");
    expect(loaded.rows).toHaveLength(3);
    expect(to_table_rows(loaded.rows).map((r) => r.status_label)).toEqual(["Unknown", "Redeemed", "Active"]);
    expect(summarize_fixed_deposits(loaded.rows)).toMatchObject({ active_count: 1, matured_count: 0 });
  });
});
