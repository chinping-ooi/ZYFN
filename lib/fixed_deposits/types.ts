import type { TransactionDbRow } from "@/lib/supabase/transaction_rows";
export type FixedDepositStatusCode = 0 | 1 | "active" | "matured" | "redeemed" | "unknown";
export type FixedDepositActivity = { row: TransactionDbRow; bank_code: string; amount_micro: number };

export type FixedDepositRecord = {
  id: number;
  account_id: number;
  bank_code: string;
  bank_label: string;
  receipt_no: string;
  principal_major: number;
  interest_rate: number;
  start_date: string;
  maturity_date: string;
  interest_earned_major: number | null;
  status: FixedDepositStatusCode;
  status_date?: string;
};

export type FixedDepositTableRow = FixedDepositRecord & {
  principal_sen: number;
  interest_earned_sen: number | null;
  status_label: "Active" | "Matured" | "Redeemed" | "Unknown";
  days_left: number | string;
};

export type FixedDepositLoadResult = {
  source: "unconfigured" | "supabase";
  configured: boolean;
  rows: FixedDepositRecord[];
  bank_codes: string[];
  empty_from_supabase: boolean;
  error?: string;
  activity?: FixedDepositActivity[];
  activity_error?: string;
};

export type FixedDepositSummary = {
  active_principal_major: number;
  active_count: number;
  matured_count: number;
  next_maturity_date: string | null;
  next_maturity_receipt: string | null;
  next_maturity_principal_major: number | null;
  next_maturity_days_left: number | string | null;
  total_interest_earned_major: number;
  incomplete?: boolean;
  interest_pending?: boolean;
};
