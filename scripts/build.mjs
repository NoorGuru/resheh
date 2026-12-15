import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import {
  cleanPostHtml,
  displayTitle,
  escapeHtml,
  firstLetter,
  formatArabicDate,
  HIJAI_LETTERS,
  makeExcerpt,
  normalizeArabicSearch,
  openingLine,
  toArabicDigits,
} from './content-clean.mjs';
import {
  configureSite,
  render404,
  renderArchivePage,
  renderAuthorPage,
  renderAuthorsDirectory,
  renderHome,
  renderLayout,
  renderListPage,
  renderPost,
  renderStaticPage,
  renderTagsDirectory,
} from './templates.mjs';

function normalizeBasePath(raw) {
  const trimmed = String(raw || '').trim().replace(/^\/+|\/+$/g, '');
  return trimmed ? `/${trimmed}` : '';
}

const t0 = performance.now();
const ROOT = resolve('.');
// The archive texts live in a private repo; without them the build uses placeholder data
const DATA_DIR = process.env.DATA_DIR
  ? resolve(process.env.DATA_DIR)
  : join(ROOT, existsSync(join(ROOT, 'data', 'posts.json')) ? 'data' : 'data-sample');
const SITE_SRC = join(ROOT, 'site');
const IMG_SRC = join(SITE_SRC, 'img');
const DIST = join(ROOT, 'dist');
const BASE_PATH = normalizeBasePath(process.env.BASE_PATH);

// Clean rebuild
rmSync(DIST, { recursive: true, force: true });
mkdirSync(join(DIST, 'assets', 'img'), { recursive: true });

// Load sanitized archival JSON
const posts = JSON.parse(readFileSync(join(DATA_DIR, 'posts.json'), 'utf8'));
const pages = JSON.parse(readFileSync(join(DATA_DIR, 'pages.json'), 'utf8'));
const authors = JSON.parse(readFileSync(join(DATA_DIR, 'authors.json'), 'utf8'));
const taxonomies = JSON.parse(readFileSync(join(DATA_DIR, 'taxonomies.json'), 'utf8'));
const siteMeta = JSON.parse(readFileSync(join(DATA_DIR, 'site.json'), 'utf8'));
const rawSiteUrl = String(process.env.SITE_URL || siteMeta.site_url || 'https://resheh.com').replace(/\/+$/, '');
const SITE_URL = rawSiteUrl.replace(/^http:\/\/(?!localhost\b|127\.0\.0\.1\b)/i, 'https://');
configureSite({ posts: posts.length, basePath: BASE_PATH, siteUrl: SITE_URL });

