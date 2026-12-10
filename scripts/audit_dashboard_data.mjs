/** Read-only database snapshot for local financial calculation verification. */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { parseEnv } from 'node:util';
import { createClient } from '@supabase/supabase-js';
const env = parseEnv(await readFile('.env', 'utf8'));
const db = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false, autoRefreshToken: false } });
const result = {};
for (const table of ['zyfn_transactions', 'zyfn_monthly_balances', 'zyfn_fixed_deposits']) {
  const rows = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from(table).select('*').order('id').range(from, from + 999);
    if (error) throw Error(`Read-only audit failed for ${table}`);
    rows.push(...data);
    if (data.length < 1000) break;
  }
  result[table] = rows;
}
await mkdir('private/staging', { recursive: true });
await writeFile('private/staging/dashboard_database_audit.json', JSON.stringify(result, null, 2));
console.log(JSON.stringify(Object.fromEntries(Object.entries(result).map(([k, v]) => [k, v.length]))));
