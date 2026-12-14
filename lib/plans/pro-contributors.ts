import "server-only";
import { z } from "zod";
import { callUntypedRpc } from "@/lib/supabase/call-untyped-rpc";
import { createPublicClient } from "@/lib/supabase/public";
import { proContributorRowSchema } from "@/lib/plans/schema";

/** get_pro_contributor_ids() reads at most this many ids per call. */
const MAX_IDS = 100;

/**
 * Which of these contributors currently hold a Pro plan (and have a
 * published story). Public: works for signed-out readers, through the
 * cookie-free anon client (so public pages stay cacheable), never the
 * service-role one. Any failure means "no
 * badge", never an error page.
 */
export async function getProContributorIds(
  contributorIds: readonly string[],
): Promise<Set<string>> {
  const ids = z.array(z.uuid()).safeParse(contributorIds.slice(0, MAX_IDS));
  if (!ids.success || ids.data.length === 0) return new Set();

  try {
    const supabase = createPublicClient();
    const data = await callUntypedRpc<unknown>(
      supabase,
      "get_pro_contributor_ids",
      { p_contributor_ids: ids.data },
    );
    const rows = z.array(proContributorRowSchema).safeParse(data ?? []);
    return rows.success
      ? new Set(rows.data.map((row) => row.contributor_id))
      : new Set();
  } catch {
    return new Set();
  }
}

export async function isProContributor(
  contributorId: string,
): Promise<boolean> {
  return (await getProContributorIds([contributorId])).has(contributorId);
}
