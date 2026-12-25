/* ══════════════════════════════════════════════════════════════
   深寻 · DEEP INDEX — Frontend v4 / DeepSeek
   纯原生 JS · 无依赖 · 数据来自 ../data.js
   ══════════════════════════════════════════════════════════════ */
(() => {
'use strict';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = {
  get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } },
};
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ───────── 平台识别 ───────── */
const PLATFORMS = {
  'github.com': 'GitHub', 'oshwhub.com': '立创开源', 'bbs.robomaster.com': 'RM 论坛',
  'forum.aidlux.com': 'AidLux', 'feishu.cn': '飞书文档', 'notion.so': 'Notion',
  'zhihu.com': '知乎', 'bilibili.com': 'B 站',
};
const platformOf = url => {
  if (!url) return '待补链接';
  try {
    const host = new URL(url).hostname.toLowerCase();
    for (const [d, n] of Object.entries(PLATFORMS)) if (host === d || host.endsWith('.' + d)) return n;
    return '站外文章';
  } catch { return '站外文章'; }
};
const PLATFORM_BADGE = {
  'GitHub': 'GH', '立创开源': 'OSH', 'RM 论坛': 'BBS', 'AidLux': 'AID',
  '飞书文档': 'DOC', 'Notion': 'NOT', '知乎': 'ZH', 'B 站': 'BILI',
};

/* ───────── 赛季视觉 ───────── */
const SEASON = {
  '2026': { short: '26', label: '2026 工程', a: '#6ee7ff', b: '#3b82f6' },
  '2027': { short: '27', label: '2027 工程', a: '#a78bfa', b: '#7c5cf5' },
  docs: { short: 'DOC', label: '学习文档', a: '#3ddc97', b: '#0ea5e9' },
};
const seasonOf = t => SEASON[t] || SEASON.docs;

/* ───────── 规则数据 ───────── */
const DOCS = '../docs/';
const RULES = [
  { no: 'RULE 01', title: '足式机器人挑战赛', groups: [
    { label: '', items: [['V2.0', '2027年足式机器人挑战赛-V2.0.pdf'], ['V1.0', '2027年足式机器人挑战赛-V1.0.pdf']] },
  ]},
  { no: 'RULE 02', title: '主赛道 · 女娲补天', groups: [
    { label: '竞技赛', items: [
      ['V4', '第二十六届全国大学生机器人大赛女娲补天竞技赛规则V4.pdf'],
      ['V3', '第二十六届全国大学生机器人大赛女娲补天竞技赛规则V3.pdf'],
      ['V2', '第二十六届全国大学生机器人大赛女娲补天竞技赛规则V2.pdf'],
      ['V1', '第二十六届全国大学生机器人大赛女娲补天竞技赛规则V1.pdf'],
    ]},
    { label: '技能挑战赛', items: [
      ['V2', '第二十六届全国大学生机器人大赛女娲补天技能挑战赛规则V2.pdf'],
      ['V1', '第二十六届全国大学生机器人大赛女娲补天技能挑战赛规则V1.pdf'],
    ]},
  ]},
  { no: 'RULE 03', title: '排球 · 沙排之王', groups: [
    { label: '', items: [['V1', '第二十六届全国大学生机器人大赛ROBOCON沙排之王比赛规则V1(1).pdf']] },
  ]},
  { no: 'RULE 04', title: '智慧农业 · 五谷丰登', groups: [
    { label: '对抗赛', items: [['规则', '智慧农业_u201C五谷丰登_u201D机器人对抗赛主题与规则.pdf']] },
  ]},
  { no: 'RULE 05', title: '智慧农业 · 长乐未秧', groups: [
    { label: '任务赛', items: [['规则', '智慧农业_u201C长乐未秧_u201D机器人任务赛主题与规则.pdf']] },
  ]},
];

/* ───────── 编目 ───────── */
const FLAT = [];
const SCHOOLS = [];
const schoolMap = new Map();
for (const [type, schoolRaw, subtitle, items] of catalog) {
  const school = schoolRaw.trim();
  const key = `${type}|${school}`;
  let group = schoolMap.get(key);
  if (!group) {
    group = { key, type, school, subtitle: subtitle || '', items: [], itemsByKey: new Map() };
    schoolMap.set(key, group);
    SCHOOLS.push(group);
  }
  if (!group.subtitle && subtitle) group.subtitle = subtitle;
  for (const [name, url, desc] of items) {
    const item = {
      key: `${key}|${name}`, name, url: url || '', desc: desc || '',
      platform: platformOf(url), type, school, subtitle: group.subtitle,
    };
    group.items.push(item);
    FLAT.push(item);
  }
}

/* ───────── 状态 ───────── */
const state = {
  category: 'all',
  terms: [],
  sort: 'default',
  favOnly: false,
  favs: new Set(store.get('rc4-favs', [])),
};
const saveFavs = () => store.set('rc4-favs', [...state.favs]);

/* ───────── 主题 ───────── */
function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  store.set('rc4-theme', theme);
  const meta = $('meta[name="theme-color"]');
  if (meta) meta.content = theme === 'glacier' ? '#eef2fa' : '#05070d';
  renderStats();
  renderResults();
}
document.documentElement.dataset.theme = store.get('rc4-theme', 'abyss');
$('#themeToggle').addEventListener('click', () => {
  setTheme(document.documentElement.dataset.theme === 'abyss' ? 'glacier' : 'abyss');
});

