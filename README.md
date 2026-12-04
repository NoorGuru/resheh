# ريشة — مُجتمع الأدب العربيّ (٢٠١٢–٢٠١٨)

أرشيف ومولّد صفحات ساكنة (Static Site Generator) خالٍ من الاعتمادات الخارجية لمجتمع الأدب العربيّ **ريشة**، يضمّ **٦٢٠ نصّاً أدبيّاً** و**١٣٠ كاتباً** و**١١ قسماً** و**٣١٣ تعليقاً محفوظاً**.

A zero-dependency Arabic RTL static site generator preserving the 2012–2018 **Resheh** literary archive (`620` posts, `130` publishing authors, `11` categories, `650` tags, and preserved reader comments).

## البنية والتشغيل / Build & Preview

```bash
# Build static site into dist/ (~450ms, Node 22+)
npm run build

# Preview locally at http://127.0.0.1:4321/
npm run serve
```

## النشر على Cloudflare / Deployment

`dist/` is served as static assets by a Cloudflare Worker named `resheh` ([`wrangler.jsonc`](wrangler.jsonc)), with `404.html` as the not-found page.

- **Automatic:** the repository is connected through [Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/). Cloudflare's GitHub app receives the push webhook, then runs `npm run build` and `npx wrangler deploy` on every push to `main`. Pushes to other branches get preview URLs. Build settings live in the dashboard under **Workers & Pages → resheh → Settings → Build**.
- **Manual:** `npm install && npm run build && npm run deploy`.

## محتويات المستودع / Repository Layout

- `data/` — Public-safe, sanitized archival JSON (`posts.json`, `pages.json`, `authors.json`, `taxonomies.json`, `site.json`), stripped of private emails, IPs, drafts, and spam accounts.
- `site/` — Design system (`styles.css`), progressive client search/reader/folio script (`app.js`), and curated archival images (`site/img/`).
- `scripts/` — Zero-dependency SSG (`build.mjs`, `templates.mjs`, `content-clean.mjs`, `serve.mjs`).
