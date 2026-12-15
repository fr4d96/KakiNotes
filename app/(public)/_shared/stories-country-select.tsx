"use client";

import { useTranslations } from "next-intl";
import { CountrySelect } from "@/components/story/country-select";
import {
  COUNTRY_FLAGS,
  COUNTRY_SLUGS,
  countryMessageSegment,
  type CountrySlug,
} from "@/lib/story/countries";
import { hardNavigate, rememberCountry } from "@/lib/story/country-cookie";

/**
 * The Stories page's country picker. There is no all-countries list, so it
 * has no "all" choice: picking a country opens that country's stories list
 * (filters dropped: regions and tags are per country), remembering it on
 * this device and loading the page fresh, exactly like the top-bar
 * CountrySwitcher does for the home page.
 */
export function StoriesCountrySelect({ current }: { current: CountrySlug }) {
  const t = useTranslations("stories");
  const tCountry = useTranslations("countryContent");
  return (
    <CountrySelect
      id="stories-country"
      label={t("countrySelectLabel")}
      value={current}
      options={COUNTRY_SLUGS.map((slug) => ({
        value: slug,
        flag: COUNTRY_FLAGS[slug],
        name: tCountry(`${countryMessageSegment(slug)}.name`),
      }))}
      onChange={(next) => {
        if (next === "all" || next === current) return;
        hardNavigate(rememberCountry(next, "/stories"));
      }}
    />
  );
}
