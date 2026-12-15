import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import en from "@/i18n/messages/en.json";

const hardNavigate = vi.hoisted(() => vi.fn());
vi.mock("@/lib/story/country-cookie", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/story/country-cookie")>()),
  hardNavigate,
}));

import { StoriesCountrySelect } from "./stories-country-select";

function renderSelect(current: "new-zealand" | "china" | "malaysia") {
  return render(
    <NextIntlClientProvider locale="en" messages={en}>
      <StoriesCountrySelect current={current} />
    </NextIntlClientProvider>,
  );
}

beforeEach(() => hardNavigate.mockReset());

describe("StoriesCountrySelect", () => {
  it("shows the current country and lists every country, no all option", () => {
    renderSelect("china");
    const select = screen.getByLabelText("Show stories from");
    expect(select).toHaveValue("china");
    expect(screen.getAllByRole("option")).toHaveLength(3);
    expect(screen.queryByRole("option", { name: /all countries/i })).toBeNull();
  });

  it("opens the chosen country's stories list via the helper", async () => {
    renderSelect("new-zealand");
    await userEvent.selectOptions(
      screen.getByLabelText("Show stories from"),
      "china",
    );
    expect(hardNavigate).toHaveBeenCalledWith("/cn/stories");
    expect(document.cookie).toContain("kakinotes-country=china");
  });
});
