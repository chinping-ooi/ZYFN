import { expect, it } from "vitest";
import { summarize_fd_activity } from "@/lib/fixed_deposits/summary";
import { map_transaction_row } from "@/lib/supabase/transaction_rows";
import type { FixedDepositActivity, FixedDepositRecord } from "@/lib/fixed_deposits/types";
const fd: FixedDepositRecord = { id:1,account_id:2,bank_code:"HLB",bank_label:"HLB",receipt_no:"sample",
  principal_major:2000,interest_rate:3,start_date:"2026-03-01",maturity_date:"2026-06-01",
  status:"matured",status_date:"2026-06-01",interest_earned_major:9999 };
const event = (date:string,type:string,direction:"in"|"out",amount:string):FixedDepositActivity => ({
  bank_code:"HLB",amount_micro:direction === "in" ? Number(amount)*10000 : 0,
  row:map_transaction_row({id:1,sort_no:1,txn_at:date,txn_type:type,direction,amount,balance_after:null,
    description:"FD",detail:"",fixed_deposit_id:1},"bank"),
});
const events = [event("2026-03-01","fd_placement","out","2000"),event("2026-06-01","fd_withdrawal","in","2000"),
  event("2026-06-01","interest","in","30")];
it("recognizes the full actual interest in its credit month and ignores register interest",()=>{
  expect(summarize_fd_activity([fd],events,"2026-04",true)).toMatchObject({active_count:1,active_principal_major:2000,total_interest_earned_major:0});
  expect(summarize_fd_activity([fd],events,"2026-06",true)).toMatchObject({active_count:0,total_interest_earned_major:30,matured_count:1});
  expect(summarize_fd_activity([fd],events,"all",true).total_interest_earned_major).toBe(30);
});
it("keeps principal pending until linked placement data exists and never substitutes cumulative interest",()=>{
  expect(summarize_fd_activity([fd],[],"2026-04",true)).toMatchObject({incomplete:true,total_interest_earned_major:0});
  expect(summarize_fd_activity([fd],[],"2026-06",false)).toMatchObject({incomplete:true,interest_pending:true});
});
