import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NewStoryPopup } from "./new-story-popup";

let pathname = "/my-stories";
let viewerStatus: "signed-in" | "signed-out" | "unknown" = "signed-in";
vi.mock("@/lib/auth/viewer-identity", () => ({
  useViewerIdentity: () => ({ status: viewerStatus }),
}));
vi.mock("next/navigation", () => ({ usePathname: () => pathname }));

// The actions import server-only modules; what is under test here is only
// when the pop-up takes over a New story link.
vi.mock("./actions", () => ({
  createDraftAction: vi.fn(async () => ({})),
  newStoryLimitAction: vi.fn(async () => ({ kind: "ok" })),
}));

function popup() {
  return document.querySelector("dialog")!;
}

function renderWithLink(href = "/stories/new") {
  return render(
    <>
      <a href={href}>New story</a>
      <NewStoryPopup />
    </>,
  );
}

/** A real click that reports whether something prevented the navigation. */
function clickLink(init: MouseEventInit = {}) {
  const event = new MouseEvent("click", {
    bubbles: true,
    cancelable: true,
    button: 0,
    ...init,
  });
  act(() => {
    screen.getByRole("link", { name: "New story" }).dispatchEvent(event);
  });
  return event.defaultPrevented;
}

describe("NewStoryPopup", () => {
  beforeEach(() => {
    pathname = "/my-stories";
    viewerStatus = "signed-in";
  });

  it("opens the title form in a pop-up instead of going to /stories/new", () => {
    renderWithLink();
    expect(popup()).not.toHaveAttribute("open");

    expect(clickLink()).toBe(true);

    expect(popup()).toHaveAttribute("open");
    expect(screen.getByLabelText(/^Title/)).toHaveFocus();
    expect(
      screen.getByRole("button", { name: "Start writing" }),
    ).toHaveAttribute("type", "submit");
  });

  it("leaves the link alone for a signed-out visitor", () => {
    viewerStatus = "signed-out";
    renderWithLink();
    expect(document.querySelector("dialog")).toBeNull();
    expect(clickLink()).toBe(false);
  });

  it("leaves a click that opens a new tab alone", () => {
    renderWithLink();
    expect(clickLink({ metaKey: true })).toBe(false);
    expect(popup()).not.toHaveAttribute("open");
  });

  it("leaves the PDF import page link alone", () => {
    renderWithLink("/stories/new/import");
    expect(clickLink()).toBe(false);
  });

  it("keeps the link's country for the new story", () => {
    renderWithLink("/stories/new?country=china");
    clickLink();
    const form = screen.getByLabelText(/^Title/).closest("form")!;
    expect(new FormData(form).get("country")).toBe("china");
  });

  it("preselects the link's country and lets the contributor change it", () => {
    renderWithLink("/stories/new?country=china");
    clickLink();
    const select = screen.getByLabelText("Country") as HTMLSelectElement;
    expect(select.options).toHaveLength(3);
    expect(select.value).toBe("china");
    fireEvent.change(select, { target: { value: "malaysia" } });
    const form = screen.getByLabelText(/^Title/).closest("form")!;
    expect(new FormData(form).get("country")).toBe("malaysia");
  });

  it("starts on the current country when the link names none", () => {
    renderWithLink();
    clickLink();
    expect(screen.getByLabelText("Country")).toHaveValue("new-zealand");
  });

  it("closes from its close button", () => {
    renderWithLink();
    clickLink();
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(popup()).not.toHaveAttribute("open");
  });
});
