import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ProBadge } from "./pro-badge";
import { StoryLimitNotice } from "./story-limit-notice";
import { Sparkline } from "./sparkline";

afterEach(cleanup);

describe("ProBadge", () => {
  it("shows Pro and names it for screen readers", () => {
    render(<ProBadge />);
    expect(screen.getByText("Pro")).toBeInTheDocument();
    expect(screen.getByText("Pro contributor")).toHaveClass("sr-only");
  });
});

describe("StoryLimitNotice", () => {
  it("renders nothing for ok / unlimited", () => {
    const { container } = render(<StoryLimitNotice state={{ kind: "ok" }} />);
    expect(container).toBeEmptyDOMElement();
  });
  it("shows the counter near the limit", () => {
    render(<StoryLimitNotice state={{ kind: "near", owned: 16, limit: 20 }} />);
    expect(screen.getByText("16 of 20 stories")).toBeInTheDocument();
    expect(
      screen.getByText(/Pro isn't available to buy yet/),
    ).toBeInTheDocument();
  });
  it("explains the limit when reached", () => {
    render(
      <StoryLimitNotice state={{ kind: "reached", owned: 20, limit: 20 }} />,
    );
    expect(screen.getByRole("status")).toHaveTextContent(
      "You've reached the free limit of 20 stories",
    );
  });
});

describe("Sparkline", () => {
  it("is labelled", () => {
    render(<Sparkline values={[0, 2, 1]} label="Views" />);
    expect(screen.getByRole("img", { name: "Views" })).toBeInTheDocument();
  });
});
