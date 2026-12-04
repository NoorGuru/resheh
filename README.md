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

## النشر على GitHub Pages / Deployment

- Includes [`.github/workflows/pages.yml`](.github/workflows/pages.yml) to build and deploy `dist/` automatically on push to `main`.
- In your repository settings, go to **Settings → Pages → Source** and choose **GitHub Actions**.

## محتويات المستودع / Repository Layout

- `data/` — Public-safe, sanitized archival JSON (`posts.json`, `pages.json`, `authors.json`, `taxonomies.json`, `site.json`), stripped of private emails, IPs, drafts, and spam accounts.
- `site/` — Design system (`styles.css`), progressive client search/reader/folio script (`app.js`), and curated archival images (`site/img/`).
- `scripts/` — Zero-dependency SSG (`build.mjs`, `templates.mjs`, `content-clean.mjs`, `serve.mjs`).