// Copy verified archival images from wp_archive/uploads
const ASSETS_TO_COPY = [
  {
    src: '2018/08/مفترق-طرق.jpeg',
    dest: 'hero-manuscripts.jpg',
    width: 2560,
    height: 1036,
    wpKey: '2018/08/مفترق-طرق.jpeg',
  },
  {
    src: '2015/11/20151109_042240-e1447039279684.jpg',
    dest: 'manuscript-tamarrudi.jpg',
    width: 1200,
    height: 1600,
    wpKey: '2015/11/20151109_042240-e1447039279684.jpg',
  },
  {
    src: '2015/12/691ed1863a0f4534dc37aa2ad6c8b58e.jpg',
    dest: 'calligraphy-andalus.jpg',
    width: 540,
    height: 528,
    wpKey: '2015/12/691ed1863a0f4534dc37aa2ad6c8b58e.jpg',
  },
  {
    src: '2016/01/10689705_10152827442254903_7894385810142216505_n.jpg',
    dest: 'rain-umbrellas.jpg',
    width: 768,
    height: 394,
    wpKey: '2016/01/10689705_10152827442254903_7894385810142216505_n.jpg',
  },
  {
    src: '2015/12/نصر.jpg',
    dest: 'nasr-dove.jpg',
    width: 600,
    height: 400,
    wpKey: '2015/12/نصر.jpg',
  },
  {
    src: '2015/09/1.jpg',
    dest: 'resheh-banner-2015.jpg',
    width: 1045,
    height: 300,
    wpKey: '2015/09/1.jpg',
  },
  {
    src: '2016/06/tumblr_o8bkhgWDRe1sl3255o1_540.jpg',
    dest: 'tantawi-excerpt.jpg',
    width: 540,
    height: 253,
    wpKey: '2016/06/tumblr_o8bkhgWDRe1sl3255o1_540.jpg',
  },
  {
    src: '2016/06/resheh-logo-1.png',
    dest: 'resheh-logo.png',
    width: 1045,
    height: 300,
    wpKey: '2016/06/resheh-logo-1.png',
  },
  {
    src: '2015/09/fav.png',
    dest: 'favicon.png',
    width: 192,
    height: 192,
    wpKey: '2015/09/fav.png',
  },
  {
    src: '2015/09/fe11.jpg',
    dest: 'resheh-card-legacy.jpg',
    width: 672,
    height: 372,
    wpKey: '2015/09/fe11.jpg',
  },
  {
    src: '2015/09/avatar.jpg',
    dest: 'default-avatar.jpg',
    width: 200,
    height: 200,
    wpKey: '2015/09/avatar.jpg',
  },
  {
    src: '2017/09/FB_IMG_1502902503523.jpg',
    dest: 'community-2017.jpg',
    width: 1079,
    height: 1079,
    wpKey: '2017/09/FB_IMG_1502902503523.jpg',
  },
  {
    src: '2018/04/IMG_20180401_172251.jpg',
    dest: 'archive-2018.jpg',
    width: 400,
    height: 400,
    wpKey: '2018/04/IMG_20180401_172251.jpg',
  },
];

function stripJpegExif(buf) {
  // Remove JPEG APP1 (0xFFE1) EXIF segments so pre-rotated images do not get double-rotated by browsers
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) return buf;
  const chunks = [buf.subarray(0, 2)];
  let pos = 2;
  while (pos + 3 < buf.length && buf[pos] === 0xff) {
    const marker = buf[pos + 1];
    if (marker === 0xda || marker === 0xd9) {
      chunks.push(buf.subarray(pos));
      break;
    }
    const len = buf.readUInt16BE(pos + 2);
    if (marker !== 0xe1) {
      chunks.push(buf.subarray(pos, pos + 2 + len));
    }
    pos += 2 + len;
  }
  return Buffer.concat(chunks);
}

const imageMap = new Map();
for (const asset of ASSETS_TO_COPY) {
  const from = join(IMG_SRC, asset.dest);
  const to = join(DIST, 'assets', 'img', asset.dest);
  if (asset.dest === 'manuscript-tamarrudi.jpg') {
    writeFileSync(to, stripJpegExif(readFileSync(from)));
  } else {
    copyFileSync(from, to);
  }
  imageMap.set(asset.wpKey, {
    url: `${BASE_PATH}/assets/img/${asset.dest}`,
    rawUrl: `/assets/img/${asset.dest}`,
    width: asset.width,
    height: asset.height,
  });
}

// Also map original rotated filename for post 12060
imageMap.set('2015/11/20151109_042240.jpg', imageMap.get('2015/11/20151109_042240-e1447039279684.jpg'));

copyFileSync(join(IMG_SRC, 'launch-film.jpg'), join(DIST, 'assets', 'img', 'launch-film.jpg'));

// Copy static CSS and JS
cpSync(join(SITE_SRC, 'styles.css'), join(DIST, 'assets', 'styles.css'));
cpSync(join(SITE_SRC, 'app.js'), join(DIST, 'assets', 'app.js'));

function writeHtml(relPath, html) {
  const outPath = join(DIST, relPath);
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, html, 'utf8');
}

function getViews(p) {
  for (const k of ['tie_views', 'post_views_count', 'views', 'views_count']) {
    const val = p.stats?.[k];
    if (val && /^\d+$/.test(String(val))) return Number(val);
  }
  return 0;
}

