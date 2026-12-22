/** Calendar month for txn_at in Asia/Kuala_Lumpur (matches statement month filter). */
const KL = "Asia/Kuala_Lumpur";
const month_formatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: KL, year: "numeric", month: "2-digit", day: "2-digit",
});

export function kl_month_key(iso: string): string {
  const parts = month_formatter.formatToParts(new Date(iso));
  const year = parts.find((p) => p.type === "year")?.value ?? "";
  const month = parts.find((p) => p.type === "month")?.value ?? "";
  return `${year}-${month}`;
}
