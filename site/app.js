(() => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 1. Hero masked headline reveal on load
  const heroLines = document.querySelectorAll('[data-hero-line]');
  const heroFade = document.querySelector('[data-hero-fade]');
  if (heroLines.length) {
    requestAnimationFrame(() => {
      heroLines.forEach((line, idx) => {
        if (reducedMotion) {
          line.classList.add('is-shown');
          return;
        }
        setTimeout(() => line.classList.add('is-shown'), idx * 110);
      });
      if (heroFade) {
        heroFade.classList.add('is-shown');
      }
    });
  }

  // 2. Subtle scroll-linked hero image depth
  const heroMedia = document.querySelector('[data-hero-media]');
  if (heroMedia && !reducedMotion) {
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = Math.min(window.scrollY, window.innerHeight);
        const progress = y / Math.max(window.innerHeight, 1);
        const scale = 1 + progress * 0.06;
        const shift = progress * 24;
        heroMedia.style.transform = `translate3d(0, ${shift.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;
        ticking = false;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  // 3. Staggered section element reveals
  const revealEls = [...document.querySelectorAll('[data-reveal]')];
  if (revealEls.length) {
    if (reducedMotion || !('IntersectionObserver' in window)) {
      revealEls.forEach((el) => el.classList.add('is-revealed'));
    } else {
      const io = new IntersectionObserver(
        (entries) => {
          let batch = 0;
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const el = entry.target;
            el.style.transitionDelay = `${Math.min(batch * 65, 260)}ms`;
            el.classList.add('is-revealed');
            io.unobserve(el);
            batch++;
          });
        },
        { threshold: 0.12, rootMargin: '0px 0px -32px 0px' },
      );
      revealEls.forEach((el) => io.observe(el));
    }
  }

  // 4. Random post jump button in nav & folio loader
  let folioData = null;
  async function loadFolioData() {
    if (folioData) return folioData;
    const res = await fetch('/assets/folio.json');
    if (!res.ok) throw new Error('Failed to load folio.json');
    folioData = await res.json();
    return folioData;
  }

  document.querySelectorAll('[data-random-post]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        const list = await loadFolioData();
        if (list.length) {
          const pick = list[Math.floor(Math.random() * list.length)];
          window.location.href = pick.url;
        }
      } catch {
        window.location.href = '/archive/';
      }
    });
  });

  // 5. Live Thing: "ورقة من الأرشيف" on homepage
  const folioRoot = document.getElementById('live-folio');
  if (folioRoot) {
    const cardEl = folioRoot.querySelector('[data-folio-card]');
    const metaEl = folioRoot.querySelector('[data-folio-meta]');
    const titleEl = folioRoot.querySelector('[data-folio-title]');
    const excerptEl = folioRoot.querySelector('[data-folio-excerpt]');
    const linkEl = folioRoot.querySelector('[data-folio-link]');
    const nextBtn = folioRoot.querySelector('[data-folio-next]');
    const chips = [...folioRoot.querySelectorAll('[data-folio-cat]')];

    let activeCat = 'all';
    let lastId = null;

    const showRandomFolio = async () => {
      try {
        const list = await loadFolioData();
        const pool = activeCat === 'all' ? list : list.filter((item) => item.catSlug === activeCat);
        const filtered = pool.length > 1 ? pool.filter((item) => item.id !== lastId) : pool;
        if (!filtered.length) return;
        const pick = filtered[Math.floor(Math.random() * filtered.length)];
        lastId = pick.id;

        if (!reducedMotion) {
          cardEl.classList.add('is-swapping');
          await new Promise((r) => setTimeout(r, 180));
        }

        titleEl.textContent = pick.title;
        excerptEl.textContent = pick.excerpt;
        metaEl.textContent = `${pick.author}، ${pick.category}، ${pick.dateArabic}`;
        linkEl.setAttribute('href', pick.url);

        cardEl.classList.remove('is-swapping');
      } catch {
        // Fallback link stays usable
      }
    };

    chips.forEach((chip) => {
      chip.addEventListener('click', () => {
        activeCat = chip.getAttribute('data-folio-cat') || 'all';
        chips.forEach((c) => c.classList.toggle('is-active', c === chip));
        showRandomFolio();
      });
    });

    if (nextBtn) {
      nextBtn.addEventListener('click', showRandomFolio);
    }
  }

  // 6. Archive search & filters (/archive/)
  const archiveControls = document.querySelector('[data-archive-controls]');
  const archiveList = document.querySelector('[data-archive-list]');
  const archiveStatus = document.querySelector('[data-archive-status]');

  if (archiveControls && archiveList) {
    const searchInput = document.getElementById('search-input');
    const catSelect = document.getElementById('cat-select');
    const yearSelect = document.getElementById('year-select');
    const sortSelect = document.getElementById('sort-select');

    const normalizeAr = (str) =>
      String(str || '')
        .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
        .replace(/[أإآ]/g, 'ا')
        .replace(/ة/g, 'ه')
        .replace(/ى/g, 'ي')
        .toLowerCase()
        .trim();

    const toArDigits = (v) => String(v).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);

    const esc = (s) =>
      String(s || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

    let indexData = null;

    const renderRows = (items) => {
      const shown = items.slice(0, 80);
      archiveStatus.textContent =
        items.length === 0
          ? 'لم يُعثر على نصوص مطابقة لبحثك.'
          : `عُثر على ${toArDigits(items.length)} نصّاً${items.length > 80 ? ' (يعرض أوّل ٨٠ نتيجة)' : ''}.`;

      archiveList.innerHTML = shown
        .map(
          (p) => `
        <article class="archive-row">
          <div class="archive-row-main">
            <h3 class="archive-row-title"><a href="${esc(p.permalink)}">${esc(p.title)}</a></h3>
            <p class="archive-row-excerpt">${esc(p.excerpt)}</p>
          </div>
          <div class="archive-row-meta">
            <a href="/author/${esc(p.authorSlug)}/">${esc(p.author)}</a>
            ${p.cats[0] ? `<span>${esc(p.cats[0].name)}</span>` : ''}
            <time datetime="${esc(p.date)}">${esc(p.dateArabic)}</time>
            ${p.views > 0 ? `<span>${toArDigits(p.views.toLocaleString('en-US'))} قراءة</span>` : ''}
          </div>
        </article>`,
        )
        .join('');
    };

    const applyFilters = async () => {
      if (!indexData) {
        const res = await fetch('/assets/search-index.json');
        indexData = await res.json();
      }
      const q = normalizeAr(searchInput.value);
      const cat = catSelect.value;
      const yr = yearSelect.value;
      const sort = sortSelect.value;

      let out = indexData.filter((p) => {
        if (cat !== 'all' && !p.cats.some((c) => c.slug === cat)) return false;
        if (yr !== 'all' && p.year !== yr) return false;
        if (q && !p.searchBlob.includes(q)) return false;
        return true;
      });

      if (sort === 'oldest') {
        out = [...out].sort((a, b) => a.date.localeCompare(b.date));
      } else if (sort === 'views') {
        out = [...out].sort((a, b) => b.views - a.views);
      } else if (sort === 'comments') {
        out = [...out].sort((a, b) => b.comments - a.comments);
      }

      const params = new URLSearchParams();
      if (searchInput.value.trim()) params.set('q', searchInput.value.trim());
      if (cat !== 'all') params.set('cat', cat);
      if (yr !== 'all') params.set('year', yr);
      if (sort !== 'newest') params.set('sort', sort);
      const qs = params.toString();
      window.history.replaceState(null, '', qs ? `?${qs}` : window.location.pathname);

      renderRows(out);
    };

    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.has('q')) searchInput.value = urlParams.get('q') || '';
    if (urlParams.has('cat')) catSelect.value = urlParams.get('cat') || 'all';
    if (urlParams.has('year')) yearSelect.value = urlParams.get('year') || 'all';
    if (urlParams.has('sort')) sortSelect.value = urlParams.get('sort') || 'newest';

    if (urlParams.toString()) {
      applyFilters();
    }

    searchInput.addEventListener('input', applyFilters);
    catSelect.addEventListener('change', applyFilters);
    yearSelect.addEventListener('change', applyFilters);
    sortSelect.addEventListener('change', applyFilters);
  }

  // 7. Article reader controls (font size & night reading mode)
  const articleRoot = document.querySelector('[data-article-root]');
  const postBody = document.querySelector('[data-post-body]');
  if (articleRoot && postBody) {
    let fontSize = Number(localStorage.getItem('resheh-font-px') || 21);
    const applyFont = () => {
      postBody.style.setProperty('--reader-font-size', `${fontSize}px`);
    };
    applyFont();

    if (localStorage.getItem('resheh-reading-night') === '1') {
      articleRoot.classList.add('reading-night');
    }

    const inc = articleRoot.querySelector('[data-font-inc]');
    const dec = articleRoot.querySelector('[data-font-dec]');
    const themeBtn = articleRoot.querySelector('[data-theme-toggle]');

    if (inc) {
      inc.addEventListener('click', () => {
        fontSize = Math.min(28, fontSize + 2);
        localStorage.setItem('resheh-font-px', String(fontSize));
        applyFont();
      });
    }
    if (dec) {
      dec.addEventListener('click', () => {
        fontSize = Math.max(16, fontSize - 2);
        localStorage.setItem('resheh-font-px', String(fontSize));
        applyFont();
      });
    }
    if (themeBtn) {
      const updateLabel = () => {
        const isNight = articleRoot.classList.contains('reading-night');
        themeBtn.textContent = isNight ? 'وضع الورق النّهاري' : 'وضع القراءة الليلي';
      };
      updateLabel();
      themeBtn.addEventListener('click', () => {
        articleRoot.classList.toggle('reading-night');
        localStorage.setItem(
          'resheh-reading-night',
          articleRoot.classList.contains('reading-night') ? '1' : '0',
        );
        updateLabel();
      });
    }
  }
})();
