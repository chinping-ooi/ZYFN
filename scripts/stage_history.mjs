/** Local-only historical staging. No database access and no source file edits. */
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { createHash } from "node:crypto";
import ExcelJS from "exceljs";
import { createServer } from "vite";
import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs";

const root = resolve("private/staging");
await mkdir(root, { recursive: true });
const readJson = async (name) => JSON.parse(await readFile(resolve(root, name), "utf8"));
const save = async (name, value) => writeFile(resolve(root, name), JSON.stringify(value, null, 2), "utf8");
const begin = "2025-11-01";
const end = "2026-11-30";
const previousTngSource = await readFile(resolve(root, 'tng_source_info.json'), 'utf8')
  .then((s) => JSON.parse(s).path).catch(() => null);
const tngSource = process.argv[2] ?? previousTngSource ?? "public/data.txt";
const issues = [];
const transactions = [];
const anchors = [];
const held = [];
const excluded = [];
const label = {1:"PBE",2:"HLB",3:"MBB",4:"TNG eWallet",5:"TNG GO+",6:"PBE Visa",7:"PBE Mastercard",8:"MBB Visa",9:"MBB Amex"};
const hash = (value) => createHash("sha256").update(value).digest("hex");

function units(raw) {
  if (raw === null || raw === undefined || raw === "") return null;
  const value = typeof raw === "number" ? raw.toFixed(4) : String(raw).replace(/,/g, "").trim();
  if (!value) return null;
  const match = value.match(/^(-?)(\d+)(?:\.(\d{1,4}))?$/);
  if (!match) throw new Error("Invalid money in a source cell");
  return (match[1] ? -1n : 1n) * (BigInt(match[2]) * 10000n + BigInt((match[3] ?? "").padEnd(4,"0")));
}
function major(value) {
  if (value === null) return null;
  const abs = value < 0n ? -value : value;
  return `${value < 0n ? "-" : ""}${abs / 10000n}.${String(abs % 10000n).padStart(4,"0")}`;
}
function cached(cell) {
  const value = cell.value;
  if (value && typeof value === "object" && ("formula" in value || "sharedFormula" in value)) {
    if (value.result === undefined) throw new Error("Formula has no cached result");
    return value.result;
  }
  if (value && typeof value === "object" && "richText" in value) return value.richText.map((x)=>x.text).join("");
  return value;
}
function fullDate(dayMonth, context) {
  const [day, month] = dayMonth.split("/").map(Number);
  const [year, contextMonth] = context.split("-").map(Number);
  const actualYear = month > contextMonth ? year - 1 : year;
  const value = `${actualYear}-${String(month).padStart(2,"0")}-${String(day).padStart(2,"0")}`;
  if (new Date(`${value}T12:00:00Z`).toISOString().slice(0,10) !== value) throw new Error("Invalid screenshot date");
  return value;
}
function printedTime(text) {
  const match=text.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(\d{1,2}):(\d{2})\s*(AM|PM)/i);
  if(!match)return null;
  let hour=Number(match[4])%12;
  if(match[6].toUpperCase()==="PM")hour+=12;
  const date=`${match[3]}-${match[2].padStart(2,"0")}-${match[1].padStart(2,"0")}`;
  return new Date(`${date}T${String(hour).padStart(2,"0")}:${match[5]}:00+08:00`).toISOString();
}
function add(row) {
  if (row.date < begin || row.date > end) { excluded.push(row); return; }
  transactions.push(row);
}
function rawRow(account, date, signed, balance, description, evidence) {
  return {
    sub_account_id: account, date, posted_date: null, time: null,
    direction: signed < 0n ? "out" : "in", amount: major(signed < 0n ? -signed : signed),
    balance: major(balance), description, detail: "", type: null, bank_ref: null,
    fd_id: null, evidence, flags: [],
  };
}

