/* ══════════════════════════════════════════════════════════════
   机械图鉴 · MACHINE INDEX — V5 / Kimi
   纯原生 JS · 读取 ../data.js · 硬边交互 + 逆运动学机械臂
   ══════════════════════════════════════════════════════════════ */
(() => {
'use strict';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
let armDrawStatic = null;
const store = {
  get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } },
};

/* ───────── 平台识别 ───────── */
const PLATFORMS = {
  'github.com': 'GitHub', 'oshwhub.com': '立创开源', 'bbs.robomaster.com': 'RM 论坛',
  'forum.aidlux.com': 'AidLux', 'feishu.cn': '飞书文档', 'zhihu.com': '知乎', 'bilibili.com': 'B 站',
};
const platformOf = url => {
  if (!url) return '待补链接';
  try {
    const host = new URL(url).hostname.toLowerCase();
    for (const [d, n] of Object.entries(PLATFORMS)) if (host === d || host.endsWith('.' + d)) return n;
    return '站外文章';
  } catch { return '站外文章'; }
};

/* ───────── 规则数据 ───────── */
const RULES = [
  {
    title: '足式机器人挑战赛', code: 'LEGGED ROBOT CHALLENGE',
    groups: [{ label: '官方规则', items: [['V2.0', '2027年足式机器人挑战赛-V2.0.pdf'], ['V1.0', '2027年足式机器人挑战赛-V1.0.pdf']] }],
  },
  {
    title: '主赛道 · 女娲补天', code: 'MAIN TRACK · NUWA',
    groups: [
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
    ],
  },
  {
    title: '排球 · 沙排之王', code: 'VOLLEYBALL · BEACH KING',
    groups: [{ label: '官方规则', items: [['V1', '第二十六届全国大学生机器人大赛ROBOCON沙排之王比赛规则V1(1).pdf']] }],
  },
  {
    title: '智慧农业 · 五谷丰登', code: 'AGRICULTURE · DUEL',
    groups: [{ label: '对抗赛', items: [['规则', '智慧农业_u201C五谷丰登_u201D机器人对抗赛主题与规则.pdf']] }],
  },
  {
    title: '智慧农业 · 长乐未秧', code: 'AGRICULTURE · MISSION',
    groups: [{ label: '任务赛', items: [['规则', '智慧农业_u201C长乐未秧_u201D机器人任务赛主题与规则.pdf']] }],
  },
];

/* ───────── 编目整理 ───────── */
const FLAT = [];
const SCHOOLS = [];
const schoolMap = new Map();
for (const [type, schoolRaw, subtitle, items] of catalog) {
  const school = schoolRaw.trim();
  const key = `${type}|${school}`;
  let g = schoolMap.get(key);
  if (!g) {
    g = { key, type, school, subtitle: (subtitle || '').trim(), items: [] };
    schoolMap.set(key, g);
    SCHOOLS.push(g);
  }
  if (!g.subtitle && subtitle) g.subtitle = subtitle.trim();
  for (const [name, url, desc] of items) {
    const item = {
      key: `${key}|${name}`, name, url: url || '', desc: desc || '',
      platform: platformOf(url), type, school, subtitle: g.subtitle,
    };
    g.items.push(item);
    FLAT.push(item);
  }
}

const CAT_LABEL = { '2026': '2026 工程', '2027': '2027 工程', docs: '学习文档' };
const CAT_STAMP = { '2026': '26', '2027': '27', docs: 'DOC' };

/* ───────── 状态（与 URL 查询同步） ───────── */
const qs = new URLSearchParams(location.search);
const state = {
  cat: qs.get('cat') || 'all',
  plat: qs.get('plat') || 'all',
  terms: (qs.get('q') || '').trim().toLowerCase().split(/\s+/).filter(Boolean),
  sort: qs.get('sort') || 'default',
  view: store.get('rc5-view', 'grid'),
  favOnly: qs.get('fav') === '1',
  favs: new Set(store.get('rc5-favs', [])),
};
const saveFavs = () => store.set('rc5-favs', [...state.favs]);
function syncUrl() {
  const p = new URLSearchParams();
  if (state.cat !== 'all') p.set('cat', state.cat);
  if (state.plat !== 'all') p.set('plat', state.plat);
  if (state.terms.length) p.set('q', state.terms.join(' '));
  if (state.sort !== 'default') p.set('sort', state.sort);
  if (state.favOnly) p.set('fav', '1');
  const s = p.toString();
  history.replaceState(null, '', location.pathname + (s ? '?' + s : '') + location.hash);
}

