export type FdBank = 'HLB' | 'MBB' | 'PBE';
export type FdImportRow = {
  receipt_no: string;
  principal: string;
  rate: string;
  start_date: string;
  maturity_date: string;
};
export type FdImportResult = { bank: FdBank; status_date: string; rows: FdImportRow[] };

function dateValue(day: string, month: string, year: string): string {
  const y = year.length === 2 ? '20' + year : year;
  const iso = `${y}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  const date = new Date(iso + 'T00:00:00Z');
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== iso) throw new Error('Invalid FD date.');
  return iso;
}
function parseDate(value: string): string {
  const match = value.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);
  if (!match) throw new Error('Unrecognized FD date.');
  return dateValue(match[1], match[2], match[3]);
}
function money(value: string): string {
  if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)\.\d{2}$/.test(value)) throw new Error('Unrecognized FD amount formatting.');
  return value.replace(/,/g, '');
}

export function validate_fd_import(value: unknown): FdImportResult {
  const data = value as FdImportResult;
  if (!data || !['HLB', 'MBB', 'PBE'].includes(data.bank) || !Array.isArray(data.rows) || !data.rows.length || data.rows.length > 1000) throw new Error('Invalid FD import.');
  const validDate = (v: unknown) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && parseDate(v.slice(8) + '/' + v.slice(5, 7) + '/' + v.slice(0, 4)) === v;
  if (!validDate(data.status_date)) throw new Error('Statement date is required.');
  const keys = new Set<string>();
  for (const row of data.rows) {
    if (!row || typeof row.receipt_no !== 'string' || !/^[A-Za-z0-9-]{1,64}$/.test(row.receipt_no) || typeof row.principal !== 'string' || !/^\d{1,16}(?:\.\d{1,4})?$/.test(row.principal) || Number(row.principal) <= 0 || typeof row.rate !== 'string' || !/^\d{1,3}(?:\.\d{1,6})?$/.test(row.rate) || Number(row.rate) > 100) throw new Error('Invalid FD reference, principal or rate.');
    if (!validDate(row.start_date) || !validDate(row.maturity_date) || row.maturity_date <= row.start_date || row.start_date > data.status_date) throw new Error('Invalid FD placement or maturity date.');
    const key = row.receipt_no + ':' + row.start_date;
    if (keys.has(key)) throw new Error('Repeated FD reference and placement date. Review the statement.');
    keys.add(key);
  }
  return data;
}

export function parse_fd_statement(text: string, bank: FdBank): FdImportResult {
  const normalized = text.replace(/\u00a0/g, ' ').replace(/[ \t]+/g, ' ');
  const isBank = bank === 'HLB' ? /Hong Leong/i.test(text) : bank === 'MBB' ? /Maybank/i.test(text) : /Public Bank|PB EFIXED/i.test(text);
  if (!isBank || !/FIXED DEPOSIT|DEPOSIT TETAP/i.test(text)) throw new Error('The PDF does not match the selected FD bank.');
  let status_date = '';
  if (bank === 'HLB') {
    const match = normalized.match(/(?:Date\s*\/\s*Tarikh|Summary as at)\s*:?\s*(\d{2}\/\d{2}\/\d{4})/i);
    if (match) status_date = parseDate(match[1]);
  } else if (bank === 'MBB') {
    const match = normalized.match(/TARIKH PENYATA\s*\/\s*:?\s*(\d{2}\/\d{2}\/\d{2,4})/i);
    if (match) status_date = parseDate(match[1]);
  } else {
    const match = normalized.match(/Statement Date\s*:?\s*(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/i);
    if (match) {
      const month = ['january','february','march','april','may','june','july','august','september','october','november','december'].indexOf(match[2].toLowerCase()) + 1;
      status_date = dateValue(match[1], String(month), match[3]);
    }
  }
  const rows: FdImportRow[] = [];
  const amount = '([\\d,]+\\.\\d{2})';
  const date = '(\\d{2}/\\d{2}/\\d{4})';
  const pattern = bank === 'HLB'
    ? new RegExp('^(\\d{6,})\\s+' + date + '\\s+' + amount + '\\s+\\d+\\s+(\\d+(?:\\.\\d+)?)\\s+[A-Z/]+\\s+' + date + '$')
    : bank === 'MBB'
      ? new RegExp('^([A-Z0-9]+)\\s+' + date + '\\s+' + date + '\\s+RM\\s*' + amount + '\\s+\\d+\\s+Month\\(s\\)\\s+(\\d+(?:\\.\\d+)?)%\\s+RM\\s*' + amount + '$', 'i')
      : new RegExp('^(\\d+)\\s+RM\\s*' + amount + '\\s+\\d+M\\s+' + date + '\\s+' + date + '\\s+(\\d+(?:\\.\\d+)?)\\s+RM\\s*' + amount + '$', 'i');
  for (const line of normalized.split(/\r?\n/)) {
    const match = line.trim().match(pattern);
    if (!match) {
      const candidate = bank === 'HLB'
        ? /^\d{6,}\s+\d{1,2}[/-]\d{1,2}[/-]\d{2,4}/.test(line.trim())
        : bank === 'MBB'
          ? /^[A-Z0-9]+\s+\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\s+\d{1,2}[/-]/i.test(line.trim())
          : /^\d+\s+RM\s*[\d,]+/i.test(line.trim());
      if (candidate) throw new Error('An FD register row could not be read completely. Review the statement or OCR text before importing.');
      continue;
    }
    if (bank === 'HLB') rows.push({ receipt_no: match[1], start_date: parseDate(match[2]), principal: money(match[3]), rate: match[4], maturity_date: parseDate(match[5]) });
    else if (bank === 'MBB') rows.push({ receipt_no: match[1], start_date: parseDate(match[2]), maturity_date: parseDate(match[3]), principal: money(match[4]), rate: match[5] });
    else rows.push({ receipt_no: match[1], principal: money(match[2]), start_date: parseDate(match[3]), maturity_date: parseDate(match[4]), rate: match[5] });
  }
  if (!rows.length) throw new Error('No complete FD rows were recognized. Review the PDF or OCR output.');
  const total = normalized.match(/Total Placement Amount\s*:\s*RM\s*([\d,]+\.\d{2})/i);
  if (total) {
    const principalCents = rows.reduce((sum, row) => sum + BigInt(row.principal.replace('.', '')), BigInt(0));
    if (principalCents !== BigInt(money(total[1]).replace('.', ''))) throw new Error('FD principal total does not match the statement. Review missing or incorrect rows.');
  }
  return validate_fd_import({ bank, status_date, rows });
}

/** Detect only explicit FD account headings, before savings/card detection. */
export function detect_fd_bank(text: string): FdBank | null {
  text = text.replace(/\s+/g, ' ');
  if (/Hong Leong/i.test(text) && /FIXED DEPOSIT ACCOUNT STATEMENT/i.test(text)) return 'HLB';
  if (/Maybank/i.test(text) && /ISLAMIC FIXED DEPOSIT-I|FIXED DEPOSIT ACCOUNT/i.test(text)) return 'MBB';
  if (/Public Bank|PB EFIXED/i.test(text) && /(?:PB\s+EFIXED\s+DEPOSIT|Account Type.*?FIXED DEPOSIT)/i.test(text)) return 'PBE';
  return null;
}