// Read every relevant sheet, preserving cached source values separately from calculations.
const workbook = new ExcelJS.Workbook();
await workbook.xlsx.readFile("public/Transaction.xlsx");
const sheets = {};
for (const sheet of workbook.worksheets) {
  const account = sheet.name === "HLB" ? 2 : 1;
  const list = [];
  sheet.eachRow((row, index) => {
    if (index === 1) return;
    const dateValue = cached(row.getCell(1));
    if (!(dateValue instanceof Date)) {
      if (row.actualCellCount) issues.push({kind:"workbook_non_date_row",sheet:sheet.name,row:index});
      return;
    }
    const date = dateValue.toISOString().slice(0,10);
    let debit, credit;
    try {
      debit = units(cached(row.getCell(3))) ?? 0n;
      credit = units(cached(row.getCell(4))) ?? 0n;
    } catch {
      held.push({kind:"unreadable_workbook_amount",sheet:sheet.name,row:index,date});return;
    }
    // Despite its header, column E in PBE 6-11 contains continuation text/refs.
    const balance = sheet.name === "PBE 6-11" ? null : units(cached(row.getCell(5)));
    const description = String(cached(row.getCell(2)) ?? "").trim();
    const evidence = {file:"Transaction.xlsx",sheet:sheet.name,row:index};
    if (debit !== 0n && credit !== 0n) {
      held.push({kind:"both_debit_and_credit",account,date,evidence}); return;
    }
    if (debit === 0n && credit === 0n) {
      anchors.push({account,date,balance:major(balance),kind:"workbook_balance_only",evidence});return;
    }
    const record = rawRow(account,date,credit-debit,balance,description,evidence);
    if (sheet.name === "PBE 6-11") {
      record.raw_detail = [5,6,7,8].map((col)=>String(cached(row.getCell(col))??"").trim()).filter(Boolean).join(" | ");
      record.flags.push("supplement_sheet_balance_header_is_continuation_text");
    }
    if (row.getCell(5).type === ExcelJS.ValueType.Formula) record.flags.push("balance_is_source_formula");
    list.push(record);
  });
  sheets[sheet.name] = list;
}
await save("workbook_rows.json", sheets);

// PBE's overlapping sheets are merged as a multiset. Never choose between conflicting balances silently.
const fingerprint = (row) => [row.sub_account_id,row.date,row.direction,row.amount].join("|");
const byFingerprint = new Map();
for (const row of sheets.PBE ?? []) {
  const fp = fingerprint(row);
  const bucket = byFingerprint.get(fp) ?? [];
  bucket.push(row); byFingerprint.set(fp,bucket);
}
let overlap = 0;
const pbe = [...(sheets.PBE ?? [])];
for (const row of sheets["PBE 6-11"] ?? []) {
  const bucket = byFingerprint.get(fingerprint(row)) ?? [];
  const normalize = (text) => text.toLowerCase().replace(/[^a-z]/g, "");
  const matching = bucket.filter((candidate)=>normalize(candidate.description)&&normalize(row.description)
    &&(normalize(candidate.description).includes(normalize(row.description))
    || normalize(row.description+" "+row.raw_detail).includes(normalize(candidate.description))));
  const match = matching.length === 1 ? matching[0] : bucket.length === 1 ? bucket[0] : null;
  if (match) {
    bucket.splice(bucket.indexOf(match),1);
    match.other_evidence = [...(match.other_evidence ?? []),row.evidence];
    match.raw_detail = row.raw_detail;
    overlap++;
  } else if (bucket.length) {
    held.push({kind:"ambiguous_pbe_supplement_overlap",row,candidates:bucket.map((r)=>r.evidence)});
  } else pbe.push(row);
}
for (const row of [...(sheets.HLB ?? []),...pbe]) add(row);

const screenshots = await readJson("screenshots.json");
for (const block of screenshots.bank) {
  let balance = units(block.opening);
  let totalIn = 0n, totalOut = 0n;
  let rowNumber = 0;
  for (const [day,signedValue,balanceValue,description] of block.rows) {
    const signed = units(signedValue);
    const printed = units(balanceValue);
    const expected = balance + signed;
    const row = rawRow(3,`${block.month}-${day}`,signed,printed,description,
      {folder:"MBB Saving",files:block.files,row:++rowNumber});
    if (expected !== printed) {
      row.flags.push("screenshot_arithmetic_gap");
      issues.push({kind:"bank_screenshot_arithmetic_gap",date:row.date,row:rowNumber,expected:major(expected),printed:major(printed)});
    }
    balance = printed;
    if (signed > 0n) totalIn += signed; else totalOut -= signed;
    add(row);
  }
  if (balance !== units(block.closing)) throw new Error(`MBB closing transcription check failed: ${block.month}`);
  if (totalIn !== units(block.credit) || totalOut !== units(block.debit)) {
    issues.push({kind:"bank_footer_gross_vs_net",month:block.month,
      in_difference:major(totalIn-units(block.credit)),out_difference:major(totalOut-units(block.debit)),
      explanation:block.month === "2026-07" ? "Screenshot footer nets the 250.54 payment/reversal pair; ledger rows preserve both." : null});
  }
  const lastDay = new Date(Date.UTC(Number(block.month.slice(0,4)),Number(block.month.slice(5,7)),0)).toISOString().slice(0,10);
  anchors.push({account:3,date:lastDay,balance:block.closing,kind:"calendar_month_closing",evidence:{folder:"MBB Saving",files:block.files}});
}

