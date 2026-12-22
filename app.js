/* =============================================
   HOT ANIME — منطق التطبيق الرئيسي
   توجيه Hash بسيط + صفحات + بحث + مفضلة + سجل
============================================= */

(() => {
  const $ = s => document.querySelector(s);
  const view = $('#view');
  const DATA = HOT_ANIME_DATA; // const لا يُضاف إلى window

  const LS = {
    get: (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } },
    set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
    del: k => { try { localStorage.removeItem(k); } catch {} }
  };

  /* ---------- أدوات مساعدة ---------- */
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  const getAnime = id => DATA.animes.find(a => a.id === id);
  const asList = v => Array.isArray(v) ? v : [];
  const favList = () => asList(LS.get('ha_favs', []));
  const isFav = id => favList().includes(id);
  function toggleFav(id, btn) {
    let f = favList();
    if (f.includes(id)) { f = f.filter(x => x !== id); btn && (btn.innerHTML = favIcon(false)); }
    else { f.push(id); btn && (btn.innerHTML = favIcon(true)); }
    LS.set('ha_favs', f);
  }
  const favIcon = on => `<svg viewBox="0 0 24 24" style="width:18px;height:18px"><path d="M12 21C7 16.5 3 13 3 8.8 3 6 5.2 4 7.8 4c1.7 0 3.2.8 4.2 2.1C13 4.8 14.5 4 16.2 4 18.8 4 21 6 21 8.8c0 4.2-4 7.7-9 12.2z" fill="${on ? '#e63946' : 'none'}" stroke="${on ? '#e63946' : 'currentColor'}" stroke-width="2" stroke-linejoin="round"/></svg>`;

  // لون ثابت لكل أنمي، يظهر عند غياب صورة الغلاف أو فشلها
  const hue = a => [355, 265, 28, 215, 168, 325][Math.max(0, DATA.animes.indexOf(a)) % 6];
  const img = a => a.cover ? `<img src="${esc(a.cover)}" alt="" loading="lazy" decoding="async" >` : '';
  const thumb = a => `<div class="card-thumb" style="--h:${hue(a)}"><span class="thumb-fallback" data-letter="${esc(a.title[0])}">${esc(a.title)}</span>${img(a)}</div>`;
  const posterCard = a => `
    <article class="card" data-anime-link="${a.id}" tabindex="0" role="button" aria-label="${esc(a.title)}">
      ${thumb(a)}
      <div class="card-body"><div class="card-title">${esc(a.title)}</div>
      <div class="card-sub">${a.episodes.length} حلقة</div></div>
    </article>`;

  function allEpisodes() {
    const out = [];
    DATA.animes.forEach(a => a.episodes.forEach(e => out.push({ anime: a, ep: e })));
    return out.sort((x, y) => new Date(y.ep.date || 0) - new Date(x.ep.date || 0));
  }

  const epCard = ({ anime, ep }) => `
    <article class="card" data-anime="${anime.id}" data-ep="${ep.id}" tabindex="0" role="button" aria-label="${esc(anime.title)} الحلقة ${ep.number}">
      <div class="card-thumb" style="--h:${hue(anime)}">
        <span class="thumb-fallback" data-letter="${ep.number}"></span>${img(anime)}
        ${isNew(ep.date) ? '<span class="badge">جديد</span>' : ''}
        <span class="badge ep">حلقة ${ep.number}</span>
      </div>
      <div class="card-body"><div class="card-title">${esc(anime.title)}</div>
      <div class="card-sub">${esc(ep.title || '')}</div></div>
    </article>`;

  function isNew(dateStr) {
    if (!dateStr) return false;
    return (Date.now() - new Date(dateStr)) < 7 * 864e5;
  }
  function formatDate(d) {
    try { return new Date(d).toLocaleDateString('ar', { day: 'numeric', month: 'long', year: 'numeric' }); }
    catch { return d; }
  }
  const emptyState = msg => `<div class="empty-state">
    <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.5" fill="none"/><path d="M9 9l6 6M15 9l-6 6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
    <p>${msg}</p></div>`;

  /* ---------- الصفحات ---------- */
  const pages = {

    /* — الرئيسية — */
    home() {
      const f = DATA.animes[0];
      const seen = new Set();
      const resume = asList(LS.get('ha_history', [])).map(h => {
        const anime = h && getAnime(h.animeId), ep = anime && anime.episodes.find(x => x.id === h.epId);
        if (!ep || !(ep.sources || []).length || seen.has(anime.id)) return null;
        seen.add(anime.id);
        return { anime, ep };
      }).filter(Boolean).slice(0, 10);
      const row = (title, list, href) => list.length ? `
        <div class="section-head"><h2 class="section-title">${title}</h2>${href ? `<a href="${href}">عرض الكل</a>` : ''}</div>
        <div class="hscroll">${list.map(posterCard).join('')}</div>` : '';
      view.innerHTML = `
        <section class="hero" style="--h:${hue(f)}">
          ${f.cover ? img(f) : `<span class="hero-letter" aria-hidden="true">${esc(f.title[0])}</span>`}
          <div class="hero-body">
            <h1>${esc(f.title)}</h1>
            <p class="hero-meta">${esc(f.categories.join('، '))}</p>
            <p class="hero-desc">${esc(f.description)}</p>
            <div class="hero-actions">
              <button class="btn btn-red" data-anime="${f.id}" data-ep="${f.episodes[0].id}">ابدأ المشاهدة</button>
              <a class="btn btn-ghost" href="#/anime/${f.id}">التفاصيل</a>
            </div>
          </div>
        </section>
        ${resume.length ? `<h2 class="section-title">تابع المشاهدة</h2><div class="hscroll wide">${resume.map(epCard).join('')}</div>` : ''}
        <h2 class="section-title">آخر الحلقات</h2>
        <div class="hscroll wide">${allEpisodes().slice(0, 15).map(epCard).join('')}</div>
        ${row('كل الأنميات', DATA.animes, '#/animes')}
        ${['أكشن', 'دراما', 'فانتازيا'].map(c => row(c, DATA.animes.filter(a => a.categories.includes(c)), '#/category/' + encodeURIComponent(c))).join('')}`;
    },

    animes() {
      view.innerHTML = `<h2 class="section-title">جميع الأنميات</h2>
        <div class="grid">${DATA.animes.map(posterCard).join('')}</div>`;
    },

    /* — التصنيفات — */
    categories(param) {
      if (param) return pages.categoryAnimes(param);
      view.innerHTML = `
        <h2 class="section-title">التصنيفات</h2>
        <div class="chips">${DATA.categories.map(c => `
          <a class="chip" href="#/category/${encodeURIComponent(c)}">${esc(c)}</a>`).join('')}</div>`;
    },

    categoryAnimes(cat) {
      const list = DATA.animes.filter(a => a.categories.includes(cat));
      view.innerHTML = `
        <h2 class="section-title">${esc(cat)}</h2>
        ${list.length ? `<div class="grid">${list.map(posterCard).join('')}</div>`
        : emptyState('لا توجد أنميات في هذا التصنيف حالياً')}`;
    },

    /* — تفاصيل الأنمي — */
    detail(id) {
      const a = getAnime(id);
      if (!a) { view.innerHTML = emptyState('الأنمي غير موجود'); return; }
      const watched = asList(LS.get('ha_watched', []));
      view.innerHTML = `
        <section class="hero" style="--h:${hue(a)}">
          ${a.cover ? img(a) : `<span class="hero-letter" aria-hidden="true">${esc(a.title[0])}</span>`}
          <div class="hero-body"><h1>${esc(a.title)}</h1></div>
        </section>
        <div class="detail-info">
          <div class="detail-meta">
            ${a.year ? `<span class="tag">${a.year}</span>` : ''}
            <span class="tag red">${a.seasons || 1} ${a.seasons > 1 ? 'مواسم' : 'موسم'}</span>
            <span class="tag">${a.episodes.length} حلقة</span>
            ${a.categories.map(c => `<a class="tag" href="#/category/${encodeURIComponent(c)}">${esc(c)}</a>`).join('')}
          </div>
          <p class="detail-desc">${esc(a.description || 'لا يوجد وصف.')}</p>
        </div>
        <div class="detail-actions">
          ${a.episodes.length ? `<button class="btn btn-red" data-anime="${a.id}" data-ep="${a.episodes[0].id}">شاهد الحلقة ${a.episodes[0].number}</button>` : ''}
          <button class="btn btn-ghost" id="favBtn">${favIcon(isFav(a.id))} ${isFav(a.id) ? 'في المفضلة' : 'أضف إلى المفضلة'}</button>
        </div>
        <h2 class="section-title">الحلقات</h2>
        <div class="ep-list" style="--h:${hue(a)}">${a.episodes.map(e => `
          <div class="ep-item ${watched.includes(e.id) ? 'watched' : ''}" data-anime="${a.id}" data-ep="${e.id}" tabindex="0" role="button">
            <span class="ep-num">${e.number}</span>
            <span class="ep-info">
              <span class="ep-name">${esc(e.title || 'الحلقة ' + e.number)}</span>
              <span class="ep-sub">${e.date ? formatDate(e.date) : ''}${e.subtitle ? ' • مترجمة' : ''}${(e.sources || []).length ? ' • ' + (e.sources || []).map(s => s.quality).join(' / ') : ''}</span>
            </span>
            ${watched.includes(e.id) ? '<span class="watched-dot"></span>' : ''}
            <span class="ep-play"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="currentColor"/></svg></span>
          </div>`).join('')}</div>`;

      $('#favBtn').onclick = ev => {
        toggleFav(a.id);
        ev.currentTarget.innerHTML = favIcon(isFav(a.id)) + (isFav(a.id) ? ' في المفضلة' : ' أضف إلى المفضلة');
      };
    },

    /* — المفضلة — */
    favorites() {
      const list = favList().map(getAnime).filter(Boolean);
      view.innerHTML = `
        <h2 class="section-title">المفضلة</h2>
        ${list.length ? `<div class="grid">${list.map(posterCard).join('')}</div>`
        : emptyState('قائمتك المفضلة فارغة — أضف أنميات من صفحة التفاصيل')}`;
    },

    /* — سجل المشاهدة — */
    history() {
      // لا نعرض من التخزين إلا ما يطابق حلقة موجودة في البيانات
      const hist = asList(LS.get('ha_history', [])).map(h => {
        const a = h && getAnime(h.animeId), e = a && a.episodes.find(x => x.id === h.epId);
        return e && { animeId: a.id, animeTitle: a.title, epId: e.id, epNumber: e.number, epTitle: e.title, at: h.at };
      }).filter(Boolean);
      view.innerHTML = `
        <h2 class="section-title">سجل المشاهدة</h2>
        ${hist.length ? `<div class="ep-list">${hist.map(h => `
          <div class="ep-item" data-anime="${h.animeId}" data-epnum="${h.epId}" tabindex="0" role="button">
            <span class="ep-num">${h.epNumber}</span>
            <span class="ep-info">
              <span class="ep-name">${esc(h.animeTitle)} — ${esc(h.epTitle || 'الحلقة ' + h.epNumber)}</span>
              <span class="ep-sub">${formatDate(h.at)}</span>
            </span>
            <span class="ep-play"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="currentColor"/></svg></span>
          </div>`).join('')}</div>`
        : emptyState('لم تشاهد أي حلقة بعد')}`;
    },

    /* — البحث — */
    search() {
      view.innerHTML = `
        <h2 class="section-title">البحث</h2>
        <div class="search-box">
          <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7" stroke="currentColor" stroke-width="2" fill="none"/><path d="M21 21l-4.3-4.3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
          <input type="search" id="searchInput" placeholder="ابحث عن أنمي، حلقة، أو تصنيف…" autocomplete="off">
        </div>
        <div id="searchResults"><div class="empty-state"><p>اكتب للبحث في ${DATA.animes.length} أنمي</p></div></div>`;

      const input = $('#searchInput'), results = $('#searchResults');
      let t;
      input.addEventListener('input', () => {
        clearTimeout(t);
        t = setTimeout(() => runSearch(input.value.trim()), 180);
      });
      setTimeout(() => input.focus(), 250);

      function runSearch(q) {
        if (!q) { results.innerHTML = `<div class="empty-state"><p>اكتب للبحث في ${DATA.animes.length} أنمي</p></div>`; return; }
        const ql = q.toLowerCase();
        const animeHits = DATA.animes.filter(a =>
          a.title.toLowerCase().includes(ql) ||
          a.categories.some(c => c.includes(q)));
        const epHits = allEpisodes().filter(({ anime, ep }) =>
          (ep.title || '').toLowerCase().includes(ql) ||
          (anime.title.toLowerCase().includes(ql)));

        let html = '';
        if (animeHits.length) {
          html += `<h2 class="section-title">أنميات</h2><div class="grid">${animeHits.map(posterCard).join('')}</div>`;
        }
        if (epHits.length) {
          html += `<h2 class="section-title">حلقات</h2><div class="hscroll">${epHits.slice(0, 20).map(epCard).join('')}</div>`;
        }
        results.innerHTML = html || emptyState('لا توجد نتائج مطابقة لـ «' + esc(q) + '»');
      }
    },

    /* — الإعدادات — */
    settings() {
      const s = {
        quality: LS.get('ha_quality', 'auto'),
        autonext: LS.get('ha_autonext', true),
        saveData: LS.get('ha_save_data', false)
      };
      const toggle = (key, val) => LS.set(key, val);
      view.innerHTML = `
        <h2 class="section-title">الإعدادات</h2>
        <div class="settings-list">

          <div class="setting-row">
            <div><div class="s-label">جودة الفيديو الافتراضية</div>
            <div class="s-desc">تُستخدم عند فتح أي حلقة جديدة</div></div>
            <select id="setQuality">
              <option value="auto" ${s.quality === 'auto' ? 'selected' : ''}>تلقائي</option>
              <option value="360p" ${s.quality === '360p' ? 'selected' : ''}>360p</option>
              <option value="480p" ${s.quality === '480p' ? 'selected' : ''}>480p</option>
              <option value="720p" ${s.quality === '720p' ? 'selected' : ''}>720p</option>
              <option value="1080p" ${s.quality === '1080p' ? 'selected' : ''}>1080p</option>
            </select>
          </div>

          <div class="setting-row">
            <div><div class="s-label">تشغيل الحلقة التالية تلقائياً</div></div>
            <label class="switch"><input type="checkbox" id="setAutonext" ${s.autonext ? 'checked' : ''}><span class="slider"></span></label>
          </div>

          <div class="setting-row">
            <div><div class="s-label">وضع توفير البيانات</div>
            <div class="s-desc">يفضّل الجودات المنخفضة لتوفير استهلاك الإنترنت</div></div>
            <label class="switch"><input type="checkbox" id="setSaveData" ${s.saveData ? 'checked' : ''}><span class="slider"></span></label>
          </div>

          <div class="setting-row">
            <div><div class="s-label">مسح سجل المشاهدة</div>
            <div class="s-desc">حذف كل الحلقات المسجّلة ومواضع التوقف</div></div>
            <button class="btn btn-ghost" id="clearHistory">مسح</button>
          </div>

          <div class="setting-row">
            <div><div class="s-label">مسح المفضلة</div>
            <div class="s-desc">إزالة كل الأنميات من قائمتك المفضلة</div></div>
            <button class="btn btn-ghost" id="clearFavs">مسح</button>
          </div>
        </div>`;

      $('#setQuality').onchange = e => toggle('ha_quality', e.target.value);
      $('#setAutonext').onchange = e => toggle('ha_autonext', e.target.checked);
      $('#setSaveData').onchange = e => toggle('ha_save_data', e.target.checked);
      $('#clearHistory').onclick = e => {
        if (confirm('هل تريد حقاً مسح سجل المشاهدة بالكامل؟')) {
          try { Object.keys(localStorage).filter(k => k.startsWith('ha_pos_')).forEach(LS.del); } catch {}
          LS.del('ha_history'); LS.del('ha_watched');
          e.target.textContent = 'تم المسح';
        }
      };
      $('#clearFavs').onclick = e => {
        if (confirm('هل تريد حقاً مسح المفضلة؟')) {
          LS.del('ha_favs');
          e.target.textContent = 'تم المسح';
        }
      };
    },

    /* — حول التطبيق — */
    about() {
      view.innerHTML = `
        <h2 class="section-title">حول التطبيق</h2>
        <div class="detail-info" style="text-align:center;padding-top:30px">
          <svg class="brand-logo" viewBox="0 0 100 100" style="width:80px;height:80px;margin:0 auto 16px">
            <path d="M50 50 L58 8 L50 22 L42 8 Z" fill="#c1121f"/>
            <path d="M50 50 L92 58 L78 50 L92 42 Z" fill="#c1121f"/>
            <path d="M50 50 L42 92 L50 78 L58 92 Z" fill="#c1121f"/>
            <path d="M50 50 L8 42 L22 50 L8 58 Z" fill="#c1121f"/>
            <circle cx="50" cy="50" r="7" fill="#0a0a0a" stroke="#e0e0e0" stroke-width="2"/>
          </svg>
          <h1 style="margin-bottom:4px">HOT <span style="color:var(--red-2)">ANIME</span></h1>
          <p class="detail-desc" style="margin:10px 0 4px">الإصدار 1.0.0</p>
          <p class="detail-desc">تطبيق ويب عربي خفيف لمشاهدة الأنمي، مبني بتقنيات HTML5 و CSS3 و JavaScript خالص. يعمل بالكامل داخل المتصفح دون خادم، ويدعم البث التكيفي HLS وجودات متعددة وحفظ مواضع المشاهدة.</p>
          <p class="detail-desc" style="margin-top:14px;font-size:13px">لإضافة أنميات أو مصادر تشغيل، عدّل ملف <bdo dir="ltr">js/data.js</bdo> — كل مصدر فيديو يجب أن يكون رابطاً قانونياً مصرّحاً باستخدامه.</p>
        </div>`;
    }
  };

  /* ---------- التوجيه ---------- */
  const routes = [
    [/^#?\/?$/, 'home'],
    [/^#\/animes$/, 'animes'],
    [/^#\/categories$/, 'categories'],
    [/^#\/category\/(.+)$/, 'categories'],
    [/^#\/anime\/([\w-]+)$/, 'detail'],
    [/^#\/favorites$/, 'favorites'],
    [/^#\/history$/, 'history'],
    [/^#\/search$/, 'search'],
    [/^#\/settings$/, 'settings'],
    [/^#\/about$/, 'about']
  ];

  function route() {
    const hash = location.hash || '#/';
    closeSidebar();
    window.scrollTo(0, 0);
    for (const [re, page] of routes) {
      const m = hash.match(re);
      if (m) {
        let param = m[1];
        try { param = param && decodeURIComponent(param); } catch { param = undefined; }
        (pages[page] || pages.home)(param);
        markNav(page, param);
        return;
      }
    }
    pages.home();
  }

  function markNav(page, param) {
    document.querySelectorAll('[data-nav]').forEach(a => {
      const key = a.dataset.nav;
      a.classList.toggle('active',
        key === page ||
        (page === 'categories' && key === 'categories') ||
        (page === 'detail' && key === 'animes') ||
        (page === 'home' && key === 'home'));
    });
  }

  /* ---------- القائمة الجانبية ---------- */
  const sidebar = $('#sidebar'), overlay = $('#overlay');
  function openSidebar() { sidebar.classList.add('open'); overlay.classList.add('open'); }
  function closeSidebar() { sidebar.classList.remove('open'); overlay.classList.remove('open'); }
  $('#menuBtn').onclick = openSidebar;
  overlay.onclick = closeSidebar;
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSidebar(); });

  /* ---------- أحداث عامة (تفويض) ---------- */
  view.addEventListener('click', e => {
    const epEl = e.target.closest('[data-anime][data-ep]');
    if (epEl) {
      const anime = getAnime(epEl.dataset.anime);
      const ep = anime && anime.episodes.find(x => x.id === epEl.dataset.ep);
      if (anime && ep) {
        const w = asList(LS.get('ha_watched', []));
        if (!w.includes(ep.id)) LS.set('ha_watched', [...w, ep.id]);
        Player.open(anime, ep);
      }
      return;
    }
    const histEl = e.target.closest('[data-anime][data-epnum]');
    if (histEl) {
      const anime = getAnime(histEl.dataset.anime);
      const ep = anime && anime.episodes.find(x => x.id === histEl.dataset.epnum);
      if (anime && ep) Player.open(anime, ep);
      return;
    }
    const linkEl = e.target.closest('[data-anime-link]');
    if (linkEl) { location.hash = '#/anime/' + linkEl.dataset.animeLink; }
  });

  view.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role="button"]')) {
      e.preventDefault();
      e.target.click();
    }
  });

  window.addEventListener('hashchange', route);
  // صورة غلاف معطوبة: تُحذف ليظهر الملصق البديل
  view.addEventListener('error', e => { if (e.target.tagName === 'IMG') e.target.remove(); }, true);
  route();
})();
