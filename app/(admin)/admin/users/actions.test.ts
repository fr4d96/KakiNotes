import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
const role = vi.hoisted(() => ({ current: "admin" as string | null }));
vi.mock("@/lib/auth/roles", async () => {
  const { resolveStaffAccess } = await vi.importActual<
    typeof import("@/lib/auth/staff-guard")
  >("@/lib/auth/staff-guard");
  return { resolveStaffAccess, getCurrentUserRole: async () => role.current };
});
vi.mock("@/lib/auth/get-current-user", () => ({
  getCurrentUser: async () => ({ id: "admin-1" }),
}));
vi.mock("@/lib/log", () => ({ logStaffAction: vi.fn() }));
const setUserPlan = vi.hoisted(() => vi.fn(async () => undefined));
vi.mock("@/lib/admin/user-accounts", () => ({
  setUserPlan,
  setUserRole: vi.fn(),
}));

import { setUserPlanAction } from "./actions";

const ID = "0b6f1c1e-3f43-4a52-9a52-6f7a1d8f6f11";

function form(values: Record<string, string>) {
  const f = new FormData();
  for (const [k, v] of Object.entries(values)) f.set(k, v);
  return f;
}

describe("setUserPlanAction", () => {
  beforeEach(() => {
    setUserPlan.mockClear();
    role.current = "admin";
  });

  it("refuses a non-admin before touching the database", async () => {
    role.current = "editor";
    const r = await setUserPlanAction({}, form({ userId: ID, plan: "pro" }));
    expect(r.error).toMatch(/Only an admin/);
    expect(setUserPlan).not.toHaveBeenCalled();
  });

  it("rejects invalid input", async () => {
    expect(
      (await setUserPlanAction({}, form({ userId: "x", plan: "pro" }))).error,
    ).toBeTruthy();
    expect(
      (await setUserPlanAction({}, form({ userId: ID, plan: "gold" }))).error,
    ).toBeTruthy();
    expect(
      (
        await setUserPlanAction(
          {},
          form({ userId: ID, plan: "pro", proUntil: "2020-01-01" }),
        )
      ).error,
    ).toMatch(/future/);
    expect(setUserPlan).not.toHaveBeenCalled();
  });

  it("grants Pro with no end date", async () => {
    const r = await setUserPlanAction(
      {},
      form({ userId: ID, plan: "pro", proUntil: "" }),
    );
    expect(r.success).toMatch(/Pro/);
    expect(setUserPlan).toHaveBeenCalledWith({
      userId: ID,
      plan: "pro",
      proUntil: null,
    });
  });

  it("turns a future end date into end of that day, and Free clears it", async () => {
    await setUserPlanAction(
      {},
      form({ userId: ID, plan: "pro", proUntil: "2099-12-31" }),
    );
    expect(setUserPlan).toHaveBeenLastCalledWith({
      userId: ID,
      plan: "pro",
      proUntil: "2099-12-31T23:59:59.000Z",
    });
    await setUserPlanAction(
      {},
      form({ userId: ID, plan: "free", proUntil: "2099-12-31" }),
    );
    expect(setUserPlan).toHaveBeenLastCalledWith({
      userId: ID,
      plan: "free",
      proUntil: null,
    });
  });
});
