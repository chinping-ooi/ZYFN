/** Reconcile supplied sources locally. Suggestions are never database confirmations. */
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import ExcelJS from "exceljs";
import { standardize_monthly_dates } from './monthly_balance_dates.mjs';

const root = resolve("private/staging");
const load = async(name)=>JSON.parse(await readFile(resolve(root,name),"utf8"));
const save = async(name,value)=>writeFile(resolve(root,name),JSON.stringify(value,null,2),"utf8");
const rows = await load("transactions.json");
const originalAnchors = await load("anchors.json");
const report = await load("extraction_review.json");
// Exact decimal conversion; accepts CSV 2/4 dp as well as integers.
function units(value) {
  if (value === null || value === undefined || value === "") return null;
  const match = String(value).match(/^(-?)(\d+)(?:\.(\d{1,4}))?$/);
  if (!match) throw new Error("Invalid staged money");
  return (match[1] ? -1n : 1n)*(BigInt(match[2])*10000n+BigInt((match[3]??"").padEnd(4,"0")));
}
function major(value) {
  const a=value<0n?-value:value;
  return `${value<0n?"-":""}${a/10000n}.${String(a%10000n).padStart(4,"0")}`;
}
const normalize = (text)=>String(text??"").toUpperCase().replace(/[^A-Z0-9]/g,"");
const labels={1:"PBE",2:"HLB",3:"MBB",4:"TNG eWallet",5:"TNG GO+",6:"PBE Visa",7:"PBE Mastercard",8:"MBB Visa",9:"MBB Amex"};
const isCard=(row)=>row.sub_account_id>=6;
const ledgerDate=(row)=>row.posted_date??row.date;
const delta=(a,b)=>Math.abs((Date.parse(a)-Date.parse(b))/86400000);
const types = new Set(["cc_payment","fd_placement","fd_withdrawal","interest","ptptn","purchase","refund","rental","salary","telco","transfer","transport","travel"]);
const sourceArguments=process.argv.slice(2);
if(sourceArguments.length!==2)throw new Error("Usage: node scripts/reconcile_history.mjs <old-transactions.csv> <fd.csv>");
async function readCsv(path) {
  const workbook = new ExcelJS.Workbook();
  const sheet = await workbook.csv.readFile(path,{map:(value)=>value});
  const headings=sheet.getRow(1).values.slice(1);
  const list=[];
  sheet.eachRow((row,index)=>{if(index>1)list.push(Object.fromEntries(headings.map((name,i)=>[name,row.getCell(i+1).value??""])));});
  return list;
}
const old=await readCsv(sourceArguments[0]);
const fds=await readCsv(sourceArguments[1]);
function oldDate(value) {
  const date=new Date(value);
  if(Number.isNaN(date.valueOf()))throw new Error("Invalid old CSV date");
  return new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kuala_Lumpur",year:"numeric",month:"2-digit",day:"2-digit"}).format(date);
}
for(const row of old){row.local_date=oldDate(row.txn_at);}
const classifications=[];
const bookGroups = new Map();
for(const row of rows) {
  const same=old.filter((ref)=>Number(ref.account_id)===row.sub_account_id&&ref.local_date===row.date
    &&ref.direction===row.direction&&units(ref.amount)===units(row.amount)
    &&(row.balance===null||units(ref.balance_after)===units(row.balance)));
  row.old_candidates=same.map((ref)=>Number(ref.id));
  const unique=same.length===1?same[0]:null;
  const text=[row.description,row.raw_detail].filter(Boolean).join(" | ");
  const upper=text.toUpperCase();
  let type=null,detail="",basis="source wording";
  if(/ANNUAL.*FEE|SERVICE TAX|FINANCE CHARGES|HANDLING CHRG|FEES FOR BANKCARD/.test(upper)
      &&row.direction==="out") {
    detail=/FINANCE CHARGES/.test(upper)?"Credit card finance charge":/TAX/.test(upper)?"Card service tax":"Bank/card fee";
    type=/FINANCE CHARGES/.test(upper)?"interest":"purchase";
  } else if(/PTPTN/.test(upper)){type="ptptn";detail="PTPTN payment";
  } else if(/RENTAL|RENT\s/.test(upper)){type="rental";detail="Rental";
  } else if(/SALARY|CREDIT ADVICE.*EPAYMENT|CREDIT ADVICE.*E-PAYMENT/.test(upper)&&row.direction==="in") {type="salary";detail="Salary";
  } else if(/REFUND|CASH REBATE|MEGABONUS|ADJUSTMENT\/REBATE/.test(upper)&&row.direction==="in"){type="refund";detail="Cash rebate / refund";
  } else if(/DIVIDEND|PROFIT|DAILY INTEREST|DAILY EARNINGS|\bERN FR\b|INTEREST/.test(upper)){type="interest";detail="Interest";
  } else if(/FRTD MATURITY|REC FR IFD/.test(upper)){type="fd_withdrawal";detail="FD principal received";
  } else if(/(?:FD|PD) PLACED|\bFD\d/.test(upper)&&row.direction==="out"){type="fd_placement";detail="FD placement";
  } else if(isCard(row)&&/PYMT@|PAYMENT.*THANK YOU/.test(upper)&&row.direction==="in"){type="cc_payment";detail="Credit card payment received";
  } else if(/PAYMENT FR A\/C.*(MAYBANK VISA|AMERICAN EXPRESS)|CR CARD PYMT/.test(upper)&&row.direction==="out"){
    type="cc_payment";detail=/VISA/.test(upper)?"To MBB Visa":/AMERICAN EXPRESS/.test(upper)?"To MBB Amex":"Credit card payment";
  } else if(/U MOBILE|TELCO|MOBILE.TOP|MOBILE TOP/.test(upper)){type="telco";detail="Mobile top up";
  } else if(/RFID|PLUS\s*-|\bGRAB-/.test(upper)){type="transport";detail=`Payment to ${row.description.split(" | ")[0]}`;
  } else if(/T\s*N\s*G EWALLET RELOAD|TNG.*RELOAD|RELOAD TNG|TNG EXPENSE|GO\+|FUND TRANSFER|TRANSFER (?:FROM|TO|FR)|RELOAD TO MBB|DUITNOW_RECEIVE|RECEIVE FROM WALLET|TRANSFER TO WALLET|ATM.*(?:WITHDRAW|CASH IN)|WITHDRAWL FROM/.test(upper)){
    type="transfer";detail=/EWALLET TO GO\+/.test(upper)?(row.sub_account_id===4?"To TNG GO+":"From TNG eWallet")
      : /QUICK RELOAD/.test(upper)?"From TNG GO+"
      : /TNG|T\s*N\s*G EWALLET/.test(upper)&&row.direction==="out"?"To TNG"
      : `${row.direction==="out"?"To":"From"} account (pending match)`;
  } else if(/QR REF NO|DUITNOW QR/.test(upper)&&row.direction==="out"){
    type="purchase";detail=`Payment to ${row.description.replace(/\s+\d{5,}.*$/, "").trim()}`;
  } else if(/OOI CHIN PING/.test(upper)&&/FD|PAY CARD/.test(upper)){
    type="transfer";detail=`${row.direction==="out"?"To":"From"} account (pending match)`;
  } else if(/PBB PAY CARD/.test(upper)&&row.direction==="out"){
    type="cc_payment";detail="To PBE Visa";
  } else if(/FD WITHDRAW/.test(upper)&&row.direction==="in"){
    type="fd_withdrawal";detail="FD principal received";
  } else if(/PAYMENT FR A\/C REV/.test(upper)&&row.direction==="in"){
    type="refund";detail="Card payment reversal";
  } else if(/PINDUODUO|SHOPEE|MCD\s|PIZZA HUT|MERCHANT SERVICES/.test(upper)&&row.direction==="out"){
    type="purchase";detail=`Payment to ${row.description}`;
  } else if(isCard(row)){
    type=row.direction==="in"?"refund":"purchase";detail=`${row.direction==="in"?"Refund from":"Payment to"} ${row.description.split(" | ")[0]}`;
  } else if(/QR PAYMENT|PAYMENT|SPEEDMART|QSR STORES/.test(upper)&&row.direction==="out"){
    type="purchase";detail=`Payment to ${row.description.replace(/^QR Payment/i,"").replace(/\d{8,}[\s\S]*$/,"").trim()}`;
  }
  // Only reuse a display hint after a unique date/direction/amount/(printed balance) match.
  // Conflicting source-derived categories remain source-derived and are reported.
  if(unique) {
    if(type&&type!==unique.txn_type) classifications.push({key:row.key,account:labels[row.sub_account_id],date:row.date,
      amount:row.amount,source_type:type,old_type:unique.txn_type});
    if(unique.detail&&/^(Payment to |To |From |Rental )/i.test(unique.detail)&&(!type||type===unique.txn_type)) {
      detail=unique.detail;row.flags.push("detail_from_old_csv_needs_review");
    }
    if(!type&&types.has(unique.txn_type)&&!row.flags.includes("fee_type_needs_agreement")) {
      type=unique.txn_type;basis="old CSV suggestion, not verified";row.flags.push("type_from_old_csv_needs_review");
    }
  }
  row.type=type;row.detail=detail||"Pending description review";row.type_basis=basis;
  if([4,5].includes(row.sub_account_id)) {
    const category=({"Payment":"purchase","DuitNow QR":"purchase","Refund":"refund","RFID Payment":"transport",
      "GO+ Daily Earnings":"interest","Reload":"transfer","DUITNOW_RECEIVEFROM":"transfer",
      "GO+ Cash Out":"transfer","GO+ Cash In":"transfer","Transfer to Wallet":"transfer",
      "Receive from Wallet":"transfer","Card Charge":"transfer","CARD_TXN_REV":"refund","DUITNOW_TRANS":"transfer"})[row.parser_type];
    if(category){
      row.type=category;row.type_basis="printed TNG transaction type";
      row.flags=row.flags.filter((f)=>!f.startsWith("type_from_old_csv")&&!f.startsWith("detail_from_old_csv"));
      const name=row.source_name||row.description.replace(/\s*\d{8,}[\s\S]*$/,"").trim();
      row.detail=category==="interest"?"GO+ daily interest":category==="refund"?`Refund from ${name||"TNG merchant"}`
        : category==="transfer" ? row.parser_type==="Reload"?/GO\+/.test(row.description)?"From TNG GO+":"TNG reload - source pending"
          : row.parser_type==="Card Charge"?"From linked card"
          : /GO\+ Cash/.test(row.parser_type)?(row.sub_account_id===4?"To TNG GO+":"From TNG eWallet")
            : `${row.direction==="in"?"From":"To"} ${name||"wallet (pending match)"}`
        : `Payment to ${name||"TNG merchant (not named in PDF)"}`;
      if(!name)row.flags.push("merchant_name_not_printed");
    }
  }
  if(row.sub_account_id===1&&row.evidence.sheet==="PBE"&&[100,104,106].includes(row.evidence.row)) {
    row.is_summary=true;
    row.flags.push("monthly_summary_pending_breakdown");
    row.detail=({100:"Monthly card payments May 2026 - pending breakdown",
      104:"Monthly TNG reloads May 2026 - pending breakdown",
      106:"Monthly spending May 2026 - pending breakdown"})[row.evidence.row];
    row.type=({100:"cc_payment",104:"transfer",106:"purchase"})[row.evidence.row];
    row.type_basis="user-confirmed monthly summary";
    row.flags=row.flags.filter((f)=>!f.startsWith("type_from_old_csv")&&!f.startsWith("detail_from_old_csv"));
  }
  if(!row.type)row.flags.push("unclassified_type");
  row.bank_ref = text.match(/\b\d{8}HLBB[A-Z0-9]+/i)?.[0]??null;
  const group=bookGroups.get(row.sub_account_id)??[];
  group.push(row);bookGroups.set(row.sub_account_id,group);
}

