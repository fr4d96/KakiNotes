import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { StartNewStory } from "./start-new-story";
import { createDraftAction } from "./actions";

// createDraftAction transitively imports lib/story/mutations.ts, which is
// marked "server-only" and cannot be loaded in jsdom -- stubbed, so what is
// under test here is purely the gate this component puts in front of it.
vi.mock("./actions", () => ({
  createDraftAction: vi.fn(async () => ({})),
}));

vi.mock("next/navigation", () => ({ usePathname: () => "/stories/new" }));

const createDraftActionMock = vi.mocked(createDraftAction);

describe("StartNewStory", () => {
  beforeEach(() => {
    createDraftActionMock.mockClear();
  });

  // The regression this component exists to prevent: the previous version
  // fired createDraftAction() from a mount effect, so merely landing on
  // /stories/new wrote an "Untitled story" row.
  it("creates nothing on mount", () => {
    render(<StartNewStory />);
    expect(createDraftActionMock).not.toHaveBeenCalled();
  });

  it("suggests an example title from the story's own country", () => {
    const { unmount } = render(<StartNewStory defaultCountrySlug="china" />);
    expect(screen.getByLabelText(/^Title/)).toHaveAttribute(
      "placeholder",
      "A year teaching English in Guangzhou",
    );
    unmount();
    render(<StartNewStory />);
    expect(screen.getByLabelText(/^Title/)).toHaveAttribute(
      "placeholder",
      "Six months picking kiwifruit in Te Puke",
    );
  });

  it("keeps the submit button disabled until a title is typed", async () => {
    const user = userEvent.setup();
    render(<StartNewStory />);

    const submit = screen.getByRole("button", { name: "Start writing" });
    expect(submit).toBeDisabled();

    // Whitespace is not a title -- the button stays disabled, mirroring
    // createDraftSchema's own `.trim().min(1)` on the server.
    await user.type(screen.getByLabelText(/^Title/), "   ");
    expect(submit).toBeDisabled();

    await user.type(screen.getByLabelText(/^Title/), "Kiwifruit season");
    expect(submit).toBeEnabled();
  });

  it("submits the typed title to createDraftAction", async () => {
    const user = userEvent.setup();
    render(<StartNewStory />);

    await user.type(screen.getByLabelText(/^Title/), "Kiwifruit season");
    await user.click(screen.getByRole("button", { name: "Start writing" }));

    await waitFor(() => expect(createDraftActionMock).toHaveBeenCalledTimes(1));
    const formData = createDraftActionMock.mock.calls[0][1];
    expect(formData.get("title")).toBe("Kiwifruit season");
  });

  it("shows the error the action returns", async () => {
    createDraftActionMock.mockResolvedValueOnce({
      error: "Set up your contributor identity on the Account page first.",
    });
    const user = userEvent.setup();
    render(<StartNewStory />);

    await user.type(screen.getByLabelText(/^Title/), "Kiwifruit season");
    await user.click(screen.getByRole("button", { name: "Start writing" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Set up your contributor identity",
    );
  });

  it("blocks the form with the friendly message at the free limit", () => {
    render(
      <StartNewStory limitState={{ kind: "reached", owned: 20, limit: 20 }} />,
    );
    expect(screen.getByRole("status")).toHaveTextContent(
      "You've reached the free limit of 20 stories",
    );
    expect(screen.getByLabelText(/^Title/)).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Start writing" }),
    ).toBeDisabled();
    expect(screen.queryByText("Import it instead")).not.toBeInTheDocument();
  });

  it("shows the counter near the limit but stays usable", async () => {
    const user = userEvent.setup();
    render(
      <StartNewStory limitState={{ kind: "near", owned: 17, limit: 20 }} />,
    );
    expect(screen.getByText("17 of 20 stories")).toBeInTheDocument();
    await user.type(screen.getByLabelText(/^Title/), "Hi");
    expect(screen.getByRole("button", { name: "Start writing" })).toBeEnabled();
  });

  describe("country choice", () => {
    const select = () =>
      screen.getByRole("combobox", { name: "Country" }) as HTMLSelectElement;
    const checked = () => select().value;

    it("offers every country in a Country dropdown", () => {
      render(<StartNewStory />);
      expect(select()).toHaveAttribute("name", "country");
      expect([...select().options].map((o) => o.value)).toEqual([
        "new-zealand",
        "china",
        "malaysia",
      ]);
      expect(
        screen.getByRole("option", { name: /New Zealand/ }),
      ).toBeInTheDocument();
    });

    it("preselects defaultCountrySlug, else the current country", () => {
      const { unmount } = render(<StartNewStory defaultCountrySlug="china" />);
      expect(checked()).toBe("china");
      unmount();
      render(<StartNewStory />);
      expect(checked()).toBe("new-zealand");
    });

    it("ignores an invalid defaultCountrySlug", () => {
      render(<StartNewStory defaultCountrySlug="atlantis" />);
      expect(checked()).toBe("new-zealand");
    });

    it("submits the picked country and changes the placeholder", async () => {
      const user = userEvent.setup();
      render(<StartNewStory />);
      await user.selectOptions(select(), "china");
      expect(screen.getByLabelText(/^Title/)).toHaveAttribute(
        "placeholder",
        "A year teaching English in Guangzhou",
      );
      await user.type(screen.getByLabelText(/^Title/), "Teaching");
      await user.click(screen.getByRole("button", { name: "Start writing" }));
      await waitFor(() =>
        expect(createDraftActionMock).toHaveBeenCalledTimes(1),
      );
      expect(createDraftActionMock.mock.calls[0][1].get("country")).toBe(
        "china",
      );
    });

    it("is disabled at the free limit", () => {
      render(
        <StartNewStory
          limitState={{ kind: "reached", owned: 20, limit: 20 }}
        />,
      );
      expect(select()).toBeDisabled();
    });
  });
});
