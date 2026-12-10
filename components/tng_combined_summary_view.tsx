"use client";

import { useMemo } from "react";
import type { AccountStatementFromDb } from "@/lib/supabase/types";
import { useStatementMonth } from "@/lib/hooks/use_statement_month";
import { filter_tng_rows_for_go_plus_visibility } from "@/lib/tng/combined_statement";
import { useShowGoPlus } from "@/lib/hooks/use_show_go_plus";
import { AccountPageHeader } from "@/components/account_page_header";
import { CashFlowSummary } from "@/components/cash_flow_summary";
import { ShowGoPlusCheckbox } from "@/components/show_go_plus_checkbox";
import { WalletPageControls } from "@/components/wallet_page_controls";
import { useWorkspaceMonthOptions } from "@/components/workspace_toolbar_context";

export function TngCombinedSummaryView({
  data,
  account_slug,
  view_base_path,
  wallet_toggle = false,
}: {
  data: AccountStatementFromDb;
  account_slug: string;
  view_base_path?: string;
  wallet_toggle?: boolean;
}) {
  void view_base_path;
  void account_slug;
  const { show_go_plus, set_show_go_plus } = useShowGoPlus();
  const include_go_plus = wallet_toggle ? true : show_go_plus;

  const visible_rows = useMemo(
    () => filter_tng_rows_for_go_plus_visibility(data.rows, include_go_plus),
    [data.rows, include_go_plus],
  );

  const { month, month_options } = useStatementMonth(visible_rows);
  useWorkspaceMonthOptions(month_options);

  return (
    <div className="min-h-0">
      <AccountPageHeader
        title="Summary"
        controls={
          wallet_toggle ? (
            <WalletPageControls />
          ) : (
            <div className="flex flex-wrap items-center justify-end gap-3">
              <ShowGoPlusCheckbox
                checked={show_go_plus}
                onChange={set_show_go_plus}
              />
            </div>
          )
        }
      />
      <CashFlowSummary
        rows={visible_rows}
        month={month}
        amount_scale={data.amount_scale}
        account_kind={data.account_kind}
        money_dp={4}
        section_aria_label="Account summary charts"
      />
    </div>
  );
}