const cardBlocks = await readJson("cards.json");
for (const block of cardBlocks) {
  let owed = units(block.opening);
  let index = 0;
  for (const [posted,txn,signedValue,description] of block.rows) {
    const signed = units(signedValue);
    owed -= signed;
    const postedDate = fullDate(posted,block.month);
    const row = rawRow(block.account,txn ? fullDate(txn,block.month) : postedDate,
      signed,null,description,{folder:block.account < 8 ? "PBE Card" : "MBB Card",file:block.file,row:++index});
    row.posted_date = postedDate;
    row.calculated_balance = major(owed);
    if (!txn) row.flags.push("transaction_date_not_printed_uses_posted_date");
    add(row);
  }
  if (owed !== units(block.closing)) {
    throw new Error(`Card transcription totals failed for account ${block.account}, image ${block.file}: ${major(owed)} versus ${block.closing}`);
  }
  anchors.push({account:block.account,kind:"card_statement_closing_not_month_end",balance:block.closing,
    context_month:block.month,evidence:{file:block.file},date:null});
}

// Load existing TS parsers through Vite using the repository's installed toolchain.
const server = await createServer({configFile:false,server:{middlewareMode:true,hmr:false,watch:null},
  resolve:{alias:{"@":resolve(".")}},appType:"custom"});