/* ───────── 图标 ───────── */
const ICON = {
  star: '<svg viewBox="0 0 20 20" fill="currentColor"><path d="M10 1.8l2.5 5.1 5.6.8-4.1 4 1 5.6-5-2.6-5 2.6 1-5.6-4.1-4 5.6-.8L10 1.8z"/></svg>',
  box: '<svg viewBox="0 0 20 20" width="16" height="16" fill="none"><path d="M3 6.5 10 3l7 3.5v7L10 17l-7-3.5v-7Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M3 6.5 10 10l7-3.5M10 10v7" stroke="currentColor" stroke-width="1.5"/></svg>',
  school: '<svg viewBox="0 0 20 20" width="16" height="16" fill="none"><path d="M2 8.5 10 4l8 4.5-8 4.5-8-4.5Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M5.5 10.8V15c1 .8 2.6 1.5 4.5 1.5s3.5-.7 4.5-1.5v-4.2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
  layers: '<svg viewBox="0 0 20 20" width="16" height="16" fill="none"><path d="m10 3 7 3.8-7 3.8-7-3.8L10 3Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="m3 10 7 3.8 7-3.8M3 13.2 10 17l7-3.8" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>',
  link: '<svg viewBox="0 0 20 20" width="16" height="16" fill="none"><path d="M8.5 11.5a3.5 3.5 0 0 0 5 0l2.2-2.2a3.5 3.5 0 0 0-5-5L9.5 5.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="M11.5 8.5a3.5 3.5 0 0 0-5 0l-2.2 2.2a3.5 3.5 0 0 0 5 5l1.2-1.2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
};

/* ───────── 渲染：规则 ───────── */
$('#rulesGrid').innerHTML = RULES.map((r, i) => {
  const groups = r.groups.map(g => {
    const vers = g.items.map(([v, file]) =>
      `<a class="ver" href="${DOCS}${encodeURIComponent(file)}" target="_blank" rel="noopener" aria-label="${esc(r.title)} ${esc(g.label)} ${esc(v)} PDF">${esc(v)}</a>`
    ).join('');
    return `<div class="rule-group">${g.label ? `<h4>${esc(g.label)}</h4>` : ''}<div class="versions">${vers}</div></div>`;
  }).join('');
  return `<article class="rule reveal" style="--d:${i * .06}s">
    <p class="rule-no">${esc(r.no)}</p>
    <h3>${esc(r.title)}</h3>
    <div class="rule-groups">${groups}</div>
  </article>`;
}).join('');

/* ───────── 渲染：标题日期 & Hero 统计 ───────── */
const updatedText = catalogUpdated || '—';
$('#heroUpdated').textContent = updatedText;
$('#catalogUpdated').textContent = updatedText;
$('#aboutUpdated').textContent = updatedText;
$('#aboutCount').textContent = `${FLAT.length} 条 · ${SCHOOLS.length} 校`;

/* hero 面板统计 */
const platformsAll = new Set(FLAT.map(i => i.platform));
$('#heroStats').innerHTML = [
  [FLAT.length, '收录资源'],
  [SCHOOLS.length, '开源学校'],
  [new Set(FLAT.map(i => i.type)).size, '赛季分类'],
  [platformsAll.size, '来源平台'],
].map(([n, l]) => `<div class="pstat"><b data-count="${n}">0</b><span>${l}</span></div>`).join('');

/* ───────── 渲染：分类 tabs ───────── */
function catCount(cat) {
  return cat === 'all' ? FLAT.length : FLAT.filter(i => i.type === cat).length;
}
function renderTabs() {
  const cats = [['all', '全部'], ['2026', '2026 工程'], ['2027', '2027 工程'], ['docs', '学习文档']];
  $('#catTabs').innerHTML = cats.map(([id, label]) =>
    `<button type="button" data-cat="${id}" class="${state.category === id ? 'on' : ''}" aria-pressed="${state.category === id}">${label}<b>${catCount(id)}</b></button>`
  ).join('');
}
$('#catTabs').addEventListener('click', e => {
  const btn = e.target.closest('button[data-cat]');
  if (!btn) return;
  state.category = btn.dataset.cat;
  renderTabs();
  renderResults();
});

/* ───────── 筛选逻辑 ───────── */
function matches(item, terms) {
  if (!terms.length) return true;
  const hay = `${item.school} ${item.subtitle} ${item.name} ${item.desc} ${item.platform} ${item.type}`.toLowerCase();
  return terms.every(t => hay.includes(t));
}
function filteredSchools() {
  let groups = SCHOOLS.filter(g => state.category === 'all' || g.type === state.category);
  if (state.favOnly) {
    groups = groups.map(g => ({ ...g, items: g.items.filter(i => state.favs.has(i.key)) })).filter(g => g.items.length);
  }
  if (state.terms.length) {
    groups = groups.map(g => ({ ...g, items: g.items.filter(i => matches(i, state.terms)) })).filter(g => g.items.length);
  }
  if (state.sort === 'school') {
    groups = [...groups].sort((a, b) => a.school.localeCompare(b.school, 'zh-CN'));
  } else if (state.sort === 'count') {
    groups = [...groups].sort((a, b) => b.items.length - a.items.length);
  }
  return groups;
}

/* ───────── 渲染：结果 ───────── */
function itemRow(item, idx) {
  const url = item.url;
  const body = `
    <span class="ritem-idx">${String(idx + 1).padStart(2, '0')}</span>
    <span class="ritem-body">
      <span class="ritem-name">${esc(item.name)}</span>
      ${item.desc ? `<span class="ritem-desc">${esc(item.desc)}</span>` : ''}
      <span class="ritem-meta"><span class="pf">${esc(PLATFORM_BADGE[item.platform] || item.platform)}</span>${url ? '' : '<span class="pf">待补</span>'}</span>
    </span>
    ${url ? '<span class="ritem-arrow" aria-hidden="true">↗</span>' : ''}`;
  return url
    ? `<a class="ritem" href="${esc(url)}" target="_blank" rel="noopener">${body}</a>`
    : `<div class="ritem" style="opacity:.6">${body}</div>`;
}