/* ───────── 主题 ───────── */
function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  store.set('rc5-theme', theme);
  const meta = $('meta[name="theme-color"]');
  if (meta) meta.content = theme === 'ink' ? '#0e0e0d' : '#f2efe6';
  if (armDrawStatic) armDrawStatic();
}
setTheme(store.get('rc5-theme', 'paper'));
$('#themeToggle').addEventListener('click', () => {
  setTheme(document.documentElement.dataset.theme === 'paper' ? 'ink' : 'paper');
});

/* ───────── Toast ───────── */
let toastTimer = null;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2400);
}

/* ───────── 顶部基础信息 ───────── */
const upd = catalogUpdated || '—';
$('#heroUpdatedTag').textContent = 'UPDATED ' + upd;
$('#catalogUpdated').textContent = upd;
$('#aboutUpdated').textContent = upd;
$('#aboutScale').textContent = `${FLAT.length} 条资源 · ${SCHOOLS.length} 校次`;

const platSet = new Set(FLAT.map(i => i.platform));
$('#heroStats').innerHTML = [
  [FLAT.length, '收录条目'], [SCHOOLS.length, '学校 / 校次'],
  [platSet.size, '来源平台'], [5, '规则手册'],
].map(([n, l]) => `<div class="hstat"><b>${n}</b><span>${l}</span></div>`).join('');

/* ───────── 跑马灯 ───────── */
const c26 = FLAT.filter(i => i.type === '2026').length, c27 = FLAT.filter(i => i.type === '2027').length, cdoc = FLAT.filter(i => i.type === 'docs').length;
const tickItems = ['ROBOCON OPEN SOURCE', '机械开源图鉴', `2026 工程 · ${c26} 条`, `2027 工程 · ${c27} 条`, `学习文档 · ${cdoc} 条`, '非官方 · 个人整理', 'LEARN / BUILD / SHARE'];
const tickHtml = `<span>${tickItems.map(s => `${esc(s)}<b>✦</b>`).join('')}</span>`;
$('#tickerTrack').innerHTML = tickHtml + tickHtml + tickHtml + tickHtml;

/* ───────── 规则手风琴 + PDF 预览 ───────── */
$('#ruleList').innerHTML = RULES.map((r, idx) => {
  const count = r.groups.reduce((s, g) => s + g.items.length, 0);
  const groupsHtml = r.groups.map(g => `
    <div class="ver-group">
      <h4>${esc(g.label.toUpperCase())}</h4>
      <div class="ver-btns">
        ${g.items.map(([v, file]) => {
          const href = '../docs/' + encodeURI(file);
          return `<a class="ver-pill" href="${esc(href)}" target="_blank" rel="noopener" title="新窗口打开 PDF">${esc(v)} ↗</a>`;
        }).join('')}
      </div>
    </div>`).join('');
  return `<div class="rule-item" data-ridx="${idx}">
    <button class="rule-row" type="button" aria-expanded="false">
      <span class="rule-num">R-0${idx + 1}</span>
      <span class="rule-name">${esc(r.title)}<small>${esc(r.code)}</small></span>
      <span class="rule-count">${count} 个版本</span>
      <span class="rule-arrow" aria-hidden="true">＋</span>
    </button>
    <div class="rule-body"><div class="rule-body-in">${groupsHtml}
      <div class="ver-group">
        <h4>预览</h4>
        <div class="ver-btns">
          ${r.groups.flatMap(g => g.items).map(([v, file]) => {
            const href = '../docs/' + encodeURI(file);
            return `<button class="ver-pill" type="button" data-pdf="${esc(href)}" data-title="${esc(r.title + ' ' + v)}" style="background:var(--orange);color:#fff">预览 ${esc(v)}</button>`;
          }).join('')}
        </div>
      </div>
    </div></div>
  </div>`;
}).join('');

$('#ruleList').addEventListener('click', e => {
  const pv = e.target.closest('[data-pdf]');
  if (pv) { openPdf(pv.dataset.pdf, pv.dataset.title); return; }
  const row = e.target.closest('.rule-row');
  if (row) {
    const item = row.closest('.rule-item');
    const open = item.classList.toggle('open');
    row.setAttribute('aria-expanded', String(open));
  }
});

