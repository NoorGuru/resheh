(() => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;
  const basePath = (root.dataset.base || '').replace(/\/+$/, '');
  const withBase = (path) => `${basePath}${path.startsWith('/') ? path : `/${path}`}`;
  const toArDigits = (v) => String(v).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);
  const esc = (s) =>
    String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  // 1. A line from the archive under the hero: a different one on each visit, then one
  // every few seconds while it is on screen.
  const epigraph = document.querySelector('[data-epigraph]');
  const epigraphData = document.getElementById('epigraph-lines-data');
  if (epigraph && epigraphData) {
    const lines = JSON.parse(epigraphData.textContent || '[]');
    const body = epigraph.querySelector('[data-epigraph-body]');
    const nextBtn = epigraph.querySelector('[data-epigraph-next]');
    let current = Math.floor(Math.random() * lines.length);
    let timer = null;
    let paused = false;
    let onScreen = !('IntersectionObserver' in window);

    const markup = (line) => {
      const quote = line.verse
        ? `<span class="shatr">${esc(line.verse[0])}</span><span class="shatr">${esc(line.verse[1])}</span>`
        : `«${esc(line.text)}»`;
      return `<blockquote class="epigraph-quote${line.verse ? ' is-verse' : ''}" cite="${esc(line.url)}"><p>${quote}</p></blockquote>
        <p class="epigraph-cite"><a href="${esc(line.url)}">${esc(line.title)}</a>، ${esc(line.author)}</p>`;
    };

    const show = (index, animate) => {
      current = (index + lines.length) % lines.length;
      if (!animate || reducedMotion) {
        body.innerHTML = markup(lines[current]);
        return;
      }
      body.classList.add('is-leaving');
      setTimeout(() => {
        body.innerHTML = markup(lines[current]);
        body.classList.remove('is-leaving');
        body.classList.add('is-entering');
        requestAnimationFrame(() => requestAnimationFrame(() => body.classList.remove('is-entering')));
      }, 420);
    };

    const schedule = () => {
      clearTimeout(timer);
      if (reducedMotion) return;
      timer = setTimeout(() => {
        if (onScreen && !paused && !document.hidden) show(current + 1, true);
        schedule();
      }, 9000);
    };

    if (lines.length) {
      show(current, false);
      schedule();
      if (!onScreen) {
        new IntersectionObserver(([entry]) => (onScreen = entry.isIntersecting), { threshold: 0.5 }).observe(body);
      }
      epigraph.addEventListener('pointerenter', () => (paused = true));
      epigraph.addEventListener('pointerleave', () => (paused = false));
      epigraph.addEventListener('focusin', () => (paused = true));
      epigraph.addEventListener('focusout', () => (paused = false));
      nextBtn?.addEventListener('click', () => {
        show(current + 1, true);
        schedule();
      });
    }
  }

  // 2. Kashida: each tatweel run is filled with whole tatweels scaled to exactly its box
  // (a partial glyph would break the stroke), and the stretched names draw out their run
  // when they arrive.
  const kashidas = [...document.querySelectorAll('.kashida')];
  const fitRuns = () => {
    kashidas.forEach((el) => {
      const run = el.querySelector('.k-run');
      if (!run) return;
      const width = run.offsetWidth;
      const fill = document.createElement('span');
      fill.className = 'k-fill';
      fill.textContent = 'ـ'.repeat(20);
      run.replaceChildren(fill);
      const unit = fill.offsetWidth / 20;
      if (!unit || !width) return;
      fill.textContent = 'ـ'.repeat(Math.max(1, Math.round(width / unit)));
      fill.style.transform = `scaleX(${width / fill.offsetWidth})`;
    });
  };
  if (kashidas.length) {
    const fontsLoaded = document.fonts?.ready || Promise.resolve();
    fontsLoaded.then(fitRuns);
    let resizeTimer = null;
    window.addEventListener(
      'resize',
      () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(fitRuns, 150);
      },
      { passive: true },
    );
  }

  const growers = [...document.querySelectorAll('[data-kashida-grow]')];
  if (growers.length) {
    const measure = (el) => {
      const run = el.querySelector('.k-run');
      if (run) el.style.setProperty('--run-w', `${run.offsetWidth}px`);
    };
    const grow = (el) => el.classList.add('is-grown');

    if (reducedMotion || !('IntersectionObserver' in window)) {
      growers.forEach(grow);
    } else {
      const arm = () => {
        growers.forEach((el) => {
          measure(el);
          el.classList.add('is-armed');
        });
        const io = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (!entry.isIntersecting) return;
              const el = entry.target;
              setTimeout(() => grow(el), el.closest('.hero') ? 120 : 160);
              io.unobserve(el);
            });
          },
          { threshold: 0.35 },
        );
        growers.forEach((el) => io.observe(el));
        window.addEventListener(
          'resize',
          () => growers.filter((el) => !el.classList.contains('is-grown')).forEach(measure),
          { passive: true },
        );
      };
      const fontsReady = document.fonts?.ready || Promise.resolve();
      Promise.race([fontsReady, new Promise((r) => setTimeout(r, 900))]).then(arm);
    }
  }

  // 3. Arrival of each section's parts, in reading order.
  const revealEls = [...document.querySelectorAll('[data-reveal]')];
  if (revealEls.length) {
    if (reducedMotion || !('IntersectionObserver' in window)) {
      revealEls.forEach((el) => el.classList.add('is-revealed'));
    } else {
      const io = new IntersectionObserver(
        (entries) => {
          entries
            .filter((e) => e.isIntersecting)
            .forEach((entry, i) => {
              entry.target.style.transitionDelay = `${Math.min(i * 80, 480)}ms`;
              entry.target.classList.add('is-revealed');
              io.unobserve(entry.target);
            });
        },
        { threshold: 0, rootMargin: '0px 0px -8% 0px' },
      );
      revealEls.forEach((el) => io.observe(el));
    }
  }

  // 4. A random text from anywhere in the archive.
  let folioData = null;
  const loadFolio = async () => {
    if (folioData) return folioData;
    const res = await fetch(withBase('/assets/folio.json'));
    if (!res.ok) throw new Error('folio');
    folioData = await res.json();
    return folioData;
  };
  document.querySelectorAll('[data-random-post]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        const list = await loadFolio();
        window.location.href = list[Math.floor(Math.random() * list.length)].url;
      } catch {
        window.location.href = withBase('/archive/');
      }
    });
  });

  // 5. Start from a letter.
  const LETTER_NAMES = {
    ا: 'الألف', ب: 'الباء', ت: 'التاء', ث: 'الثاء', ج: 'الجيم', ح: 'الحاء', خ: 'الخاء',
    د: 'الدال', ذ: 'الذال', ر: 'الراء', ز: 'الزاي', س: 'السين', ش: 'الشين', ص: 'الصاد',
    ض: 'الضاد', ط: 'الطاء', ظ: 'الظاء', ع: 'العين', غ: 'الغين', ف: 'الفاء', ق: 'القاف',
    ك: 'الكاف', ل: 'اللام', م: 'الميم', ن: 'النون', ه: 'الهاء', و: 'الواو', ي: 'الياء',
  };
  const lettersRoot = document.querySelector('[data-letters]');
  if (lettersRoot) {
    const keys = [...lettersRoot.querySelectorAll('[data-harf]')];
    const glyph = lettersRoot.querySelector('[data-plate-glyph]');
    const title = lettersRoot.querySelector('[data-letter-title]');
    const count = lettersRoot.querySelector('[data-letter-count]');
    const list = lettersRoot.querySelector('[data-letter-list]');
    const allLink = lettersRoot.querySelector('[data-letter-all]');
    const randomBtn = lettersRoot.querySelector('[data-letter-random]');
    let index = null;
    let indexPromise = null;
    let active = keys.find((k) => k.getAttribute('aria-pressed') === 'true')?.dataset.harf || 'ر';
    let userInteracted = false;

    const loadIndex = async () => {
      if (index) return index;
      if (!indexPromise) {
        indexPromise = fetch(withBase('/assets/letters.json'))
          .then((res) => {
            if (!res.ok) throw new Error('letters');
            return res.json();
          })
          .then((data) => {
            index = data;
            return index;
          })
          .catch((err) => {
            indexPromise = null;
            throw err;
          });
      }
      return indexPromise;
    };

    const select = async (harf, animate = true) => {
      active = harf;
      keys.forEach((k) => k.setAttribute('aria-pressed', String(k.dataset.harf === harf)));
      const name = LETTER_NAMES[harf];
      title.textContent = `نصوص تبدأ بحرف ${name}`;
      allLink.textContent = `كلّ نصوص حرف ${name}`;
      allLink.href = withBase(`/archive/?harf=${encodeURIComponent(harf)}`);
      if (reducedMotion || !animate) {
        glyph.textContent = harf;
      } else {
        glyph.classList.add('is-swapping');
        setTimeout(() => {
          glyph.textContent = harf;
          glyph.classList.remove('is-swapping');
        }, 180);
      }
      try {
        const data = await loadIndex();
        if (active !== harf) return;
        const items = data[harf] || [];
        count.textContent = `${toArDigits(items.length)} ${items.length === 1 ? 'نصّ' : items.length <= 10 ? 'نصوص' : 'نصّاً'}، الأكثر قراءةً أوّلاً`;
        list.innerHTML = items
          .slice(0, 6)
          .map((t) => `<li><a href="${esc(t.u)}">${esc(t.t)}</a><span>${esc(t.a)}، ${esc(t.y)}</span></li>`)
          .join('');
      } catch {
        if (active !== harf) return;
        count.textContent = 'تعذّر تحميل القائمة. افتح الأرشيف لترى نصوص هذا الحرف.';
        list.innerHTML = '';
      }
    };

    keys.forEach((k) =>
      k.addEventListener('click', () => {
        userInteracted = true;
        select(k.dataset.harf);
      }),
    );
    randomBtn?.addEventListener('click', () => {
      userInteracted = true;
      const pool = keys.filter((k) => k.dataset.harf !== active && Number(k.dataset.count) > 0);
      if (!pool.length) return;
      select(pool[Math.floor(Math.random() * pool.length)].dataset.harf);
    });

    const nonEmptyKeys = keys.filter((k) => Number(k.dataset.count) > 0);
    if (nonEmptyKeys.length) {
      const initialHarf = nonEmptyKeys[Math.floor(Math.random() * nonEmptyKeys.length)].dataset.harf;
      loadIndex()
        .then(() => {
          if (!userInteracted && initialHarf !== active) select(initialHarf, false);
        })
        .catch(() => {});
    }
  }

  // 6. Most read: the preview follows the title under the pointer or the focus.
  const mr = document.querySelector('[data-mr]');
  if (mr) {
    const items = [...mr.querySelectorAll('[data-mr-item]')];
    const previews = [...mr.querySelectorAll('[data-mr-preview]')];
    const activate = (i) => {
      items.forEach((it, n) => it.classList.toggle('is-active', n === i));
      previews.forEach((p, n) => p.classList.toggle('is-active', n === i));
    };
    items.forEach((it, i) => {
      it.addEventListener('pointerenter', () => activate(i));
      it.addEventListener('focusin', () => activate(i));
    });
  }

  // 7. Archive: search, section, year, order and first letter.
  const archiveControls = document.querySelector('[data-archive-controls]');
  const archiveList = document.querySelector('[data-archive-list]');
  const archiveStatus = document.querySelector('[data-archive-status]');
  if (archiveControls && archiveList) {
    const searchInput = document.getElementById('search-input');
    const catSelect = document.getElementById('cat-select');
    const yearSelect = document.getElementById('year-select');
    const sortSelect = document.getElementById('sort-select');
    const harfButtons = [...archiveControls.querySelectorAll('[data-harf-filter]')];
    let harf = 'all';

    const normalizeAr = (str) =>
      String(str || '')
        .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
        .replace(/[أإآ]/g, 'ا')
        .replace(/ة/g, 'ه')
        .replace(/ى/g, 'ي')
        .toLowerCase()
        .trim();

    let indexData = null;

    const renderRows = (items) => {
      const shown = items.slice(0, 80);
      archiveStatus.textContent =
        items.length === 0
          ? 'لا نصوص تطابق هذا البحث. جرّب كلمة أقصر أو أزل أحد المرشّحات.'
          : `${toArDigits(items.length)} ${items.length === 1 ? 'نصّ' : items.length <= 10 ? 'نصوص' : 'نصّاً'}${items.length > 80 ? '، تظهر أوّل ٨٠ منها' : ''}.`;
      archiveList.innerHTML = shown
        .map(
          (p) => `
      <article class="row">
        <h3 class="row-title"><a href="${esc(p.permalink)}">${esc(p.title)}</a></h3>
        <p class="row-excerpt">${esc(p.excerpt)}</p>
        <p class="row-meta">
          <a href="${esc(withBase(`/author/${p.authorSlug}/`))}">${esc(p.author)}</a>
          ${p.cats[0] ? `<span>${esc(p.cats[0].name)}</span>` : ''}
          <time datetime="${esc(p.date)}">${esc(p.dateArabic)}</time>
          ${p.views > 0 ? `<span>${toArDigits(p.views.toLocaleString('en-US'))} قراءة</span>` : ''}
        </p>
      </article>`,
        )
        .join('');
    };

    const applyFilters = async () => {
      if (!indexData) {
        const res = await fetch(withBase('/assets/search-index.json'));
        indexData = await res.json();
      }
      const q = normalizeAr(searchInput.value);
      const cat = catSelect.value;
      const yr = yearSelect.value;
      const sort = sortSelect.value;

      let out = indexData.filter((p) => {
        if (cat !== 'all' && !p.cats.some((c) => c.slug === cat)) return false;
        if (yr !== 'all' && p.year !== yr) return false;
        if (harf !== 'all' && p.harf !== harf) return false;
        if (q && !p.searchBlob.includes(q)) return false;
        return true;
      });

      if (sort === 'oldest') out = [...out].sort((a, b) => a.date.localeCompare(b.date));
      else if (sort === 'views') out = [...out].sort((a, b) => b.views - a.views);
      else if (sort === 'comments') out = [...out].sort((a, b) => b.comments - a.comments);

      const params = new URLSearchParams();
      if (searchInput.value.trim()) params.set('q', searchInput.value.trim());
      if (cat !== 'all') params.set('cat', cat);
      if (yr !== 'all') params.set('year', yr);
      if (harf !== 'all') params.set('harf', harf);
      if (sort !== 'newest') params.set('sort', sort);
      const qs = params.toString();
      window.history.replaceState(null, '', qs ? `?${qs}` : window.location.pathname);

      renderRows(out);
    };

    const setHarf = (value) => {
      harf = value;
      harfButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.harfFilter === value)));
    };

    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.has('q')) searchInput.value = urlParams.get('q') || '';
    if (urlParams.has('cat')) catSelect.value = urlParams.get('cat') || 'all';
    if (urlParams.has('year')) yearSelect.value = urlParams.get('year') || 'all';
    if (urlParams.has('sort')) sortSelect.value = urlParams.get('sort') || 'newest';
    if (urlParams.has('harf')) setHarf(urlParams.get('harf') || 'all');
    if (urlParams.toString()) applyFilters();

    searchInput.addEventListener('input', applyFilters);
    catSelect.addEventListener('change', applyFilters);
    yearSelect.addEventListener('change', applyFilters);
    sortSelect.addEventListener('change', applyFilters);
    harfButtons.forEach((b) =>
      b.addEventListener('click', () => {
        setHarf(b.dataset.harfFilter);
        applyFilters();
      }),
    );
  }

  // 8. Reading: type size for the text, and night reading for the whole site.
  const postBody = document.querySelector('[data-post-body]');
  if (postBody) {
    let fontSize = Number(localStorage.getItem('resheh-font-px') || 23);
    const applyFont = () => postBody.style.setProperty('--reader-font-size', `${fontSize}px`);
    applyFont();
    document.querySelector('[data-font-inc]')?.addEventListener('click', () => {
      fontSize = Math.min(30, fontSize + 2);
      localStorage.setItem('resheh-font-px', String(fontSize));
      applyFont();
    });
    document.querySelector('[data-font-dec]')?.addEventListener('click', () => {
      fontSize = Math.max(17, fontSize - 2);
      localStorage.setItem('resheh-font-px', String(fontSize));
      applyFont();
    });
  }

  const themeBtns = [...document.querySelectorAll('[data-theme-toggle]')];
  if (themeBtns.length) {
    const syncThemeButtons = () => {
      const night = root.classList.contains('night');
      themeBtns.forEach((btn) => {
        if (btn.hasAttribute('data-theme-label')) {
          btn.textContent = night ? 'القراءة النّهاريّة' : 'القراءة الليليّة';
        } else {
          btn.setAttribute('aria-label', night ? 'التّبديل إلى الوضع النّهاري' : 'التّبديل إلى الوضع اللّيلي');
          btn.setAttribute('title', night ? 'الوضع النّهاري' : 'الوضع اللّيلي');
        }
        btn.setAttribute('aria-pressed', String(night));
      });
    };
    syncThemeButtons();
    themeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        root.classList.toggle('night');
        try {
          localStorage.setItem('resheh-reading-night', root.classList.contains('night') ? '1' : '0');
        } catch {}
        syncThemeButtons();
      });
    });
  }

  // 9. Scroll to top reliably from any page, regardless of sticky header positioning.
  document.querySelectorAll('[data-scroll-top]').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
      if (window.location.hash === '#top') {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }
    });
  });

  // 10. Launch film: YouTube loads only once the poster is pressed.
  document.querySelectorAll('[data-film]').forEach((frame) => {
    const poster = frame.querySelector('.film-poster');
    poster?.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      const iframe = document.createElement('iframe');
      iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(frame.dataset.film)}?autoplay=1&rel=0`;
      iframe.title = 'شريط إطلاق ريشة';
      iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      iframe.allowFullscreen = true;
      iframe.referrerPolicy = 'strict-origin-when-cross-origin';
      frame.replaceChildren(iframe);
      iframe.focus();
    });
  });
})();