function renderResults() {
  const groups = filteredSchools();
  const totalItems = groups.reduce((s, g) => s + g.items.length, 0);
  const favCount = [...state.favs].length;
  $('#favCount').textContent = favCount;

  const status = $('#status');
  if (state.terms.length || state.category !== 'all' || state.favOnly) {
    status.innerHTML = `命中 <b>${totalItems}</b> 条资源 · <b>${groups.length}</b> 所学校`;
  } else {
    status.innerHTML = `共 <b>${FLAT.length}</b> 条资源 · <b>${SCHOOLS.length}</b> 所学校`;
  }

  const results = $('#results');
  const empty = $('#empty');
  if (!groups.length) {
    results.innerHTML = '';
    empty.hidden = false;
    return;
  }
  empty.hidden = true;

  results.innerHTML = groups.map((g, gi) => {
    const s = seasonOf(g.type);
    const shown = g.items.slice(0, 4);
    const more = g.items.length - shown.length;
    const allFav = g.items.every(i => state.favs.has(i.key));
    const tags = [...new Set(g.items.map(i => i.platform))].slice(0, 4)
      .map(p => `<span class="tag">${esc(p)}</span>`).join('');
    return `<article class="card reveal" style="--seas:${s.a};--d:${Math.min(gi, 8) * .04}s" data-group="${esc(g.key)}">
      <div class="card-top">
        <span class="card-badge">${s.short}</span>
        <div class="card-head">
          <h3 class="card-school">${esc(g.school)}</h3>
          ${g.subtitle ? `<p class="card-sub">${esc(g.subtitle)}</p>` : ''}
        </div>
        <button class="card-fav${allFav ? ' on' : ''}" type="button" data-fav-group="${esc(g.key)}" aria-label="收藏该校全部资源" title="收藏该校全部资源">${ICON.star}</button>
      </div>
      <div class="card-items">${shown.map(itemRow).join('')}</div>
      <div class="card-foot">
        <div class="card-tags"><span class="tag">${s.label}</span>${tags}${more > 0 ? `<span class="tag">+${more}</span>` : ''}</div>
        <button class="card-more" type="button" data-open="${esc(g.key)}">查看全部（${g.items.length}）→</button>
      </div>
    </article>`;
  }).join('');

  observeReveals();
}

/* ───────── 收藏 / 打开抽屉 ───────── */
$('#results').addEventListener('click', e => {
  const favBtn = e.target.closest('[data-fav-group]');
  if (favBtn) {
    const g = schoolMap.get(favBtn.dataset.favGroup);
    if (!g) return;
    const allFav = g.items.every(i => state.favs.has(i.key));
    g.items.forEach(i => allFav ? state.favs.delete(i.key) : state.favs.add(i.key));
    saveFavs();
    renderResults();
    return;
  }
  const openBtn = e.target.closest('[data-open]');
  if (openBtn) openDrawer(openBtn.dataset.open);
});

let drawerKey = null;
function openDrawer(key) {
  const g = schoolMap.get(key);
  if (!g) return;
  drawerKey = key;
  const s = seasonOf(g.type);
  $('#drawerKicker').textContent = `${s.label.toUpperCase()} · ${g.items.length} 项`;
  $('#drawerTitle').textContent = g.school;
  $('#drawerSub').textContent = g.subtitle || '暂无副标题';
  renderDrawerBody(g);
  const veil = $('#drawerVeil'), drawer = $('#drawer');
  veil.hidden = false; drawer.classList.add('open'); drawer.setAttribute('aria-hidden', 'false');
  requestAnimationFrame(() => veil.classList.add('show'));
  document.body.style.overflow = 'hidden';
  setTimeout(() => $('#drawerClose').focus(), 150);
}
function renderDrawerBody(g) {
  $('#drawerBody').innerHTML = g.items.map((item, i) => {
    const on = state.favs.has(item.key);
    const inner = `
      <div class="d-top"><span class="pf">${esc(PLATFORM_BADGE[item.platform] || item.platform)}</span><span class="tag">${String(i + 1).padStart(2, '0')}</span></div>
      <p class="d-name">${esc(item.name)}</p>
      ${item.desc ? `<p class="d-desc">${esc(item.desc)}</p>` : ''}
      <p class="d-url">${esc(item.url || '待补链接')}</p>
      <div class="d-actions">
        <button class="fav-btn${on ? ' on' : ''}" type="button" data-fav-item="${esc(item.key)}">${ICON.star}<span>${on ? '已收藏' : '收藏'}</span></button>
        ${item.url ? `<span style="font-size:12px;color:var(--text-dim)">打开链接 ↗</span>` : ''}
      </div>`;
    return item.url
      ? `<a class="d-item" href="${esc(item.url)}" target="_blank" rel="noopener">${inner}</a>`
      : `<div class="d-item" style="opacity:.65">${inner}</div>`;
  }).join('');
}
function closeDrawer() {
  const veil = $('#drawerVeil'), drawer = $('#drawer');
  drawer.classList.remove('open'); drawer.setAttribute('aria-hidden', 'true');
  veil.classList.remove('show');
  document.body.style.overflow = '';
  setTimeout(() => { veil.hidden = true; }, 320);
  drawerKey = null;
}
$('#drawerVeil').addEventListener('click', closeDrawer);
$('#drawerClose').addEventListener('click', closeDrawer);
$('#drawerBody').addEventListener('click', e => {
  const btn = e.target.closest('[data-fav-item]');
  if (!btn) return;
  e.preventDefault(); e.stopPropagation();
  const k = btn.dataset.favItem;
  state.favs.has(k) ? state.favs.delete(k) : state.favs.add(k);
  saveFavs();
  if (drawerKey) renderDrawerBody(schoolMap.get(drawerKey));
  renderResults();
});

