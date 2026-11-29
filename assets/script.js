/* ============ 主题切换 ============ */
(function () {
  const root = document.documentElement;
  const toggle = document.getElementById('themeToggle');
  const saved = localStorage.getItem('site-theme');
  if (saved) root.setAttribute('data-theme', saved);

  toggle.addEventListener('click', () => {
    const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    localStorage.setItem('site-theme', next);
    document.dispatchEvent(new CustomEvent('themechange', { detail: { theme: next } }));
  });
})();

/* ============ 移动端菜单 ============ */
(function () {
  const menuToggle = document.getElementById('menuToggle');
  const navLinks = document.getElementById('navLinks');
  menuToggle.addEventListener('click', () => navLinks.classList.toggle('open'));
  navLinks.querySelectorAll('a').forEach(a => a.addEventListener('click', () => navLinks.classList.remove('open')));
})();

/* ============ 滚动进入动画 ============ */
(function () {
  const items = document.querySelectorAll('.reveal');
  const io = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add('visible'); io.unobserve(entry.target); }
    });
  }, { threshold: 0.12 });
  items.forEach(el => io.observe(el));
})();

/* ============ 数字计数 ============ */
(function () {
  const nums = document.querySelectorAll('.stat-num[data-count]');
  const io = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      const target = +el.dataset.count;
      let cur = 0;
      const step = Math.max(1, Math.ceil(target / 30));
      const timer = setInterval(() => {
        cur += step;
        if (cur >= target) { cur = target; clearInterval(timer); }
        el.textContent = cur;
      }, 30);
      io.unobserve(el);
    });
  }, { threshold: 0.5 });
  nums.forEach(el => io.observe(el));
})();

/* ============ 卡片光晕跟随鼠标 ============ */
(function () {
  document.querySelectorAll('.card').forEach(card => {
    card.addEventListener('mousemove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - r.left}px`);
      card.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  });
})();

/* ============ 导航滚动状态 & 高亮 ============ */
(function () {
  const navbar = document.getElementById('navbar');
  const links = [...document.querySelectorAll('.nav-links a')];
  const sections = links.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);
  const toTop = document.getElementById('toTop');

  function onScroll() {
    navbar.classList.toggle('scrolled', window.scrollY > 20);
    toTop.classList.toggle('show', window.scrollY > 500);
    let current = '';
    sections.forEach(sec => {
      if (window.scrollY >= sec.offsetTop - 150) current = sec.id;
    });
    links.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + current));
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
})();

/* ============ 表单校验 & 提交提示 ============ */
(function () {
  const form = document.getElementById('contactForm');
  const toast = document.getElementById('toast');
  let toastTimer;

  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 3000);
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    let ok = true;
    form.querySelectorAll('input, textarea').forEach(field => {
      const valid = field.value.trim() !== '' && (!field.type || field.type !== 'email' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(field.value.trim()));
      field.classList.toggle('error', !valid);
      if (!valid) ok = false;
    });
    if (!ok) { showToast('还有字段没填好 🙁'); return; }
    showToast('只是本地演示，消息没真的发出去 ✨');
    form.reset();
  });
})();

/* ============ liquidGL：全站液态玻璃（四组差异化参数） ============
   分组原则：库按 snapshot + anchor + zIndex 复用画布，
   因此每套参数必须用不同 zIndex 才能创建独立画布。
   页面卡片 canvas z = zIndex - 1，须 < .section 的 z-index(10)，内容才不会被盖住。
   Hero / 统计 / 头像等文字密集卡片不参与真折射（用 CSS 毛玻璃），避免文字被折成噪点。 */
