/** Month label uses calendar month-end; original observation remains local review metadata. */
export function month_end(month) {
  if (!/^\d{4}-(0[1-9]|1[0-2])-01$/.test(month)) throw Error('Invalid monthly balance month');
  return new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0)).toISOString().slice(0, 10);
}

export function standardize_monthly_dates(rows) {
  return rows.map((row) => ({ ...row, observed_date: row.observed_date ?? row.balance_date,
    balance_date: month_end(row.month) }));
}