/* ───────── 搜索 / 排序 / 导出 ───────── */
const searchInput = $('#search');
function applySearch() {
  const raw = searchInput.value.trim().toLowerCase();
  state.terms = raw ? raw.split(/\s+/).filter(Boolean) : [];
  $('#clearSearch').hidden = !raw;
  renderResults();
}
searchInput.addEventListener('input', applySearch);
$('#clearSearch').addEventListener('click', () => { searchInput.value = ''; applySearch(); searchInput.focus(); });
$('#favOnly').addEventListener('change', e => { state.favOnly = e.target.checked; renderResults(); });
$('#sort').addEventListener('change', e => { state.sort = e.target.value; renderResults(); });
$('#heroSearch').addEventListener('click', () => { openCmd(); });
$('#resetFilters').addEventListener('click', () => {
  state.category = 'all'; state.terms = []; state.favOnly = false; state.sort = 'default';
  searchInput.value = ''; $('#clearSearch').hidden = true;
  $('#favOnly').checked = false; $('#sort').value = 'default';
  renderTabs(); renderResults();
});

$('#exportBtn').addEventListener('click', () => {
  const groups = filteredSchools();
  const data = {
    generatedAt: new Date().toISOString(),
    catalogUpdated,
    source: 'https://github.com/uwvwko-zzz/robocon-opensource',
    count: groups.reduce((s, g) => s + g.items.length, 0),
    catalog: groups.map(g => [g.type, g.school, g.subtitle,
      g.items.map(i => (i.desc ? [i.name, i.url, i.desc] : [i.name, i.url]))]),
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `robocon-catalog-${data.generatedAt.slice(0, 10)}.json`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
});

/* ───────── 渲染：统计面板 ───────── */
function renderStats() {
  const platformCount = {};
  for (const i of FLAT) platformCount[i.platform] = (platformCount[i.platform] || 0) + 1;
  const schoolTotals = new Map();
  for (const g of SCHOOLS) schoolTotals.set(g.school, (schoolTotals.get(g.school) || 0) + g.items.length);
  const schoolCounts = [...schoolTotals.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10);

  const cards = [
    [FLAT.length, '收录资源条目', 'link', 'var(--accent-2)'],
    [SCHOOLS.length, '开源学校 / 队伍', 'school', 'var(--accent)'],
    [Object.keys(platformCount).length, '来源平台', 'layers', 'var(--accent-3)'],
    [state.favs.size, '我的收藏', 'box', 'var(--warn)'],
  ];
  $('#statCards').innerHTML = cards.map(([n, label, ico, color]) =>
    `<div class="stat-card" style="--sc:${color}">
      <span class="sc-ico">${ICON[ico]}</span>
      <b data-count="${n}">${n}</b><span>${label}</span>
    </div>`).join('');

  const maxSchool = Math.max(1, ...schoolCounts.map(s => s[1]));
  $('#schoolBars').innerHTML = schoolCounts.map(([name, n], i) =>
    `<div class="bar-row">
      <span class="bar-name" title="${esc(name)}">${esc(name)}</span>
      <span class="bar-track"><span class="bar-fill" data-w="${(n / maxSchool * 100).toFixed(1)}" style="transition-delay:${i * 30}ms"></span></span>
      <span class="bar-val">${n}</span>
    </div>`).join('');

  const palette = ['#5b8cff', '#6ee7ff', '#a78bfa', '#3ddc97', '#f6c177', '#ff7a90', '#38bdf8', '#94a3b8', '#fb923c'];
  const entries = Object.entries(platformCount).sort((a, b) => b[1] - a[1]);
  const total = FLAT.length || 1;
  let acc = 0;
  const segs = entries.map(([, n], i) => {
    const start = acc / total * 360;
    acc += n;
    const end = acc / total * 360;
    return `${palette[i % palette.length]} ${start.toFixed(2)}deg ${end.toFixed(2)}deg`;
  }).join(',');
  $('#donut').style.background = `conic-gradient(${segs})`;
  $('#donutTotal').innerHTML = `${FLAT.length}<small>条资源</small>`;
  $('#platformLegend').innerHTML = entries.map(([name, n], i) =>
    `<li><i style="background:${palette[i % palette.length]}"></i><span class="lg-name">${esc(name)}</span><b>${n}</b></li>`).join('');

  animateBars();
}

function animateBars() {
  requestAnimationFrame(() => {
    $$('.bar-fill').forEach(b => { b.style.width = b.dataset.w + '%'; });
  });
}

/* ───────── 数字滚动 ───────── */
function animateCounts(root = document) {
  $$('[data-count]', root).forEach(el => {
    if (el.dataset.done) return;
    el.dataset.done = '1';
    const target = +el.dataset.count;
    if (REDUCED || target < 5) { el.textContent = target; return; }
    const dur = 900, t0 = performance.now();
    const tick = now => {
      const p = Math.min(1, (now - t0) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * eased);
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}

/* ───────── reveal 动画 ───────── */
let io = null;
function observeReveals() {
  if (!('IntersectionObserver' in window)) { $$('.reveal').forEach(n => n.classList.add('in')); return; }
  if (!io) {
    io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { threshold: .08, rootMargin: '0px 0px -40px 0px' });
  }
  $$('.reveal:not(.in)').forEach(n => io.observe(n));
}

/* ───────── 导航：滚动进度 / active / to-top ───────── */
const nav = $('#nav'), toTop = $('#toTop'), scrollBar = $('#scrollBar');
function onScroll() {
  const y = scrollY;
  const h = document.documentElement.scrollHeight - innerHeight;
  scrollBar.style.width = (h > 0 ? Math.min(100, y / h * 100) : 0) + '%';
  nav.classList.toggle('scrolled', y > 10);
  toTop.classList.toggle('show', y > 600);
  let cur = '';
  for (const sec of ['rules', 'constellation', 'directory', 'stats', 'about']) {
    const el = document.getElementById(sec);
    if (el && el.getBoundingClientRect().top <= 140) cur = sec;
  }
  $$('.nav-links a').forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + cur));
}
addEventListener('scroll', onScroll, { passive: true });
onScroll();
toTop.addEventListener('click', () => scrollTo({ top: 0, behavior: REDUCED ? 'auto' : 'smooth' }));

/* ───────── 复制 QQ ───────── */
$('#copyQq').addEventListener('click', async () => {
  const status = $('#copyStatus');
  try { await navigator.clipboard.writeText('2478920603'); status.textContent = '已复制到剪贴板 ✓'; }
  catch { status.textContent = '请手动复制：2478920603'; }
  setTimeout(() => { status.textContent = ''; }, 3200);
});


/* ───────── 随机探索 ───────── */
function randomExplore() {
  if (!FLAT.length) return;
  const item = FLAT[Math.floor(Math.random() * FLAT.length)];
  if (item.url) window.open(item.url, '_blank', 'noopener');
  else openDrawer(`${item.type}|${item.school}`);
}
$('#randomBtn').addEventListener('click', randomExplore);

/* ───────── Command palette ───────── */
const cmd = $('#cmd'), cmdVeil = $('#cmdVeil'), cmdInput = $('#cmdInput'), cmdList = $('#cmdList');
let cmdItems = [], cmdActive = 0, cmdOpen = false;

const COMMANDS = [
  { group: '导航', title: '比赛规则', sub: '2027 赛季规则 PDF', hint: 'GOTO', run: () => go('#rules') },
  { group: '导航', title: '开源星图', sub: '交互式学校星座图', hint: 'GOTO', run: () => go('#constellation') },
  { group: '导航', title: '资源索引', sub: '浏览、筛选全部开源条目', hint: 'GOTO', run: () => go('#directory') },
  { group: '导航', title: '数据面板', sub: '各校与平台统计', hint: 'GOTO', run: () => go('#stats') },
  { group: '导航', title: '关于本站', sub: '联系方式与版本信息', hint: 'GOTO', run: () => go('#about') },
  { group: '操作', title: '随机探索', sub: '随机打开一个开源项目', hint: 'RANDOM', run: () => { closeCmd(); randomExplore(); } },
  { group: '操作', title: '切换主题', sub: '深海 / 冰川', hint: 'THEME', run: () => { setTheme(document.documentElement.dataset.theme === 'abyss' ? 'glacier' : 'abyss'); } },
  { group: '操作', title: '仅看收藏', sub: '筛选已收藏的资源', hint: 'FAV', run: () => { state.favOnly = !state.favOnly; $('#favOnly').checked = state.favOnly; renderResults(); go('#directory'); } },
  { group: '操作', title: '导出 JSON', sub: '导出当前筛选结果为 JSON', hint: 'EXPORT', run: () => $('#exportBtn').click() },
  { group: '操作', title: '复制 QQ', sub: '2478920603', hint: 'COPY', run: () => $('#copyQq').click() },
  { group: '操作', title: '打开 GitHub 仓库', sub: 'uwvwko-zzz/robocon-opensource', hint: 'OPEN', run: () => window.open('https://github.com/uwvwko-zzz/robocon-opensource', '_blank', 'noopener') },
];
function go(hash) {
  closeCmd();
  const el = $(hash);
  if (el) el.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'start' });
}
function renderCmd() {
  const q = cmdInput.value.trim().toLowerCase();
  const cmds = COMMANDS.filter(c => !q || `${c.title} ${c.sub} ${c.group}`.toLowerCase().includes(q));
  const res = q
    ? FLAT.filter(i => matches(i, [q])).slice(0, 8)
    : FLAT.slice(0, 6);
  cmdItems = [];
  let html = '';
  if (cmds.length) {
    html += `<div class="cmd-group">指令 · COMMANDS</div>`;
    cmds.forEach(c => {
      const idx = cmdItems.length;
      cmdItems.push({ run: c.run });
      html += `<div class="cmd-item" role="option" data-i="${idx}">
        <span class="cmd-ico">${esc(c.hint.slice(0, 2))}</span>
        <span class="cmd-body"><span class="cmd-title">${esc(c.title)}</span><span class="cmd-sub">${esc(c.sub)}</span></span>
        <span class="cmd-hint">↵</span>
      </div>`;
    });
  }
  if (res.length) {
    html += `<div class="cmd-group">${q ? '资源 · RESULTS' : '最近收录 · RECENT'}</div>`;
    res.forEach(item => {
      const idx = cmdItems.length;
      const s = seasonOf(item.type);
      cmdItems.push({ run: () => { closeCmd(); if (item.url) window.open(item.url, '_blank', 'noopener'); else openDrawer(`${item.type}|${item.school}`); } });
      html += `<div class="cmd-item" role="option" data-i="${idx}">
        <span class="cmd-ico">${s.short}</span>
        <span class="cmd-body"><span class="cmd-title">${esc(item.name)}</span><span class="cmd-sub">${esc(item.school)} · ${esc(item.platform)}</span></span>
        <span class="cmd-hint">${item.url ? '↗' : '·'}</span>
      </div>`;
    });
  }
  if (!html) html = `<div class="cmd-empty">没有找到匹配的资源或指令</div>`;
  cmdList.innerHTML = html;
  cmdActive = 0;
  updateCmdActive();
  $$('.cmd-item', cmdList).forEach(el => {
    el.addEventListener('mousemove', () => { cmdActive = +el.dataset.i; updateCmdActive(); });
    el.addEventListener('click', () => { const it = cmdItems[+el.dataset.i]; if (it) it.run(); });
  });
}
function updateCmdActive() {
  $$('.cmd-item', cmdList).forEach(el => el.classList.toggle('active', +el.dataset.i === cmdActive));
  const active = $('.cmd-item.active', cmdList);
  if (active) active.scrollIntoView({ block: 'nearest' });
}
function openCmd() {
  cmdOpen = true;
  cmd.hidden = false; cmdVeil.hidden = false;
  document.body.style.overflow = 'hidden';
  cmdInput.value = '';
  renderCmd();
  requestAnimationFrame(() => { cmd.classList.add('open'); cmdVeil.classList.add('show'); cmdInput.focus(); });
}
function closeCmd() {
  if (!cmdOpen) return;
  cmdOpen = false;
  cmd.classList.remove('open'); cmdVeil.classList.remove('show');
  document.body.style.overflow = '';
  setTimeout(() => { cmd.hidden = true; cmdVeil.hidden = true; }, 240);
}
$('#openCmd').addEventListener('click', openCmd);
cmdVeil.addEventListener('click', closeCmd);
cmdInput.addEventListener('input', renderCmd);
cmdInput.addEventListener('keydown', e => {
  if (e.key === 'ArrowDown') { e.preventDefault(); cmdActive = Math.min(cmdItems.length - 1, cmdActive + 1); updateCmdActive(); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); cmdActive = Math.max(0, cmdActive - 1); updateCmdActive(); }
  else if (e.key === 'Enter') { e.preventDefault(); const it = cmdItems[cmdActive]; if (it) it.run(); }
});
addEventListener('keydown', e => {
  const tag = (e.target.tagName || '').toLowerCase();
  const typing = tag === 'input' || tag === 'textarea' || tag === 'select' || e.target.isContentEditable;
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); cmdOpen ? closeCmd() : openCmd(); return; }
  if (e.key === '/' && !typing && !cmdOpen) { e.preventDefault(); openCmd(); return; }
  if (e.key === 'Escape') {
    if (cmdOpen) closeCmd();
    else if (drawerKey) closeDrawer();
    else if (state.terms.length) { searchInput.value = ''; applySearch(); }
  }
});