(function () {
  const root = document.documentElement;
  const isDark = () => root.getAttribute('data-theme') !== 'light';
  const tint = (dark, light) => () => isDark() ? dark : light;
  const lenses = [];

  // 把卡片改造成 glass 载体容器：加 liquid-card 类 + 注入 .glass-target 层
  function prepareCards(selector, groupClass) {
    document.querySelectorAll(selector).forEach((card) => {
      card.classList.add('liquid-card');
      let layer = card.querySelector(':scope > .glass-target');
      if (!layer) {
        layer = document.createElement('div');
        layer.className = 'glass-target';
        layer.setAttribute('aria-hidden', 'true');
        card.insertBefore(layer, card.firstChild);
      }
      layer.classList.add(groupClass); // 兼容 HTML 里已有的载体，补上分组标记
    });
  }

  // 基础配置 + 各组覆盖参数
  const BASE = {
    snapshot: 'body',
    resolution: 1.6,
    shadow: true,
    specular: true,
    reveal: 'fade',
    tilt: false,
  };

  // 各组：选择器 / zIndex / 参数 / 染色 —— 参数刻意做出差异
  const GROUPS = [
    {
      name: 'nav', target: '#navGlass', zIndex: 100,
      tint: tint('rgba(14, 16, 28, 0.30)', 'rgba(255, 255, 255, 0.28)'),
      params: { refraction: 0.012, aberration: 0.6, bevelDepth: 0.1, bevelWidth: 0.18, frost: 3, magnify: 1.05, interaction: 'fluid', interactionStrength: 0.4, interactionRadius: 0.45, interactionViscosity: 0.6, resolution: 1.8 },
    },
    // Hero 与统计/头像卡不参与真折射：它们是 body 快照里最大的文字块，
    // 玻璃折射快照时会把自身文字一起折出来形成重影 / 彩色噪点（浅色下尤其严重）。
    // 这些卡保留 CSS 毛玻璃，保证数字与正文在任何主题下都清晰。
    {
      name: 'about', target: '.gt-about', zIndex: 5,
      cards: '.about-story, .skill-cloud, .mini-card',
      tint: tint('rgba(26, 14, 32, 0.22)', 'rgba(255, 255, 255, 0.2)'),
      params: { refraction: 0.03, aberration: 0.8, bevelDepth: 0.15, bevelWidth: 0.12, frost: 1, magnify: 1.12, interaction: 'fluid', interactionStrength: 0.6, interactionRadius: 0.6, interactionViscosity: 0.45 },
    },
    {
      name: 'project', target: '.gt-project', zIndex: 2,
      cards: '.project-card',
      tint: tint('rgba(18, 18, 30, 0.24)', 'rgba(255, 255, 255, 0.22)'),
      params: { refraction: 0.022, aberration: 0.3, bevelDepth: 0.13, bevelWidth: 0.15, frost: 4, magnify: 1.1, interaction: 'fluid', interactionStrength: 0.5, interactionRadius: 0.6, interactionViscosity: 0.5 },
    },
    {
      name: 'contact', target: '.gt-contact', zIndex: 6,
      cards: '.contact-intro, .contact-form-card, .more-card',
      tint: tint('rgba(14, 16, 24, 0.2)', 'rgba(255, 255, 255, 0.2)'),
      params: { refraction: 0.006, aberration: 0.1, bevelDepth: 0.05, bevelWidth: 0.2, frost: 2.5, magnify: 1, interaction: 'fluid', interactionStrength: 0.15, interactionRadius: 0.4, interactionViscosity: 0.65 },
    },
  ];

  function init() {
    if (typeof window.liquidGL !== 'function') {
      console.warn('[liquidGL] 库未加载，使用 CSS 毛玻璃降级');
      return;
    }
    // 先注入所有卡片载体
    GROUPS.forEach((g) => {
      if (g.cards) prepareCards(g.cards, 'gt-' + g.name);
    });
    // 再逐组创建独立画布
    GROUPS.forEach((g) => {
      try {
        const cfg = Object.assign({}, BASE, g.params, {
          target: g.target,
          zIndex: g.zIndex,
          tint: g.tint(),
        });
        if (g.name === 'nav') {
          cfg.on = { init() { document.body.classList.add('liquid-ready'); } };
        }
        const result = window.liquidGL(cfg);
        // target 匹配多个元素时返回数组，统一成数组处理
        const groupLenses = Array.isArray(result) ? result : (result ? [result] : []);
        groupLenses.forEach((lens) => lenses.push({ lens, tint: g.tint }));
      } catch (err) {
        console.warn('[liquidGL] 分组 ' + g.name + ' 初始化失败', err);
      }
    });

    if (window.liquidGL.registerDynamic) {
      // 只注册纯装饰光斑；文字/跑马灯不注册，避免高频重绘时把字扭成彩条
      window.liquidGL.registerDynamic('.visual-glow');
    }
    if (window.liquidGL.syncWith) window.liquidGL.syncWith();
  }

  // 页面就绪后初始化，保证首帧快照内容完整
  if (document.readyState === 'complete') init();
  else window.addEventListener('load', init, { once: true });

  // 主题切换：更新染色 + 重拍快照 + 清渲染缓存
  // 原因：snapshot:'body' 是初始化时拍的静态图，setTint 只改染色不改画面；
  // 浅色下若不重拍，玻璃里残留深色快照 → 黑底、文字看不清。
  // 关键：重拍后必须清 _renderSignature，否则渲染循环认为画面没变、不重绘。
  document.addEventListener('themechange', () => {
    lenses.forEach(({ lens, tint }) => {
      if (lens && typeof lens.setTint === 'function') lens.setTint(tint());
    });
    // 等 CSS 变量应用 + 渲染循环空闲后重拍（同一 renderer 被多透镜共享，Set 去重）
    // 延迟到 350ms：库内部 _capturing / 滚动状态在切换瞬间可能正在占用，太早调用会被跳过
    setTimeout(() => {
      const renderers = new Set();
      lenses.forEach(({ lens }) => {
        if (lens && lens.renderer && typeof lens.renderer.captureSnapshot === 'function') {
          renderers.add(lens.renderer);
        }
      });
      renderers.forEach((renderer) => {
        renderer._renderSignature = null;
        renderer.captureSnapshot();
      });
    }, 350);
  });
})();