function openPdf(url, title) {
  $('#pdfTitle').textContent = title + ' · PDF';
  $('#pdfDownload').href = url;
  $('#pdfFrame').src = url;
  $('#pdfModal').hidden = false;
  document.body.classList.add('modal-open');
}
function closePdf() {
  if ($('#pdfModal').hidden) return;
  $('#pdfModal').hidden = true;
  $('#pdfFrame').src = 'about:blank';
  document.body.classList.remove('modal-open');
}
$('#pdfClose').addEventListener('click', closePdf);

/* ───────── 筛选控件 ───────── */
function renderChips() {
  const cats = [['all', '全部'], ['2026', '2026 工程'], ['2027', '2027 工程'], ['docs', '学习文档']];
  $('#catChips').innerHTML = cats.map(([id, label]) =>
    `<button type="button" class="chip ${state.cat === id ? 'on' : ''}" data-cat="${id}" aria-pressed="${state.cat === id}">${label}<b>${countForCat(id)}</b></button>`).join('');

  const plats = [...new Set(FLAT.map(i => i.platform))].sort((a, b) => platCount(b) - platCount(a));
  $('#platChips').innerHTML = [['all', '全部平台'], ...plats.map(p => [p, p])].map(([id, label]) =>
    `<button type="button" class="chip ${state.plat === id ? 'on' : ''}" data-plat="${esc(id)}" aria-pressed="${state.plat === id}">${esc(label)}</button>`).join('');

  const vs = $('#viewSwitch');
  $$('.view-switch button').forEach(b => {
    const on = b.dataset.view === state.view;
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', String(on));
  });
  $('#favOnlyBtn').setAttribute('aria-pressed', String(state.favOnly));
  $('#favCount').textContent = state.favs.size;
  $('#sort').value = state.sort;
}
function countForCat(c) { return c === 'all' ? FLAT.length : FLAT.filter(i => i.type === c).length; }
function platCount(p) { return FLAT.filter(i => i.platform === p).length; }

$('#catChips').addEventListener('click', e => {
  const b = e.target.closest('[data-cat]');
  if (!b) return;
  state.cat = b.dataset.cat;
  renderChips(); renderResults(); syncUrl();
});
$('#platChips').addEventListener('click', e => {
  const b = e.target.closest('[data-plat]');
  if (!b) return;
  state.plat = b.dataset.plat;
  renderChips(); renderResults(); syncUrl();
});
$$('.view-switch button').forEach(b => b.addEventListener('click', () => {
  state.view = b.dataset.view;
  store.set('rc5-view', state.view);
  renderChips(); renderResults();
}));

const searchInput = $('#search');
searchInput.value = state.terms.join(' ');
$('#clearSearch').hidden = !state.terms.length;
searchInput.addEventListener('input', () => {
  state.terms = searchInput.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  $('#clearSearch').hidden = !searchInput.value;
  renderResults(); syncUrl();
});
$('#clearSearch').addEventListener('click', () => {
  searchInput.value = ''; state.terms = [];
  $('#clearSearch').hidden = true;
  renderResults(); syncUrl(); searchInput.focus();
});
$('#favOnlyBtn').addEventListener('click', () => {
  state.favOnly = !state.favOnly;
  renderChips(); renderResults(); syncUrl();
});
$('#sort').addEventListener('change', e => { state.sort = e.target.value; renderResults(); syncUrl(); });
$('#resetBtn').addEventListener('click', () => {
  state.cat = 'all'; state.plat = 'all'; state.terms = []; state.sort = 'default'; state.favOnly = false;
  searchInput.value = ''; $('#clearSearch').hidden = true;
  renderChips(); renderResults(); syncUrl();
});

function matches(item) {
  if (state.cat !== 'all' && item.type !== state.cat) return false;
  if (state.plat !== 'all' && item.platform !== state.plat) return false;
  if (state.favOnly && !state.favs.has(item.key)) return false;
  if (!state.terms.length) return true;
  const hay = `${item.school} ${item.subtitle} ${item.name} ${item.desc} ${item.platform} ${item.type}`.toLowerCase();
  return state.terms.every(t => hay.includes(t));
}

function filteredGroups() {
  const out = [];
  for (const g of SCHOOLS) {
    const items = g.items.filter(matches);
    if (items.length) out.push({ ...g, items });
  }
  if (state.sort === 'school') out.sort((a, b) => a.school.localeCompare(b.school, 'zh-CN'));
  else if (state.sort === 'count') out.sort((a, b) => b.items.length - a.items.length);
  return out;
}

