import { beforeEach, describe, expect, it, vi } from "vitest";

const rpc = vi.hoisted(() => vi.fn(async () => null));
const ip = vi.hoisted(() => ({ current: "1.2.3.4" as string | null }));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({}) }));
vi.mock("@/lib/supabase/call-untyped-rpc", () => ({ callUntypedRpc: rpc }));
vi.mock("@/lib/rate-limit", () => ({ getClientIp: async () => ip.current }));

import { resetViewRateLimit, VIEW_IP_LIMIT } from "@/lib/plans/view-rate-limit";
import { POST } from "./route";

const ID = "0b6f1c1e-3f43-4a52-9a52-6f7a1d8f6f11";

function req(body: unknown) {
  return new Request("http://localhost/story-view", {
    method: "POST",
    body: typeof body === "string" ? body : JSON.stringify(body),
  }) as never;
}

describe("POST /story-view", () => {
  beforeEach(() => {
    rpc.mockClear();
    resetViewRateLimit();
    ip.current = "1.2.3.4";
  });

  it("counts a view for a valid id", async () => {
    const res = await POST(req({ storyId: ID }));
    expect(res.status).toBe(204);
    expect(rpc).toHaveBeenCalledWith({}, "record_story_view", {
      p_story_id: ID,
    });
  });

  it("rejects a bad id or body without calling the database", async () => {
    expect((await POST(req({ storyId: "nope" }))).status).toBe(400);
    expect((await POST(req({}))).status).toBe(400);
    expect((await POST(req("not json"))).status).toBe(400);
    expect(rpc).not.toHaveBeenCalled();
  });

  it("rate-limits per IP", async () => {
    for (let i = 0; i < VIEW_IP_LIMIT; i++) await POST(req({ storyId: ID }));
    const res = await POST(req({ storyId: ID }));
    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBeTruthy();
    expect(rpc).toHaveBeenCalledTimes(VIEW_IP_LIMIT);
  });

  it("still answers 204 when the count fails", async () => {
    rpc.mockRejectedValueOnce(new Error("boom"));
    expect((await POST(req({ storyId: ID }))).status).toBe(204);
  });
});
