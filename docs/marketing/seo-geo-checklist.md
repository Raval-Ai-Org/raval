# SEO and GEO: what is done on the site, and what you need to do

Written 13 December 2026. Read "What nobody can promise" first.

## What nobody can promise

Code makes the site easy to find, read and quote. It cannot guarantee a ranking on Google or a mention by ChatGPT,
Gemini, Claude, Grok or DeepSeek. Ranking also depends on time (weeks to months), other sites linking to you, real
reviews and how good the competing pages are. SEO is never finished: plan an hour a month for it.

## Done in the code (live only after you deploy)

- 59 pages for kinds of business (`/solutions/...`), 20 country pages (`/markets/...`), 60 city and region pages
  (`/locations/...`, rules in [location-pages.md](location-pages.md)), a Mox page (`/mox`).
- Three guide articles: social media autopilot, getting recommended by ChatGPT, SEO vs GEO vs AEO.
- All of them in `sitemap.xml`, `llms.txt` and `llms-full.txt`.
- Structured data: company (legal name, Lahore), founders, Mox, services, FAQs, breadcrumbs. The wrong "Free" plan
  was removed from it.
- Corrected a claim that Mellox publishes to Reddit (it is listed as coming soon).
- Canonical links, titles and descriptions of search-friendly length, one heading per page.
- Longer caching and a smaller About video for speed.
- AI crawlers (GPTBot, ClaudeBot, PerplexityBot and others) are allowed by `robots.txt`.

## Do these, in this order

### Day 1

1. **Deploy**, then open `https://mellox.ai/sitemap.xml` and check the new pages are listed.
2. **Google Search Console** (search.google.com/search-console): add the property `mellox.ai` as a Domain property,
   verify with the DNS record it gives you, then Sitemaps → submit `https://mellox.ai/sitemap.xml`.
   - If you prefer the HTML tag method, set `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` on the host.
3. In Search Console, URL Inspection → "Request indexing" for: `/`, `/solutions`, `/mox`, `/about`,
   `/about/zain-mudassar-iqbal`, `/about/muhammad-umar-riaz`, `/locations`, and the ten solution, city and country
   pages you care most about (Google limits how many you can request a day; the sitemap covers the rest).
4. **Bing Webmaster Tools** (bing.com/webmasters): import from Search Console. Bing matters because ChatGPT search
   draws on it.
5. Run `node scripts/indexnow.mjs` once (and after big content changes).
6. If Cloudflare or a firewall sits in front of the site, check it does not block AI bots.

### Week 1

7. **Google Business Profile** for Mellox (Lahore), and **Bing Places**. Use the exact same company name, address,
   phone and website everywhere.
8. Make every social profile say the same one-line description and link to `https://mellox.ai`.
9. **LinkedIn**: company page complete; both founders list Mellox as their role and link to their founder page.
10. **Wikidata** items for Mellox, the founders (only with independent sources) and nothing you cannot source.
    Do not write your own Wikipedia article: it gets deleted and can hurt.
11. Test rich results at search.google.com/test/rich-results for the home page, one solution page and a founder page.

### Month 1 onwards (off-page: this is what moves rankings)

12. List Mellox on Product Hunt, G2, Capterra, GetApp, AlternativeTo, Crunchbase, There's An AI For That, Futurepedia.
13. Ask real customers for reviews on G2 or Capterra. Never write them yourself.
14. Get mentioned: Pakistani tech press, startup programmes you have joined, partner and agency pages, guest articles.
15. Publish one useful article a week. Turn each into posts.
16. Record two or three short videos (what is Mox, how autopilot works) on YouTube with the same names and links.
17. Monthly: in Search Console check which queries show and which pages are not indexed; ask ChatGPT, Gemini,
    Claude, Perplexity and Grok "best AI social media tool for a café" and note who they name.

## Check before you deploy (claims the site makes)

These are on the site today. If any is not true, change it: search engines and customers check.

- "4.9/5 Rating" and "350+ brands" and the content counter in the hero.
- The customer quotes in the testimonials.
- Brand pictures in `public/Home/wall` made from other companies' posts: you need their permission.

## Later, if you want more

- Translated pages (Arabic, Japanese, Korean, German, Italian, French, Chinese) with `hreflang`. The country pages
  are in English today, so they will mostly be found by English searches.
- Case studies with real numbers from real customers. These are the strongest pages you can add.