// Match wording to a payee before accepting the old CSV's suggested purchase type.
for (const row of rows) {
  if(row.direction!=="out"||row.type!=="purchase"||!row.flags.includes("type_from_old_csv_needs_review"))continue;
  const payee=row.detail.match(/^Payment to (.+)$/i)?.[1];
  if(payee&&normalize(row.description+" "+row.raw_detail).includes(normalize(payee))) {
    row.flags=row.flags.filter((f)=>f!=="type_from_old_csv_needs_review");
    row.type_basis="source payee matches Payment to display hint";
  }
}

const reconciliation=[];
const monthly=[];
for(const [account,list] of bookGroups) {
  // Check workbook balance arithmetic in workbook order, not an invented order
  // for monthly rollups whose dates may be placeholders.
  if(account===1||account===2) {
    let previous=null,previousDate=null;
    for(const row of list) {
      if(previousDate&&row.date<previousDate) {
        row.flags.push("workbook_date_order_needs_review");
        reconciliation.push({kind:"workbook_date_order_needs_review",account:labels[account],key:row.key,date:row.date,evidence:row.evidence});
      }
      if(previous!==null&&row.balance!==null) {
        const expected=previous+(row.direction==="in"?1n:-1n)*units(row.amount);
        if(expected!==units(row.balance)) {
          row.flags.push("workbook_balance_gap");
          reconciliation.push({kind:"workbook_balance_gap",key:row.key,account:labels[account],date:row.date,
            amount:row.amount,expected:major(expected),source_balance:row.balance});
        }
      }
      if(row.balance!==null)previous=units(row.balance);
      previousDate=row.date;
    }
  }
  const sourceLastByMonth=new Map();for(const row of list)sourceLastByMonth.set(row.date.slice(0,7),row);
  // Source order matters on the same day. Stable sort keeps source-ledger order.
  list.sort((a,b)=>ledgerDate(a).localeCompare(ledgerDate(b)));
  const dayCounters=new Map();
  for(const row of list) {
    const next=(dayCounters.get(row.date)??0)+1;dayCounters.set(row.date,next);row.sort_no=next;
    row.import_key=`history:${account}:${row.date}:${next}`;
  }
  if(account<=3) {
    const lastByMonth=new Map();for(const row of list)lastByMonth.set(row.date.slice(0,7),row);
    for(const [month,last] of lastByMonth) {
      const bankAnchor=originalAnchors.find((anchor)=>anchor.account===account&&anchor.kind==="calendar_month_closing"&&anchor.date.startsWith(month));
      if(bankAnchor){monthly.push({sub_account_id:account,month:month+"-01",balance_date:bankAnchor.date,balance:bankAnchor.balance,status:"final",basis:"screenshot calendar-month closing"});continue;}
      const sourceLast=sourceLastByMonth.get(month);
      monthly.push({sub_account_id:account,month:month+"-01",balance_date:last.date,balance:sourceLast.balance,status:"provisional",
        basis:"last supplied transaction, not proof of calendar month-end"});
    }
  }
  if(account===4||account===5) {
    const latest=new Map();for(const row of list)latest.set(row.date.slice(0,7),row);
    for(const [month,last] of latest)monthly.push({sub_account_id:account,month:month+"-01",balance_date:last.date,balance:last.balance,
      status:"provisional",basis:`last supplied balance in ${last.evidence.file}; completeness not assumed`});
  }
}
// Known PDF coverage: PBE statement explicitly runs through 20 Nov with balance 12.
const pbeNov=monthly.find((m)=>m.sub_account_id===1&&m.month==="2026-11-01");
if(pbeNov&&units(pbeNov.balance)===units("12.00")){
  pbeNov.balance_date="2026-11-20";pbeNov.basis="PBE PDF closing balance dated 20 Nov 2026";
}

