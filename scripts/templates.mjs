import {
  displayTitle,
  escapeHtml,
  formatArabicDate,
  formatArabicNumber,
  HIJAI_LETTERS,
  kashidaSplit,
  LETTER_NAMES,
  makeExcerpt,
  stripHtml,
  TATWEEL,
  toArabicDigits,
} from './content-clean.mjs';

const SITE = { posts: 620, authors: 0, tags: 0, basePath: '', siteUrl: 'https://resheh.com' };

export function configureSite(values) {
  Object.assign(SITE, values);
}

export function withBase(path) {
  const clean = path.startsWith('/') ? path : `/${path}`;
  return `${SITE.basePath}${clean}`;
}

// A word stretched by kashida to the width of its box. The tatweel run is clipped by CSS,
// so the word fills any width without script; the visible parts are hidden from screen readers.
export function kashida(text, { label = text, grow = false } = {}) {
  const split = kashidaSplit(text);
  if (!split) return escapeHtml(text);
  return `<span class="kashida"${grow ? ' data-kashida-grow' : ''}><span class="k-head" aria-hidden="true">${escapeHtml(split.head)}</span><span class="k-run" aria-hidden="true">${TATWEEL.repeat(160)}</span><span class="k-tail" aria-hidden="true">${escapeHtml(split.tail)}</span><span class="sr-only">${escapeHtml(label)}</span></span>`;
}

