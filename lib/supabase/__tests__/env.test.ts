import { afterEach, expect, it, vi } from "vitest";
import { supabase_configured } from "@/lib/supabase/env";

afterEach(() => vi.unstubAllEnvs());
it("rejects a publishable key accidentally assigned to the server credential", () => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "sb_publishable_test");
  expect(supabase_configured()).toBe(false);
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "sb_secret_test");
  expect(supabase_configured()).toBe(true);
});