// Identify intermediate funding transfers before trying to label FD placements.
const fundingTransfers=new Set();
for(const out of rows.filter((r)=>r.direction==="out"&&/FUND TRANSFER|TRANSFER FR A\/C/i.test(r.description))) {
  const incoming=rows.filter((r)=>r.sub_account_id!==out.sub_account_id&&r.direction==="in"
    &&r.date===out.date&&units(r.amount)===units(out.amount)
    &&(/FROM|TRANSFER TO A\/C|OOI CHIN PING/i.test(r.description)));
  if(incoming.length===1) {
    out.type="transfer";out.detail=`To ${labels[incoming[0].sub_account_id]}`;
    out.flags=out.flags.filter((f)=>f!=="unclassified_type"&&f!=="type_from_old_csv_needs_review");
    out.type_basis="funding transfer candidate with an incoming account record";
    fundingTransfers.add(out.key);
  }
}

// Direct FD matching: principal/date plus explicit FD wording or a printed FD reference.
const fdLinks=[];
for(const fd of fds) {
  const principal=units(fd.principal);
  const candidates=rows.filter((r)=>r.direction==="out"&&r.date===fd.start_date&&units(r.amount)===principal
    &&!fundingTransfers.has(r.key)&&!r.is_summary
    &&(r.type==="fd_placement"||/FD|MAYBANK BERHAD|HONG LEONG CONNECT/i.test(r.description+" "+r.raw_detail)));
  const receiptTail=String(fd.receipt_no).replace(/^0+/,"");
  const interests=rows.filter((r)=>r.direction==="in"&&r.type==="interest"
    &&r.sub_account_id===Number(fd.account_id)&&r.date===fd.maturity_date
    &&new RegExp(`(?:0*${Number.parseInt(receiptTail,10)}E|IFD-0*${Number.parseInt(receiptTail,10)})\\b`).test(r.description));
  const redemptions=rows.filter((r)=>r.direction==="in"&&r.type==="fd_withdrawal"
    &&r.sub_account_id===Number(fd.account_id)&&r.date===fd.maturity_date&&units(r.amount)===principal
    &&new RegExp(`(?:0*${Number.parseInt(receiptTail,10)}E|IFD-0*${Number.parseInt(receiptTail,10)})\\b`).test(r.description));
  const otherSameDay=fds.filter((f)=>f.start_date===fd.start_date&&units(f.principal)===principal);
  const placement = candidates.length===1&&otherSameDay.length===1 ? candidates[0]:null;
  if(placement){
    placement.fd_id=Number(fd.id);placement.type="fd_placement";placement.detail=`FD placement - ${labels[Number(fd.account_id)]}`;
    placement.type_basis="deposit register plus dated bank movement";
    placement.flags=placement.flags.filter((f)=>f!=="unclassified_type"&&f!=="type_from_old_csv_needs_review");
  }
  for(const interest of interests)interest.fd_id=Number(fd.id);
  if(redemptions.length===1)redemptions[0].fd_id=Number(fd.id);
  fdLinks.push({fd_id:Number(fd.id),bank:labels[Number(fd.account_id)],principal:fd.principal,start_date:fd.start_date,
    placement:placement?.key??null,placement_candidates:candidates.map((r)=>r.key),
    funding_accounts:[...new Set(candidates.map((r)=>labels[r.sub_account_id]))],
    status:placement?"source_match":"needs_review",interest:interests.map((r)=>r.key),redemptions:redemptions.map((r)=>r.key)});
}

