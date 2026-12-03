import type { MetadataRoute } from "next";
import { routing } from "@/i18n/routing";
import { urlFor } from "@/lib/seo";
import { indexablePages, blogPages } from "@/lib/site-urls";

// The sitemap used to submit unprefixed URLs (/productos/<slug>). Those are not
// pages — they 307-redirect to /es/productos/<slug>. Submitting redirects made
// Google index a different URL pattern per product.
//
// Now every entry is a real 200 URL, and each one carries its hreflang
// alternates so Google treats /es and /en as the same page in two languages
// instead of as competitors.
//
// The page list lives in lib/site-urls.ts, shared with the IndexNow route so
// the two submission paths cannot drift.

type Href = Parameters<typeof urlFor>[1];

/** hreflang block shared by both locale variants of the same page. */
function languagesFor(href: Href): Record<string, string> {
  const languages: Record<string, string> = {};
  for (const locale of routing.locales) {
    languages[locale] = urlFor(locale, href);
  }
  languages["x-default"] = urlFor(routing.defaultLocale, href);
  return languages;
}

export default function sitemap(): MetadataRoute.Sitemap {
  // No lastModified here on purpose. We have no real per-page change date for
  // these pages, and the deploy date would mark every page as changed on every
  // push. Google says not to change a page's date unless the content
  // substantially changed, so a date is sent only where we know it (the blog).
  const pages: MetadataRoute.Sitemap = indexablePages().flatMap((page) => {
    const languages = languagesFor(page.href);

    return routing.locales.map((locale) => ({
      url: urlFor(locale, page.href),
      changeFrequency: page.changeFrequency,
      priority: page.priority,
      alternates: { languages },
    }));
  });

  // Blog posts use their own published/updated date, not the deploy date.
  const blog: MetadataRoute.Sitemap = blogPages().map((page) => ({
    url: page.url,
    lastModified: page.lastModified,
    changeFrequency: "monthly",
    priority: page.priority,
  }));

  return [...pages, ...blog];
}
