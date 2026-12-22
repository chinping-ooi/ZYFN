import type { NormalizedImportRow } from '@/lib/import/types';
import type { StatementParser } from './types';

export function uob_savings_is_likely_statement(text: string): boolean {
  return /United Overseas Bank|uob\.com\.my/i.test(text) && /Account Transaction Details/i.test(text);
}
export function parse_uob_savings(text: string): NormalizedImportRow[] {
  text = text.replace(/\u00a0/g, ' ');
  const accounts = new Set([...text.matchAll(/ONE Account\s+(\d{3}-\d{3}-\d{3}-\d)/gi)].map(match => match[1]));
  if (accounts.size > 1) throw new Error('Multiple UOB accounts detected. Import one account statement at a time.');
  const period = text.match(/Period:\s*(\d{2})\s+([A-Za-z]{3})\s+(\d{4})\s+to\s+(\d{2})\s+([A-Za-z]{3})\s+(\d{4})/i);
  if (!period) throw new Error('UOB statement period could not be read.');
  const months = ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
  const iso = (d: string,m: string,y: string) => {
    const value = `${y}-${String(months.indexOf(m.toLowerCase())+1).padStart(2,'0')}-${d}`;
    if (new Date(value+'T00:00:00Z').toISOString().slice(0,10)!==value) throw new Error('Invalid UOB date.');
    return value;
  };
  const start=iso(period[1],period[2],period[3]);const end=iso(period[4],period[5],period[6]);
  if (start > end) throw new Error('UOB statement period is reversed.');
  const cents = (value: string) => {
    if (!/^-?(?:\d+|\d{1,3}(?:,\d{3})+)\.\d{2}$/.test(value)) throw new Error('Invalid UOB amount formatting.');
    const result = Math.round(Number(value.replace(/,/g, '')) * 100);
    if (!Number.isSafeInteger(result)) throw new Error('UOB amount exceeds supported precision.');
    return result;
  };
  const rows:NormalizedImportRow[]=[];
  let balance:number|null=null;
  let section=false;
  for(const raw of text.split(/\r?\n/)){
    const line=raw.trim();
    if(/Account Transaction Details/i.test(line)){section=true;continue;}
    if(!section)continue;
    if(/^(?:Total\b|Notifikasi|Discrepancy|Informasi|Important Information)/i.test(line)){section=false;continue;}
    const match=line.match(/^(\d{2})\s+([A-Za-z]{3})\s+(\d{2})\s+([A-Za-z]{3})\s+(.+?)\s+(-?[\d,]+\.\d{2})(?:\s+(-?[\d,]+\.\d{2}))?$/);
    if(match){
      if (/BALANCE [BC]\/F/i.test(match[5])) {
        const checkpoint = cents(match[6]);
        if (balance !== null && balance !== checkpoint) throw new Error('UOB carry-forward balance mismatch.');
        balance = checkpoint;
        continue;
      }
      if(!match[7]||balance===null)throw new Error('UOB amount or opening balance missing. Review statement.');
      const amount=cents(match[6]);const after=cents(match[7]);
      const delta=after-balance;
      if(amount<=0||Math.abs(delta)!==amount)throw new Error('UOB transaction does not reconcile to printed balances.');
      const year=months.indexOf(match[2].toLowerCase())<months.indexOf(period[2].toLowerCase())?period[6]:period[3];
      const date=iso(match[1],match[2],year);
      if (rows.length && date < rows[rows.length - 1].txn_at.slice(0, 10)) throw new Error('UOB transaction order needs review.');
      if(date<start||date>end)throw new Error('UOB transaction outside statement period.');
      rows.push({temp_id:`uob-sav-${rows.length}`,txn_at:date+'T00:00:00Z',description:match[5],detail:'',txn_type:'',direction:delta>0?'in':'out',amount_major:(amount/100).toFixed(2),balance_after_major:(after/100).toFixed(2),in_sen:delta>0?amount:0,out_sen:delta<0?amount:0,balance_sen:after,status:'new',review_reasons:[],account_ref:'UOB_SAVINGS',account_id:10});
      balance=after;
    }else if(/^\d{2}\s+[A-Za-z]{3}\s+\d{2}\s+[A-Za-z]{3}/.test(line)){
      throw new Error('An incomplete UOB transaction row was found.');
    }else if(rows.length && line && !/^(?:ONE Account|Trans Date|Value Date|Description|Withdrawals|Deposits|Balance|RM|Tarikh|Deskripsi|Pengeluaran|Deposit|Baki|Page)/i.test(line)){
      rows[rows.length-1].detail += (rows[rows.length-1].detail?'\n':'')+line;
    }
  }
  if(!rows.length)throw new Error('No complete UOB transactions recognized.');
  return rows;
}
export const uob_savings_parser:StatementParser={id:'uob_savings',detect:text=>({id:'uob_savings',score:uob_savings_is_likely_statement(text)?2:0}),parse:parse_uob_savings};