/* ───────── 渲染结果 ───────── */
function renderResults() {
  const groups = filteredGroups();
  const totalItems = groups.reduce((s, g) => s + g.items.length, 0);
  const filtered = state.cat !== 'all' || state.plat !== 'all' || state.terms.length || state.favOnly;
  $('#status').innerHTML = filtered
    ? `筛选结果：<b>${totalItems}</b> 条资源 · <b>${groups.length}</b> 个校次分组`
    : `全量目录：<b>${FLAT.length}</b> 条资源 · <b>${SCHOOLS.length}</b> 个校次分组`;

  const box = $('#results');
  const empty = $('#emptyBox');
  if (!groups.length) {
    box.innerHTML = ''; empty.hidden = false; return;
  }
  empty.hidden = true;
  box.className = 'results ' + (state.view === 'table' ? 'table-mode' : 'grid-mode');

  if (state.view === 'table') {
    const rows = [];
    groups.forEach(g => {
      g.items.forEach(item => {
        const on = state.favs.has(item.key);
        rows.push(`<div class="t-row">
          <span class="t-idx">${esc(CAT_STAMP[g.type])}</span>
          <span class="t-school">${esc(g.school)}<small>${esc(g.subtitle || CAT_LABEL[g.type])}</small></span>
          <span class="t-name">${item.url ? `<a href="${esc(item.url)}" target="_blank" rel="noopener" title="${esc(item.desc || item.name)}">${esc(item.name)}</a>` : `<span>${esc(item.name)}</span>`}</span>
          <span class="t-pf">${esc(item.platform)}</span>
          <span><button class="t-fav ${on ? 'on' : ''}" type="button" data-fav-item="${esc(item.key)}" title="收藏">${on ? '★' : '☆'}</button></span>
          <span><button class="t-open" type="button" data-open="${esc(g.key)}">详情 →</button></span>
        </div>`);
      });
    });
    box.innerHTML = `<div class="t-wrap">
      <div class="t-head"><span>分类</span><span>学校</span><span>资源名称</span><span>来源平台</span><span>收藏</span><span style="text-align:right">操作</span></div>
      ${rows.join('')}</div>`;
    return;
  }

  box.innerHTML = groups.map(g => {
    const shown = g.items.slice(0, 4);
    const extra = g.items.length - shown.length;
    const allFav = g.items.every(i => state.favs.has(i.key));
    return `<article class="card">
      <div class="card-head">
        <span class="cat-stamp t${esc(g.type)}">${CAT_STAMP[g.type]}</span>
        <div class="card-htxt">
          <h3 class="card-school">${esc(g.school)}</h3>
          ${g.subtitle ? `<p class="card-sub">${esc(g.subtitle)}</p>` : ''}
        </div>
        <button class="card-fav ${allFav ? 'on' : ''}" type="button" data-fav-group="${esc(g.key)}" aria-label="收藏该校全部资源" title="收藏该校全部资源">${allFav ? '★' : '☆'}</button>
      </div>
      <ul class="card-items">
        ${shown.map(item => `<li>${item.url
          ? `<a class="r-link" href="${esc(item.url)}" target="_blank" rel="noopener">
              <span class="r-name">${esc(item.name)}${item.desc ? `<span class="r-desc">${esc(item.desc)}</span>` : ''}</span>
              <span class="r-pf">${esc(item.platform)}</span></a>`
          : `<div class="r-link" style="opacity:.6"><span class="r-name">${esc(item.name)}${item.desc ? `<span class="r-desc">${esc(item.desc)}</span>` : ''}</span><span class="r-pf">待补</span></div>`
        }</li>`).join('')}
      </ul>
      <div class="card-foot">
        <button class="more-btn" type="button" data-open="${esc(g.key)}">
          <span>全部 ${g.items.length} 项${extra > 0 ? `（还有 ${extra} 项）` : ''}</span><span>OPEN →</span>
        </button>
      </div>
    </article>`;
  }).join('');
}

