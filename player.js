/* =============================================
   HOT ANIME — مشغل الفيديو
   - HTML5 Video + HLS.js (بث تكيفي عند توفره)
   - اختيار الجودة، حفظ الموضع، الترجمة، ملء الشاشة
   - التعامل مع انقطاع الشبكة دون إعادة تحميل الصفحة
============================================= */

const Player = (() => {
  const $ = id => document.getElementById(id);
  const video = $('video'), spinner = $('spinner'), errorBox = $('playerError'),
        errorText = $('errorText'), bigPlay = $('bigPlay'), controls = $('controls'),
        seekBar = $('seekBar'), seekProgress = $('seekProgress'), seekBuffer = $('seekBuffer'),
        curTime = $('curTime'), durTime = $('durTime'),
        playBtn = $('playBtn'), playIcon = $('playIcon'), pauseIcon = $('pauseIcon'),
        muteBtn = $('muteBtn'), volIcon = $('volIcon'), mutedIcon = $('mutedIcon'),
        volSlider = $('volSlider'), fsBtn = $('fsBtn'), qualityBtn = $('qualityBtn'),
        qualityMenu = $('qualityMenu'), ccBtn = $('ccBtn'),
        epPrevBtn = $('epPrevBtn'), epNextBtn = $('epNextBtn');

  const LS = {
    get: (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } },
    set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
  };

  let hls = null;
  let state = { anime: null, episode: null, quality: null, seekDragging: false, hideTimer: null, retryCount: 0 };
  const MAX_RETRY = 3;

  const QUALITY_RANK = { '360p': 1, '480p': 2, '720p': 3, '1080p': 4 };

  /* ---------- الإعدادات ---------- */
  function settings() {
    return {
      defaultQuality: LS.get('ha_quality', 'auto'),
      saveData: LS.get('ha_save_data', false),
      autoNext: LS.get('ha_autonext', true)
    };
  }

  /* ---------- فتح المشغل ---------- */
  function open(anime, episode) {
    state.anime = anime;
    state.episode = episode;
    state.retryCount = 0;
    $('playerModal').hidden = false;
    document.body.style.overflow = 'hidden';
    $('playerTitle').textContent = anime.title + ' — الحلقة ' + episode.number;
    $('playerMeta').textContent = episode.title || '';
    errorBox.hidden = true;
    bigPlay.classList.remove('hidden');
    if (!(window.history.state && window.history.state.player)) window.history.pushState({ player: true }, '');
    loadEpisode();
    saveHistory();
    updateEpButtons(anime.episodes.findIndex(e => e.id === episode.id), anime.episodes.length);
  }

  function close() {
    savePosition();
    destroyHls();
    video.pause();
    video.removeAttribute('src');
    video.load();
    $('playerModal').hidden = true;
    document.body.style.overflow = '';
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }

  /* ---------- تحميل الحلقة ---------- */
  function loadEpisode() {
    destroyHls();
    video.removeAttribute('src');
    while (video.firstChild) video.removeChild(video.firstChild);
    spinner.hidden = false;
    errorBox.hidden = true;
    bigPlay.classList.add('hidden');

    const ep = state.episode;
    const sources = (ep.sources || []).filter(s => s && s.url);

    if (!sources.length) {
      showError('لا تتوفر مصادر تشغيل لهذه الحلقة بعد. أضف المصادر من ملف js/data.js');
      spinner.hidden = true;
      bigPlay.classList.add('hidden');
      return;
    }

    const src = pickSource(sources);
    attachSubtitle(ep);

    if (src.type === 'hls' || src.url.includes('.m3u8')) {
      if (window.Hls && Hls.isSupported()) {
        hls = new Hls({
          maxBufferLength: 30,
          maxMaxBufferLength: 60,
          capLevelToPlayerSize: true, // ABR: تقييد الجودة حسب حجم الشاشة
          startLevel: settings().saveData ? 0 : -1
        });
        hls.loadSource(src.url);
        hls.attachMedia(video);
        hls.on(Hls.Events.MANIFEST_PARSED, () => {
          setupHlsQualities();
          resumePosition();
          video.play().catch(() => { bigPlay.classList.remove('hidden'); });
        });
        hls.on(Hls.Events.ERROR, (_, data) => {
          if (!data.fatal) return;
          if (data.type === Hls.ErrorTypes.NETWORK_ERROR && state.retryCount < MAX_RETRY) {
            state.retryCount++;
            setTimeout(() => hls && hls.startLoad(), 1500 * state.retryCount);
          } else if (data.type === Hls.ErrorTypes.MEDIA_ERROR && state.retryCount < MAX_RETRY) {
            state.retryCount++;
            hls.recoverMediaError();
          } else {
            showError('تعذّر تشغيل الفيديو. تحقق من الاتصال أو جرّب جودة أخرى.');
          }
        });
      } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
        video.src = src.url; // Safari يدعم HLS أصلاً
        video.addEventListener('loadedmetadata', resumePosition, { once: true });
        video.play().catch(() => { bigPlay.classList.remove('hidden'); });
      } else {
        showError('متصفحك لا يدعم بث HLS.');
      }
    } else {
      video.src = src.url;
      video.addEventListener('loadedmetadata', resumePosition, { once: true });
      video.play().catch(() => { bigPlay.classList.remove('hidden'); });
    }
  }

  function pickSource(sources) {
    const s = settings();
    let list = [...sources];
    if (s.saveData) {
      const low = list.filter(x => QUALITY_RANK[x.quality] <= 2);
      if (low.length) list = low;
    }
    if (s.defaultQuality !== 'auto') {
      const exact = list.filter(x => x.quality === s.defaultQuality);
      if (exact.length) return exact[0];
    }
    return list.sort((a, b) => (QUALITY_RANK[a.quality] || 0) - (QUALITY_RANK[b.quality] || 0)).pop();
  }

  /* ---------- الجودة (HLS ABR) ---------- */
  function setupHlsQualities() {
    const levels = hls.levels.map((l, i) => ({
      index: i,
      label: l.height ? l.height + 'p' : 'مستوى ' + (i + 1),
      rank: l.height || 0
    })).sort((a, b) => b.rank - a.rank);

    qualityMenu.innerHTML = '';
    const autoBtn = document.createElement('button');
    autoBtn.textContent = 'تلقائي (ABR)';
    autoBtn.classList.toggle('active', state.quality === null);
    autoBtn.onclick = () => { hls.currentLevel = -1; state.quality = null; qualityBtn.textContent = 'AUTO'; markQuality(autoBtn); };
    qualityMenu.appendChild(autoBtn);

    levels.forEach(lv => {
      const b = document.createElement('button');
      b.textContent = lv.label;
      b.classList.toggle('active', state.quality === lv.index);
      b.onclick = () => { hls.currentLevel = lv.index; state.quality = lv.index; qualityBtn.textContent = lv.label; markQuality(b); };
      qualityMenu.appendChild(b);
    });
    qualityBtn.textContent = 'AUTO';
  }

  function markQuality(activeBtn) {
    qualityMenu.querySelectorAll('button').forEach(b => b.classList.remove('active'));
    activeBtn.classList.add('active');
    qualityMenu.hidden = true;
  }

  /* ---------- الترجمة ---------- */
  function attachSubtitle(ep) {
    if (!ep.subtitle) { ccBtn.classList.add('off'); return; }
    ccBtn.classList.remove('off');
    const track = document.createElement('track');
    track.kind = 'subtitles';
    track.label = 'العربية';
    track.srclang = 'ar';
    track.src = ep.subtitle;
    track.default = true;
    video.appendChild(track);
  }
  ccBtn.onclick = () => {
    const t = video.textTracks[0];
    if (!t) return;
    t.mode = t.mode === 'showing' ? 'hidden' : 'showing';
    ccBtn.classList.toggle('off', t.mode !== 'showing');
  };

  /* ---------- حفظ واستئناف الموضع ---------- */
  const posKey = () => 'ha_pos_' + state.episode.id;
  function savePosition() {
    if (!state.episode || !video.duration || video.duration === Infinity) return;
    if (video.currentTime > 10 && video.currentTime < video.duration - 5) {
      LS.set(posKey(), video.currentTime);
    } else if (video.currentTime >= video.duration - 5) {
      try { localStorage.removeItem(posKey()); } catch {}
    }
  }
  function resumePosition() {
    const saved = LS.get(posKey(), 0);
    if (saved > 5) {
      video.currentTime = saved;
      toastResume();
    }
  }
  function toastResume() {
    const el = document.createElement('div');
    el.textContent = 'تم الاستئناف من آخر نقطة توقفت عندها';
    el.style.cssText = 'position:absolute;top:14px;right:14px;background:rgba(10,10,10,.85);padding:8px 14px;border-radius:10px;font-size:12.5px;font-weight:700;z-index:5;';
    $('playerStage').appendChild(el);
    setTimeout(() => el.remove(), 2500);
  }

  /* ---------- السجل والسجل المشاهد ---------- */
  function saveHistory() {
    const saved = LS.get('ha_history', []);
    const list = Array.isArray(saved) ? saved.filter(Boolean) : [];
    const entry = { animeId: state.anime.id, animeTitle: state.anime.title,
      epId: state.episode.id, epNumber: state.episode.number, epTitle: state.episode.title,
      at: new Date().toISOString() };
    const filtered = list.filter(e => e.epId !== entry.epId);
    filtered.unshift(entry);
    LS.set('ha_history', filtered.slice(0, 100));
    document.dispatchEvent(new CustomEvent('ha:history'));
  }

  /* ---------- الحلقات المجاورة ---------- */
  function siblingEpisode(dir) {
    if (!state.anime) return;
    const eps = state.anime.episodes;
    const i = eps.findIndex(e => e.id === state.episode.id);
    const next = eps[i + dir];
    if (!next) return;
    savePosition();
    state.episode = next;
    $('playerTitle').textContent = state.anime.title + ' — الحلقة ' + next.number;
    $('playerMeta').textContent = next.title || '';
    saveHistory();
    loadEpisode();
    updateEpButtons(i + dir, eps.length);
  }
  function updateEpButtons(idx, total) {
    epPrevBtn.classList.toggle('off', idx <= 0);
    epNextBtn.classList.toggle('off', idx >= total - 1);
  }

  /* ---------- واجهة التحكم ---------- */
  function togglePlay() { video.paused ? video.play().catch(() => {}) : video.pause(); }
  playBtn.onclick = togglePlay;
  bigPlay.onclick = togglePlay;
  video.onclick = () => { controls.classList.contains('hidden-ui') ? showControls() : hideControlsSoon(); };

  video.onplay = () => { playIcon.toggleAttribute('hidden', true); pauseIcon.toggleAttribute('hidden', false); bigPlay.classList.add('hidden'); showControls(); };
  video.onpause = () => { playIcon.toggleAttribute('hidden', false); pauseIcon.toggleAttribute('hidden', true); bigPlay.classList.remove('hidden'); showControls(); };
  video.onwaiting = () => { spinner.hidden = false; };
  video.onplaying = () => { spinner.hidden = true; errorBox.hidden = true; state.retryCount = 0; };
  video.onerror = () => {
    if (!video.getAttribute('src')) return;
    showError('تعذّر تحميل الفيديو. قد يكون المصدر غير متاح أو الرابط بحاجة إلى تحديث.');
  };

  // استعادة تلقائية بعد انقطاع مؤقت للشبكة (MP4)
  video.addEventListener('stalled', () => { spinner.hidden = false; });
  video.addEventListener('canplay', () => { spinner.hidden = true; });

  const fmt = t => {
    if (!isFinite(t)) return '0:00';
    t = Math.floor(t);
    const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
    return (h ? h + ':' : '') + String(h ? m : m).padStart(h ? 2 : 1, '0') + ':' + String(s).padStart(2, '0');
  };
  video.ontimeupdate = () => {
    if (!state.seekDragging && isFinite(video.duration)) {
      seekProgress.style.width = (video.currentTime / video.duration * 100) + '%';
    }
    curTime.textContent = fmt(video.currentTime);
    durTime.textContent = fmt(video.duration);
    if (video.buffered.length && isFinite(video.duration)) {
      seekBuffer.style.width = (video.buffered.end(video.buffered.length - 1) / video.duration * 100) + '%';
    }
  };

  // سحب شريط التقدم (لمس وماوس)
  function seekTo(clientX) {
    if (!isFinite(video.duration)) return;
    const r = seekBar.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, 1 - (clientX - r.left) / r.width)); // RTL
    video.currentTime = ratio * video.duration;
    seekProgress.style.width = (ratio * 100) + '%';
  }
  seekBar.addEventListener('pointerdown', e => {
    state.seekDragging = true;
    seekBar.setPointerCapture(e.pointerId);
    seekTo(e.clientX);
  });
  seekBar.addEventListener('pointermove', e => { if (state.seekDragging) seekTo(e.clientX); });
  seekBar.addEventListener('pointerup', () => { state.seekDragging = false; savePosition(); });

  $('back10').onclick = () => { video.currentTime = Math.max(0, video.currentTime - 10); };
  $('fwd10').onclick = () => { video.currentTime = Math.min(video.duration || 0, video.currentTime + 10); };

  // الصوت
  volSlider.oninput = () => { video.volume = +volSlider.value; video.muted = video.volume === 0; syncMuteIcon(); };
  muteBtn.onclick = () => { video.muted = !video.muted; syncMuteIcon(); };
  function syncMuteIcon() {
    const muted = video.muted || video.volume === 0;
    volIcon.toggleAttribute('hidden', muted); mutedIcon.toggleAttribute('hidden', !muted);
  }

  // ملء الشاشة
  fsBtn.onclick = () => {
    const stage = $('playerStage');
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else if (stage.requestFullscreen) stage.requestFullscreen();
    else if (video.webkitEnterFullscreen) video.webkitEnterFullscreen(); // iOS
  };

  // الجودة
  qualityBtn.onclick = e => { e.stopPropagation(); qualityMenu.hidden = !qualityMenu.hidden; };
  document.addEventListener('click', e => {
    if (!qualityMenu.hidden && !qualityMenu.contains(e.target) && e.target !== qualityBtn) qualityMenu.hidden = true;
  });

  // الحلقة التالية تلقائياً
  video.onended = () => {
    savePosition();
    if (settings().autoNext) {
      const eps = state.anime.episodes;
      const i = eps.findIndex(e => e.id === state.episode.id);
      if (i < eps.length - 1) siblingEpisode(1);
    }
  };

  epPrevBtn.onclick = () => siblingEpisode(-1);
  epNextBtn.onclick = () => siblingEpisode(1);

  // زر الإغلاق وزر الرجوع في الهاتف يغلقان المشغل دون مغادرة الصفحة
  $('playerClose').onclick = () => window.history.state && window.history.state.player ? window.history.back() : close();
  window.addEventListener('popstate', () => { if (!$('playerModal').hidden) close(); });
  $('retryBtn').onclick = () => { state.retryCount = 0; loadEpisode(); };

  // إخفاء أدوات التحكم تلقائياً
  function showControls() {
    controls.classList.remove('hidden-ui');
    clearTimeout(state.hideTimer);
    state.hideTimer = setTimeout(hideControlsSoon, 3200);
  }
  function hideControlsSoon() {
    if (video.paused) return;
    controls.classList.add('hidden-ui');
  }
  showControls();

  function showError(msg) {
    errorText.textContent = msg;
    errorBox.hidden = false;
    spinner.hidden = true;
  }

  // حفظ الموضع عند إغلاق التبويب
  window.addEventListener('beforeunload', () => { if (!$('playerModal').hidden) savePosition(); });

  // مراقبة حالة الشبكة
  const netToast = $('netToast');
  window.addEventListener('offline', () => {
    netToast.hidden = false;
    if (!$('playerModal').hidden) video.pause();
  });
  window.addEventListener('online', () => {
    netToast.hidden = true;
    if (!$('playerModal').hidden && errorBox.hidden) video.play().catch(() => {});
  });

  function destroyHls() {
    if (hls) { hls.destroy(); hls = null; }
    state.quality = null;
    qualityMenu.hidden = true;
  }

  // زر الرجوع في الهاتف يغلق المشغل
  window.addEventListener('hashchange', () => { if (!$('playerModal').hidden) close(); });

  return { open, close };
})();