function jsonScript(id, data) {
  return `<script type="application/json" id="${id}">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
}

function readingTime(minutes) {
  const m = Number(minutes) || 1;
  if (m === 1) return 'دقيقة واحدة';
  if (m === 2) return 'دقيقتان';
  if (m <= 10) return `${toArabicDigits(m)} دقائق`;
  return `${toArabicDigits(m)} دقيقة`;
}

function postViews(p) {
  return Number(p.stats?.tie_views || p.stats?.post_views_count || p.stats?.views || 0);
}

export function renderLayout({
  title,
  description,
  canonicalPath = '/',
  bodyClass = '',
  ogImage = '/assets/img/resheh-card-legacy.jpg',
  content,
}) {
  const fullTitle = title === 'ريشة' ? 'ريشة، أرشيف مُجتمع الأدب العربيّ (٢٠١٢–٢٠١٨)' : `${title} | ريشة`;
  const desc = description || `أرشيف مجتمع الأدب العربيّ ريشة (٢٠١٢–٢٠١٨): ${formatArabicNumber(SITE.posts)} نصّاً أدبيّاً محفوظاً للقراءة فقط.`;
  const canonicalUrl = `${SITE.siteUrl}${canonicalPath}`;
  const ogImageUrl = ogImage.startsWith('http') ? ogImage : `${SITE.siteUrl}${ogImage.startsWith('/') ? ogImage : `/${ogImage}`}`;

  return `<!DOCTYPE html>
<html lang="ar" dir="rtl" data-base="${escapeHtml(SITE.basePath)}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(fullTitle)}</title>
  <meta name="description" content="${escapeHtml(desc)}">
  <link rel="canonical" href="${escapeHtml(canonicalUrl)}">
  <link rel="icon" type="image/png" href="${escapeHtml(withBase('/assets/img/favicon.png'))}">
  <link rel="alternate" type="application/rss+xml" title="ريشة، مُجتمع الأدب العربيّ" href="${escapeHtml(withBase('/rss.xml'))}">
  <meta name="theme-color" content="#1c1915">
  <meta property="og:locale" content="ar_AR">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${escapeHtml(fullTitle)}">
  <meta property="og:description" content="${escapeHtml(desc)}">
  <meta property="og:url" content="${escapeHtml(canonicalUrl)}">
  <meta property="og:image" content="${escapeHtml(ogImageUrl)}">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Markazi+Text:wght@400..700&family=Reem+Kufi:wght@400..700&display=swap" rel="stylesheet">
  <script>
    document.documentElement.classList.add('js-ready');
    try { if (localStorage.getItem('resheh-reading-night') === '1') document.documentElement.classList.add('night'); } catch (e) {}
  </script>
  <link rel="stylesheet" href="${escapeHtml(withBase('/assets/styles.css'))}">
</head>
<body id="top" class="${escapeHtml(bodyClass)}">
  <a class="skip-link" href="#main">تخطّ إلى المحتوى</a>
  <header class="site-header">
    <div class="bar">
      <a class="wordmark" href="${escapeHtml(withBase('/'))}" aria-label="ريشة، الصفحة الرئيسية">ريشة</a>
      <nav class="site-nav" aria-label="التّنقّل الرّئيسي">
        <a href="${escapeHtml(withBase('/archive/'))}">الأرشيف</a>
        <a href="${escapeHtml(withBase('/#categories'))}" class="nav-optional">الأقسام</a>
        <a href="${escapeHtml(withBase('/authors/'))}">الكُتّاب</a>
        <a href="${escapeHtml(withBase('/about/'))}">عن ريشة</a>
        <button type="button" class="nav-action" data-random-post>نصّ عشوائي</button>
        <button type="button" class="nav-theme" data-theme-toggle aria-label="التّبديل إلى الوضع اللّيلي" title="الوضع اللّيلي">
          <svg class="icon-moon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
          <svg class="icon-sun" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41"/></svg>
        </button>
      </nav>
    </div>
  </header>

  <main id="main">
    ${content}
  </main>

  <footer class="site-footer">
    <div class="frame footer-top">
      <div class="footer-invite">
        <h2 class="footer-title">${formatArabicNumber(SITE.posts)} نصّاً بانتظار قارئ</h2>
        <p class="footer-note">أرشيفٌ عامٌّ للقراءة فقط لمُجتمع الأدب العربيّ ريشة (٢٠١٢–٢٠١٨)، انطلق من الجامعة الأردنيّة في عمّان وحفظ كلّ ما نُشر فيه بعد توقّف النّشر.</p>
        <button type="button" class="btn" data-random-post>اقرأ نصّاً عشوائياً</button>
      </div>
      <nav class="footer-nav" aria-label="أبواب الأرشيف">
        <ul class="footer-links">
          <li><a href="${escapeHtml(withBase('/archive/'))}"><span>الأرشيف الكامل</span><span class="footer-link-meta">${formatArabicNumber(SITE.posts)}</span></a></li>
          <li><a href="${escapeHtml(withBase('/authors/'))}"><span>سجلّ الكُتّاب</span>${SITE.authors ? `<span class="footer-link-meta">${formatArabicNumber(SITE.authors)}</span>` : ''}</a></li>
          <li><a href="${escapeHtml(withBase('/tags/'))}"><span>الوسوم</span>${SITE.tags ? `<span class="footer-link-meta">${formatArabicNumber(SITE.tags)}</span>` : ''}</a></li>
          <li><a href="${escapeHtml(withBase('/daleel/'))}"><span>دليل الكاتب</span><span class="footer-link-meta">أرشيف</span></a></li>
          <li><a href="${escapeHtml(withBase('/about/'))}"><span>حكاية ريشة</span><span class="footer-link-meta">٢٠١٢–٢٠١٨</span></a></li>
          <li><a href="${escapeHtml(withBase('/rss.xml'))}"><span>خلاصة RSS</span><span class="footer-link-meta" dir="ltr">XML</span></a></li>
        </ul>
      </nav>
    </div>
    <div class="frame footer-colophon">
      <div class="footer-legal">
        <p class="footer-origin">ريشة، مُجتمع الأدب العربيّ، عمّان (٢٠١٢–٢٠١٨)</p>
        <p class="footer-credit">أرشفة وتصميم: نور، <a href="https://bynoor.io" rel="author" dir="ltr">bynoor.io</a></p>
        <a class="footer-backtop" href="#top" data-scroll-top><span>إلى الأعلى</span><svg class="footer-backtop-arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5m-6 6 6-6 6 6"/></svg></a>
      </div>
    </div>
    <p class="footer-name" aria-hidden="true">${kashida('ريشة', { grow: true })}</p>
  </footer>

  <script src="${escapeHtml(withBase('/assets/app.js'))}" defer></script>
</body>
</html>`;
}

function renderEpigraphLine(line) {
  const quote = line.verse
    ? `<span class="shatr">${escapeHtml(line.verse[0])}</span><span class="shatr">${escapeHtml(line.verse[1])}</span>`
    : `«${escapeHtml(line.text)}»`;
  return `
        <blockquote class="epigraph-quote${line.verse ? ' is-verse' : ''}" cite="${escapeHtml(line.url)}"><p>${quote}</p></blockquote>
        <p class="epigraph-cite"><a href="${escapeHtml(line.url)}">${escapeHtml(line.title)}</a>، ${escapeHtml(line.author)}</p>`;
}

export function renderHome({ posts, categories, authors, years, commentsCount, heroLines, mostRead, lettersIndex }) {
  const totalPostsAr = formatArabicNumber(posts.length);
  const totalAuthorsAr = formatArabicNumber(authors.length);
  const topAuthors = [...authors]
    .filter((a) => a.published_post_count > 0)
    .sort((a, b) => b.published_post_count - a.published_post_count)
    .slice(0, 16);

  const activeCats = categories.filter((c) => c.published_count > 0 && c.slug !== 'nothing');
  const posterCats = activeCats.filter((c) => c.published_count >= 10);
  const minorCats = activeCats.filter((c) => c.published_count < 10);
  const maxCat = Math.max(...posterCats.map((c) => c.published_count));

  const peak = [...years].sort((a, b) => b.count - a.count)[0];
  const peakShare = Math.round((peak.count / posts.length) * 100);
  const firstYear = [...years].sort((a, b) => a.year - b.year)[0]?.year;

  const defaultHarf = 'ر';
  const defaultLetter = lettersIndex[defaultHarf] || [];

  return `
  <section class="hero" aria-labelledby="hero-title">
    <h1 class="monument frame" id="hero-title">${kashida('ريشة', { label: 'ريشة، مُجتمع الأدب العربيّ', grow: true })}</h1>
    <div class="frame hero-foot">
      <p class="hero-lead">أرشيفٌ عامٌّ للقراءة فقط لمُجتمع الأدب العربيّ ريشة (٢٠١٢–٢٠١٨): ${totalPostsAr} نصّاً كتبها ${totalAuthorsAr} كاتباً وكاتبة، محفوظةً كما نُشرت بعد توقّف النّشر.</p>
      <a class="btn" href="${escapeHtml(withBase('/archive/'))}">تصفّح الأرشيف</a>
    </div>
  </section>

  <section class="epigraph" aria-labelledby="epigraph-title" data-epigraph>
    <div class="frame epigraph-inner">
      <h2 class="epigraph-label" id="epigraph-title">سطرٌ من الأرشيف</h2>
      <div class="epigraph-body" data-epigraph-body>${renderEpigraphLine(heroLines[0])}
      </div>
      <button type="button" class="epigraph-next" data-epigraph-next>سطرٌ آخر</button>
    </div>
  </section>
  ${jsonScript('epigraph-lines-data', heroLines)}

  <section class="intro section" aria-labelledby="intro-title">
    <div class="frame intro-head">
      <h2 class="h-section" id="intro-title" data-reveal>منصّةٌ أدبيّةٌ شابّة، واليوم أرشيفٌ للقراءة فقط</h2>
      <div class="intro-note" data-reveal>
        <p>كانت «ريشة» مجتمعاً غير ربحيّ لدعم الأدب العربيّ بجميع أشكاله؛ من الخاطرة والمقالة والقصّة القصيرة إلى الشّعر العموديّ والأدب المُترجم. انطلقت فكرتها من طلّاب الجامعة الأردنيّة في عمّان عام ٢٠١٢ لتكون بيتاً لكلّ قلمٍ واعد، واستمرّت في النّشر حتّى توقّفت عام ٢٠١٨.</p>
        <p>هذا الموقع اليوم أرشيفٌ عامٌّ ساكنٌ للقراءة فقط، لا يستقبل نصوصاً أو حساباتٍ جديدة، بل يحفظ كلّ ما نُشر فيه وتعليقات قرّائه كما كُتبت أوّل مرّة.</p>
        <a class="text-link" href="${escapeHtml(withBase('/about/'))}">اقرأ حكاية ريشة كاملة</a>
      </div>
    </div>
    <dl class="frame facts">
      <div class="fact" data-reveal><dt>${totalPostsAr}</dt><dd>نصّاً منشوراً بين ${toArabicDigits(firstYear)} و٢٠١٨</dd></div>
      <div class="fact" data-reveal><dt>${totalAuthorsAr}</dt><dd>كاتباً وكاتبة نشروا نصّاً واحداً على الأقل</dd></div>
      <div class="fact" data-reveal><dt>${formatArabicNumber(commentsCount)}</dt><dd>تعليقاً محفوظاً مع نصوصه</dd></div>
      <div class="fact" data-reveal><dt>${formatArabicNumber(activeCats.length)}</dt><dd>أقسام، من الخواطر إلى الأدب المُترجم</dd></div>
    </dl>
  </section>

  <section class="cats section" id="categories" aria-labelledby="cats-title">
    <div class="frame">
      <h2 class="h-section" id="cats-title" data-reveal>الأقسام، بطول ما نُشر فيها</h2>
      <ul class="cat-lines">
        ${posterCats
          .map(
            (cat) => `
        <li data-reveal>
          <a class="cat-line" href="${escapeHtml(withBase(`/category/${cat.slug}/`))}" style="--share:${(cat.published_count / maxCat).toFixed(3)}">
            <span class="cat-name">${kashida(cat.name, { grow: true })}</span>
            <span class="cat-count">${formatArabicNumber(cat.published_count)} نصّاً</span>
          </a>
        </li>`,
          )
          .join('')}
      </ul>
      ${
        minorCats.length
          ? `<p class="cats-minor" data-reveal>وأبوابٌ أصغر: ${minorCats
              .map((c) => `<a href="${escapeHtml(withBase(`/category/${c.slug}/`))}">${escapeHtml(c.name)}</a> (${formatArabicNumber(c.published_count)})`)
              .join('، ')}.</p>`
          : ''
      }
    </div>
  </section>

  <section class="letters" id="letters" aria-labelledby="letters-title" data-letters>
    <div class="letters-grid">
      <div class="letter-plate">
        <span class="plate-glyph" data-plate-glyph>${defaultHarf}</span>
      </div>
      <div class="letter-panel">
        <div class="letter-top">
          <h2 class="h-section" id="letters-title">ابدأ من حرف</h2>
          <div class="letter-keys" role="group" aria-label="اختر الحرف الأوّل من عنوان النّصّ">
            ${HIJAI_LETTERS.map(
              (l) =>
                `<button type="button" data-harf="${l}" data-count="${(lettersIndex[l] || []).length}" aria-pressed="${l === defaultHarf}" aria-label="حرف ${LETTER_NAMES[l].replace(/^ال/, '')}، ${formatArabicNumber((lettersIndex[l] || []).length)} نصّاً">${l}</button>`,
            ).join('')}
          </div>
        </div>
        <div class="letter-result" aria-live="polite">
          <h3 class="letter-title" data-letter-title>نصوص تبدأ بحرف ${LETTER_NAMES[defaultHarf]}</h3>
          <p class="letter-count" data-letter-count>${formatArabicNumber(defaultLetter.length)} نصّاً، الأكثر قراءةً أوّلاً</p>
          <ul class="letter-list" data-letter-list>
            ${defaultLetter
              .slice(0, 6)
              .map((t) => `<li><a href="${escapeHtml(t.u)}">${escapeHtml(t.t)}</a><span>${escapeHtml(t.a)}، ${t.y}</span></li>`)
              .join('')}
          </ul>
        </div>
        <div class="letter-actions">
          <button type="button" class="cell cell-ink" data-letter-random>حرفٌ عشوائي</button>
          <a class="cell cell-tone" data-letter-all href="${escapeHtml(withBase(`/archive/?harf=${encodeURIComponent(defaultHarf)}`))}">كلّ نصوص حرف ${LETTER_NAMES[defaultHarf]}</a>
        </div>
      </div>
    </div>
  </section>

  <section class="seasons section" aria-labelledby="seasons-title">
    <div class="frame seasons-grid">
      <div class="seasons-main">
        <h2 class="h-section" id="seasons-title" data-reveal>المواسم</h2>
        <dl class="season-rows">
          ${years
            .map(
              (y) => `
          <div class="season" data-reveal>
            <dt><a href="${escapeHtml(withBase(`/year/${y.year}/`))}">${toArabicDigits(y.year)}</a></dt>
            <dd><span class="season-count">${formatArabicNumber(y.count)} ${y.count === 1 ? 'نصّ' : y.count <= 10 ? 'نصوص' : 'نصّاً'}.</span> ${escapeHtml(y.note)}</dd>
          </div>`,
            )
            .join('')}
        </dl>
      </div>
      <div class="seasons-peak" data-reveal>
        <p class="peak-figure">${formatArabicNumber(peak.count)}</p>
        <p class="peak-note">نصّاً نُشرت عام ${toArabicDigits(peak.year)} وحده، أي ${toArabicDigits(peakShare)}٪ من الأرشيف كلّه.</p>
      </div>
    </div>
  </section>

  <section class="most-read section" aria-labelledby="mr-title">
    <div class="frame">
      <h2 class="h-section" id="mr-title" data-reveal>الأكثر قراءة</h2>
      <div class="mr-grid" data-mr>
        <ol class="mr-list">
          ${mostRead
            .map(
              (p, i) => `
          <li class="mr-item${i === 0 ? ' is-active' : ''}" data-mr-item="${i}" data-reveal>
            <a class="mr-link" href="${escapeHtml(p.permalink)}">
              <span class="mr-title">${escapeHtml(p.title)}</span>
              <span class="mr-meta">${escapeHtml(p.categoryName)}، ${toArabicDigits(p.year)}</span>
            </a>
            <p class="mr-inline">${escapeHtml(p.excerpt)}</p>
          </li>`,
            )
            .join('')}
        </ol>
        <div class="mr-frame">
          ${mostRead
            .map(
              (p, i) => `
          <a class="mr-preview${i === 0 ? ' is-active' : ''}" data-mr-preview="${i}" href="${escapeHtml(p.permalink)}" tabindex="-1">
            <p class="mr-excerpt">${escapeHtml(p.excerpt)}</p>
            <p class="mr-by">${escapeHtml(p.authorName)}</p>
            <p class="mr-reads">${formatArabicNumber(p.views)} قراءة</p>
          </a>`,
            )
            .join('')}
        </div>
      </div>
    </div>
  </section>

  <section class="about section" aria-labelledby="about-title">
    <div class="frame about-row">
      <dl class="about-facts" data-reveal>
        <div><dt>الفترة</dt><dd>٢٠١٢ – ٢٠١٨</dd></div>
        <div><dt>الحالة</dt><dd>أرشيفٌ عامٌّ للقراءة فقط</dd></div>
        <div><dt>المكان</dt><dd>الجامعة الأردنيّة، عمّان</dd></div>
        <div><dt>المؤسّس</dt><dd>«محمد نور» أبو خليف</dd></div>
      </dl>
      <div class="about-text">
        <h2 class="h-section" id="about-title" data-reveal>حكاية ريشة</h2>
        <blockquote class="about-quote" data-reveal>
          <p>«ريشة هي فكرة أتت لدعم أشكال الأدب العربيّ كافّة، نثرٌ وشعر. بأقلامٍ فتيّةٍ شابّة أتينا بهذه الفكرة من قلب الجامعة الأردنيّة كطلّاب.»</p>
        </blockquote>
        <a class="text-link" href="${escapeHtml(withBase('/about/'))}" data-reveal>اقرأ الحكاية كاملة</a>
      </div>
    </div>
    <div class="frame about-row about-film">
      <h3 class="about-side" data-reveal>شريط الإطلاق</h3>
      ${renderLaunchFilm()}
    </div>
    <div class="frame about-row about-writers">
      <h3 class="about-side" data-reveal>أكثر الأقلام نشراً</h3>
      <div class="writer-cols" data-reveal>
        ${[topAuthors.slice(0, 8), topAuthors.slice(8, 16)]
          .map(
            (col) => `
        <ul>
          ${col
            .map(
              (a) => `<li><a href="${escapeHtml(withBase(`/author/${a.nicename}/`))}"><span>${escapeHtml(a.display_name)}</span><span>${formatArabicNumber(a.published_post_count)}</span></a></li>`,
            )
            .join('')}
        </ul>`,
          )
          .join('')}
      </div>
      <a class="text-link writers-all" href="${escapeHtml(withBase('/authors/'))}" data-reveal>سجلّ الكُتّاب الكامل (${totalAuthorsAr})</a>
    </div>
  </section>`;
}

export function renderPost({ post, bodyHtml, author, prevPost, nextPost, relatedPosts, featuredImg }) {
  const cat = post.categories[0];
  const views = postViews(post);
  const isPoetry = post.categories.some((c) => c.slug === 'she3r');
  const titleLength = [...(displayTitle(post.title) || post.title)].length;

  const commentMap = new Map();
  const topComments = [];
  for (const c of post.comments.filter((cm) => cm.approved)) {
    commentMap.set(c.id, { ...c, replies: [] });
  }
  for (const c of commentMap.values()) {
    if (c.parent_id && commentMap.has(c.parent_id)) {
      commentMap.get(c.parent_id).replies.push(c);
    } else {
      topComments.push(c);
    }
  }

  const renderComment = (cm, depth = 0) => `
    <article class="comment${depth > 0 ? ' comment-reply' : ''}" id="comment-${cm.id}">
      <header class="comment-head">
        <span class="comment-author">${escapeHtml(cm.author || 'قارئ')}</span>
        <time datetime="${escapeHtml(cm.date)}">${formatArabicDate(cm.date)}</time>
      </header>
      <p class="comment-body">${escapeHtml(String(cm.content || '').replace(/http:\/\/3\.64\.34\.146/gi, 'https://resheh.com').replace(/3\.64\.34\.146/gi, 'resheh.com')).replace(/\r?\n/g, '<br>')}</p>
      ${cm.replies.length ? `<div class="comment-children">${cm.replies.map((r) => renderComment(r, depth + 1)).join('')}</div>` : ''}
    </article>`;

  return `
  <article class="post" data-article-root>
    <div class="frame post-grid">
      <header class="post-head">
        <h1 class="post-title${titleLength > 34 ? ' is-long' : ''}" data-reveal>${escapeHtml(displayTitle(post.title) || post.title)}</h1>
      </header>

      <aside class="hamish" aria-label="عن النّصّ">
        <dl class="hamish-notes">
          <div data-reveal><dt>الكاتب</dt><dd><a href="${escapeHtml(withBase(`/author/${post.author_nicename}/`))}">${escapeHtml(post.author_display_name)}</a></dd></div>
          ${cat ? `<div data-reveal><dt>القسم</dt><dd><a href="${escapeHtml(withBase(`/category/${cat.slug}/`))}">${escapeHtml(cat.name)}</a></dd></div>` : ''}
          <div data-reveal><dt>نُشر في</dt><dd><time datetime="${escapeHtml(post.date)}">${formatArabicDate(post.date)}</time></dd></div>
          <div data-reveal><dt>مدّة القراءة</dt><dd>${readingTime(post.reading_time_minutes)}</dd></div>
          ${views > 0 ? `<div data-reveal><dt>قرأه</dt><dd>${formatArabicNumber(views)} قارئ</dd></div>` : ''}
        </dl>
        <div class="reader-tools" role="group" data-reveal aria-label="أدوات القراءة">
          <button type="button" data-font-dec aria-label="تصغير الخطّ">أ−</button>
          <button type="button" data-font-inc aria-label="تكبير الخطّ">أ+</button>
          <button type="button" data-theme-toggle data-theme-label>القراءة الليليّة</button>
        </div>
      </aside>

      <div class="post-main">
        ${
          featuredImg
            ? `
        <figure class="post-figure" data-reveal>
          <img src="${escapeHtml(featuredImg.url)}" width="${featuredImg.width}" height="${featuredImg.height}" decoding="async" alt="${escapeHtml(post.title)}">
        </figure>`
            : ''
        }

        <div class="post-body${isPoetry ? ' is-poetry' : ''}" data-post-body>
          ${bodyHtml}
        </div>

        ${
          post.tags.length
            ? `
        <p class="post-tags" data-reveal><span>الوسوم:</span> ${post.tags.map((t) => `<a href="${escapeHtml(withBase(`/tag/${t.term_id}/`))}">${escapeHtml(t.name)}</a>`).join('، ')}</p>`
            : ''
        }

        <section class="author-card" aria-label="عن الكاتب" data-reveal>
          <h2 class="author-card-name"><a href="${escapeHtml(withBase(`/author/${post.author_nicename}/`))}">${escapeHtml(post.author_display_name)}</a></h2>
          <p class="author-card-count">${formatArabicNumber(author?.published_post_count || 1)} نصّاً في ريشة</p>
          ${author?.description ? `<p class="author-card-bio">${escapeHtml(author.description)}</p>` : ''}
          <span class="text-link" aria-hidden="true">كلّ نصوص ${escapeHtml(post.author_display_name)}</span>
        </section>

        <nav class="pager" aria-label="التنقّل بين النصوص" data-reveal>
          ${prevPost ? `<a class="pager-link pager-prev" href="${escapeHtml(withBase(`${prevPost.permalink_path}/`))}"><span class="pager-dir">النّصّ الأقدم</span><span class="pager-title">${escapeHtml(prevPost.title)}</span></a>` : '<span></span>'}
          ${nextPost ? `<a class="pager-link pager-next" href="${escapeHtml(withBase(`${nextPost.permalink_path}/`))}"><span class="pager-dir">النّصّ الأحدث</span><span class="pager-title">${escapeHtml(nextPost.title)}</span></a>` : '<span></span>'}
        </nav>

        ${
          topComments.length
            ? `
        <section class="comments" aria-labelledby="comments-title">
          <h2 class="h-sub" id="comments-title">التّعليقات المحفوظة (${formatArabicNumber(commentMap.size)})</h2>
          ${topComments.map((c) => renderComment(c)).join('')}
        </section>`
            : ''
        }

        ${
          relatedPosts.length
            ? `
        <section class="related" aria-labelledby="related-title">
          <h2 class="h-sub" id="related-title">من القسم نفسه</h2>
          <ul class="related-list">
            ${relatedPosts
              .map(
                (rp) => `
            <li data-reveal><a href="${escapeHtml(withBase(`${rp.permalink_path}/`))}"><span class="related-title">${escapeHtml(rp.title)}</span><span class="related-meta">${escapeHtml(rp.author_display_name)}، ${formatArabicDate(rp.date)}</span></a></li>`,
              )
              .join('')}
          </ul>
        </section>`
            : ''
        }
      </div>
    </div>
  </article>`;
}

export function renderPostListRows(items, { reveal = false } = {}) {
  return items
    .map((p) => {
      const catName = p.categories[0]?.name || '';
      const views = postViews(p);
      return `
      <article class="row"${reveal ? ' data-reveal' : ''}>
        <h3 class="row-title"><a href="${escapeHtml(withBase(`${p.permalink_path}/`))}">${escapeHtml(p.title)}</a></h3>
        <p class="row-excerpt">${escapeHtml(makeExcerpt(p.content_clean_urls, 160))}</p>
        <p class="row-meta">
          <a href="${escapeHtml(withBase(`/author/${p.author_nicename}/`))}">${escapeHtml(p.author_display_name)}</a>
          ${catName ? `<span>${escapeHtml(catName)}</span>` : ''}
          <time datetime="${escapeHtml(p.date)}">${formatArabicDate(p.date)}</time>
          ${views > 0 ? `<span>${formatArabicNumber(views)} قراءة</span>` : ''}
        </p>
      </article>`;
    })
    .join('');
}

function listHeading(heading) {
  const stretch = [...heading].length <= 16 && kashidaSplit(heading);
  return `<h1 class="list-title${stretch ? ' is-stretched' : ''}" data-reveal>${stretch ? kashida(heading, { grow: true }) : escapeHtml(heading)}</h1>`;
}

export function renderListPage({ heading, subtitle, items, filtersHtml = '', body = '' }) {
  return `
  <section class="list-page">
    <div class="frame">
      <header class="list-head">
        ${listHeading(heading)}
        ${subtitle ? `<p class="list-sub" data-reveal>${escapeHtml(subtitle)}</p>` : ''}
      </header>
      ${filtersHtml}
      ${body || `<div class="rows" data-archive-list>${renderPostListRows(items, { reveal: true })}</div>`}
    </div>
  </section>`;
}

export function renderArchivePage({ posts, categories, years }) {
  const filtersHtml = `
  <div class="archive-tools" data-archive-controls data-reveal>
    <div class="archive-fields">
      <div class="field field-search">
        <label for="search-input">ابحث في العناوين والنّصوص وأسماء الكُتّاب</label>
        <input id="search-input" type="search" placeholder="عمّان، مطر، سعاد…" autocomplete="off">
      </div>
      <div class="field">
        <label for="cat-select">القسم</label>
        <select id="cat-select">
          <option value="all">كلّ الأقسام</option>
          ${categories
            .filter((c) => c.published_count > 0 && c.slug !== 'nothing')
            .map((c) => `<option value="${escapeHtml(c.slug)}">${escapeHtml(c.name)} (${formatArabicNumber(c.published_count)})</option>`)
            .join('')}
        </select>
      </div>
      <div class="field">
        <label for="year-select">السّنة</label>
        <select id="year-select">
          <option value="all">كلّ السّنوات</option>
          ${years.map((y) => `<option value="${y.year}">${toArabicDigits(y.year)} (${formatArabicNumber(y.count)})</option>`).join('')}
        </select>
      </div>
      <div class="field">
        <label for="sort-select">التّرتيب</label>
        <select id="sort-select">
          <option value="newest">الأحدث أوّلاً</option>
          <option value="oldest">الأقدم أوّلاً</option>
          <option value="views">الأكثر قراءة</option>
          <option value="comments">الأكثر تعليقاً</option>
        </select>
      </div>
    </div>
    <div class="harf-rail" role="group" aria-label="الحرف الأوّل من العنوان">
      <button type="button" data-harf-filter="all" aria-pressed="true">الكلّ</button>
      ${HIJAI_LETTERS.map((l) => `<button type="button" data-harf-filter="${l}" aria-pressed="false" aria-label="حرف ${LETTER_NAMES[l].replace(/^ال/, '')}">${l}</button>`).join('')}
    </div>
  </div>
  <p class="archive-status" data-archive-status>أحدث ${formatArabicNumber(Math.min(40, posts.length))} نصّاً من أصل ${formatArabicNumber(posts.length)}. ابحث أو اختر حرفاً لترى المزيد.</p>`;

  return renderListPage({
    heading: 'الأرشيف الكامل',
    subtitle: `كلّ النّصوص المنشورة في ريشة، ${formatArabicNumber(posts.length)} نصّاً، محفوظة كما نُشرت.`,
    items: posts.slice(0, 40),
    filtersHtml,
  });
}

const collator = new Intl.Collator('ar');

export function renderAuthorsDirectory({ authors }) {
  const publishing = authors.filter((a) => a.published_post_count > 0);
  const groups = new Map();
  for (const a of publishing) {
    const name = stripHtml(a.display_name).replace(/^[«"“'\s]+/, '');
    const m = name.normalize('NFKC').match(/[\u0621-\u064A]/);
    let key = 'لاتيني';
    if (m && name.normalize('NFKC').search(/[\u0621-\u064A]/) === 0) {
      key = 'أإآ'.includes(m[0]) ? 'ا' : m[0] === 'ى' ? 'ي' : m[0];
    }
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push({ ...a, sortName: name });
  }
  const keys = [...groups.keys()].sort((a, b) => {
    if (a === 'لاتيني') return 1;
    if (b === 'لاتيني') return -1;
    return HIJAI_LETTERS.indexOf(a) - HIJAI_LETTERS.indexOf(b);
  });

  const body = `
      <nav class="index-rail" aria-label="انتقل إلى حرف" data-reveal>
        ${keys.map((k) => `<a href="#harf-${encodeURIComponent(k)}">${k === 'لاتيني' ? 'A–Z' : k}</a>`).join('')}
      </nav>
      <div class="name-index">
        ${keys
          .map(
            (k) => `
        <section class="index-group" data-reveal id="harf-${escapeHtml(k)}" aria-label="${k === 'لاتيني' ? 'أسماء بالحروف اللاتينيّة' : `حرف ${escapeHtml(LETTER_NAMES[k] || k)}`}">
          <h2 class="index-letter${k === 'لاتيني' ? ' is-latin' : ''}">${k === 'لاتيني' ? 'A–Z' : k}</h2>
          <ul class="index-names">
            ${groups
              .get(k)
              .sort((a, b) => collator.compare(a.sortName, b.sortName))
              .map(
                (a) => `<li><a href="${escapeHtml(withBase(`/author/${a.nicename}/`))}"><span class="index-name">${escapeHtml(a.display_name)}</span><span class="index-count">${formatArabicNumber(a.published_post_count)}</span></a></li>`,
              )
              .join('\n')}
          </ul>
        </section>`,
          )
          .join('')}
      </div>`;

  return renderListPage({
    heading: 'سجلّ الكُتّاب',
    subtitle: `${formatArabicNumber(publishing.length)} كاتباً وكاتبة نشروا في ريشة، مرتّبين على حروف الهجاء. الرّقم بجانب الاسم عدد نصوصه.`,
    body,
  });
}

export function renderTagsDirectory({ tags }) {
  const activeTags = [...tags].filter((t) => t.published_count > 0).sort((a, b) => b.published_count - a.published_count);
  const tier = (n) => (n >= 12 ? 'tag-1' : n >= 4 ? 'tag-2' : 'tag-3');
  const field = (list, reveal) =>
    list
      .map((t) => `<a class="${tier(t.published_count)}" href="${escapeHtml(withBase(`/tag/${t.term_id}/`))}"${reveal ? ' data-reveal' : ''}>${escapeHtml(t.name)}<span> ${formatArabicNumber(t.published_count)}</span></a>`)
      .join('<span class="tag-sep" aria-hidden="true">، </span>');
  const major = activeTags.filter((t) => t.published_count >= 4);
  const minor = activeTags.filter((t) => t.published_count < 4);
  const body = `
      <p class="tag-field">${field(major, true)}</p>
      <p class="tag-field" data-reveal>${field(minor, false)}</p>`;
  return renderListPage({
    heading: 'الوسوم',
    subtitle: `${formatArabicNumber(activeTags.length)} وسماً تربط موضوعات النّصوص. يكبر الوسم كلّما كثرت نصوصه.`,
    body,
  });
}

export function renderAuthorPage({ author, items }) {
  const socialLinks = Object.entries(author.social || {})
    .filter(([, url]) => typeof url === 'string' && url.startsWith('http'))
    .map(([k, url]) => `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(k)}</a>`);

  const extra =
    author.description || socialLinks.length
      ? `
  <div class="author-profile">
    ${author.description ? `<p class="author-profile-bio">${escapeHtml(author.description)}</p>` : ''}
    ${socialLinks.length ? `<p class="author-social">${socialLinks.join('')}</p>` : ''}
  </div>`
      : '';

  return renderListPage({
    heading: author.display_name,
    subtitle: `${formatArabicNumber(items.length)} ${items.length === 1 ? 'نصّ منشور' : items.length <= 10 ? 'نصوص منشورة' : 'نصّاً منشوراً'} في ريشة`,
    items,
    filtersHtml: extra,
  });
}

function renderLaunchFilm(extraClass = '') {
  return `<figure class="film${extraClass ? ` ${extraClass}` : ''}" data-reveal>
        <div class="film-frame" data-film="IF-VDeH3QR4">
          <a class="film-poster" href="https://www.youtube.com/watch?v=IF-VDeH3QR4" target="_blank" rel="noopener noreferrer" aria-label="شاهد شريط إطلاق ريشة على يوتيوب">
            <img src="${escapeHtml(withBase('/assets/img/launch-film.jpg'))}" width="640" height="360" loading="lazy" decoding="async" alt="">
            <span class="film-play" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15l12.5-7.5z"/></svg></span>
          </a>
        </div>
        <figcaption>الشّريط الذي أُعلن به عن إطلاق الموقع، «#ريشة | مجتمع الأدب العربيّ».</figcaption>
      </figure>`;
}

export function renderStaticPage({ page, bodyHtml, archiveNotice = null, showFilm = false, showCredit = false }) {
  return `
  <article class="post">
    <div class="frame post-grid">
      <header class="post-head">
        <h1 class="post-title" data-reveal>${escapeHtml(page.title)}</h1>
      </header>
      <aside class="hamish" aria-label="عن الصّفحة">
        <dl class="hamish-notes">
          <div data-reveal><dt>كُتبت في</dt><dd><time datetime="${escapeHtml(page.date)}">${formatArabicDate(page.date)}</time></dd></div>
        </dl>
      </aside>
      <div class="post-main">
        ${
          archiveNotice
            ? `<aside class="archive-banner" role="note" data-reveal>
          <p class="archive-banner-title">${escapeHtml(archiveNotice.title)}</p>
          <p>${escapeHtml(archiveNotice.text)}</p>
        </aside>`
            : ''
        }
        <div class="post-body">
          ${bodyHtml.replace(/<(p|h[2-4]|ul|ol|blockquote)(?=[\s>])/g, '<$1 data-reveal')}
        </div>
        ${showFilm ? renderLaunchFilm('post-film') : ''}
        ${showCredit ? `<p class="post-credit" data-reveal>جمع هذا الأرشيف وأعاد تصميمه نور. المزيد من أعماله على <a href="https://bynoor.io" rel="author" dir="ltr">bynoor.io</a></p>` : ''}
      </div>
    </div>
  </article>`;
}

export function render404({ mostRead = [] } = {}) {
  return `
  <section class="list-page">
    <div class="frame">
      <header class="list-head">
        <h1 class="list-title" data-reveal>هذه الصّفحة ليست في الأرشيف</h1>
        <p class="list-sub" data-reveal>ربّما تغيّر الرّابط حين نُقل الموقع. ابحث عن النّصّ في الأرشيف، أو ابدأ بنصٍّ عشوائي.</p>
      </header>
      <p class="actions-row" data-reveal>
        <a class="btn" href="${escapeHtml(withBase('/archive/'))}">ابحث في الأرشيف</a>
        <button type="button" class="text-link" data-random-post>نصّ عشوائي</button>
      </p>
      ${
        mostRead.length
          ? `
      <section class="lost-list" aria-labelledby="lost-title">
        <h2 class="h-sub" id="lost-title" data-reveal>أو اقرأ ما قرأه الجميع</h2>
        <ol>
          ${mostRead
            .map((p) => `<li data-reveal><a href="${escapeHtml(p.permalink)}"><span class="lost-title">${escapeHtml(p.title)}</span><span class="lost-meta">${escapeHtml(p.authorName)}</span></a></li>`)
            .join('')}
        </ol>
      </section>`
          : ''
      }
    </div>
  </section>`;
}