// Ensure fallback author for author_id=275 (2 posts missing from wp_users)
const authorsById = new Map(authors.map((a) => [a.id, a]));
for (const p of posts) {
  if (!authorsById.has(p.author_id)) {
    const fallbackSlug = p.author_nicename || `writer-${p.author_id}`;
    const fallbackName = p.author_display_name || 'كاتب من أرشيف ريشة';
    p.author_nicename = fallbackSlug;
    p.author_display_name = fallbackName;
    p.permalink_path = `/${fallbackSlug}/${p.id}`;
  }
}

// Index posts by category, tag, author, year
const postsByCat = new Map();
const postsByTag = new Map();
const postsByAuthor = new Map();
const postsByYear = new Map();

for (const p of posts) {
  for (const c of p.categories) {
    if (!postsByCat.has(c.slug)) postsByCat.set(c.slug, []);
    postsByCat.get(c.slug).push(p);
  }
  for (const t of p.tags) {
    if (!postsByTag.has(t.term_id)) postsByTag.set(t.term_id, { ...t, posts: [] });
    postsByTag.get(t.term_id).posts.push(p);
  }
  if (!postsByAuthor.has(p.author_nicename)) {
    postsByAuthor.set(p.author_nicename, {
      author: authorsById.get(p.author_id) || {
        id: p.author_id,
        nicename: p.author_nicename,
        display_name: p.author_display_name,
        description: '',
        social: {},
        published_post_count: 0,
      },
      posts: [],
    });
  }
  postsByAuthor.get(p.author_nicename).posts.push(p);

  const yr = String(p.date || '').slice(0, 4);
  if (yr) {
    if (!postsByYear.has(yr)) postsByYear.set(yr, []);
    postsByYear.get(yr).push(p);
  }
}

configureSite({
  authors: authors.filter((a) => a.published_post_count > 0).length,
  tags: [...postsByTag.values()].filter((t) => t.posts.length > 0).length,
});

// Category metadata with highlights
const categoriesEnriched = (taxonomies.category || [])
  .map((c) => {
    const list = postsByCat.get(c.slug) || [];
    const highlights = [...list]
      .sort((a, b) => getViews(b) - getViews(a))
      .slice(0, 7)
      .map((hp) => ({
        title: hp.title,
        permalink: `${BASE_PATH}${hp.permalink_path}/`,
        author: hp.author_display_name,
        year: String(hp.date).slice(0, 4),
      }));
    return {
      ...c,
      published_count: list.length,
      highlights,
    };
  })
  .sort((a, b) => b.published_count - a.published_count);

const YEAR_NOTES = {
  '2018': 'آخر النّصوص المنشورة قبل أرشفة الموقع، وفيها «عند نقطة المفترق».',
  '2017': 'أصوات نقديّة وأدبيّة جديدة وحوارات حول الدّراما والواقع.',
  '2016': 'موسم الاقتباسات الأدبيّة والهويّة البصريّة الجديدة لريشة.',
  '2015': 'مخطوطات الحبر اليدويّة وأوسع تفاعل شعريّ ونثريّ.',
  '2014': 'ذروة النّشر اليوميّ في الخواطر والقصائد والقصص القصيرة.',
  '2013': 'انتقال الكتابات الطّلّابيّة إلى أرشيف منظّم في عمّان.',
  '2012': 'عام الانطلاقة الرّسميّة لفكرة ريشة من الجامعة الأردنيّة.',
  '2011': 'النّصوص الباكرة التي استُعيدت مع بداية الأرشيف.',
  '2010': 'أقدم نصّ محفوظ في دفتر الذّاكرة.',
};

const yearsEnriched = [...postsByYear.entries()]
  .sort((a, b) => Number(b[0]) - Number(a[0]))
  .map(([year, list]) => ({
    year,
    count: list.length,
    note: YEAR_NOTES[year] || 'نصوص من أرشيف ريشة.',
  }));