/* ============ 年份 & 此刻状态轮换 ============ */
(function () {
  document.getElementById('year').textContent = new Date().getFullYear();
  const nowText = document.getElementById('nowText');
  const states = [
    '写 HappyClaw 🛠️',
    '翻 GitHub issue 🐙',
    '试新的搜索源 🔍',
    '和 bug 斗智斗勇 🐛'
  ];
  let i = 0;
  setInterval(() => { i = (i + 1) % states.length; nowText.textContent = states[i]; }, 4000);
})();

/* ============ Hero 标题：技术栈轮播（含 AI Coding） ============ */
(function () {
  const box = document.getElementById('heroStack');
  if (!box) return;
  const items = [...box.querySelectorAll('.hero-stack-item')];
  if (items.length < 2) return;

  let index = 0;
  let timer = null;
  const INTERVAL = 3600;
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 量出「用 」+「，」占用的固定宽度，用来算技术栈可用空间
  const h1 = box.closest('.hero-title');
  const probe = document.createElement('span');
  probe.style.cssText = 'position:absolute;visibility:hidden;white-space:pre;';
  probe.textContent = '用 ，';
  h1.appendChild(probe);
  const prefixWidth = probe.offsetWidth;
  probe.remove();

  // 容器宽度跟着当前项走；长项自动缩字号，保证「写 …，」始终一行
  function syncWidth() {
    box.style.fontSize = '';
    const natural = items[index].offsetWidth;
    const available = h1.clientWidth - prefixWidth - 6;
    if (natural > available && available > 0) {
      box.style.fontSize = Math.max(0.55, available / natural) + 'em';
    }
    box.style.width = items[index].offsetWidth + 'px';
  }

  function go(next) {
    const target = (next + items.length) % items.length;
    if (target === index) return;
    index = target;
    items.forEach((el, i) => el.classList.toggle('active', i === index));
    syncWidth();
  }

  function start() {
    clearInterval(timer);
    if (!reduceMotion) timer = setInterval(() => go(index + 1), INTERVAL);
  }

  syncWidth();
  requestAnimationFrame(syncWidth);
  window.addEventListener('resize', syncWidth);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(syncWidth);
  box.addEventListener('mouseenter', () => clearInterval(timer));
  box.addEventListener('mouseleave', start);
  start();
})();