/* ───────── 鼠标聚光 ───────── */
if (matchMedia('(pointer:fine)').matches && !REDUCED) {
  document.body.classList.add('pointer-fine');
  const spot = $('#spotlight');
  addEventListener('pointermove', e => {
    spot.style.setProperty('--mx', e.clientX + 'px');
    spot.style.setProperty('--my', e.clientY + 'px');
  }, { passive: true });
}

/* ───────── 背景粒子 / 星图 ───────── */
(function ambient() {
  const canvas = $('#ambient');
  if (REDUCED) { canvas.style.display = 'none'; return; }
  const ctx = canvas.getContext('2d');
  let w, h, dpr, pts = [], raf = null, mouse = { x: -999, y: -999 };
  function resize() {
    dpr = Math.min(2, devicePixelRatio || 1);
    w = canvas.width = innerWidth * dpr;
    h = canvas.height = innerHeight * dpr;
    canvas.style.width = innerWidth + 'px';
    canvas.style.height = innerHeight + 'px';
    const count = Math.min(70, Math.round(innerWidth * innerHeight / 26000));
    pts = Array.from({ length: count }, () => ({
      x: Math.random() * w, y: Math.random() * h,
      vx: (Math.random() - .5) * .16 * dpr, vy: (Math.random() - .5) * .16 * dpr,
      r: (Math.random() * 1.1 + .4) * dpr,
    }));
  }
  function draw() {
    ctx.clearRect(0, 0, w, h);
    const light = document.documentElement.dataset.theme === 'glacier';
    const dotCol = light ? 'rgba(40,80,180,.30)' : 'rgba(150,200,255,.5)';
    const lineCol = light ? '40,80,180' : '120,180,255';
    const linkDist = 130 * dpr;
    for (const p of pts) {
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0 || p.x > w) p.vx *= -1;
      if (p.y < 0 || p.y > h) p.vy *= -1;
      const dxm = p.x - mouse.x * dpr, dym = p.y - mouse.y * dpr;
      const dm = Math.hypot(dxm, dym);
      if (dm < 120 * dpr && dm > 0) { p.x += dxm / dm * .35; p.y += dym / dm * .35; }
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = dotCol;
      ctx.fill();
    }
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        const a = pts[i], b = pts[j];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < linkDist) {
          ctx.beginPath();
          ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
          ctx.strokeStyle = `rgba(${lineCol},${(1 - d / linkDist) * (light ? .10 : .13)})`;
          ctx.lineWidth = dpr;
          ctx.stroke();
        }
      }
    }
    raf = requestAnimationFrame(draw);
  }
  addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
  addEventListener('pointerleave', () => { mouse.x = -999; mouse.y = -999; });
  addEventListener('resize', () => { resize(); }, { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { cancelAnimationFrame(raf); raf = null; }
    else if (!raf) draw();
  });
  resize(); draw();
})();


