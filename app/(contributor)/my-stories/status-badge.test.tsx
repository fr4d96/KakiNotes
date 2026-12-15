import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { StatusBadge } from "./status-badge";

function colourOf(status: string) {
  const { unmount } = render(<StatusBadge status={status} />);
  const className = screen.getByText(/./).className;
  unmount();
  // The text colour class names the status family (text-status-draft, ...).
  return className
    .split(/\s+/)
    .find((c) => c.startsWith("text-") && c !== "text-xs");
}

describe("StatusBadge", () => {
  it("gives each kind of status its own colour, so a mixed list reads at a glance", () => {
    const families = new Set(
      [
        "draft",
        "pending_review",
        "published",
        "private",
        "rejected",
        "archived",
      ].map(colourOf),
    );
    expect(families.size).toBe(6);
  });

  it("uses fixed status colours, never the user's accent", () => {
    for (const status of ["draft", "pending_review", "published", "private"]) {
      expect(colourOf(status)).toMatch(/^text-status-/);
    }
  });

  it("colours statuses that mean the same thing alike", () => {
    // Both are yours to finish.
    expect(colourOf("changes_requested")).toBe(colourOf("draft"));
    // Both are waiting on someone.
    expect(colourOf("awaiting_contributor_approval")).toBe(
      colourOf("pending_review"),
    );
  });

  it("shows a status it doesn't know as itself, in the draft colour", () => {
    render(<StatusBadge status="something_new" />);
    const badge = screen.getByText("something_new");
    expect(badge.className).toContain("text-status-draft");
  });
});