$('#results').addEventListener('click', e => {
  const favG = e.target.closest('[data-fav-group]');
  if (favG) {
    const g = schoolMap.get(favG.dataset.favGroup);
    if (!g) return;
    const allFav = g.items.every(i => state.favs.has(i.key));
    g.items.forEach(i => allFav ? state.favs.delete(i.key) : state.favs.add(i.key));
    saveFavs(); renderChips(); renderResults();
    toast(allFav ? `已取消收藏「${g.school}」` : `已收藏「${g.school}」${g.items.length} 项资源`);
    return;
  }
  const favI = e.target.closest('[data-fav-item]');
  if (favI) {
    e.preventDefault();
    toggleFavItem(favI.dataset.favItem);
    return;
  }
  const openBtn = e.target.closest('[data-open]');
  if (openBtn) openDrawer(openBtn.dataset.open);
});

function toggleFavItem(key) {
  const on = state.favs.has(key);
  on ? state.favs.delete(key) : state.favs.add(key);
  saveFavs(); renderChips(); renderResults();
  if (drawerKey) renderDrawerList(schoolMap.get(drawerKey));
}

/* ───────── 导出 JSON ───────── */
$('#exportBtn').addEventListener('click', () => {
  const groups = filteredGroups();
  const data = {
    generatedAt: new Date().toISOString(), catalogUpdated,
    source: 'https://github.com/uwvwko-zzz/robocon-opensource',
    filters: { cat: state.cat, platform: state.plat, query: state.terms.join(' ') },
    catalog: groups.map(g => [g.type, g.school, g.subtitle,
      g.items.map(i => i.desc ? [i.name, i.url, i.desc] : [i.name, i.url])]),
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `robocon-index-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  toast('已导出当前筛选结果为 JSON');
});

/* ───────── 随机探索 ───────── */
function randomExplore() {
  const pool = filteredGroups().flatMap(g => g.items);
  const list = pool.length ? pool : FLAT;
  if (!list.length) return;
  const pick = list[Math.floor(Math.random() * list.length)];
  if (pick.url) {
    toast(`随机抽到：${pick.name}`);
    window.open(pick.url, '_blank', 'noopener');
  } else {
    openDrawer(`${pick.type}|${pick.school}`);
    toast(`随机抽到：${pick.school}（待补链接，已打开详情）`);
  }
}
$('#heroRandom').addEventListener('click', randomExplore);
$('#randomTop').addEventListener('click', randomExplore);

/* ───────── 分布图 ───────── */
function renderDist() {
  const totals = new Map();
  for (const g of SCHOOLS) totals.set(g.school, (totals.get(g.school) || 0) + g.items.length);
  const top = [...totals.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12);
  const max = Math.max(1, ...top.map(t => t[1]));
  $('#distBars').innerHTML = top.map(([name, n], i) =>
    `<div class="d-row">
      <span class="d-name" title="${esc(name)}">${esc(name)}</span>
      <span class="d-track"><span class="d-fill" data-w="${(n / max * 100).toFixed(1)}" style="transition-delay:${i * 35}ms"></span></span>
      <span class="d-num">${n}</span>
    </div>`).join('');

  const counts = {};
  FLAT.forEach(i => counts[i.platform] = (counts[i.platform] || 0) + 1);
  const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  const cols = ['#ff4b1f', '#1d3cff', '#16855b', '#f0b400', '#7b3fe4', '#111110', '#c94f7c'];
  const total = FLAT.length || 1;
  $('#platStack').innerHTML = entries.map(([, n], i) =>
    `<i style="width:${(n / total * 100).toFixed(2)}%;background:${cols[i % cols.length]}"></i>`).join('');
  $('#platRows').innerHTML = entries.map(([name, n], i) =>
    `<div class="p-row"><i style="background:${cols[i % cols.length]}"></i><span>${esc(name)}</span><b>${n}</b><small>${(n / total * 100).toFixed(1)}%</small></div>`).join('');

  requestAnimationFrame(() => {
    setTimeout(() => $$('.d-fill').forEach(el => { el.style.width = el.dataset.w + '%'; }), 80);
  });
}

/* ───────── 抽屉 ───────── */
let drawerKey = null;
function openDrawer(key) {
  const g = schoolMap.get(key);
  if (!g) return;
  drawerKey = key;
  $('#drawerTag').textContent = `${CAT_LABEL[g.type].toUpperCase()} · ${g.items.length} ITEMS`;
  $('#drawerTitle').textContent = g.school;
  $('#drawerSub').textContent = g.subtitle || CAT_LABEL[g.type];
  renderDrawerList(g);
  $('#drawerMask').hidden = false;
  $('#drawer').classList.add('open');
  $('#drawer').setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  setTimeout(() => $('#drawerClose').focus(), 120);
}
function renderDrawerList(g) {
  $('#drawerList').innerHTML = g.items.map(item => {
    const on = state.favs.has(item.key);
    return `<div class="d-card">
      <div class="d-card-top">
        <span class="d-tag">${esc(item.platform)}</span>
        <button class="d-fav ${on ? 'on' : ''}" type="button" data-fav-item="${esc(item.key)}">${on ? '★ 已收藏' : '☆ 收藏'}</button>
      </div>
      <h3 class="d-title">${esc(item.name)}</h3>
      ${item.desc ? `<p class="d-desc">${esc(item.desc)}</p>` : ''}
      <div class="d-foot">
        ${item.url ? `<a class="d-go" href="${esc(item.url)}" target="_blank" rel="noopener">打开资源 ↗</a><button class="d-copy" type="button" data-copy-url="${esc(item.url)}">复制链接</button>` : '<span style="font-size:12px;color:var(--muted)">链接待补</span>'}
      </div>
    </div>`;
  }).join('');
}
$('#drawerList').addEventListener('click', e => {
  const f = e.target.closest('[data-fav-item]');
  if (f) { toggleFavItem(f.dataset.favItem); return; }
  const c = e.target.closest('[data-copy-url]');
  if (c) copyText(c.dataset.copyUrl, '链接已复制');
});
function closeDrawer() {
  $('#drawer').classList.remove('open');
  $('#drawer').setAttribute('aria-hidden', 'true');
  $('#drawerMask').hidden = true;
  document.body.style.overflow = '';
  drawerKey = null;
}
$('#drawerMask').addEventListener('click', closeDrawer);
$('#drawerClose').addEventListener('click', closeDrawer);

/* ───────── 复制 ───────── */
async function copyText(text, okMsg) {
  try {
    await navigator.clipboard.writeText(text);
    toast(okMsg || '已复制');
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.cssText = 'position:fixed;opacity:0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); toast(okMsg || '已复制'); }
    catch { toast('复制失败，请手动复制'); }
    ta.remove();
  }
}
$('#copyQq').addEventListener('click', () => copyText('2478920603', 'QQ 号 2478920603 已复制'));

/* ───────── 键盘快捷键 ───────── */
addEventListener('keydown', e => {
  const tag = (e.target.tagName || '').toLowerCase();
  const typing = tag === 'input' || tag === 'textarea' || tag === 'select' || e.target.isContentEditable;
  if (e.key === '/' && !typing && $('#pdfModal').hidden && !drawerKey) {
    e.preventDefault();
    $('#directory').scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth' });
    setTimeout(() => searchInput.focus(), 120);
  } else if (e.key === 'Escape') {
    if (!$('#pdfModal').hidden) closePdf();
    else if (drawerKey) closeDrawer();
    else if (state.terms.length) { searchInput.value = ''; state.terms = []; $('#clearSearch').hidden = true; renderResults(); syncUrl(); }
  } else if (e.key.toLowerCase() === 't' && !typing && !e.metaKey && !e.ctrlKey) {
    $('#themeToggle').click();
  }
});

/* ───────── 滚动：进度条 / 导航高亮 / 回顶 ───────── */
const toTop = $('#toTop');
function onScroll() {
  const y = scrollY;
  const max = document.documentElement.scrollHeight - innerHeight;
  $('#topProgress').style.width = (max > 0 ? Math.min(100, y / max * 100) : 0) + '%';
  toTop.classList.toggle('show', y > 650);
  let cur = '';
  for (const id of ['rules', 'directory', 'matrix', 'colophon']) {
    const el = document.getElementById(id);
    if (el && el.getBoundingClientRect().top <= 160) cur = id;
  }
  $$('.topnav a').forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + cur));
}
addEventListener('scroll', onScroll, { passive: true });
toTop.addEventListener('click', () => scrollTo({ top: 0, behavior: REDUCED ? 'auto' : 'smooth' }));

/* ───────── 十字光标 & 显隐动画 ───────── */
if (matchMedia('(pointer:fine)').matches && !REDUCED) {
  const c = $('#cursorCross');
  addEventListener('pointermove', e => {
    c.style.opacity = '1';
    c.style.transform = `translate(${e.clientX}px,${e.clientY}px)`;
  }, { passive: true });
}
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver(es => es.forEach(en => {
    if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
  }), { threshold: .12 });
  $$('.dist-panel,.rule-list,.spec-box').forEach(el => { el.classList.add('reveal'); io.observe(el); });
}

/* ───────── 逆运动学机械臂 (3-DOF 解析/迭代 IK) ───────── */
(function armRig() {
  const canvas = $('#armCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const coordsEl = $('#rigCoords');
  let W = 0, H = 0, dpr = 1;
  let target = { x: 300, y: 150 };
  let goal = { x: 300, y: 150 };
  let inside = false;
  let t0 = performance.now(), raf = null;

  // 三段连杆长度
  const L1 = 118, L2 = 96, L3 = 38;

  function resize() {
    const r = canvas.getBoundingClientRect();
    dpr = Math.min(2, devicePixelRatio || 1);
    W = r.width; H = r.height;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    goal.x = W * 0.68; goal.y = H * 0.36;
    target.x = goal.x; target.y = goal.y;
    draw();
  }

  // 两连杆解析 IK（L1+L2 到腕部，末端 L3 朝目标方向）
  function solve(baseX, baseY, tx, ty, wristAngle) {
    // 腕部目标点：从末端目标回推 L3
    const wx = tx - Math.cos(wristAngle) * L3;
    const wy = ty - Math.sin(wristAngle) * L3;
    let dx = wx - baseX, dy = wy - baseY;
    let dist = Math.hypot(dx, dy);
    const maxReach = (L1 + L2) * 0.985;
    const minReach = Math.abs(L1 - L2) + 10;
    if (dist > maxReach) { dx *= maxReach / dist; dy *= maxReach / dist; dist = maxReach; }
    if (dist < minReach) { dx *= minReach / (dist || 1); dy *= minReach / (dist || 1); dist = minReach; }

    const cosA = (L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist);
    const a = Math.acos(Math.max(-1, Math.min(1, cosA)));
    const baseAng = Math.atan2(dy, dx);
    const shoulderAng = baseAng - a; // 肘部向上
    const jx = baseX + Math.cos(shoulderAng) * L1;
    const jy = baseY + Math.sin(shoulderAng) * L1;
    const wristX = baseX + Math.cos(baseAng) * dist;
    const wristY = baseY + Math.sin(baseAng) * dist;
    return { jx, jy, wristX, wristY, wristAngle: Math.atan2(ty - wristY, tx - wristX) };
  }

  function drawLink(x1, y1, x2, y2, w1, w2, color, ink) {
    const dx = x2 - x1, dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len;
    ctx.beginPath();
    ctx.moveTo(x1 + nx * w1 / 2, y1 + ny * w1 / 2);
    ctx.lineTo(x2 + nx * w2 / 2, y2 + ny * w2 / 2);
    ctx.lineTo(x2 - nx * w2 / 2, y2 - ny * w2 / 2);
    ctx.lineTo(x1 - nx * w1 / 2, y1 - ny * w1 / 2);
    ctx.closePath();
    ctx.fillStyle = color; ctx.fill();
    ctx.lineWidth = 2.2; ctx.strokeStyle = ink; ctx.stroke();
    // 中心镂空机械槽
    ctx.beginPath();
    ctx.moveTo(x1 + dx * 0.2, y1 + dy * 0.2);
    ctx.lineTo(x1 + dx * 0.8, y1 + dy * 0.8);
    ctx.lineWidth = Math.max(2, w2 * 0.2); ctx.strokeStyle = ink; ctx.lineCap = 'round'; ctx.stroke();
  }
  function drawJoint(x, y, r, accent, ink, surface) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = surface; ctx.fill(); ctx.lineWidth = 2.2; ctx.strokeStyle = ink; ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, r * 0.42, 0, Math.PI * 2);
    ctx.fillStyle = accent; ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 1.6; ctx.stroke();
  }

  function draw() {
    if (!W || !H) return;
    const css = getComputedStyle(document.documentElement);
    const ink = css.getPropertyValue('--ink').trim() || '#111';
    const paper = css.getPropertyValue('--surface').trim() || '#fff';
    const orange = css.getPropertyValue('--orange').trim() || '#ff4b1f';
    const blue = css.getPropertyValue('--blue').trim() || '#1d3cff';

    ctx.clearRect(0, 0, W, H);
    const baseX = W * 0.26, baseY = H - 30;

    // 平滑逼近目标
    target.x += (goal.x - target.x) * (REDUCED ? 1 : 0.12);
    target.y += (goal.y - target.y) * (REDUCED ? 1 : 0.12);

    // 腕部姿态随时间缓动
    const now = (performance.now() - t0) / 1000;
    const wristAngle = -0.35 + Math.sin(now * 0.9) * 0.22;
    const tipTargetX = target.x, tipTargetY = target.y;

    // 腕部回推
    const approxWrist = { x: tipTargetX - Math.cos(wristAngle) * L3, y: tipTargetY - Math.sin(wristAngle) * L3 };
    const s = solve(baseX, baseY, approxWrist.x, approxWrist.y, wristAngle);
    const tipX = s.wristX + Math.cos(s.wristAngle) * L3;
    const tipY = s.wristY + Math.sin(s.wristAngle) * L3;

    // 目标十字准星 & 虚线
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = orange; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(tipX, tipY); ctx.lineTo(tipTargetX, tipTargetY); ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath(); ctx.arc(tipTargetX, tipTargetY, 14, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(tipTargetX - 20, tipTargetY); ctx.lineTo(tipTargetX + 20, tipTargetY);
    ctx.moveTo(tipTargetX, tipTargetY - 20); ctx.lineTo(tipTargetX, tipTargetY + 20);
    ctx.stroke();
    ctx.restore();

    // 底座
    ctx.fillStyle = ink;
    ctx.fillRect(baseX - 46, baseY, 92, 16);
    ctx.beginPath();
    ctx.moveTo(baseX - 30, baseY); ctx.lineTo(baseX - 18, baseY - 26);
    ctx.lineTo(baseX + 18, baseY - 26); ctx.lineTo(baseX + 30, baseY); ctx.closePath();
    ctx.fillStyle = orange; ctx.fill(); ctx.lineWidth = 2.2; ctx.strokeStyle = ink; ctx.stroke();

    // 连杆（三段）
    drawLink(baseX, baseY - 16, s.jx, s.jy, 22, 16, orange, ink);
    drawLink(s.jx, s.jy, s.wristX, s.wristY, 15, 11, paper, ink);
    drawLink(s.wristX, s.wristY, tipX, tipY, 8, 7, ink, ink);

    // 关节
    drawJoint(baseX, baseY - 16, 13, orange, ink, paper);
    drawJoint(s.jx, s.jy, 10, orange, ink, paper);
    drawJoint(s.wristX, s.wristY, 7, blue, ink, paper);

    // 夹爪（随腕角开合）
    ctx.save();
    ctx.translate(tipX, tipY);
    ctx.rotate(s.wristAngle);
    ctx.strokeStyle = ink; ctx.fillStyle = ink; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, -5); ctx.lineTo(12, -11); ctx.lineTo(16, -6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 5); ctx.lineTo(12, 11); ctx.lineTo(16, 6); ctx.stroke();
    ctx.restore();

    // 极坐标圆参考线
    ctx.save();
    ctx.strokeStyle = 'rgba(128,128,128,.25)'; ctx.setLineDash([3, 6]); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(baseX, baseY - 16, L1 + L2, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();

    const deg = Math.round((s.wristAngle * 180 / Math.PI));
    coordsEl.textContent = `X ${Math.round(tipX - baseX)} · Y ${Math.round(baseY - tipY)} · θ ${deg}°`;

    if (!REDUCED) {
      if (!inside) {
        goal.x = baseX + 135 + Math.cos(now * 0.7) * 85;
        goal.y = H * 0.38 + Math.sin(now * 1.1) * 62;
      }
    }
  }

  function loop() { draw(); raf = requestAnimationFrame(loop); }
  function start() { if (!REDUCED && !raf) raf = requestAnimationFrame(loop); }
  function stop() { if (raf) { cancelAnimationFrame(raf); raf = null; } }

  canvas.addEventListener('pointermove', e => {
    const r = canvas.getBoundingClientRect();
    inside = true;
    $('#rigTip').textContent = '手动驱动中';
    goal.x = Math.max(18, Math.min(W - 18, e.clientX - r.left));
    goal.y = Math.max(18, Math.min(H - 18, e.clientY - r.top));
  });
  canvas.addEventListener('pointerleave', () => {
    inside = false;
    $('#rigTip').textContent = '自动巡航 · 移动鼠标接管';
  });

  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else start(); });
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas);
  else addEventListener('resize', resize);
  resize();
  if (REDUCED) draw(); else start();

  armDrawStatic = () => draw();
})();

/* ───────── 启动 ───────── */
renderChips();
renderResults();
renderDist();
onScroll();
})();