// Build compact search index & live folio JSON (NO emails/IPs!)
const searchIndex = posts.map((p) => ({
  id: p.id,
  title: p.title,
  excerpt: makeExcerpt(p.content_clean_urls, 160),
  permalink: `${BASE_PATH}${p.permalink_path}/`,
  date: p.date,
  dateArabic: formatArabicDate(p.date),
  year: String(p.date).slice(0, 4),
  author: p.author_display_name,
  authorSlug: p.author_nicename,
  cats: p.categories.map((c) => ({ name: c.name, slug: c.slug })),
  views: getViews(p),
  comments: p.comments.filter((c) => c.approved).length,
  harf: firstLetter(p.title),
  searchBlob: normalizeArabicSearch(
    `${p.title} ${p.author_display_name} ${p.categories.map((c) => c.name).join(' ')} ${p.tags.map((t) => t.name).join(' ')} ${makeExcerpt(p.content_clean_urls, 220)}`,
  ),
}));

writeFileSync(join(DIST, 'assets', 'search-index.json'), JSON.stringify(searchIndex), 'utf8');

// Folio JSON for homepage "ورقة من الأرشيف"
const folioItems = posts.map((p) => ({
  id: p.id,
  title: p.title,
  excerpt: makeExcerpt(p.content_clean_urls, 250),
  author: p.author_display_name,
  url: `${BASE_PATH}${p.permalink_path}/`,
  category: p.categories[0]?.name || 'نصوص',
  catSlug: p.categories[0]?.slug || 'all',
  dateArabic: formatArabicDate(p.date),
}));
writeFileSync(join(DIST, 'assets', 'folio.json'), JSON.stringify(folioItems), 'utf8');

// Letter index: every title filed under its first Arabic letter, most read first
const byViews = [...posts].sort((a, b) => getViews(b) - getViews(a));
const lettersIndex = Object.fromEntries(HIJAI_LETTERS.map((l) => [l, []]));
for (const p of byViews) {
  const l = firstLetter(p.title);
  if (!l || !lettersIndex[l]) continue;
  lettersIndex[l].push({
    t: displayTitle(p.title) || p.title,
    u: `${BASE_PATH}${p.permalink_path}/`,
    a: p.author_display_name,
    y: toArabicDigits(String(p.date).slice(0, 4)),
  });
}
writeFileSync(join(DIST, 'assets', 'letters.json'), JSON.stringify(lettersIndex), 'utf8');

// Opening lines of the most read texts, one shown per visit on the homepage
const heroLines = byViews
  .map((p) => ({ p, line: openingLine(p.content_clean_urls, 96) }))
  .filter(({ line }) =>
    line && (line.verse ? line.verse.every((s) => s.length <= 48) : line.text.length >= 30 && line.text.length <= 98),
  )
  .slice(0, 14)
  .map(({ p, line }) => ({
    ...line,
    title: displayTitle(p.title) || p.title,
    author: p.author_display_name,
    url: `${BASE_PATH}${p.permalink_path}/`,
  }));

// The most read texts, with the short form of a title where the original runs long
const SHORT_TITLES = {
  10172: 'الحياة متاهة',
  11841: 'ما الحبّ إلّا عينيك',
  3011: 'مشاعر مبعثرة',
};
const mostRead = byViews.slice(0, 7).map((p) => ({
  id: p.id,
  title: SHORT_TITLES[p.id] || displayTitle(p.title) || p.title,
  permalink: `${BASE_PATH}${p.permalink_path}/`,
  authorName: p.author_display_name,
  categoryName: p.categories[0]?.name || 'خواطر',
  year: String(p.date).slice(0, 4),
  excerpt: makeExcerpt(p.content_clean_urls, 230),
  views: getViews(p),
}));

const totalApprovedComments = posts.reduce(
  (acc, p) => acc + p.comments.filter((c) => c.approved).length,
  0,
);

