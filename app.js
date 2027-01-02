(() => {
  'use strict';

  const DATA = window.HAPPY_DATA || { profile: {}, categories: [], repos: [] };
  const repos = Array.isArray(DATA.repos) ? DATA.repos : [];
  const categories = Array.isArray(DATA.categories) ? DATA.categories : [];
  const catMap = Object.fromEntries(categories.map(c => [c.id, c]));

  const profile = DATA.profile || {};
  const repoCount = Number.isFinite(Number(profile.repos)) && Number(profile.repos) > 0 ? Number(profile.repos) : repos.length;
  const starCount = Number.isFinite(Number(profile.stars)) ? Number(profile.stars) : repos.reduce((sum, r) => sum + (Number(r.stars) || 0), 0);
  const forkCount = Number(profile.forks) || 0;
  const dataAsOf = profile.asOf || '';

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const isReduced = () => reducedMotion.matches;

  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const escapeHtml = (str = '') => String(str).replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
  const escapeRegExp = (str = '') => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  const store = {
    get(key, fallback = null) {
      try {
        const v = window.localStorage.getItem(key);
        return v === null ? fallback : v;
      } catch (err) { return fallback; }
    },
    set(key, value) {
      try { window.localStorage.setItem(key, String(value)); } catch (err) {}
    }
  };

  const header = $('#siteHeader');
  const scrollBar = $('#scrollBar');
  const toTopFab = $('#toTopFab');
  const navLinks = $$('.nav-links a');
  const sectionIds = ['now', 'agentic', 'projects', 'toolbox', 'about', 'contact'];
  let scrollTicking = false;

  function onScroll() {
    const y = window.scrollY || document.documentElement.scrollTop || 0;
    if (header) header.classList.toggle('is-scrolled', y > 16);
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const progress = max > 0 ? clamp(y / max, 0, 1) : 0;
    if (scrollBar) scrollBar.style.width = `${progress * 100}%`;
    if (toTopFab) {
      const toolboxEl = document.getElementById('toolbox');
      const fabThreshold = window.innerWidth <= 760 && toolboxEl ? toolboxEl.offsetTop - 120 : 720;
      toTopFab.classList.toggle('is-visible', y > fabThreshold);
      toTopFab.style.setProperty('--deg', `${(progress * 360).toFixed(1)}deg`);
    }

    let active = '';
    for (const id of sectionIds) {
      const el = document.getElementById(id);
      if (el && el.offsetTop - 150 <= y) active = id;
    }
    if (max > 0 && y >= max - 30) active = 'contact';
    navLinks.forEach(a => {
      const isActive = a.dataset.nav === active;
      a.classList.toggle('is-active', isActive);
      if (isActive) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    });
    scrollTicking = false;
  }

  if (toTopFab) {
    toTopFab.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: isReduced() ? 'auto' : 'smooth' });
    });
  }

  window.addEventListener('scroll', () => {
    if (!scrollTicking) {
      scrollTicking = true;
      requestAnimationFrame(onScroll);
    }
  }, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  onScroll();

  const menuToggle = $('#menuToggle');
  const mobileMenu = $('#mobileMenu');

  function setMenu(open) {
    if (!menuToggle || !mobileMenu) return;
    const pageMain = document.getElementById('main');
    const pageFooter = document.querySelector('.site-footer');
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? '关闭菜单' : '打开菜单');
    if (open) {
      mobileMenu.hidden = false;
      document.body.classList.add('menu-open');
      if (pageMain) pageMain.inert = true;
      if (pageFooter) pageFooter.inert = true;
      const first = mobileMenu.querySelector('a');
      if (first) setTimeout(() => first.focus({ preventScroll: true }), 60);
    } else {
      mobileMenu.hidden = true;
      document.body.classList.remove('menu-open');
      if (pageMain) pageMain.inert = false;
      if (pageFooter) pageFooter.inert = false;
    }
  }

  if (menuToggle && mobileMenu) {
    menuToggle.addEventListener('click', () => setMenu(mobileMenu.hidden));
    mobileMenu.addEventListener('click', e => {
      if (e.target.closest('a')) setMenu(false);
    });
    $$('.site-header a[href^="#"]').forEach(a => {
      a.addEventListener('click', () => {
        if (!mobileMenu.hidden) setMenu(false);
      });
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !mobileMenu.hidden) {
        setMenu(false);
        menuToggle.focus({ preventScroll: true });
      }
    });
    window.addEventListener('resize', () => {
      if (window.innerWidth > 960 && !mobileMenu.hidden) setMenu(false);
    }, { passive: true });
  }

  const rotator = $('#rotatorText');
  const roles = ['给 Agent 造手脚', '用 AI coding 落地想法', '搭自托管运行时', '写点好玩的玩具', '把 UI 抠到漂亮'];
  let roleIdx = 0;
  if (rotator && !isReduced()) {
    setInterval(() => {
      if (document.hidden) return;
      rotator.classList.add('is-out');
      setTimeout(() => {
        roleIdx = (roleIdx + 1) % roles.length;
        rotator.textContent = roles[roleIdx];
        rotator.classList.remove('is-out');
        rotator.classList.add('is-in');
        void rotator.offsetWidth;
        rotator.classList.remove('is-in');
      }, 310);
    }, 2700);
  }

  const toast = $('#toast');
  const toastText = $('#toastText');
  const toastLink = $('#toastLink');
  const toastClose = $('#toastClose');
  let toastTimer = null;

  function hideToast() {
    if (toast) toast.classList.remove('is-show');
  }

  function showToast(html, opts = {}) {
    if (!toast) return;
    toastText.innerHTML = html;
    if (opts.link) {
      toastLink.href = opts.link;
      toastLink.textContent = opts.linkText || '去看看 ↗';
      toastLink.hidden = false;
    } else {
      toastLink.hidden = true;
      toastLink.removeAttribute('href');
    }
    toast.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(hideToast, opts.duration || 4800);
  }

  if (toastClose) toastClose.addEventListener('click', hideToast);
  if (toastLink) toastLink.addEventListener('click', () => setTimeout(hideToast, 350));

  const confettiRoot = $('#confettiRoot');
  const CONFETTI_COLORS = ['#FF6370', '#FFD447', '#7BE3BC', '#8FD0FF', '#C8B4FF', '#FFFDF8', '#241A1F'];
  const RAIN_COLORS = ['#FF6370', '#FFD447', '#7BE3BC', '#8FD0FF', '#C8B4FF', '#FFFDF8'];

  function burstConfetti(x, y, opts = {}) {
    if (!confettiRoot || isReduced()) return;
    const count = opts.count || 16;
    const texts = opts.texts || ['★', '♥', '✦', 'happy', '～', '+1'];
    for (let i = 0; i < count; i++) {
      const isText = Math.random() < 0.24;
      const el = document.createElement('span');
      const angle = Math.random() * Math.PI * 2;
      const dist = 58 + Math.random() * 168;
      const dx = Math.cos(angle) * dist;
      const dy = Math.sin(angle) * dist - 46;
      const ex = x + dx;
      const ey = y + dy + 28;
      const mx = x + dx * 0.34;
      const my = y + dy * 0.34 - 32;
      const size = isText ? 13 + Math.random() * 11 : 7 + Math.random() * 9;
      const color = pick(CONFETTI_COLORS);

      el.className = 'confetti-piece' + (isText ? ' is-text' : (Math.random() < 0.4 ? ' is-round' : ''));
      el.style.setProperty('--x0', `${x}px`);
      el.style.setProperty('--y0', `${y}px`);
      el.style.setProperty('--mx', `${mx}px`);
      el.style.setProperty('--my', `${my}px`);
      el.style.setProperty('--ex', `${ex}px`);
      el.style.setProperty('--ey', `${ey}px`);
      el.style.setProperty('--rot1', `${(Math.random() * 200 - 100).toFixed(0)}deg`);
      el.style.setProperty('--rot2', `${(Math.random() * 900 - 450).toFixed(0)}deg`);
      el.style.setProperty('--dur', `${(0.78 + Math.random() * 0.55).toFixed(2)}s`);
      el.style.setProperty('--c', color);

      if (isText) {
        el.textContent = pick(texts);
        el.style.fontSize = `${size}px`;
        el.style.color = 'var(--c)';
      } else {
        el.style.width = `${size}px`;
        el.style.height = `${Math.random() < 0.4 ? size : size * 0.58}px`;
        el.style.background = 'var(--c)';
        el.style.borderRadius = el.classList.contains('is-round') ? '50%' : '2px';
        el.style.border = '1.5px solid rgba(36, 26, 31, .35)';
      }

      confettiRoot.appendChild(el);
      el.addEventListener('animationend', () => el.remove(), { once: true });
      setTimeout(() => el.remove(), 1900);
    }
  }

  function floatHappyLabel(x, y, text = '+1 happy') {
    if (!confettiRoot || isReduced()) return;
    const el = document.createElement('span');
    el.className = 'happy-float';
    el.textContent = text;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    confettiRoot.appendChild(el);
    el.addEventListener('animationend', () => el.remove(), { once: true });
    setTimeout(() => el.remove(), 1200);
  }

  const HAPPY_LINES = [
    'happy～ happy～ happy～',
    '我去这个行啊？那就整一下！',
    'UI 不漂亮不收工～',
    '先跑通，再抠体验！',
    '今天也在 build · ship · repeat',
    '想法我定，AI coding 一起干！',
    'Agentic 的每一层，和 AI 一起整！',
    '要不要看看我的 ' + repoCount + ' 个项目？',
    '写代码，也要记得开心。',
    '再戳，就要收开心税了！'
  ];
  let speechIdx = 0;

  function todayKey() {
    const d = new Date();
    return `xkx_happy_v1_${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  }

  let happyCount = parseInt(store.get(todayKey(), '0'), 10);
  if (!Number.isFinite(happyCount) || happyCount < 0) happyCount = 0;

  const navHappyBtn = $('#navHappyBtn');
  const navHappyCount = $('#navHappyCount');
  const mascotBtn = $('#mascotBtn');
  const mascotHintText = $('#mascotHintText');
  const speechBubble = $('#speechBubble');
  const speechText = $('#speechText');

  function syncHappyUI() {
    if (navHappyCount) navHappyCount.textContent = String(happyCount);
    if (mascotHintText) mascotHintText.textContent = happyCount > 0 ? `今日已收集 ${happyCount} 份开心` : '戳一下，开心 +1';
  }

  function addHappy(x, y, withLabel = true) {
    happyCount += 1;
    store.set(todayKey(), happyCount);
    syncHappyUI();
    if (navHappyBtn) {
      navHappyBtn.classList.remove('is-bumped');
      void navHappyBtn.offsetWidth;
      navHappyBtn.classList.add('is-bumped');
      setTimeout(() => navHappyBtn.classList.remove('is-bumped'), 450);
    }
    burstConfetti(x, y, { count: 16, texts: ['★', '♥', '✦', 'happy', '～', '+1'] });
    if (withLabel) floatHappyLabel(x, y - 34);
  }

  syncHappyUI();

  if (mascotBtn) {
    const clickTimes = [];
    mascotBtn.addEventListener('click', () => {
      const rect = mascotBtn.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;

      addHappy(cx, cy, true);

      speechIdx = (speechIdx + 1 + Math.floor(Math.random() * (HAPPY_LINES.length - 1))) % HAPPY_LINES.length;
      if (speechText) speechText.textContent = HAPPY_LINES[speechIdx];
      if (speechBubble) {
        speechBubble.classList.remove('is-pop');
        void speechBubble.offsetWidth;
        speechBubble.classList.add('is-pop');
      }
      mascotBtn.classList.remove('is-jumping');
      void mascotBtn.offsetWidth;
      mascotBtn.classList.add('is-jumping');
      setTimeout(() => mascotBtn.classList.remove('is-jumping'), 720);

      const now = Date.now();
      clickTimes.push(now);
      while (clickTimes.length && now - clickTimes[0] > 3800) clickTimes.shift();
      if (clickTimes.length >= 5) {
        clickTimes.length = 0;
        setTimeout(() => {
          if (speechText) speechText.textContent = 'happy 超载啦～ 一起开心！';
          if (speechBubble) {
            speechBubble.classList.remove('is-pop');
            void speechBubble.offsetWidth;
            speechBubble.classList.add('is-pop');
          }
          burstConfetti(cx, cy, { count: 30, texts: ['happy', '★', '♥', '✦', '～', '+1', 'HAPPY'] });
          burstConfetti(cx, cy - 20, { count: 18, texts: ['★', '♥', 'happy', '✦'] });
          floatHappyLabel(cx, cy - 74, 'happy 超载！');
          showToast('happy 超载！<b>今日份的开心已爆表</b>', { duration: 3200 });
        }, 130);
      }
    });
  }

  if (navHappyBtn) {
    navHappyBtn.addEventListener('click', () => {
      const rect = navHappyBtn.getBoundingClientRect();
      addHappy(rect.left + rect.width / 2, rect.top + rect.height / 2, true);
    });
  }

  const hero = $('.hero');
  const stage = $('#mascotStage');
  if (hero && stage && window.matchMedia('(pointer: fine)').matches) {
    const layers = $$('[data-depth]', stage);
    let raf = null;
    let tx = 0;
    let ty = 0;
    const applyParallax = () => {
      raf = null;
      layers.forEach(el => {
        const depth = parseFloat(el.dataset.depth) || 0;
        el.style.setProperty('--px', `${(tx * depth).toFixed(1)}px`);
        el.style.setProperty('--py', `${(ty * depth).toFixed(1)}px`);
      });
    };
    hero.addEventListener('pointermove', e => {
      if (isReduced()) return;
      const r = stage.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      tx = clamp((e.clientX - cx) / (window.innerWidth / 2), -1, 1);
      ty = clamp((e.clientY - cy) / (window.innerHeight / 2), -1, 1);
      if (!raf) raf = requestAnimationFrame(applyParallax);
    }, { passive: true });
    hero.addEventListener('pointerleave', () => {
      tx = 0;
      ty = 0;
      if (!raf) raf = requestAnimationFrame(applyParallax);
    });
  }

  let keyBuffer = '';
  let lastHappyRain = 0;

  function happyRain() {
    if (isReduced()) {
      showToast('彩蛋达成！<b>happy～ happy～ happy～</b>', { duration: 4200 });
      return;
    }
    if (!confettiRoot) return;
    const items = ['happy~', 'happy～', 'HAPPY', '★', '♥', '✦', '～', '+1 happy'];
    for (let i = 0; i < 36; i++) {
      const el = document.createElement('span');
      el.className = 'rain-piece';
      el.textContent = pick(items);
      el.style.setProperty('--left', `${(Math.random() * 94 + 1).toFixed(1)}vw`);
      el.style.setProperty('--size', `${(16 + Math.random() * 34).toFixed(0)}px`);
      el.style.setProperty('--c', pick(RAIN_COLORS));
      el.style.setProperty('--dur', `${(2.6 + Math.random() * 2.2).toFixed(2)}s`);
      el.style.setProperty('--delay', `${(Math.random() * 0.9).toFixed(2)}s`);
      el.style.setProperty('--rot', `${(Math.random() * 360 - 180).toFixed(0)}deg`);
      confettiRoot.appendChild(el);
      setTimeout(() => el.remove(), 6300);
    }
    showToast('彩蛋达成！<b>happy～ happy～ happy～</b> 掉下来啦', { duration: 4200 });
  }

  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
    if (e.key.length !== 1) return;
    keyBuffer = (keyBuffer + e.key.toLowerCase()).slice(-12);
    if (keyBuffer.endsWith('happy')) {
      const now = Date.now();
      if (now - lastHappyRain > 2600) {
        lastHappyRain = now;
        keyBuffer = '';
        happyRain();
      }
    }
  });

  function animateCount(el) {
    const target = parseInt(el.dataset.count, 10);
    if (!Number.isFinite(target)) return;
    if (isReduced()) {
      el.textContent = String(target);
      return;
    }
    const duration = 1050;
    const start = performance.now();
    const tick = now => {
      const p = clamp((now - start) / duration, 0, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = String(Math.round(target * eased));
      if (p < 1) requestAnimationFrame(tick);
      else el.textContent = String(target);
    };
    el.textContent = '0';
    requestAnimationFrame(tick);
  }
  function syncProfileStats() {
    $$('.count[data-stat]').forEach(el => {
      const value = el.dataset.stat === 'stars' ? starCount : repoCount;
      el.dataset.count = String(value);
      el.textContent = String(value);
    });
    const setText = (id, value) => {
      const el = document.getElementById(id);
      if (el) el.textContent = String(value);
    };
    setText('statsAsOf', dataAsOf);
    setText('statsForks', forkCount);
    setText('ctaRepoCount', repoCount);
    setText('projectsRepoCount', repoCount);
    setText('aboutRepoCount', repoCount);
    setText('factRepoCount', repoCount);
    setText('factForkCount', forkCount);
  }
  syncProfileStats();
  $$('.count').forEach(animateCount);

  const revealEls = $$('.reveal');
  if ('IntersectionObserver' in window && !isReduced()) {
    const revealIO = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in-view');
          revealIO.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -5% 0px' });
    revealEls.forEach(el => revealIO.observe(el));
  } else {
    revealEls.forEach(el => el.classList.add('in-view'));
  }

  const grid = $('#projectGrid');
  const filterRow = $('#filterRow');
  const searchInput = $('#projectSearch');
  const sortSelect = $('#projectSort');
  const resultCount = $('#resultCount');
  const clearBtn = $('#clearFilters');
  const emptyState = $('#emptyState');
  const emptyClear = $('#emptyClear');
  const loadMoreWrap = $('#loadMoreWrap');
  const loadMoreBtn = $('#loadMoreBtn');
  const luckyBtn = $('#luckyBtn');

  const STEP = 12;
  let activeCategory = 'all';
  let query = '';
  let visibleLimit = STEP;
  let lastLucky = '';
  let sortMode = 'default';

  function countFor(catId) {
    return catId === 'all' ? repos.length : repos.filter(r => r.category === catId).length;
  }

  function renderFilterChips() {
    if (!filterRow) return;
    filterRow.innerHTML = categories.map(cat => {
      const active = cat.id === activeCategory;
      return `<button class="filter-chip${active ? ' is-active' : ''}" type="button" data-filter="${escapeHtml(cat.id)}" aria-pressed="${active}" style="--cat-color:${cat.color}">${escapeHtml(cat.label)} <span class="count">${countFor(cat.id)}</span></button>`;
    }).join('');
  }

  function syncFilterChips() {
    $$('.filter-chip', filterRow).forEach(btn => {
      const active = btn.dataset.filter === activeCategory;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  }

  function getFiltered() {
    const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const list = repos.filter(r => {
      if (activeCategory !== 'all' && r.category !== activeCategory) return false;
      if (!tokens.length) return true;
      const cat = catMap[r.category];
      const hay = [r.name, r.desc, r.language, r.badge, cat ? cat.label : '', ...(r.tags || [])].join(' ').toLowerCase();
      return tokens.every(t => hay.includes(t));
    });
    if (sortMode === 'stars') list.sort((a, b) => b.stars - a.stars || a.rank - b.rank);
    else if (sortMode === 'recent') list.sort((a, b) => b.pushed.localeCompare(a.pushed) || a.rank - b.rank);
    return list;
  }

  function highlightText(text, tokens) {
    if (!tokens || !tokens.length) return escapeHtml(text);
    const pattern = tokens
      .slice()
      .sort((a, b) => b.length - a.length)
      .map(escapeRegExp)
      .join('|');
    if (!pattern) return escapeHtml(text);
    try {
      const re = new RegExp(`(${pattern})`, 'gi');
      return String(text)
        .split(re)
        .map((part, idx) => (idx % 2 === 1 ? `<mark>${escapeHtml(part)}</mark>` : escapeHtml(part)))
        .join('');
    } catch (err) {
      return escapeHtml(text);
    }
  }

  function cardHTML(r, i) {
    const cat = catMap[r.category] || { label: r.category, color: '#FF6370', soft: '#FFE1E5' };
    const tags = (r.tags || []).slice(0, 2);
    const moreCount = Math.max(0, (r.tags || []).length - tags.length);
    const date = r.pushed ? r.pushed.slice(0, 7).replace('-', '.') : '';
    const starClass = r.stars > 0 ? 'project-stars' : 'project-stars is-zero';
    const tokens = query.trim().split(/\s+/).filter(Boolean);
    return `<article class="project-card" style="--cat-color:${cat.color};--cat-soft:${cat.soft};--i:${i}" data-name="${escapeHtml(r.name)}">
      <a class="project-link" href="${escapeHtml(r.url)}" target="_blank" rel="noopener" aria-label="在 GitHub 查看 ${escapeHtml(r.name)}，${escapeHtml(r.language)}，${r.stars} stars">
        <div class="project-top">
          <span class="cat-badge">${escapeHtml(cat.label)}</span>
          ${r.badge ? `<span class="card-badge">${escapeHtml(r.badge)}</span>` : ''}
          <span class="${starClass}">★ ${r.stars}</span>
        </div>
        <div class="project-title-row">
          <h3 class="project-title">${highlightText(r.name, tokens)}</h3>
          <span class="project-arrow" aria-hidden="true">↗</span>
        </div>
        <p class="project-desc">${highlightText(r.desc, tokens)}</p>
        <div class="project-tags">
          ${tags.map(t => `<span class="tag">${escapeHtml(t)}</span>`).join('')}
          ${moreCount > 0 ? `<span class="tag tag-more">+${moreCount}</span>` : ''}
        </div>
        <div class="project-foot">
          <span class="lang"><i class="lang-dot" style="background:${r.langColor}"></i>${escapeHtml(r.language)}</span>
          <span class="project-date">${date} 更新</span>
        </div>
      </a>
    </article>`;
  }

  function renderProjects(opts = {}) {
    if (!grid) return;
    const filtered = getFiltered();
    const append = Boolean(opts.append);
    const start = append ? grid.children.length : 0;
    const shown = filtered.slice(start, visibleLimit);

    if (append) {
      grid.insertAdjacentHTML('beforeend', shown.map((r, idx) => cardHTML(r, idx)).join(''));
    } else {
      grid.innerHTML = shown.map((r, idx) => cardHTML(r, idx)).join('');
    }

    const shownTotal = Math.min(filtered.length, visibleLimit);
    const isFiltered = activeCategory !== 'all' || query.trim() !== '';

    if (resultCount) {
      if (isFiltered) {
        resultCount.innerHTML = `找到 <b>${filtered.length}</b> 个 happy 项目${filtered.length > shownTotal ? ` · 先显示 <b>${shownTotal}</b> 个` : ''}`;
      } else {
        resultCount.innerHTML = `共 <b>${repos.length}</b> 个 happy 项目${shownTotal < repos.length ? ` · 先显示 <b>${shownTotal}</b> 个` : ''}`;
      }
    }

    if (clearBtn) clearBtn.hidden = !isFiltered;
    const isEmpty = filtered.length === 0;
    if (emptyState) emptyState.hidden = !isEmpty;
    grid.hidden = isEmpty;

    const remaining = filtered.length - shownTotal;
    if (loadMoreWrap) loadMoreWrap.hidden = remaining <= 0;
    if (loadMoreBtn && remaining > 0) {
      loadMoreBtn.innerHTML = `再加载 ${Math.min(STEP, remaining)} 个 happy <svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6"/></svg>`;
    }
  }

  function resetFilters(render = true) {
    activeCategory = 'all';
    query = '';
    visibleLimit = STEP;
    sortMode = 'default';
    if (searchInput) searchInput.value = '';
    if (sortSelect) sortSelect.value = 'default';
    syncFilterChips();
    if (render) renderProjects();
  }

  renderFilterChips();
  renderProjects();

  if (filterRow) {
    filterRow.addEventListener('click', e => {
      const btn = e.target.closest('.filter-chip');
      if (!btn) return;
      const next = btn.dataset.filter;
      if (next === activeCategory) return;
      activeCategory = next;
      visibleLimit = STEP;
      syncFilterChips();
      renderProjects();
    });
  }

  let searchTimer = null;
  if (searchInput) {
    searchInput.addEventListener('input', () => {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => {
        query = searchInput.value;
        visibleLimit = STEP;
        renderProjects();
      }, 110);
    });
    searchInput.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        if (searchInput.value) {
          searchInput.value = '';
          query = '';
          visibleLimit = STEP;
          renderProjects();
        } else {
          searchInput.blur();
        }
      }
    });
  }

  if (clearBtn) clearBtn.addEventListener('click', () => resetFilters());
  if (emptyClear) emptyClear.addEventListener('click', () => resetFilters());

  if (sortSelect) {
    sortSelect.addEventListener('change', () => {
      sortMode = sortSelect.value;
      visibleLimit = STEP;
      renderProjects();
    });
  }

  if (loadMoreBtn) {
    loadMoreBtn.addEventListener('click', () => {
      visibleLimit += STEP;
      renderProjects({ append: true });
    });
  }

  document.addEventListener('keydown', e => {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
    if (mobileMenu && !mobileMenu.hidden) return;
    if (!searchInput) return;
    e.preventDefault();
    searchInput.scrollIntoView({ behavior: isReduced() ? 'auto' : 'smooth', block: 'center' });
    setTimeout(() => searchInput.focus({ preventScroll: true }), isReduced() ? 0 : 320);
  });

  if (luckyBtn) {
    luckyBtn.addEventListener('click', () => {
      let filtered = getFiltered();
      if (!filtered.length) {
        resetFilters(false);
        filtered = getFiltered();
      }
      if (!filtered.length) return;

      let chosen = pick(filtered);
      if (filtered.length > 1 && chosen.name === lastLucky) {
        const idx = filtered.findIndex(r => r.name === chosen.name);
        chosen = filtered[(idx + 1) % filtered.length];
      }
      lastLucky = chosen.name;

      const list = getFiltered();
      const targetIndex = list.findIndex(r => r.name === chosen.name);
      if (targetIndex >= visibleLimit) {
        visibleLimit = targetIndex + 1;
        renderProjects({ append: true });
      }

      luckyBtn.classList.remove('is-rolling');
      void luckyBtn.offsetWidth;
      luckyBtn.classList.add('is-rolling');
      setTimeout(() => luckyBtn.classList.remove('is-rolling'), 500);

      requestAnimationFrame(() => {
        const card = Array.from(grid.children).find(el => el.dataset.name === chosen.name);
        if (card) {
          card.scrollIntoView({ behavior: isReduced() ? 'auto' : 'smooth', block: 'center' });
          card.classList.remove('is-lucky');
          void card.offsetWidth;
          card.classList.add('is-lucky');
          setTimeout(() => card.classList.remove('is-lucky'), 2500);
        }
      });

      showToast(`手气不错！抽中了 <b>${escapeHtml(chosen.name)}</b> · ${escapeHtml(chosen.language)}`, {
        link: chosen.url,
        linkText: '去看看 ↗',
        duration: 6000
      });
    });
  }

  const agenticFilterBtn = $('#agenticFilterBtn');
  if (agenticFilterBtn) {
    agenticFilterBtn.addEventListener('click', () => {
      activeCategory = 'ai';
      query = '';
      visibleLimit = STEP;
      sortMode = 'default';
      if (searchInput) searchInput.value = '';
      if (sortSelect) sortSelect.value = 'default';
      syncFilterChips();
      renderProjects();

      const projectsSection = document.getElementById('projects');
      if (projectsSection) {
        projectsSection.scrollIntoView({ behavior: isReduced() ? 'auto' : 'smooth', block: 'start' });
      }
      const agenticCount = repos.filter(r => r.category === 'ai').length;
      showToast(`已筛出 <b>${agenticCount}</b> 个 Agentic &amp; AI 项目`, { duration: 3400 });
    });
  }

  const gachaTopics = [
    '你最近最想自己整一个什么东西？',
    '自托管第一件值得搭的，你会选什么？',
    'Phtomt 下一步最该学会哪个手机操作？',
    'Android 上最被低估的 AI 用法是什么？',
    'ARM64 小主机还能拿来折腾什么？',
    '如果给 windfield-farm 加一个联机模式，会是什么样？',
    '纯 Rust 写 Windows 输入法，到底爽在哪？',
    '你心里的「UI 不漂亮不收工」是哪条底线？',
    'HappyClaw 最想先接哪个 IM 渠道？',
    '有没有一个项目，你一直想从 0 写但还没动手？',
    '零 API Key 的搜索 API，下一版还能加什么？',
    '用 AI coding 做过最满意的一个项目是哪个？',
    '来大连，你会推荐先去哪看海？'
  ];

  const gachaBtn = $('#gachaBtn');
  const gachaCapsule = $('#gachaCapsule');
  const gachaPrompt = $('#gachaPrompt');
  const gachaCountEl = $('#gachaCount');
  const gachaIssueLink = $('#gachaIssueLink');

  let gachaCount = parseInt(store.get('xkx_gacha_count_v1', '0'), 10);
  if (!Number.isFinite(gachaCount) || gachaCount < 0) gachaCount = 0;
  let gachaBusy = false;
  let lastTopic = '';

  function syncGachaCount() {
    if (gachaCountEl) gachaCountEl.textContent = `已摇 ${gachaCount} 次`;
  }

  function updateIssueLink(topic) {
    if (!gachaIssueLink) return;
    const base = 'https://github.com/xkx121029/xkx121029/issues/new';
    if (!topic) {
      gachaIssueLink.href = base;
      gachaIssueLink.textContent = '或者直接去开个 Issue ↗';
      return;
    }
    const title = `来聊一个 happy 的话题：${topic}`;
    const body = `在 xkx121029 的主页摇到了这个话题：\n\n> ${topic}\n\n想听听你的想法～`;
    gachaIssueLink.href = `${base}?title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`;
    gachaIssueLink.textContent = '拿这个话题去开 Issue ↗';
  }

  syncGachaCount();
  updateIssueLink('');

  if (gachaBtn && gachaCapsule && gachaPrompt) {
    gachaBtn.addEventListener('click', () => {
      if (gachaBusy) return;
      gachaBusy = true;
      gachaBtn.disabled = true;
      gachaCapsule.classList.remove('is-open');
      gachaCapsule.classList.add('is-shaking');

      const wait = isReduced() ? 60 : 520;
      setTimeout(() => {
        gachaCapsule.classList.remove('is-shaking');

        let topic = pick(gachaTopics);
        if (gachaTopics.length > 1 && topic === lastTopic) {
          topic = gachaTopics[(gachaTopics.indexOf(topic) + 1) % gachaTopics.length];
        }
        lastTopic = topic;

        gachaPrompt.textContent = topic;
        gachaPrompt.classList.remove('is-new');
        void gachaPrompt.offsetWidth;
        gachaPrompt.classList.add('is-new');
        updateIssueLink(topic);

        gachaCount += 1;
        store.set('xkx_gacha_count_v1', gachaCount);
        syncGachaCount();

        gachaCapsule.classList.add('is-open');
        setTimeout(() => gachaCapsule.classList.remove('is-open'), 520);

        const rect = gachaCapsule.getBoundingClientRect();
        burstConfetti(rect.left + rect.width / 2, rect.top + rect.height / 2, {
          count: 10,
          texts: ['✦', '?', '!', 'happy', '★']
        });

        gachaBusy = false;
        gachaBtn.disabled = false;
      }, wait);
    });
  }

})();
