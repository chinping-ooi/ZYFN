import "server-only";
import { create_supabase_service_client } from "@/lib/supabase/service_client";

/**
 * Database client used for reads in Server Components (no cookie/session refresh).
 * Avoids Next dev reload loops from @supabase/ssr set-cookie on every RSC request.
 */
export function create_supabase_data_client() {
  return create_supabase_service_client();
}