function target(row) {
  // Old display hints are not evidence of a transfer destination.
  const text=(row.description+" "+row.raw_detail).toUpperCase();
  if(/VISA|1697/.test(text)&&row.sub_account_id!==8&&/MBB|MAYBANK/.test(text))return 8;
  if(/AMEX|AMERICAN EXPRESS/.test(text)&&row.sub_account_id!==9)return 9;
  if(/6357|CR CARD PYMT/.test(text)&&row.sub_account_id===1)return 7;
  if(/4104/.test(text)&&row.sub_account_id!==6)return 6;
  if(/GO\+/.test(text)&&row.sub_account_id===4)return 5;
  if(/EWALLET/.test(text)&&row.sub_account_id===5)return 4;
  if(/TNG|T N G/.test(text)&&![4,5].includes(row.sub_account_id))return 4;
  if(/(?:TO|FROM) HLB|HONG LEONG/.test(text)&&row.sub_account_id!==2)return 2;
  if(/(?:TO|FROM) MBB|TRANSFER FROM MBB/.test(text)&&row.sub_account_id!==3)return 3;
  if(/(?:TO|FROM) PBE|PUBLIC BANK/.test(text)&&row.sub_account_id!==1)return 1;
  return null;
}
const transferRows=rows.filter((row)=>!row.is_summary&&(row.type==="transfer"||row.type==="cc_payment"));
const candidates=[];
for(const out of transferRows.filter((row)=>row.direction==="out")){
  const expected=target(out);
  const incoming=transferRows.filter((row)=>row.direction==="in"&&row.sub_account_id!==out.sub_account_id
    &&units(row.amount)===units(out.amount)&&delta(ledgerDate(row),ledgerDate(out))<=3);
  for(const incomingRow of incoming){
    const expectedSource=target(incomingRow);
    const days=delta(ledgerDate(incomingRow),ledgerDate(out));
    const targetEvidence=expected===incomingRow.sub_account_id||expectedSource===out.sub_account_id;
    const conflicts=(expected!==null&&expected!==incomingRow.sub_account_id)
      ||(expectedSource!==null&&expectedSource!==out.sub_account_id);
    if(conflicts)continue;
    const referenceMatch=(out.source_refs??[]).some((ref)=>(incomingRow.source_refs??[]).includes(ref));
    const namedExternal=incomingRow.sub_account_id===4
      &&["Receive from Wallet","DUITNOW_RECEIVEFROM"].includes(incomingRow.parser_type)
      &&!!incomingRow.source_name&&!normalize(incomingRow.source_name).includes("OOICHINPING");
    candidates.push({out_key:out.key,in_key:incomingRow.key,from:labels[out.sub_account_id],to:labels[incomingRow.sub_account_id],
      date:out.date,amount:out.amount,days,target_evidence:targetEvidence,
      reference_match:referenceMatch,confidence:targetEvidence&&days===0&&!namedExternal?"high":"review",status:"suggested"});
  }
}
const feeCandidates=[];
for(const out of transferRows.filter((row)=>row.direction==="out"&&isCard(row)&&target(row)===4)) {
  for(const incoming of transferRows.filter((row)=>row.direction==="in"&&row.sub_account_id===4
    &&["Reload","Card Charge"].includes(row.parser_type)&&!/GO\+/.test(row.description)
    &&delta(ledgerDate(row),ledgerDate(out))<=1)) {
    const fee=units(out.amount)-units(incoming.amount);
    if(fee<=0n||fee*100n!==units(incoming.amount))continue;
    feeCandidates.push({out_key:out.key,in_key:incoming.key,date:out.date,
      gross:out.amount,net:incoming.amount,fee:major(fee),status:"fee_confirmation_needed"});
  }
}
// Shared original references outrank amount/date-only matches. Then prefer an
// explicitly named, same-day endpoint over otherwise comparable nearby dates.
const preferred=candidates.filter((p)=>p.reference_match);
const refKeys=new Set(preferred.flatMap((p)=>[p.out_key,p.in_key]));
const sameDay=candidates.filter((p)=>p.target_evidence&&p.days===0);
const sameDayKeys=new Set(sameDay.flatMap((p)=>[p.out_key,p.in_key]));
for(let i=candidates.length-1;i>=0;i--){
  const p=candidates[i];
  if(!p.reference_match&&(refKeys.has(p.out_key)||refKeys.has(p.in_key))
    ||p.days>0&&(sameDayKeys.has(p.out_key)||sameDayKeys.has(p.in_key)))candidates.splice(i,1);
}
for(const pair of candidates){
  const competing=candidates.filter((p)=>p.out_key===pair.out_key||p.in_key===pair.in_key);
  if(competing.length>1)pair.confidence="ambiguous";
}
const paired=new Set(candidates.flatMap((p)=>[p.out_key,p.in_key]));
for(const pair of candidates.filter((p)=>p.confidence==="high")) {
  const out=rows.find((r)=>r.key===pair.out_key),incoming=rows.find((r)=>r.key===pair.in_key);
  out.detail=`To ${labels[incoming.sub_account_id]}`;
  incoming.detail=`From ${labels[out.sub_account_id]}`;
  for(const row of [out,incoming])row.flags=row.flags.filter((f)=>f!=="detail_from_old_csv_needs_review");
}
for(const row of rows) {
  if(row.is_summary)continue;
  if(row.flags.includes("detail_from_old_csv_needs_review")) {
    const text=row.description.replace(/^QR Payment/i,"").replace(/\d{8,}[\s\S]*$/,"").replace(/\s+\d{5,}.*$/,"").trim();
    if(row.type==="purchase")row.detail=`Payment to ${text||"merchant (pending name)"}`;
    else if(row.type==="rental")row.detail=`Rental ${new Intl.DateTimeFormat("en",{month:"short",year:"numeric",timeZone:"Asia/Kuala_Lumpur"}).format(new Date(row.date+"T12:00:00Z"))}`;
    else if(row.fd_id&&row.type==="fd_placement")row.detail=`FD placement - ${labels[Number(fds.find((f)=>Number(f.id)===row.fd_id).account_id)]}`;
    else if(row.type==="interest")row.detail="Interest";
    else if(row.type==="transfer")row.detail=`${row.direction==="out"?"To":"From"} account (pending match)`;
    row.flags=row.flags.filter((f)=>f!=="detail_from_old_csv_needs_review");
  }
  if(row.flags.includes("type_from_old_csv_needs_review")) {
    row.suggested_type=row.type;
    row.type=null;
    row.detail=row.sub_account_id===1&&row.date==="2026-07-01"?"Receipt from LEXI GLOBAL - purpose pending"
      : `${row.direction==="out"?"To":"From"} OOI CHIN PING - account pending`;
  }
  if(row.sub_account_id===1&&row.date==="2026-07-01"&&row.amount==="64.0000"
    &&row.direction==="in"&&/LEXI GLOBAL/.test(row.description)) {
    row.type="salary";row.detail="Additional salary Jul 2026";row.type_basis="user confirmed additional salary";
    row.flags=row.flags.filter((f)=>f!=="type_from_old_csv_needs_review"&&f!=="unclassified_type");
  }
}
const unmatched=transferRows.filter((r)=>!paired.has(r.key)).map((r)=>({key:r.key,account:labels[r.sub_account_id],date:r.date,
  direction:r.direction,amount:r.amount,detail:r.detail,expected_account:target(r),status:"incomplete"}));

