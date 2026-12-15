import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { CountrySelect } from "./country-select";

const options = [
  { value: "new-zealand", flag: "🇳🇿", name: "New Zealand", count: 5 },
  { value: "china", flag: "🇨🇳", name: "China", count: 2 },
] as const;

describe("CountrySelect", () => {
  it("shows the all label and counts in option text", () => {
    render(
      <CountrySelect
        id="c"
        label="Country"
        value="all"
        options={[...options]}
        allOption={{ label: "All countries", count: 7 }}
        onChange={() => {}}
      />,
    );
    expect(screen.getByLabelText("Country")).toHaveValue("all");
    expect(
      screen.getByRole("option", { name: "🌏 All countries · 7" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("option", { name: "🇨🇳 China · 2" }),
    ).toBeInTheDocument();
  });

  it("omits counts and the all option when not given", () => {
    render(
      <CountrySelect
        id="c"
        label="Country"
        value="china"
        options={options.map((o) => ({ ...o, count: undefined }))}
        onChange={() => {}}
      />,
    );
    expect(screen.queryByRole("option", { name: /🌏/ })).toBeNull();
    expect(
      screen.getByRole("option", { name: "🇨🇳 China" }),
    ).toBeInTheDocument();
  });

  it("reports the chosen value", () => {
    const onChange = vi.fn();
    render(
      <CountrySelect
        id="c"
        label="Country"
        value="all"
        options={[...options]}
        allOption={{ label: "All countries" }}
        onChange={onChange}
      />,
    );
    fireEvent.change(screen.getByLabelText("Country"), {
      target: { value: "china" },
    });
    expect(onChange).toHaveBeenCalledWith("china");
    fireEvent.change(screen.getByLabelText("Country"), {
      target: { value: "all" },
    });
    expect(onChange).toHaveBeenCalledWith("all");
  });
});
