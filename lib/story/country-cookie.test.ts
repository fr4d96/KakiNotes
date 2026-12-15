import { describe, expect, it } from "vitest";
import { rememberCountry } from "./country-cookie";

describe("rememberCountry", () => {
  it("returns the country's home and remembers it", () => {
    expect(rememberCountry("china")).toBe("/cn");
    expect(document.cookie).toContain("kakinotes-country=china");
    expect(rememberCountry("new-zealand")).toBe("/");
  });

  it("returns a path under the country's prefix when given", () => {
    expect(rememberCountry("china", "/stories")).toBe("/cn/stories");
    expect(rememberCountry("malaysia", "/stories")).toBe("/my/stories");
    expect(rememberCountry("new-zealand", "/stories")).toBe("/stories");
  });
});