// 1. Homepage
const homeBody = renderHome({
  posts,
  categories: categoriesEnriched,
  authors: authors.filter((a) => a.published_post_count > 0),
  years: yearsEnriched,
  commentsCount: totalApprovedComments,
  heroLines,
  mostRead,
  lettersIndex,
});

writeHtml(
  'index.html',
  renderLayout({
    title: 'ريشة',
    description: 'أرشيفٌ عامٌّ للقراءة فقط لمجتمع الأدب العربيّ ريشة (٢٠١٢–٢٠١٨). ٦٢٠ نصّاً أدبيّاً كتبتها ١٥٨ ريشة شابّة.',
    canonicalPath: '/',
    bodyClass: 'page-home',
    content: homeBody,
    siteMeta,
  }),
);

// 2. Individual Post Pages (620)
for (let i = 0; i < posts.length; i++) {
  const post = posts[i];
  const prevPost = i + 1 < posts.length ? posts[i + 1] : null;
  const nextPost = i - 1 >= 0 ? posts[i - 1] : null;
  const isPoetry = post.categories.some((c) => c.slug === 'she3r');
  const bodyHtml = cleanPostHtml(post.content_clean_urls, { isPoetry, imageMap, basePath: BASE_PATH });

  let featuredImg = null;
  const attPath = post.featured_image?.attached_file;
  if (attPath && attPath !== '2015/09/fe11.jpg') {
    featuredImg = imageMap.get(attPath) || null;
  }

  const primaryCatSlug = post.categories[0]?.slug;
  const relatedPosts = primaryCatSlug
    ? (postsByCat.get(primaryCatSlug) || []).filter((x) => x.id !== post.id).slice(0, 4)
    : [];

  const postHtml = renderPost({
    post,
    bodyHtml,
    author: authorsById.get(post.author_id),
    prevPost,
    nextPost,
    relatedPosts,
    featuredImg,
  });

  const relOut = `${post.author_nicename}/${post.id}/index.html`;
  writeHtml(
    relOut,
    renderLayout({
      title: post.title,
      description: makeExcerpt(post.content_clean_urls, 155),
      canonicalPath: `${post.permalink_path}/`,
      bodyClass: 'page-post',
      ogImage: featuredImg?.rawUrl || '/assets/img/resheh-card-legacy.jpg',
      content: postHtml,
      siteMeta,
    }),
  );
}

// 3. Archive Page
writeHtml(
  'archive/index.html',
  renderLayout({
    title: 'الأرشيف الكامل',
    description: `تصفّح وابحث في جميع نصوص مجتمع ريشة للأدب العربيّ (${toArabicDigits(posts.length)} نصّاً).`,
    canonicalPath: '/archive/',
    bodyClass: 'page-archive',
    content: renderArchivePage({ posts, categories: categoriesEnriched, years: yearsEnriched }),
    siteMeta,
  }),
);

// 4. Category Pages
for (const cat of categoriesEnriched) {
  const items = postsByCat.get(cat.slug) || [];
  writeHtml(
    `category/${cat.slug}/index.html`,
    renderLayout({
      title: cat.name,
      description: `أرشيف قسم ${cat.name} في موقع ريشة للأدب العربيّ (${toArabicDigits(items.length)} نصّاً).`,
      canonicalPath: `/category/${cat.slug}/`,
      bodyClass: 'page-list',
      content: renderListPage({
        title: cat.name,
        heading: cat.name,
        subtitle: `${toArabicDigits(items.length)} نصّاً منشوراً في قسم ${cat.name}.`,
        items,
      }),
      siteMeta,
    }),
  );
}

// 5. Year Pages
for (const y of yearsEnriched) {
  const items = postsByYear.get(y.year) || [];
  writeHtml(
    `year/${y.year}/index.html`,
    renderLayout({
      title: `أرشيف عام ${toArabicDigits(y.year)}`,
      description: `${toArabicDigits(items.length)} نصّاً نُشر في مجتمع ريشة عام ${toArabicDigits(y.year)}.`,
      canonicalPath: `/year/${y.year}/`,
      bodyClass: 'page-list',
      content: renderListPage({
        title: `عام ${toArabicDigits(y.year)}`,
        heading: `موسم ${toArabicDigits(y.year)}`,
        subtitle: `${y.note} (${toArabicDigits(items.length)} نصّاً)`,
        items,
      }),
      siteMeta,
    }),
  );
}

