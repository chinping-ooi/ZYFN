import { NextResponse } from 'next/server';
import { validate_fd_import } from '@/lib/import/fixed_deposits';
import { create_supabase_service_client } from '@/lib/supabase/service_client';

export async function POST(request: Request) {
  let payload;
  try { payload = validate_fd_import(await request.json()); }
  catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : 'Invalid payload' }, { status: 400 }); }
  try {
    const client = create_supabase_service_client();
    const { data, error } = await client.rpc('zyfn_import_fixed_deposits', {
      p_bank: payload.bank, p_status_date: payload.status_date, p_rows: payload.rows,
    });
    if (error) return NextResponse.json({ error: error.code === 'PGRST202' ? 'Apply sql/zyfn_import_fixed_deposits.sql before importing FD records.' : error.message }, { status: 409 });
    return NextResponse.json(data);
  } catch {
    return NextResponse.json({ error: 'FD database connection failed. Check the server configuration.' }, { status: 500 });
  }
}
