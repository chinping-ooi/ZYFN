import { unstable_noStore as noStore } from "next/cache";
import {
  DEFAULT_FD_BANK_CODES,
  bank_code_to_label,
  ordered_bank_codes,
} from "@/lib/fixed_deposits/banks";
import type {
  FixedDepositLoadResult,
  FixedDepositRecord,
} from "@/lib/fixed_deposits/types";
import { create_supabase_data_client } from "@/lib/supabase/data_client";
import { cache } from "react";
import { supabase_configured } from "@/lib/supabase/env";
import { format_postgrest_error } from "@/lib/supabase/postgrest_error";
import { load_fd_activity } from "@/lib/fixed_deposits/load_activity";

type SupabaseFdRow = {
  id: number;
  account_id: number;
  receipt_no: string;
  principal: number | string;
  interest_rate: number | string;
  start_date: string;
  maturity_date: string;
  interest_earned: number | string | null;
  status: FixedDepositRecord["status"];
  status_date?: string;
  account: {
    code: string;
    institution: string | null;
    account_name: string | null;
  } | null;
};

function num(value: number | string | null | undefined): number {
  if (value === null || value === undefined) return 0;
  return typeof value === "number" ? value : Number(value);
}

function map_row(row: SupabaseFdRow): FixedDepositRecord {
  const account = Array.isArray(row.account) ? row.account[0] : row.account;
  const code = account?.code ?? "UNK";
  return {
    id: row.id,
    account_id: row.account_id,
    bank_code: code,
    bank_label: bank_code_to_label(code, account?.institution),
    receipt_no: row.receipt_no,
    principal_major: num(row.principal),
    interest_rate: num(row.interest_rate),
    start_date: row.start_date,
    maturity_date: row.maturity_date,
    interest_earned_major:
      row.interest_earned === null || row.interest_earned === undefined
        ? null
        : num(row.interest_earned),
    status: row.status,
    status_date: row.status_date,
  };
}

function unconfigured_result(): FixedDepositLoadResult {
  return {
    source: "unconfigured",
    configured: false,
    rows: [],
    bank_codes: DEFAULT_FD_BANK_CODES,
    empty_from_supabase: false,
  };
}

async function load_fixed_deposits_impl(
  filter_code?: string,
): Promise<FixedDepositLoadResult> {
  noStore();

  if (!supabase_configured()) {
    return unconfigured_result();
  }

  try {
    const supabase = create_supabase_data_client();
    const { data, error } = await supabase
      .from("zyfn_fixed_deposits")
      .select(
        `
        id,
        account_id:sub_account_id,
        receipt_no,
        principal,
        interest_rate:rate,
        start_date,
        maturity_date,
        interest_earned:interest,
        status,
        status_date,
        sub:zyfn_sub_accounts!inner (
          account:zyfn_accounts!inner (code:ref, institution:bank, account_name:name)
        )
      `,
      )
      .order("maturity_date", { ascending: true });

    if (error) {
      console.error("zyfn_fixed_deposits:", error.message);
      return {
        source: "supabase",
        configured: true,
        rows: [],
        bank_codes: DEFAULT_FD_BANK_CODES,
        empty_from_supabase: true,
        error: format_postgrest_error(error).message,
      };
    }

    const all_rows = (data ?? []).map((row) =>
      map_row({ ...row, account: (row as unknown as {sub: {account: SupabaseFdRow["account"]}}).sub?.account } as unknown as SupabaseFdRow),
    );
    const rows = filter_code ? all_rows.filter((r) => r.bank_code === filter_code) : all_rows;

    const bank_codes = ordered_bank_codes(
      (data ?? []).map((r) => (r as unknown as {sub: {account: {code: string}}}).sub.account.code),
    );
    const activity = await load_fd_activity(all_rows);

    return {
      source: "supabase",
      configured: true,
      rows,
      bank_codes:
        bank_codes.length > 0 ? bank_codes : DEFAULT_FD_BANK_CODES,
      empty_from_supabase: rows.length === 0,
      ...activity,
    };
  } catch (error) {
    console.error(error);
    return {
      source: "supabase",
      configured: true,
      rows: [],
      bank_codes: DEFAULT_FD_BANK_CODES,
      empty_from_supabase: true,
      error: "Could not load fixed deposits. Check the server database configuration in .env.",
    };
  }
}

/** Deduped per request (layout + page share one Supabase round-trip). */
export const load_fixed_deposits = cache(load_fixed_deposits_impl);

async function list_fd_bank_codes_impl(): Promise<string[]> {
  const loaded = await load_fixed_deposits();
  return loaded.bank_codes.length > 0
    ? loaded.bank_codes
    : DEFAULT_FD_BANK_CODES;
}

/** Cached per request — shared by layout and FD pages. */
export const list_fd_bank_codes = cache(list_fd_bank_codes_impl);