/* ───────── 开场动画 ───────── */
(function intro() {
  const el = $('#intro');
  if (!el) return;
  let seen = false;
  try { seen = sessionStorage.getItem('rc4-intro') === '1'; } catch { /* ignore */ }
  if (REDUCED || seen) { el.remove(); return; }
  document.body.classList.add('intro-active');
  let done = false;
  const end = () => {
    if (done) return; done = true;
    document.body.classList.remove('intro-active');
    document.body.classList.add('intro-done');
    try { sessionStorage.setItem('rc4-intro', '1'); } catch { /* ignore */ }
    setTimeout(() => el.remove(), 900);
  };
  el.addEventListener('click', end);
  setTimeout(end, 950);
})();

/* ───────── 光标拖尾 / 卡片聚光 / 磁吸按钮 ───────── */
if (matchMedia('(pointer:fine)').matches && !REDUCED) {
  const ring = document.createElement('div');
  ring.className = 'cursor-ring';
  document.body.appendChild(ring);
  let x = innerWidth / 2, y = innerHeight / 2, tx = x, ty = y, shown = false;
  addEventListener('pointermove', e => {
    tx = e.clientX; ty = e.clientY;
    if (!shown) { shown = true; ring.classList.add('on'); }
    const card = e.target.closest('.card,.rule,.stat-card,.map-card');
    if (card) {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--cx', (e.clientX - r.left) + 'px');
      card.style.setProperty('--cy', (e.clientY - r.top) + 'px');
    }
    const mag = e.target.closest('.btn.primary');
    if (mag) {
      const r = mag.getBoundingClientRect();
      const mx = (e.clientX - (r.left + r.width / 2)) * 0.14;
      const my = (e.clientY - (r.top + r.height / 2)) * 0.22;
      mag.style.transform = `translate(${mx.toFixed(2)}px,${my.toFixed(2)}px)`;
    }
  }, { passive: true });
  addEventListener('pointerout', e => {
    const mag = e.target.closest && e.target.closest('.btn.primary');
    if (mag && !mag.contains(e.relatedTarget)) mag.style.transform = '';
  });
  document.addEventListener('pointerover', e => {
    const hot = e.target.closest && e.target.closest('a,button,input,select,.card,.rule,.stat-card,.map-stage canvas');
    ring.classList.toggle('hot', !!hot);
  });
  addEventListener('pointerleave', () => ring.classList.remove('on'));
  (function follow() {
    x += (tx - x) * 0.16; y += (ty - y) * 0.16;
    ring.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
    requestAnimationFrame(follow);
  })();
}

