import { beforeEach, describe, expect, it } from "vitest";
import {
  VIEW_IP_LIMIT,
  VIEW_WINDOW_MS,
  checkViewRateLimit,
  resetViewRateLimit,
} from "./view-rate-limit";

describe("checkViewRateLimit", () => {
  beforeEach(resetViewRateLimit);

  it("allows up to the limit then refuses, per key", () => {
    for (let i = 0; i < VIEW_IP_LIMIT; i++) {
      expect(checkViewRateLimit("a", 1000).allowed).toBe(true);
    }
    const blocked = checkViewRateLimit("a", 1000);
    expect(blocked.allowed).toBe(false);
    expect(checkViewRateLimit("b", 1000).allowed).toBe(true);
  });

  it("opens a fresh window after it expires", () => {
    for (let i = 0; i <= VIEW_IP_LIMIT; i++) checkViewRateLimit("a", 0);
    expect(checkViewRateLimit("a", VIEW_WINDOW_MS + 1).allowed).toBe(true);
  });

  it("does not throttle an unknown address", () => {
    for (let i = 0; i < VIEW_IP_LIMIT * 2; i++) {
      expect(checkViewRateLimit(null).allowed).toBe(true);
    }
  });
});
