import { useTranslations } from "next-intl";

/**
 * The small public "Pro" mark shown beside a Pro contributor's name. The
 * visible text is the word itself; screen readers get the fuller
 * "Pro contributor" instead, and sighted users get it as a tooltip.
 * Colours are the app's own accent tokens, which already carry the
 * contrast the rest of the badges rely on.
 */
export function ProBadge({ className = "" }: { className?: string }) {
  const t = useTranslations("plans");
  return (
    <span
      title={t("proBadgeLabel")}
      className={`inline-flex shrink-0 items-center rounded-full bg-accent/15 px-2 py-0.5 align-middle text-xs font-bold text-accent ${className}`}
    >
      <span aria-hidden="true">{t("proBadge")}</span>
      <span className="sr-only">{t("proBadgeLabel")}</span>
    </span>
  );
}