// 6. Authors Directory & Individual Author Pages
writeHtml(
  'authors/index.html',
  renderLayout({
    title: 'سجلّ الكُتّاب',
    description: 'سجلّ الكُتّاب والأدباء الشباب المشاركين في مجتمع ريشة (٢٠١٢–٢٠١٨).',
    canonicalPath: '/authors/',
    bodyClass: 'page-list',
    content: renderAuthorsDirectory({ authors }),
    siteMeta,
  }),
);

for (const [slug, group] of postsByAuthor.entries()) {
  writeHtml(
    `author/${slug}/index.html`,
    renderLayout({
      title: group.author.display_name,
      description: `نصوص الكاتب ${group.author.display_name} في أرشيف ريشة للأدب العربيّ.`,
      canonicalPath: `/author/${slug}/`,
      bodyClass: 'page-list',
      content: renderAuthorPage({ author: group.author, items: group.posts }),
      siteMeta,
    }),
  );
}

// 7. Tags Directory & Individual Tag Pages (using term_id for filesystem-safe ASCII paths)
const tagsEnriched = [...postsByTag.values()].map((t) => ({
  ...t,
  published_count: t.posts.length,
}));
writeHtml(
  'tags/index.html',
  renderLayout({
    title: 'الوسوم الأدبيّة',
    description: 'تصفّح أرشيف ريشة حسب الوسوم الأدبيّة والموضوعيّة.',
    canonicalPath: '/tags/',
    bodyClass: 'page-list',
    content: renderTagsDirectory({ tags: tagsEnriched }),
    siteMeta,
  }),
);

for (const t of tagsEnriched) {
  writeHtml(
    `tag/${t.term_id}/index.html`,
    renderLayout({
      title: `وسم: ${t.name}`,
      description: `النّصوص الموسومة بـ ${t.name} في أرشيف ريشة.`,
      canonicalPath: `/tag/${t.term_id}/`,
      bodyClass: 'page-list',
      content: renderListPage({
        title: t.name,
        heading: `وسم: ${t.name}`,
        subtitle: `${toArabicDigits(t.posts.length)} نصّاً تحت هذا الوسم.`,
        items: t.posts,
      }),
      siteMeta,
    }),
  );
}

// 8. Published Static Pages (about, daleel)
const aboutPage = pages.find((p) => p.slug === 'about');
if (aboutPage) {
  writeHtml(
    'about/index.html',
    renderLayout({
      title: aboutPage.title,
      description: 'حكاية تأسيس موقع ريشة لدعم الأدب العربيّ من قلب الجامعة الأردنيّة (٢٠١٢–٢٠١٨)، أرشيفٌ عامٌّ للقراءة فقط.',
      canonicalPath: '/about/',
      bodyClass: 'page-post',
      content: renderStaticPage({
        page: aboutPage,
        bodyHtml: cleanPostHtml(aboutPage.content_clean_urls, { imageMap, basePath: BASE_PATH }),
        archiveNotice: {
          title: 'ملاحظة أرشيفيّة',
          text: 'كُتبت هذه الصّفحة عام ٢٠١٤ حين كانت ريشة منصّةً نشطةً تستقبل الكُتّاب والمشاركات. عمل الموقع بين ٢٠١٢ و٢٠١٨، وهو اليوم أرشيفٌ عامٌّ للقراءة فقط، ولم تَعُد روابط التّواصل والتّسجيل والتّبرّع الواردة أدناه تعمل.',
        },
        showFilm: true,
        showCredit: true,
      }),
      siteMeta,
    }),
  );
}

