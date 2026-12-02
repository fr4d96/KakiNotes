import { beforeEach, describe, expect, it, vi } from "vitest";

const calls: string[] = [];

vi.mock("@/app/(auth)/actions", () => ({
  signOutAction: vi.fn(async () => {
    calls.push("server");
  }),
}));
vi.mock("@/lib/auth/viewer-identity", () => ({
  noteSignedOut: vi.fn(() => {
    calls.push("store");
  }),
}));

import { signOut } from "./sign-out";

describe("signOut", () => {
  beforeEach(() => {
    calls.length = 0;
  });

  it("forgets the viewer in the browser before the server signs out", async () => {
    await signOut();
    expect(calls).toEqual(["store", "server"]);
  });
});