/* ───────── 开源星图 ───────── */
(function starMap() {
  const stage = $('#mapStage'), canvas = $('#starMap'), tip = $('#mapTip'), legend = $('#mapLegend');
  if (!stage || !canvas) return;
  const ctx = canvas.getContext('2d');
  const TYPES = ['2026', '2027', 'docs'];
  const LABEL = { '2026': '2026 工程', '2027': '2027 工程', docs: '学习文档' };
  const RING = { '2026': 0.40, '2027': 0.68, docs: 0.94 };
  const SPEED = { '2026': 0.055, '2027': -0.038, docs: 0.022 };
  let W = 0, H = 0, dpr = 1, nodes = [], hover = null, active = new Set(TYPES);
  let rot = 0, last = performance.now(), raf = null;

  const colors = () => document.documentElement.dataset.theme === 'glacier'
    ? { '2026': '#1e6bff', '2027': '#7c5cf5', docs: '#0d9488' }
    : { '2026': '#6ee7ff', '2027': '#a78bfa', docs: '#3ddc97' };

  const byType = { '2026': [], '2027': [], docs: [] };
  for (const g of SCHOOLS) (byType[g.type] || byType.docs).push(g);

  let idx = 0;
  for (const type of TYPES) {
    const arr = byType[type];
    arr.forEach((g, i) => {
      nodes.push({
        g, type,
        angle: (i / Math.max(1, arr.length)) * Math.PI * 2 + idx * 0.42,
        radial: RING[type] * (0.92 + ((i * 5) % 5) * 0.04),
        size: 4 + Math.min(5.5, g.items.length * 1.15),
        phase: idx * 0.9,
        speed: SPEED[type],
      });
      idx++;
    });
  }

  function renderLegend() {
    legend.innerHTML = TYPES.map(t => {
      const c = byType[t].length;
      return `<button type="button" data-t="${t}" class="${active.has(t) ? 'on' : ''}" aria-pressed="${active.has(t)}" style="--lc:${colors()[t]}"><i></i>${LABEL[t]}<b>${c}</b></button>`;
    }).join('');
  }
  legend.addEventListener('click', e => {
    const btn = e.target.closest('button[data-t]');
    if (!btn) return;
    const t = btn.dataset.t;
    if (active.has(t)) active.delete(t); else active.add(t);
    if (!active.size) active.add(t);
    renderLegend();
    if (hover && !active.has(hover.type)) { hover = null; tip.hidden = true; canvas.classList.remove('hovering'); }
    if (REDUCED) draw();
  });

  function resize() {
    const r = stage.getBoundingClientRect();
    dpr = Math.min(2, devicePixelRatio || 1);
    W = r.width; H = r.height;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    place();
  }
  function now() { return REDUCED ? 0 : performance.now() / 1000; }
  function place() {
    const rx = Math.min(W * 0.44, 560), ry = H * 0.44;
    const cx = W / 2, cy = H / 2;
    const t = now();
    for (const n of nodes) {
      const a = n.angle + t * n.speed;
      const wob = 1 + Math.sin(t * 0.6 + n.phase) * 0.012;
      n.x = cx + Math.cos(a) * rx * n.radial * wob;
      n.y = cy + Math.sin(a) * ry * n.radial * wob;
    }
  }
  function draw() {
    if (!W || !H) return;
    place();
    const t = now();
    const cols = colors();
    const light = document.documentElement.dataset.theme === 'glacier';
    const rx = Math.min(W * 0.44, 560), ry = H * 0.44;
    const cx = W / 2, cy = H / 2;
    ctx.clearRect(0, 0, W, H);

    // 同心轨道
    for (const type of TYPES) {
      const on = active.has(type);
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx * RING[type], ry * RING[type], 0, 0, Math.PI * 2);
      ctx.strokeStyle = cols[type];
      ctx.globalAlpha = on ? (light ? 0.18 : 0.14) : 0.04;
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 7]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    }
    // 中心
    const pulse = 1 + Math.sin(t * 1.8) * 0.16;
    const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, 46 * pulse);
    core.addColorStop(0, light ? 'rgba(47,102,245,.30)' : 'rgba(110,231,255,.38)');
    core.addColorStop(1, 'transparent');
    ctx.fillStyle = core;
    ctx.beginPath(); ctx.arc(cx, cy, 46 * pulse, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx, cy, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = light ? '#1e6bff' : '#bff4ff'; ctx.fill();
    if (!REDUCED) {
      ctx.beginPath();
      ctx.arc(cx, cy, 10 + ((t * 22) % 46), 0, Math.PI * 2);
      ctx.strokeStyle = light ? 'rgba(47,102,245,.25)' : 'rgba(110,231,255,.3)';
      ctx.globalAlpha = 1 - ((t * 22) % 46) / 46;
      ctx.lineWidth = 1; ctx.stroke(); ctx.globalAlpha = 1;
    }

    // 星座连线（同轨道相邻）
    for (const type of TYPES) {
      if (!active.has(type)) continue;
      const list = nodes.filter(n => n.type === type);
      if (list.length < 2) continue;
      ctx.beginPath();
      for (let i = 0; i < list.length; i++) {
        const a = list[i], b = list[(i + 1) % list.length];
        ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
      }
      ctx.strokeStyle = cols[type];
      ctx.globalAlpha = 0.07;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // 星点
    for (const n of nodes) {
      const on = active.has(n.type);
      const isHover = hover === n;
      const alpha = on ? (isHover ? 1 : 0.9) : 0.16;
      const col = cols[n.type];
      const r = n.size * (isHover ? 1.22 + Math.sin(t * 5) * 0.06 : 1);
      ctx.globalAlpha = alpha;
      // 光晕
      const glow = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, r * 3.4);
      glow.addColorStop(0, col + (light ? '55' : '66'));
      glow.addColorStop(1, col + '00');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(n.x, n.y, r * 3.4, 0, Math.PI * 2); ctx.fill();
      // 实心
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(n.x, n.y, r * 0.62, 0, Math.PI * 2); ctx.fill();
      // 外环
      ctx.strokeStyle = col;
      ctx.globalAlpha = alpha * (isHover ? 0.95 : 0.55);
      ctx.lineWidth = isHover ? 1.6 : 1;
      ctx.beginPath(); ctx.arc(n.x, n.y, r, 0, Math.PI * 2); ctx.stroke();
      // 标签
      const showLabel = isHover || (on && n.g.items.length >= 4);
      if (showLabel) {
        ctx.globalAlpha = isHover ? 1 : (light ? 0.42 : 0.38);
        ctx.fillStyle = light ? '#0c1530' : '#dfe8ff';
        ctx.font = `${isHover ? 700 : 500} ${isHover ? 12 : 10.5}px "PingFang SC","Microsoft YaHei",sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(n.g.school, n.x, n.y + r + 7);
      }
      ctx.globalAlpha = 1;
    }
  }
  function loop() {
    draw();
    raf = requestAnimationFrame(loop);
  }
  function start() {
    if (REDUCED) { draw(); return; }
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); }
  }
  function stop() { if (raf) { cancelAnimationFrame(raf); raf = null; } }

  function hitTest(mx, my) {
    let best = null, bd = 20 * 20;
    for (const n of nodes) {
      if (!active.has(n.type)) continue;
      const dx = n.x - mx, dy = n.y - my;
      const d = dx * dx + dy * dy;
      if (d < bd) { bd = d; best = n; }
    }
    return best;
  }
  function showTip(n) {
    if (!n) { tip.hidden = true; canvas.classList.remove('hovering'); return; }
    const col = colors()[n.type];
    tip.hidden = false;
    tip.style.setProperty('--tc', col);
    tip.style.left = Math.max(90, Math.min(W - 90, n.x)) + 'px';
    tip.style.top = Math.max(120, n.y - 16) + 'px';
    tip.innerHTML = `<div class="mt-k"><i></i>${LABEL[n.type]} · ${n.g.items.length} 项</div>
      <h4>${esc(n.g.school)}</h4>
      ${n.g.subtitle ? `<p>${esc(n.g.subtitle)}</p>` : ''}
      <div class="mt-meta"><span class="tag">点击展开 →</span></div>`;
  }
  function setHover(n) {
    if (n === hover) return;
    hover = n;
    canvas.classList.toggle('hovering', !!n);
    showTip(n);
    if (REDUCED) draw();
  }
  function localPos(e) {
    const r = stage.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  canvas.addEventListener('pointermove', e => {
    if (!W) return;
    const p = localPos(e);
    setHover(hitTest(p.x, p.y));
    if (hover) { tip.style.left = Math.max(90, Math.min(W - 90, hover.x)) + 'px'; tip.style.top = Math.max(120, hover.y - 16) + 'px'; }
  });
  canvas.addEventListener('pointerleave', () => setHover(null));
  canvas.addEventListener('click', e => {
    const p = localPos(e);
    const n = hitTest(p.x, p.y);
    if (n) openDrawer(n.g.key);
  });

  renderLegend();
  resize();
  const onResize = () => { resize(); if (REDUCED) draw(); };
  if ('ResizeObserver' in window) new ResizeObserver(onResize).observe(stage);
  else addEventListener('resize', onResize);
  start();
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else start(); });
  // 主题切换时重绘
  $('#themeToggle').addEventListener('click', () => { renderLegend(); if (REDUCED) setTimeout(draw, 0); });
})();

/* ───────── 启动 ───────── */
setTheme(document.documentElement.dataset.theme);
renderTabs();
renderStats();
renderResults();
observeReveals();
animateCounts();
setTimeout(() => { observeReveals(); }, 80);

})();