const daleelPage = pages.find((p) => p.slug === 'daleel');
if (daleelPage) {
  writeHtml(
    'daleel/index.html',
    renderLayout({
      title: daleelPage.title,
      description: 'دليل النّشر والكتابة التاريخي في مجتمع ريشة للأدب العربيّ (وثيقة أرشيفيّة من ٢٠١٢–٢٠١٨، لم تَعُد تعمل الآن).',
      canonicalPath: '/daleel/',
      bodyClass: 'page-post',
      content: renderStaticPage({
        page: daleelPage,
        bodyHtml: cleanPostHtml(daleelPage.content_clean_urls, { imageMap, basePath: BASE_PATH }),
        archiveNotice: {
          title: 'تنبيه: هذا الموقع أرشيفٌ عامٌّ للقراءة فقط',
          text: 'توقّف النّشر والتّسجيل في ريشة عام ٢٠١٨، وما تصفّحه اليوم أرشيفٌ عامٌّ ساكن يحفظ النّصوص كما نُشرت بين ٢٠١٢ و٢٠١٨. الخطوات والرّوابط الواردة في هذا الدّليل (مثل التّسجيل، وتسجيل الدّخول، ونشر المقالات، ومراسلة الإدارة) لم تَعُد تعمل، وقد أُبقي على هذه الصّفحة بوصفها وثيقةً تاريخيّةً من ذاكرة الموقع.',
        },
      }),
      siteMeta,
    }),
  );
}

// 9. 404 Page
writeHtml(
  '404.html',
  renderLayout({
    title: 'الصفحة غير موجودة',
    description: 'الصفحة المطلوبة غير موجودة في أرشيف ريشة.',
    canonicalPath: '/404.html',
    bodyClass: 'page-list',
    content: render404({ mostRead }),
    siteMeta,
  }),
);

// 10. RSS Feed & Sitemap
const rssItems = posts
  .slice(0, 30)
  .map(
    (p) => `
    <item>
      <title>${escapeHtml(p.title)}</title>
      <link>${escapeHtml(SITE_URL)}${escapeHtml(p.permalink_path)}/</link>
      <guid>${escapeHtml(SITE_URL)}${escapeHtml(p.permalink_path)}/</guid>
      <pubDate>${new Date(p.date_gmt || p.date).toUTCString()}</pubDate>
      <description>${escapeHtml(makeExcerpt(p.content_clean_urls, 260))}</description>
    </item>`,
  )
  .join('');

writeFileSync(
  join(DIST, 'rss.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>ريشة، مُجتمع الأدب العربيّ</title>
    <link>${escapeHtml(SITE_URL)}/</link>
    <description>أرشيفٌ عامٌّ للقراءة فقط لمجتمع الأدب العربيّ ريشة (٢٠١٢–٢٠١٨)</description>
    <language>ar</language>${rssItems}
  </channel>
</rss>`,
  'utf8',
);

const sitemapUrls = [
  '/',
  '/archive/',
  '/authors/',
  '/tags/',
  '/about/',
  '/daleel/',
  ...categoriesEnriched.map((c) => `/category/${c.slug}/`),
  ...yearsEnriched.map((y) => `/year/${y.year}/`),
  ...Array.from(postsByAuthor.keys()).map((s) => `/author/${s}/`),
  ...posts.map((p) => `${p.permalink_path}/`),
];

writeFileSync(
  join(DIST, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapUrls.map((u) => `  <url><loc>${escapeHtml(SITE_URL)}${escapeHtml(u)}</loc></url>`).join('\n')}
</urlset>`,
  'utf8',
);

const elapsedMs = Math.round(performance.now() - t0);
console.log(
  `Built Resheh archive in ${elapsedMs}ms${BASE_PATH ? ` (basePath: ${BASE_PATH})` : ''}: ${posts.length} posts, ${categoriesEnriched.length} categories, ${postsByAuthor.size} authors, ${tagsEnriched.length} tags, ${yearsEnriched.length} years.${DATA_DIR.endsWith('data-sample') ? ' Using placeholder data from data-sample/.' : ''}`,
);