const classificationIssues=rows.filter((r)=>r.flags.some((f)=>["unclassified_type","fee_type_needs_agreement","type_from_old_csv_needs_review"].includes(f)));
await save("transactions_reviewed.json",rows);
await save("monthly_balance_candidates.json",standardize_monthly_dates(monthly));
await save("balance_review.json",reconciliation);
await save("classification_review.json",{unresolved:classificationIssues,source_vs_old_csv:classifications});
await save("fd_links.json",fdLinks);
await save("transfer_candidates.json",candidates);
await save("transfer_fee_candidates.json",feeCandidates);
await save("unmatched_transfers.json",unmatched);
const summary={rows:rows.length,old_reference_rows:old.length,source_balance_gaps:reconciliation.length,
  unresolved_types:classificationIssues.length,source_vs_old_classification:classifications.length,
  transfers:{suggested:candidates.length,high:candidates.filter((p)=>p.confidence==="high").length,
    ambiguous:candidates.filter((p)=>p.confidence==="ambiguous").length,unmatched:unmatched.length,fee_candidates:feeCandidates.length},
  fd:{matched:fdLinks.filter((f)=>f.placement).length,unresolved:fdLinks.filter((f)=>!f.placement).length},
  monthly:{final:monthly.filter((m)=>m.status==="final").length,provisional:monthly.filter((m)=>m.status==="provisional").length},
  extraction_issues:report.issues.length};
summary.source_balance_gaps=reconciliation.filter((i)=>i.kind==="workbook_balance_gap").length;
summary.source_date_order_issues=reconciliation.filter((i)=>i.kind==="workbook_date_order_needs_review").length;
await save("summary.json",summary);
console.log(JSON.stringify(summary));
