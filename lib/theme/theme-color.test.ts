import { beforeEach, describe, expect, it } from "vitest";
import {
  THEME_BACKGROUND,
  applyThemeColor,
  criticalBackgroundCss,
} from "./theme-color";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

beforeEach(() => {
  document.head.innerHTML =
    '<meta name="theme-color" media="(prefers-color-scheme: light)" content="#f2f0ec">' +
    '<meta name="theme-color" media="(prefers-color-scheme: dark)" content="#1c1a18">';
});

const metas = () => [
  ...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]'),
];

describe("applyThemeColor", () => {
  it("tints every theme-color meta with a chosen theme, ignoring the phone", () => {
    applyThemeColor("dark");
    for (const m of metas()) {
      expect(m.content).toBe(THEME_BACKGROUND.dark);
      expect(m.hasAttribute("media")).toBe(false);
    }
  });

  it("switches between chosen themes", () => {
    applyThemeColor("dark");
    applyThemeColor("light");
    expect(metas().map((m) => m.content)).toEqual([
      THEME_BACKGROUND.light,
      THEME_BACKGROUND.light,
    ]);
  });

  it("puts the phone-keyed pair back for 'system'", () => {
    applyThemeColor("dark");
    applyThemeColor("system");
    expect(metas().map((m) => [m.getAttribute("media"), m.content])).toEqual([
      ["(prefers-color-scheme: light)", THEME_BACKGROUND.light],
      ["(prefers-color-scheme: dark)", THEME_BACKGROUND.dark],
    ]);
  });
});

describe("colours stay in step with app/globals.css", () => {
  const css = readFileSync(resolve(__dirname, "../../app/globals.css"), "utf8");
  it("matches --background in both themes", () => {
    expect(css).toMatch(
      new RegExp(
        `:root\\[data-theme="light"\\] \\{[^}]*--background: ${THEME_BACKGROUND.light};`,
      ),
    );
    expect(css).toMatch(
      new RegExp(
        `:root\\[data-theme="dark"\\] \\{[^}]*--background: ${THEME_BACKGROUND.dark};`,
      ),
    );
  });

  it("paints <html> dark before CSS when the theme is dark", () => {
    expect(criticalBackgroundCss).toContain(
      `html[data-theme="dark"]{background-color:${THEME_BACKGROUND.dark}}`,
    );
  });
});