let pdfReport;
try {
  const { group_text_items_into_lines } = await server.ssrLoadModule("/lib/import/pdf_layout.ts");
  const { layout_items_from_viewport } = await server.ssrLoadModule("/lib/import/pdf_text_coords.ts");
  const { parse_statement_text } = await server.ssrLoadModule("/lib/import/parsers/index.ts");
  const { parse_tng_text } = await server.ssrLoadModule("/lib/tng/import/parse_text.ts");
  const rawTextDump=await readFile(tngSource,"utf8");
  await save("tng_source_info.json", { path: resolve(tngSource), bytes: Buffer.byteLength(rawTextDump) });
  const textDump=parse_tng_text(rawTextDump);
  await save("tng_text_inspection.json",textDump);
  const textDates=textDump.rows.map((r)=>r.date).sort();
  console.log(JSON.stringify({source:"data.txt",parsed:textDump.rows.length,skipped:textDump.skipped_records.length,
    warnings:textDump.reconcile_warning_count,first:textDates[0],last:textDates.at(-1),
    in_scope:textDump.rows.filter((r)=>r.date>=begin&&r.date<=end&&r.affects_totals).length}));
  const { parse_tng_wallet_statement }=await server.ssrLoadModule("/lib/import/parsers/tng_wallet.ts");
  const { parse_tng_dump_date }=await server.ssrLoadModule("/lib/tng/import/date_parse.ts");
  const rawGroups=[];
  for(const line of rawTextDump.split(/\r?\n/)){
    if(/^\d{1,2}\/\d{1,2}\/\d{4}\s+(Success|Pending|Failed)\b/i.test(line.trim()))rawGroups.push([]);
    if(rawGroups.length)rawGroups.at(-1).push(line.trim());
  }
  const sourceBuckets=new Map();
  for(let i=0;i<rawGroups.length;i++){
    const group=rawGroups[i],header=group[0];
    const hit=group.map((line)=>line.match(/RM\s*([\d,.]+)\s+RM\s*([\d,.]+)\s*$/i)).filter(Boolean).at(-1);
    if(!hit)continue;
    const date=parse_tng_dump_date(header.split(/\s+/)[0]);
    const account=/\sGO\+\s*(Daily|Cash\s+In|Cash\s+Out)/i.test(header)?5:4;
    const key=[account,date,major(units(hit[1])),major(units(hit[2]))].join("|");
    const bucket=sourceBuckets.get(key)??[];
    const nameParts=group.slice(1).filter((line)=>!/^RM\s*[\d,.]+\s+RM/i.test(line)
      &&!/^Date\s+Status|^GO\+\s*TRANSACTION|^TNG WALLET TRANSACTION/i.test(line)
      &&!/system generated|do not reply|operating hours|further enquiry|thank you\./i.test(line))
      .map((line)=>line.replace(/\d{8,}/g," ").replace(/TNGOW3[A-Z0-9]*|MMF\d*/gi," ").trim())
      .filter((line)=>/[a-z]{3}/i.test(line)&&!(/^[A-Za-z0-9+/=\s]{25,}$/.test(line)&&!line.includes(" ")));
    bucket.push({record:i+1,name:nameParts.join(" ").replace(/\s+/g," ").trim(),time:printedTime(group.join(" ")),
      refs:[...new Set([...group.join(" ").matchAll(/\b\d{20,}\b/g)].map((m)=>m[0]))]});
    sourceBuckets.set(key,bucket);
  }
  // Concatenated source exports restart the wallet ledger at their column heading.
  // The original source remains unchanged; supply explicit section tags to the parser.
  const taggedDump=rawTextDump.split(/\r?\n/).map((line)=>{
    if(!/^\d{1,2}\/\d{1,2}\/\d{4}\s+(Success|Pending|Failed)\b/i.test(line.trim()))return line;
    // The combined export omits some repeated ledger headings. Its printed
    // GO+ type identifies that ledger; eWallet Cash Out remains a wallet row.
    const go=/^\d{1,2}\/\d{1,2}\/\d{4}\s+(Success|Pending|Failed)\s+GO\+\s*(Daily|Cash\s+In|Cash\s+Out)/i.test(line.trim());
    return `${go?"GO+ TRANSACTION":"TNG WALLET TRANSACTION"}\n${line}`;
  }).join("\n");
  const revisedText=parse_tng_wallet_statement(taggedDump);
  await save("tng_text_source_parse.json",revisedText);
  const derivedText=revisedText.rows.filter((r)=>r.review_reasons.includes("Derived from eWallet reload"));
  console.log(JSON.stringify({source:"data.txt",source_parser_rows:revisedText.rows.length,
    derived:derivedText.length,printed_rows:revisedText.rows.length-derivedText.length,
    in_scope:revisedText.rows.filter((r)=>!derivedText.includes(r)&&r.txn_at.slice(0,10)>=begin&&r.txn_at.slice(0,10)<=end).length}));
  for(const parsed of revisedText.rows){
    if(derivedText.includes(parsed)){
      if(parsed.txn_at.slice(0,10)>=begin&&parsed.txn_at.slice(0,10)<=end)
        held.push({kind:"derived_tng_text_row_not_printed",parsed});
      continue;
    }
    const account=parsed.account_ref==="TNG_GO_PLUS"?5:4;
    const value=units(parsed.amount_major)*(parsed.direction==="out"?-1n:1n);
    if(value===0n){held.push({kind:"zero_amount_text_source",evidence:{file:"data.txt",temp_id:parsed.temp_id}});continue;}
    const row=rawRow(account,parsed.txn_at.slice(0,10),value,units(parsed.balance_after_major),parsed.description,
      {file:"data.txt",temp_id:parsed.temp_id});
    const sourceKey=[account,row.date,row.amount,row.balance].join("|");
    const original=sourceBuckets.get(sourceKey)?.shift();
    if(!original)throw new Error("TNG parsed amount/balance does not match an original record");
    row.evidence.record=original.record;row.source_refs=original.refs;row.source_name=original.name;
    row.raw_detail=parsed.detail;row.parser_type=parsed.txn_type;
    row.flags.push(...parsed.review_reasons);row.source_order=Number(parsed.temp_id.match(/(\d+)$/)?.[1]??0);
    if(/PLUS\s*-|RFID/.test(parsed.description+" "+parsed.txn_type))row.time=original.time;
    add(row);
  }
  pdfjs.GlobalWorkerOptions.workerSrc = pathToFileURL(resolve("node_modules/pdfjs-dist/legacy/build/pdf.worker.min.mjs")).href;
  const pdfInputs = [["hlb-saving.pdf","HLB"],["mbb-saving.pdf","MBB_SAVINGS"],
    ["mbb-cc.pdf","MBB_VISA_1697"],["pbe-saving.pdf","PBE_SAVINGS"],
    ["pbe-cc.pdf","PBE_MASTERCARD_6357"],["tng-decrypt.pdf","TNG_EWALLET"]];
  pdfReport = [];
  const tngTextBuckets = new Map();
  const tngFingerprint = (r) => [r.sub_account_id,r.date,r.direction,r.amount,r.balance].join('|');
  for (const r of transactions.filter((r) => r.evidence.file === 'data.txt')) {
    const fp = tngFingerprint(r), bucket = tngTextBuckets.get(fp) ?? [];
    bucket.push(r); tngTextBuckets.set(fp, bucket);
  }
  let tngPdfOverlap = 0;
  for (const [filename,accountRef] of pdfInputs) {
    const data = new Uint8Array(await readFile(resolve("private/import-samples",filename)));
    const doc = await pdfjs.getDocument({data,standardFontDataUrl:resolve("node_modules/pdfjs-dist/standard_fonts")+"/"}).promise;
    try {
      const pages = [];
      for (let pageNo=1;pageNo<=doc.numPages;pageNo++) {
        const page = await doc.getPage(pageNo);
        const content = await page.getTextContent();
        const items = content.items.filter((item)=>"str" in item && item.str);
        pages.push(group_text_items_into_lines(layout_items_from_viewport(items,page.getViewport({scale:1}).transform)).join("\n"));
      }
      const text = pages.join("\n");
      const result = parse_statement_text(text,accountRef);
      await save(`${filename}.parse.json`,{pages,text,result});
      const derived = result.rows.filter((r)=>r.review_reasons.includes("Derived from eWallet reload"));
      if (filename === "tng-decrypt.pdf") {
        for (const parsed of result.rows) {
          if (derived.includes(parsed)) {
            held.push({kind:"derived_tng_row_not_printed",parsed});continue;
          }
          const account = parsed.account_ref === "TNG_GO_PLUS" ? 5 : 4;
          const value = units(parsed.amount_major) * (parsed.direction === "out" ? -1n : 1n);
          const row = rawRow(account,parsed.txn_at.slice(0,10),value,units(parsed.balance_after_major),
            parsed.description,{file:filename,temp_id:parsed.temp_id});
          row.raw_detail = parsed.detail;
          row.flags.push(...parsed.review_reasons);
          row.parser_type = parsed.txn_type;
          row.source_order = Number(parsed.temp_id.match(/(\d+)$/)?.[1] ?? 0);
          if (/PLUS\s*-/.test(parsed.description)) row.time = printedTime(parsed.description);
          const duplicate = tngTextBuckets.get(tngFingerprint(row))?.shift();
          if (duplicate) {
            duplicate.other_evidence = [...(duplicate.other_evidence ?? []), row.evidence];
            tngPdfOverlap++;
            continue;
          }
          add(row);
        }
      }
      pdfReport.push({file:filename,pages:doc.numPages,parser:result.parser_id,
        rows:result.rows.length,derived_rows:derived.length,warning:result.parse_warning});
    } finally { await doc.destroy(); }
  }
  await save('tng_pdf_overlap.json', { matched: tngPdfOverlap });
} finally { await server.close(); }

const keys = new Map();
for (const row of transactions) {
  // Evidence-keyed staging IDs; SQL import keys become ledger-occurrence keys later.
  row.key = hash(JSON.stringify([row.sub_account_id,row.evidence]));
  if (keys.has(row.key)) throw new Error("Duplicate staging evidence key");
  keys.set(row.key,row);
}
const coverage = Object.entries(label).map(([id,name])=>{
  const list = transactions.filter((row)=>row.sub_account_id === Number(id));
  const dates = list.map((row)=>row.date).sort();
  const months = [...new Set(dates.map((date)=>date.slice(0,7)))];
  return {id:Number(id),name,rows:list.length,first:dates[0]??null,last:dates.at(-1)??null,months};
});
await save("transactions.json",transactions);
await save("anchors.json",anchors);
await save("held_rows.json",held);
await save("excluded_rows.json",excluded);
await save("coverage.json",coverage);
await save("extraction_review.json",{issues,pdfReport,pbe_exact_overlap:overlap});
console.log(JSON.stringify({rows:transactions.length,held:held.length,excluded:excluded.length,
  issues:issues.length,pbe_exact_overlap:overlap,coverage,pdfReport}));
