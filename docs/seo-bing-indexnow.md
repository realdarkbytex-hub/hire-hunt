# Bing SEO + IndexNow (gethirehunt.dev)

Canonical host is **https://gethirehunt.dev** everywhere (metadataBase,
canonicals, sitemap, robots). Do not submit the Vercel preview domain.

## 1. Bing Webmaster Tools verification (meta tag)

1. Bing Webmaster Tools → Add site → `https://gethirehunt.dev` →
   choose the **Meta tag** option and copy only the `content="..."`
   value of `<meta name="msvalidate.01" ... />`.
2. Set it in Vercel (Production) and locally:
   `NEXT_PUBLIC_BING_SITE_VERIFICATION=<that value>`
3. Redeploy, confirm the home page source contains
   `<meta name="msvalidate.01" content="...">`, then click Verify in
   Bing Webmaster Tools.

The tag is rendered from env in `src/app/layout.tsx`
(`verification.other['msvalidate.01']`) and is omitted entirely while
the env var is blank — no placeholder value is ever shipped.

## 2. Sitemap submission ("ping")

- Sitemap: `https://gethirehunt.dev/sitemap.xml`
  (already advertised in `https://gethirehunt.dev/robots.txt`).
- Primary route: Bing Webmaster Tools → Sitemaps → submit the URL
  above once; Bing re-crawls it on its own schedule after that.
- The old unauthenticated ping endpoints
  (`https://www.bing.com/ping?sitemap=<url>`, Google's equivalent)
  are deprecated/unreliable — do not build automation on them.
  For new/changed pages, use IndexNow below instead.

## 3. IndexNow (instant URL submission)

1. Generate a key: 8–128 characters, letters/digits/dashes only
   (e.g. a UUID without braces). Set it in Vercel (Production) and
   locally: `INDEXNOW_KEY=<key>`. Never commit the real key.
2. Redeploy. The key file is then served at
   `https://gethirehunt.dev/<key>.txt` (rewrite in `next.config.ts`
   → `src/app/api/indexnow-key/route.ts`, exact-match only; any other
   `.txt` name returns 404). Check it in a browser before submitting.
3. Submit URLs:

   ```bash
   INDEXNOW_KEY=<key> npm run seo:indexnow -- --dry-run   # preview, key redacted
   INDEXNOW_KEY=<key> npm run seo:indexnow                # main public pages
   INDEXNOW_KEY=<key> npm run seo:indexnow -- https://gethirehunt.dev/jobs/<slug>
   ```

   The script (`scripts/indexnow-submit.mjs`) posts to
   `https://api.indexnow.org/indexnow` with `host`, `key`,
   `keyLocation` and `urlList`; non-gethirehunt.dev URLs are dropped.
   HTTP 200/202 = accepted. Submit only URLs that actually changed —
   do not blast the whole sitemap repeatedly.

## Env summary

| Var | Where | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_BING_SITE_VERIFICATION` | Vercel + local | `msvalidate.01` meta content |
| `INDEXNOW_KEY` | Vercel + local (server/script only) | IndexNow key + `/<key>.txt` file |

Both are placeholders (blank) in `.env.example`.
