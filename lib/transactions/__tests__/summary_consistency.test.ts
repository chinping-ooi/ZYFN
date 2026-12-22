import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";
import { calculate_account_summary } from "@/lib/transactions/account_summary";
import { map_transaction_row } from "@/lib/supabase/transaction_rows";
import { build_transaction_statement } from "@/lib/supabase/transaction_statement";
import { display_cell } from "@/components/data_table/display";
import { CashFlowSummary } from "@/components/cash_flow_summary";

const charts = vi.hoisted(() => [] as { values?: number[]; center_caption: string; center_bottom: string }[]);
vi.mock("@/components/summary_doughnut_panel", () => ({
  SummaryDoughnutPanel: (props: typeof charts[number]) => { charts.push(props); return null; },
  SummaryPlaceholderDonut: (props: typeof charts[number]) => { charts.push(props); return null; },
}));
beforeEach(() => { charts.length = 0; });
const row = (type: string, direction: "in"|"out", amount: string, description = type, date = "2026-08-26") =>
  map_transaction_row({ id: 1, sort_no: 1, txn_at: date, txn_type: type, direction, amount,
    description, detail: "", balance_after: "100" }, "bank");

it("fixes the screenshot's summary while retaining all original ledger movements", () => {
  const rows = [row("transfer","in","800"), row("","in","20"), row("rental","out","430.10"),
    row("purchase","out","330.74"), row("transfer","out","150"), row("ptptn","out","121.70"), row("telco","out","30")];
  const summary = calculate_account_summary(rows,"2026-08","bank","sen");
  expect(summary).toMatchObject({ income_sen: 0, spending_sen: 91254, net_sen: -91254, unclassified_count: 1 });
  const ledger = build_transaction_statement(rows,"2026-08",0,0);
  expect(ledger).toMatchObject({ total_in_sen: 82000, total_out_sen: 106254 });
});

it("separates Cashback/Refund labels using raw wording ahead of ambiguous old detail", () => {
  const cashback = row("refund","in","20","CASH REBATE");
  const refund = row("refund","in","30","Merchant refund");
  cashback.detail = refund.detail = "Cash rebate / refund";
  const summary = calculate_account_summary([cashback,refund],"2026-08","credit_card","sen");
  expect(summary.income_breakdown.map((r) => [r.label,r.amount_sen])).toEqual([["Refund",3000],["Cashback",2000]]);
  expect(summary.spending_sen).toBe(0);
});

it("renders all three charts from one scope and matching totals/percentages", () => {
  const rows = [row("salary","in","100"),row("refund","in","20","CASH REBATE"),
    row("refund","in","30","Merchant refund"),row("purchase","out","10"),
    row("transfer","in","900"),row("fd_placement","out","1000"),row("cc_payment","out","500")];
  const html = renderToStaticMarkup(createElement(CashFlowSummary,{rows,month:"2026-08",account_kind:"bank",amount_scale:"sen",money_dp:2}));
  expect(charts).toHaveLength(3);
  expect(charts[0]).toMatchObject({ values:[15000,1000],center_caption:"Net cash flow",center_bottom:"+RM 140.00" });
  expect(charts[1].values?.reduce((a,b)=>a+b,0)).toBe(15000);
  expect(charts[2].values?.reduce((a,b)=>a+b,0)).toBe(1000);
  expect(html).toContain("Cashback"); expect(html).toContain("Refund");
  expect(html).not.toContain("fd_placement"); expect(html).not.toContain(">transfer<");
});

it("preserves four decimal GO+ interest in month/all charts without spreading FD interest", () => {
  const a = map_transaction_row({ id:1,sort_no:1,txn_at:"2026-06-30",txn_type:"interest",direction:"in",
    amount:"0.0036",balance_after:"10",description:"GO+ Daily Earnings",detail:"" },"tng_go_plus");
  const b = {...a,date:"2026-07-01"};
  expect(calculate_account_summary([a,b],"all","tng_combined","micro").income_micro).toBe(72);
  const june = calculate_account_summary([a,b],"2026-06","tng_combined","micro");
  expect(june.income_breakdown[0]).toMatchObject({label:"GO+ Interest",amount_micro:36});
  const fd = {...row("interest","in","30","FRTD123 interest","2026-06-30"),fixed_deposit_id:1};
  expect(calculate_account_summary([fd],"2026-05","bank","sen").income_sen).toBe(0);
  expect(calculate_account_summary([fd],"2026-06","bank","sen").income_breakdown[0]).toMatchObject({label:"FD Interest",amount_sen:3000});
});

it("shows Card Charge in the ledger without turning the principal into Spending", () => {
  const r = map_transaction_row({ id:1,sort_no:1,txn_at:"2026-08-26",txn_type:"transfer",direction:"out",
    amount:"101",balance_after:null,description:"T N G EWALLET RELOAD-FCR",detail:"To TNG" },"credit_card");
  expect(display_cell(r as unknown as Record<string,unknown>,{key:"txn_type",label:"Type"})).toBe("Card Charge");
  expect(calculate_account_summary([r],"2026-08","credit_card","sen").spending_sen).toBe(0);
});

it("applies the same exclusion and category rules to every account kind, including all months", () => {
  const rows = [row("refund","in","5","Merchant refund"),row("purchase","out","10"),
    row("cc_payment","in","100"),row("transfer","out","100"),row("fd_withdrawal","in","2000")];
  for (const kind of ["bank","credit_card","mbb_2_gold_combined","tng_wallet","tng_go_plus","tng_combined"] as const) {
    const result = calculate_account_summary(rows,"all",kind,"sen");
    expect(result).toMatchObject({income_sen:500,spending_sen:1000,net_sen:-500});
    expect(result.income_breakdown.map((r)=>r.label)).toEqual(["Refund"]);
    expect(result.spending_categories.map((r)=>r.label)).toEqual(["Purchase"]);
  }
});
