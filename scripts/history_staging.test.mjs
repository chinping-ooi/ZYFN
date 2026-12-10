/** Private source reconciliation checks; skipped on checkouts without supplied files. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

const available=existsSync("private/staging/transactions_reviewed.json");
const load=(name)=>JSON.parse(readFileSync(`private/staging/${name}`,"utf8"));
const check=(name,fn)=>test(name,{skip:!available},fn);
const amount=(value)=>{
  const match=String(value).match(/^(-?)(\d+)(?:\.(\d{1,4}))?$/);
  assert(match,"Source decimal format must be understood");
  return (match[1]?-1n:1n)*(BigInt(match[2])*10000n+BigInt((match[3]??"").padEnd(4,"0")));
};

check("all available accounts and exact source occurrence keys are retained once",()=>{
  const rows=load("transactions_reviewed.json");
  assert(rows.length===2581,"Available-source transaction count changed: review the source inventory");
  assert(new Set(rows.map((r)=>r.key)).size===rows.length,"Duplicate source evidence");
  assert(new Set(rows.map((r)=>r.import_key)).size===rows.length,"Duplicate import occurrence");
  assert(new Set(rows.map((r)=>`${r.sub_account_id}|${r.date}|${r.sort_no}`)).size===rows.length,"Duplicate ledger slot");
  assert(new Set(rows.map((r)=>r.sub_account_id)).size===9,"Missing sub-account coverage");
  for(const row of rows)assert(amount(row.amount)>0n,"Nonpositive financial transaction");
});

check("printed/workbook balances and amounts are never overwritten during reconciliation",()=>{
  const original=new Map(load("transactions.json").map((r)=>[r.key,r]));
  for(const row of load("transactions_reviewed.json")) {
    const source=original.get(row.key);
    assert(source,"A transaction was invented during reconciliation");
    for(const field of ["date","posted_date","time","amount","balance","direction","description"])
      assert(source[field]===row[field],"An authoritative source field changed");
  }
  assert(load("summary.json").source_balance_gaps===0,"Source-order workbook arithmetic does not reconcile");
});

check("each transcribed card section independently reconciles to its screenshot closing",()=>{
  const blocks=load("cards.json");
  assert(blocks.length===30,"Unexpected card section coverage");
  for(const block of blocks) {
    const calculated=amount(block.opening)-block.rows.reduce((sum,row)=>sum+amount(row[2]),0n);
    assert(calculated===amount(block.closing),"Card screenshot totals do not reconcile");
  }
  for(const row of load("transactions_reviewed.json").filter((r)=>r.sub_account_id>=6))
    assert(row.balance===null,"An unprinted card row balance was presented as a source value");
});

check("MBB calendar-month screenshot balances and period continuity hold",()=>{
  const blocks=load("screenshots.json").bank;
  assert(blocks.length===12,"Incomplete MBB monthly source inventory");
  for(let i=0;i<blocks.length;i++) {
    const block=blocks[i];let balance=amount(block.opening);
    if(i)assert(balance===amount(blocks[i-1].closing),"Monthly source chain is broken");
    for(const row of block.rows){balance+=amount(row[1]);assert(balance===amount(row[2]),"Printed MBB running balance mismatch");}
    assert(balance===amount(block.closing),"MBB month closing mismatch");
  }
});

check("confirmed transfers have independent named evidence and one-to-one money flow",()=>{
  const rows=new Map(load("transactions_reviewed.json").map((r)=>[r.key,r]));
  const used=new Set();
  const pairs=load("transfer_candidates.json").filter((p)=>p.confidence==="high");
  assert(pairs.length>46,"The added original TNG sources did not contribute matching evidence");
  for(const pair of pairs) {
    const out=rows.get(pair.out_key),incoming=rows.get(pair.in_key);
    assert(out&&incoming,"Missing transfer endpoint");
    assert(out.direction==="out"&&incoming.direction==="in","Invalid transfer directions");
    assert(out.sub_account_id!==incoming.sub_account_id,"Transfer matched within one sub-account");
    assert(amount(out.amount)===amount(incoming.amount),"Transfer amount mismatch");
    assert(pair.target_evidence&&pair.days===0,"Insufficient evidence for confirmation");
    assert(!used.has(out.key)&&!used.has(incoming.key),"A transaction was paired more than once");
    used.add(out.key);used.add(incoming.key);
    assert(!out.is_summary&&!incoming.is_summary,"Monthly aggregate used as an individual transfer");
  }
});

check("user-confirmed summaries and deferred purposes follow the agreed rules",()=>{
  const rows=load("transactions_reviewed.json");
  const summaries=rows.filter((r)=>r.is_summary);
  assert(summaries.length===3,"Monthly summaries were lost or duplicated");
  for(const row of summaries)assert(row.detail.includes("pending breakdown"),"Summary lacks readable review label");
  const salary=rows.find((r)=>r.sub_account_id===1&&r.date==="2026-07-01"&&amount(r.amount)===640000n);
  assert(salary?.type==="salary"&&salary.detail==="Additional salary Jul 2026","Confirmed salary was not applied");
  const deferred=rows.filter((r)=>r.sub_account_id===1&&["2026-07-20","2026-08-26"].includes(r.date)&&amount(r.amount)===200000n);
  assert(deferred.length===2&&deferred.every((r)=>r.type===null),"Deferred records should remain present and unclassified");
});

check("unprinted GO+ counterparts are not generated and 4dp interest is preserved",()=>{
  const rows=load("transactions_reviewed.json");
  const tng=rows.filter((r)=>[4,5].includes(r.sub_account_id));
  const parsed=load('tng_text_source_parse.json').rows;
  const original=parsed.filter((r)=>!r.review_reasons.includes('Derived from eWallet reload')&&r.txn_at.slice(0,10)>='2025-11-01');
  assert(tng.length===1822,"Unprinted TNG records were added or printed rows omitted");
  assert(tng.filter((r)=>r.evidence.file==="tng-decrypt.pdf").length+load('tng_pdf_overlap.json').matched===49,"PDF source coverage changed");
  assert(tng.filter((r)=>r.evidence.file==="data.txt").length===original.length,"Original TNG text coverage changed");
  assert(tng.filter((r)=>r.type==="interest").length===original.filter((r)=>r.txn_type==='GO+ Daily Earnings').length,"Daily GO+ interest coverage changed");
  assert(tng.filter((r)=>r.evidence.file==="data.txt").every((r)=>r.evidence.record>0),"A text row lacks an original record match");
  assert(tng.some((r)=>amount(r.amount)<100n),"Four-place interest precision was lost");
  assert(load("held_rows.json").filter((r)=>r.kind==="derived_tng_row_not_printed").length===11,"Derived rows were not held separately");
  assert(load("held_rows.json").filter((r)=>r.kind==="derived_tng_text_row_not_printed").length===parsed.filter((r)=>r.review_reasons.includes('Derived from eWallet reload')&&r.txn_at.slice(0,10)>='2025-11-01').length,"Unprinted text counterparts were not held separately");
});

check("unknown FD sources remain unassigned; source-matched placements retain original amounts",()=>{
  const rows=new Map(load("transactions_reviewed.json").map((r)=>[r.key,r]));
  const fds=load("fd_links.json");
  assert(fds.length===21,"FD register coverage changed");
  assert(fds.find((f)=>f.fd_id===5)?.placement===null,"Unknown HLB FD funding was guessed");
  for(const fd of fds.filter((f)=>f.placement)) {
    const row=rows.get(fd.placement);
    assert(row.fd_id===fd.fd_id&&row.date===fd.start_date,"FD link date or ID mismatch");
    assert(row.direction==="out"&&amount(row.amount)===amount(fd.principal),"FD placement amount/direction mismatch");
  }
});

check("SQL and review keep financial artifacts private and avoid destructive operations",()=>{
  const sql=readFileSync("private/sql/zyfn_seed_available_history.sql","utf8");
  assert(!/^\s*(delete|truncate|drop)\s/im.test(sql),"Unexpected destructive SQL");
  assert(sql.startsWith("-- AVAILABLE SOURCE DATA ONLY"),"Partial coverage must be explicit");
  assert(sql.includes("on conflict (sub_account_id,import_key) do nothing"),"Missing rerun safeguard");
  assert(sql.includes("Existing history differs"),"Existing edits must be protected");
  assert(readFileSync(".gitignore","utf8").includes("/private/"),"Financial outputs are not ignored");
});
