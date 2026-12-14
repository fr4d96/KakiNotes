import "server-only";
import { cache } from "react";
import { callUntypedRpc } from "@/lib/supabase/call-untyped-rpc";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth/get-current-user";
import { FALLBACK_FREE_PLAN } from "@/lib/plans/limits";
import { parseMyPlan, type MyPlan } from "@/lib/plans/schema";

/**
 * The signed-in viewer's plan, usage and limits, from get_my_plan().
 *
 * For MESSAGING only (limit counters, settings, the upgrade note). The write
 * paths in the database enforce the limits themselves (WHV20 / WHV21), so a
 * wrong answer here can only produce wrong copy, never a bypass.
 *
 * Goes through the ordinary cookie-aware server client, never the
 * service-role client: get_my_plan() reads auth.uid() itself.
 *
 * Fails SOFT to the free defaults when the RPC cannot answer (signed out,
 * migration not yet applied, a transient error): showing the standard free
 * limits is the same as the app's behaviour before plans existed. Wrapped in
 * React's cache() so one request asks once.
 */
export const getMyPlan = cache(async (): Promise<MyPlan> => {
  const user = await getCurrentUser();
  if (!user) return FALLBACK_FREE_PLAN;

  try {
    const supabase = await createClient();
    const data = await callUntypedRpc<unknown>(supabase, "get_my_plan");
    return parseMyPlan(data) ?? FALLBACK_FREE_PLAN;
  } catch {
    return FALLBACK_FREE_PLAN;
  }
});
