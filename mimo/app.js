/* ══════════════════════════════════════════════════════════════
   墨枢 · MO INK — V7 / MiMo-V2.6-Pro
   纯原生 JS · 水墨洇染粒子 · 谱目编目 · 检索面板
   ══════════════════════════════════════════════════════════════ */
(() => {
'use strict';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = {
  get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } },
};

/* 供多处重绘使用的前置声明（避免 TDZ） */
let ringCss = null; /* renderTally 里登记的 conic 背景重算回调 */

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

/* ───────── 规则 ───────── */
const RULES = [
  { seal: '一', title: '足式机器人挑战赛', sub: 'LEGGED CHALLENGE', groups: [
    { label: '官方规则', items: [['V2.0', '2027年足式机器人挑战赛-V2.0.pdf'], ['V1.0', '2027年足式机器人挑战赛-V1.0.pdf']] },
  ]},
  { seal: '二', title: '主赛道 · 女娲补天', sub: 'MAIN TRACK · NUWA', groups: [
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
  { seal: '三', title: '排球 · 沙排之王', sub: 'BEACH VOLLEYBALL', groups: [
    { label: '官方规则', items: [['V1', '第二十六届全国大学生机器人大赛ROBOCON沙排之王比赛规则V1(1).pdf']] },
  ]},
  { seal: '四', title: '智慧农业 · 五谷丰登', sub: 'AGRICULTURE · DUEL', groups: [
    { label: '对抗赛', items: [['规则', '智慧农业_u201C五谷丰登_u201D机器人对抗赛主题与规则.pdf']] },
  ]},
  { seal: '五', title: '智慧农业 · 长乐未秧', sub: 'AGRICULTURE · MISSION', groups: [
    { label: '任务赛', items: [['规则', '智慧农业_u201C长乐未秧_u201D机器人任务赛主题与规则.pdf']] },
  ]},
];
const RULE_COUNT = RULES.reduce((s, r) => s + r.groups.reduce((x, g) => x + g.items.length, 0), 0);

/* ───────── 编目 ───────── */
const FLAT = [], SCHOOLS = [], schoolMap = new Map();
for (const [type, schoolRaw, subtitle, items] of catalog) {
  const school = schoolRaw.trim();
  const key = `${type}|${school}`;
  let g = schoolMap.get(key);
  if (!g) { g = { key, type, school, subtitle: (subtitle || '').trim(), items: [] }; schoolMap.set(key, g); SCHOOLS.push(g); }
  if (!g.subtitle && subtitle) g.subtitle = subtitle.trim();
  for (const [name, url, desc] of items) {
    const it = { key: `${key}|${name}`, name, url: url || '', desc: desc || '', platform: platformOf(url), type, school };
    g.items.push(it); FLAT.push(it);
  }
}
const STAMP = { '2026': '26', '2027': '27', docs: '文' };
const CAT_LABEL = { '2026': '二〇二六 · 工程', '2027': '二〇二七 · 工程', docs: '学习文档' };

/* ───────── 状态 ───────── */
const qs = new URLSearchParams(location.search);
const state = {
  cat: qs.get('cat') || 'all', plat: qs.get('plat') || 'all',
  terms: (qs.get('q') || '').trim().toLowerCase().split(/\s+/).filter(Boolean),
  sort: qs.get('sort') || 'default', view: store.get('mo-view', 'card'),
  favOnly: qs.get('fav') === '1', favs: new Set(store.get('mo-favs', [])),
  night: store.get('mo-night', '0'),
};
const saveFavs = () => store.set('mo-favs', [...state.favs]);
function syncUrl() {
  const p = new URLSearchParams();
  if (state.cat !== 'all') p.set('cat', state.cat);
  if (state.plat !== 'all') p.set('plat', state.plat);
  if (state.terms.length) p.set('q', state.terms.join(' '));
  if (state.sort !== 'default') p.set('sort', state.sort);
  if (state.favOnly) p.set('fav', '1');
  history.replaceState(null, '', location.pathname + (p.toString() ? '?' + p : '') + location.hash);
}
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2400);
}

/* ───────── 昼夜 ───────── */
function setNight(v) {
  state.night = v;
  document.documentElement.dataset.night = v;
  store.set('mo-night', v);
  const meta = $('meta[name="theme-color"]');
  if (meta) meta.content = v === '1' ? '#151419' : '#f4f1e8';
  $('#nightBtn').textContent = v === '1' ? '☀' : '☾';
  ringCss?.();
}
setNight(state.night);
$('#nightBtn').addEventListener('click', () => setNight(state.night === '1' ? '0' : '1'));

/* ───────── 数字与走马 ───────── */
const upd = catalogUpdated || '—';
$('#updatedAt').textContent = upd;
$('#ruleCount').textContent = RULE_COUNT;
$('#heroFacts').innerHTML = [
  [FLAT.length, '条', '辑录'], [SCHOOLS.length, '校次', '来源'],
  [new Set(FLAT.map(i => i.platform)).size, '处', '出处'], [RULE_COUNT, '份', '规则'],
].map(([n, u, l]) => `<div><dt>${l}</dt><dd>${n}<small>${u}</small></dd></div>`).join('');
$('#coloMeta').innerHTML = [
  ['版本', '墨枢 · MiMo-V2.6-Pro'], ['辑录日期', upd],
  ['规模', `${FLAT.length} 条 · ${SCHOOLS.length} 校次`], ['性质', '非官方 · 个人辑录'],
].map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('');
$('#heroStamps').innerHTML = ['PYTHON', 'ROS 2', 'MUJOCO', 'SIM2REAL', 'FOC', 'SLAM', 'ONNX', 'RL']
  .map(t => `<span class="stamp-chip">${t}</span>`).join('');
const band = `<span>${['ROBOCON 开源集', '拾遗存真', '二〇二六工程', '二〇二七工程', '学习文档', '非官方 · 个人辑录', 'LEARN · BUILD · SHARE'].map(s => esc(s) + '<em>◆</em>').join('')}</span>`;
$('#goldTrack').innerHTML = band + band;

/* ───────── 规则卷 ───────── */
$('#ruleScroll').innerHTML = RULES.map(r => `
  <article class="roll">
    <div class="roll-head">
      <span class="seal">${r.seal}</span>
      <div class="roll-t"><h3>${esc(r.title)}</h3><small>${esc(r.sub)}</small></div>
    </div>
    <div class="roll-body">
      ${r.groups.map(g => `<div class="roll-grp">${g.label ? `<h4>${esc(g.label)}</h4>` : ''}
        <div class="vers">${g.items.map(([v, f]) => {
          const href = '../docs/' + encodeURIComponent(f);
          return `<a href="${esc(href)}" target="_blank" rel="noopener" title="打开 PDF">${esc(v)}</a>
                  <button type="button" data-pdf="${esc(href)}" data-title="${esc(r.title + ' ' + v)}">阅</button>`;
        }).join('')}</div></div>`).join('')}
    </div>
  </article>`).join('');
$('#ruleScroll').addEventListener('click', e => {
  const b = e.target.closest('[data-pdf]');
  if (!b) return;
  const w = window.open(b.dataset.pdf, '_blank', 'noopener');
  toast(w ? '已展卷：' + b.dataset.title : '弹窗被拦截，请允许后重试');
});

/* ───────── 筛选 ───────── */
const catCount = c => c === 'all' ? FLAT.length : FLAT.filter(i => i.type === c).length;
const platCount = p => FLAT.filter(i => i.platform === p).length;
function renderChips() {
  $('#catChips').innerHTML = [['all', '全部'], ['2026', '二〇二六'], ['2027', '二〇二七'], ['docs', '文档']].map(([id, l]) =>
    `<button type="button" class="chip ${state.cat === id ? 'on' : ''}" data-cat="${id}" aria-pressed="${state.cat === id}">${l}<b>${catCount(id)}</b></button>`).join('');
  const plats = [...new Set(FLAT.map(i => i.platform))].sort((a, b) => platCount(b) - platCount(a));
  $('#platChips').innerHTML = [['all', '全部'], ...plats.map(p => [p, p])].map(([id, l]) =>
    `<button type="button" class="chip ${state.plat === id ? 'on' : ''}" data-plat="${esc(id)}" aria-pressed="${state.plat === id}">${esc(l)}</button>`).join('');
  $$('.seal-switch button').forEach(b => { const on = b.dataset.view === state.view; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
  $('#favBtn').setAttribute('aria-pressed', String(state.favOnly));
  $('#favCount').textContent = state.favs.size;
  $('#sort').value = state.sort;
}
$('#catChips').addEventListener('click', e => { const b = e.target.closest('[data-cat]'); if (b) { state.cat = b.dataset.cat; renderChips(); renderResults(); syncUrl(); } });
$('#platChips').addEventListener('click', e => { const b = e.target.closest('[data-plat]'); if (b) { state.plat = b.dataset.plat; renderChips(); renderResults(); syncUrl(); } });
$$('.seal-switch button').forEach(b => b.addEventListener('click', () => { state.view = b.dataset.view; store.set('mo-view', state.view); renderChips(); renderResults(); }));
$('#favBtn').addEventListener('click', () => { state.favOnly = !state.favOnly; renderChips(); renderResults(); syncUrl(); });
$('#sort').addEventListener('change', e => { state.sort = e.target.value; renderResults(); syncUrl(); });

const search = $('#search');
search.value = state.terms.join(' ');
$('#clearSearch').hidden = !state.terms.length;
search.addEventListener('input', () => {
  state.terms = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  $('#clearSearch').hidden = !search.value;
  renderResults(); syncUrl();
});
$('#clearSearch').addEventListener('click', () => { search.value = ''; state.terms = []; $('#clearSearch').hidden = true; renderResults(); syncUrl(); search.focus(); });
$('#resetBtn').addEventListener('click', () => {
  Object.assign(state, { cat: 'all', plat: 'all', terms: [], sort: 'default', favOnly: false });
  search.value = ''; $('#clearSearch').hidden = true; renderChips(); renderResults(); syncUrl();
});

function matches(it) {
  if (state.cat !== 'all' && it.type !== state.cat) return false;
  if (state.plat !== 'all' && it.platform !== state.plat) return false;
  if (state.favOnly && !state.favs.has(it.key)) return false;
  if (!state.terms.length) return true;
  const hay = `${it.school} ${it.name} ${it.desc} ${it.platform} ${it.type}`.toLowerCase();
  return state.terms.every(t => hay.includes(t));
}
function groups() {
  const out = [];
  for (const g of SCHOOLS) { const items = g.items.filter(matches); if (items.length) out.push({ ...g, items }); }
  if (state.sort === 'school') out.sort((a, b) => a.school.localeCompare(b.school, 'zh-CN'));
  else if (state.sort === 'count') out.sort((a, b) => b.items.length - a.items.length);
  return out;
}

/* ───────── 渲染谱目 ───────── */
function renderResults() {
  const gs = groups();
  const total = gs.reduce((s, g) => s + g.items.length, 0);
  const active = state.cat !== 'all' || state.plat !== 'all' || state.terms.length || state.favOnly;
  $('#status').innerHTML = (active ? '筛得 ' : '共载 ') + `<b>${total}</b> 条 · <b>${gs.length}</b> 校次`;
  const box = $('#results'), blank = $('#blank');
  if (!gs.length) { box.innerHTML = ''; blank.hidden = false; return; }
  blank.hidden = true;
  box.className = 'results ' + (state.view === 'ledger' ? 'ledger-view' : 'card-view');

  if (state.view === 'ledger') {
    const rows = [];
    gs.forEach(g => g.items.forEach(it => {
      const on = state.favs.has(it.key);
      rows.push(`<div class="lg-row">
        <span class="lg-id">${STAMP[g.type]}</span>
        <span class="lg-school">${esc(g.school)}<small>${esc(CAT_LABEL[g.type])}</small></span>
        <span>${it.url ? `<a href="${esc(it.url)}" target="_blank" rel="noopener" title="${esc(it.desc || it.name)}">${esc(it.name)}</a>` : esc(it.name)}</span>
        <span class="lg-pf">${esc(it.platform)}</span>
        <button class="lg-fav ${on ? 'on' : ''}" type="button" data-fav-item="${esc(it.key)}" title="收藏">${on ? '印' : '藏'}</button>
      </div>`);
    }));
    box.innerHTML = `<div class="ledger"><div class="lg-head"><span>纪年</span><span>来源</span><span>项目</span><span>出处</span><span>藏</span></div>${rows.join('')}</div>`;
    return;
  }

  box.innerHTML = gs.map(g => {
    const shown = g.items.slice(0, 4), extra = g.items.length - shown.length;
    const all = g.items.every(i => state.favs.has(i.key));
    return `<article class="entry">
      <div class="entry-head">
        <span class="seal">${STAMP[g.type]}</span>
        <div class="entry-ht"><h3 class="entry-school">${esc(g.school)}</h3>${g.subtitle ? `<p class="entry-sub">${esc(g.subtitle)}</p>` : ''}</div>
        <button class="entry-fav ${all ? 'on' : ''}" type="button" data-fav-group="${esc(g.key)}" title="收藏整校">${all ? '印' : '☆'}</button>
      </div>
      <div class="entry-items">
        ${shown.map(it => it.url
          ? `<div class="item"><a href="${esc(it.url)}" target="_blank" rel="noopener"><span class="i-name">${esc(it.name)}</span>${it.desc ? `<span class="i-desc">${esc(it.desc)}</span>` : ''}</a><span class="i-tag">${esc(it.platform)}</span></div>`
          : `<div class="item" style="opacity:.55"><span style="flex:1"><span class="i-name">${esc(it.name)}</span>${it.desc ? `<span class="i-desc">${esc(it.desc)}</span>` : ''}</span><span class="i-tag">待补</span></div>`
        ).join('')}
      </div>
      <div class="entry-foot"><button class="entry-more" type="button" data-open="${esc(g.key)}"><span>展卷 · ${g.items.length} 项${extra > 0 ? '（另有 ' + extra + ' 项）' : ''}</span><span class="arr">→</span></button></div>
    </article>`;
  }).join('');
}
$('#results').addEventListener('click', e => {
  const fg = e.target.closest('[data-fav-group]');
  if (fg) {
    const g = schoolMap.get(fg.dataset.favGroup);
    const all = g.items.every(i => state.favs.has(i.key));
    g.items.forEach(i => all ? state.favs.delete(i.key) : state.favs.add(i.key));
    saveFavs(); renderChips(); renderResults(); toast((all ? '已钤印收藏：' : '已移除收藏：') + g.school);
    return;
  }
  const fi = e.target.closest('[data-fav-item]');
  if (fi) { toggleFav(fi.dataset.favItem); return; }
  const op = e.target.closest('[data-open]');
  if (op) openDrawer(op.dataset.open);
});
function toggleFav(key) {
  state.favs.has(key) ? state.favs.delete(key) : state.favs.add(key);
  saveFavs(); renderChips(); renderResults();
  if (drawerKey) renderDrawer(schoolMap.get(drawerKey));
}

/* ───────── 导出 / 随机 ───────── */
$('#exportBtn').addEventListener('click', () => {
  const gs = groups();
  const data = {
    generatedAt: new Date().toISOString(), catalogUpdated,
    source: 'https://github.com/uwvwko-zzz/robocon-opensource',
    catalog: gs.map(g => [g.type, g.school, g.subtitle, g.items.map(i => i.desc ? [i.name, i.url, i.desc] : [i.name, i.url])]),
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = `mo-ink-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  toast('已导出 JSON');
});
function randomFlip() {
  const pool = groups().flatMap(g => g.items);
  const list = pool.length ? pool : FLAT;
  if (!list.length) return;
  const it = list[Math.floor(Math.random() * list.length)];
  toast('随手一翻：' + it.name);
  if (it.url) window.open(it.url, '_blank', 'noopener');
  else openDrawer(`${it.type}|${it.school}`);
}
$('#randomBtn').addEventListener('click', randomFlip);

/* ───────── 帐目 ───────── */
function renderTally() {
  const totals = new Map();
  for (const g of SCHOOLS) totals.set(g.school, (totals.get(g.school) || 0) + g.items.length);
  const top = [...totals.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12);
  const max = Math.max(1, ...top.map(t => t[1]));
  $('#tallyBars').innerHTML = top.map(([name, n], i) =>
    `<div class="tb-row"><span class="tb-name" title="${esc(name)}">${esc(name)}</span><span class="tb-track"><span class="tb-fill" data-w="${(n / max * 100).toFixed(1)}" style="transition-delay:${i * 35}ms"></span></span><span class="tb-val">${n}</span></div>`).join('');
  setTimeout(() => $$('.tb-fill').forEach(el => { el.style.width = el.dataset.w + '%'; }), 60);

  const counts = {};
  FLAT.forEach(i => counts[i.platform] = (counts[i.platform] || 0) + 1);
  const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  const total = FLAT.length || 1;
  const palette = ['#c23a22', '#b08a3e', '#33465e', '#7d8c6e', '#8c5a2b', '#9b9284'];
  const ring = $('#ring');
  const paint = () => {
    let acc = 0;
    const segs = entries.map(([, n], i) => {
      const s = acc / total * 360; acc += n;
      return `${palette[i % palette.length]} ${s.toFixed(2)}deg ${(acc / total * 360).toFixed(2)}deg`;
    }).join(',');
    ring.style.background = `conic-gradient(${segs})`;
  };
  ringCss = paint;
  paint();
  $('#ringTotal').textContent = FLAT.length;
  $('#ringLegend').innerHTML = entries.map(([name, n], i) =>
    `<li><i style="background:${palette[i % palette.length]}"></i><span>${esc(name)}</span><b>${n}</b></li>`).join('');
}

/* ───────── 水墨粒子 ───────── */
(function ink() {
  const cv = $('#inkCanvas');
  if (!cv || REDUCED) { cv?.remove(); return; }
  const ctx = cv.getContext('2d');
  let W = 0, H = 0, dpr = 1, drops = [], raf = null;
  function resize() {
    dpr = Math.min(2, devicePixelRatio || 1);
    W = cv.width = innerWidth * dpr; H = cv.height = innerHeight * dpr;
    cv.style.width = innerWidth + 'px'; cv.style.height = innerHeight + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drops = Array.from({ length: 14 }, () => ({
      x: Math.random() * innerWidth, y: Math.random() * innerHeight,
      r: 26 + Math.random() * 60, life: Math.random(), decay: .0012 + Math.random() * .0016,
      drift: .08 + Math.random() * .14,
    }));
  }
  function drop(x, y) {
    drops.push({ x, y, r: 6, life: 1, decay: .012, drift: .35 });
    if (drops.length > 90) drops.shift();
  }
  function draw() {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    const night = document.documentElement.dataset.night === '1';
    for (const d of drops) {
      d.life -= d.decay;
      d.r += d.drift;
      if (d.life <= 0) continue;
      const g = ctx.createRadialGradient(d.x, d.y, 0, d.x, d.y, d.r);
      const a = Math.min(.16, d.life * .16);
      g.addColorStop(0, night ? `rgba(220,205,180,${a * .9})` : `rgba(40,32,22,${a})`);
      g.addColorStop(.62, night ? `rgba(220,205,180,${a * .32})` : `rgba(40,32,22,${a * .3})`);
      g.addColorStop(1, 'transparent');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill();
    }
    drops = drops.filter(d => d.life > 0);
    if (!REDUCED) raf = requestAnimationFrame(draw);
  }
  let lastSpawn = 0;
  addEventListener('pointermove', e => {
    const now = performance.now();
    if (now - lastSpawn > 36) { lastSpawn = now; drop(e.clientX, e.clientY); }
  }, { passive: true });
  addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => { if (document.hidden) cancelAnimationFrame(raf); else draw(); });
  resize(); draw();
})();

/* ───────── 抽屉 ───────── */
let drawerKey = null;
function openDrawer(key) {
  const g = schoolMap.get(key); if (!g) return;
  drawerKey = key;
  $('#dTag').textContent = `${CAT_LABEL[g.type]} · ${g.items.length} 项`;
  $('#dTitle').textContent = g.school;
  $('#dSub').textContent = g.subtitle || CAT_LABEL[g.type];
  renderDrawer(g);
  $('#veil').hidden = false;
  $('#drawer').classList.add('open');
  $('#drawer').setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
}
function renderDrawer(g) {
  $('#dBody').innerHTML = g.items.map(it => {
    const on = state.favs.has(it.key);
    return `<div class="d-item">
      <div class="d-top"><span class="d-tag">${esc(it.platform)}</span><button class="d-fav ${on ? 'on' : ''}" type="button" data-fav-item="${esc(it.key)}">${on ? '印 · 已藏' : '☆ 藏'}</button></div>
      <h3 class="d-title">${esc(it.name)}</h3>
      ${it.desc ? `<p class="d-desc">${esc(it.desc)}</p>` : ''}
      <div class="d-foot">${it.url ? `<a href="${esc(it.url)}" target="_blank" rel="noopener">打开资源 ↗</a><button type="button" data-copy="${esc(it.url)}">复制链接</button>` : '<span style="color:var(--muted)">待补链接</span>'}</div>
    </div>`;
  }).join('');
}
function closeDrawer() {
  $('#drawer').classList.remove('open'); $('#drawer').setAttribute('aria-hidden', 'true');
  $('#veil').hidden = true; document.body.style.overflow = ''; drawerKey = null;
}
$('#veil').addEventListener('click', closeDrawer);
$('#dClose').addEventListener('click', closeDrawer);
$('#dBody').addEventListener('click', e => {
  const f = e.target.closest('[data-fav-item]'); if (f) { toggleFav(f.dataset.favItem); return; }
  const c = e.target.closest('[data-copy]'); if (c) copyText(c.dataset.copy, '链接已复制');
});
async function copyText(text, msg) {
  try { await navigator.clipboard.writeText(text); toast(msg); }
  catch {
    const ta = document.createElement('textarea'); ta.value = text; ta.style.cssText = 'position:fixed;opacity:0';
    document.body.append(ta); ta.select();
    try { document.execCommand('copy'); toast(msg); } catch { toast('复制失败'); }
    ta.remove();
  }
}
$('#copyQq').addEventListener('click', () => copyText('2478920603', 'QQ 2478920603 已复制'));

/* ───────── 检索面板 ───────── */
const panel = $('#cmdPanel'), pVeil = $('#cmdVeil'), pInput = $('#cmdInput'), pList = $('#cmdList');
let pItems = [], pActive = 0, pOpen = false;
const CMDS = [
  { g: '导览', t: '比赛规则', s: '五卷规则 PDF', h: '壹', run: () => go('#rules') },
  { g: '导览', t: '开源谱目', s: '检索全部条目', h: '贰', run: () => go('#catalog') },
  { g: '导览', t: '帐目', s: '各校与出处统计', h: '叁', run: () => go('#tally') },
  { g: '导览', t: '跋语', s: '联系与说明', h: '肆', run: () => go('#colophon') },
  { g: '把玩', t: '昼夜切换', s: '宣纸 ↔ 夜墨', h: '夜', run: () => setNight(state.night === '1' ? '0' : '1') },
  { g: '把玩', t: '随手一翻', s: '随机打开一个项目', h: '翻', run: () => { closeCmd(); randomFlip(); } },
  { g: '把玩', t: '仅看收藏', s: '切换钤印筛选', h: '藏', run: () => { state.favOnly = !state.favOnly; renderChips(); renderResults(); go('#catalog'); } },
  { g: '把玩', t: '导出 JSON', s: '导出当前筛选', h: 'JSON', run: () => { closeCmd(); $('#exportBtn').click(); } },
  { g: '把玩', t: '复制 QQ', s: '2478920603', h: 'QQ', run: () => { closeCmd(); copyText('2478920603', 'QQ 已复制'); } },
];
function go(h) { closeCmd(); $(h)?.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth' }); }
function renderCmd() {
  const q = pInput.value.trim().toLowerCase();
  const cmds = CMDS.filter(c => !q || `${c.t} ${c.s} ${c.g}`.toLowerCase().includes(q));
  const res = q ? FLAT.filter(i => `${i.school} ${i.name} ${i.desc} ${i.platform}`.toLowerCase().includes(q)).slice(0, 8) : FLAT.slice(0, 5);
  pItems = []; let html = '';
  if (cmds.length) {
    html += '<div class="cmd-group">指 令</div>';
    cmds.forEach(c => { const i = pItems.length; pItems.push({ run: c.run });
      html += `<div class="cmd-item" data-i="${i}" role="option"><span class="cmd-ico">${c.h}</span><span class="cmd-body"><span class="cmd-title">${esc(c.t)}</span><span class="cmd-sub">${esc(c.s)}</span></span><span class="cmd-hint">↵</span></div>`; });
  }
  if (res.length) {
    html += `<div class="cmd-group">${q ? '检 得' : '近 辑'}</div>`;
    res.forEach(it => { const i = pItems.length;
      pItems.push({ run: () => { closeCmd(); if (it.url) window.open(it.url, '_blank', 'noopener'); else openDrawer(`${it.type}|${it.school}`); } });
      html += `<div class="cmd-item" data-i="${i}" role="option"><span class="cmd-ico">${STAMP[it.type]}</span><span class="cmd-body"><span class="cmd-title">${esc(it.name)}</span><span class="cmd-sub">${esc(it.school)} · ${esc(it.platform)}</span></span><span class="cmd-hint">${it.url ? '↗' : '·'}</span></div>`; });
  }
  pList.innerHTML = html || '<div class="cmd-group">此页无载</div>';
  pActive = 0; updActive();
  $$('.cmd-item', pList).forEach(el => {
    el.addEventListener('mousemove', () => { pActive = +el.dataset.i; updActive(); });
    el.addEventListener('click', () => pItems[+el.dataset.i]?.run());
  });
}
function updActive() {
  $$('.cmd-item', pList).forEach(el => el.classList.toggle('active', +el.dataset.i === pActive));
  $('.cmd-item.active', pList)?.scrollIntoView({ block: 'nearest' });
}
function openCmd() {
  pOpen = true; panel.hidden = false; pVeil.hidden = false;
  document.body.style.overflow = 'hidden'; pInput.value = ''; renderCmd();
  requestAnimationFrame(() => pInput.focus());
}
function closeCmd() { if (!pOpen) return; pOpen = false; panel.hidden = true; pVeil.hidden = true; document.body.style.overflow = ''; }
$('#cmdOpen').addEventListener('click', openCmd);
pVeil.addEventListener('click', closeCmd);
pInput.addEventListener('input', renderCmd);
pInput.addEventListener('keydown', e => {
  if (e.key === 'ArrowDown') { e.preventDefault(); pActive = Math.min(pItems.length - 1, pActive + 1); updActive(); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); pActive = Math.max(0, pActive - 1); updActive(); }
  else if (e.key === 'Enter') { e.preventDefault(); pItems[pActive]?.run(); }
});
addEventListener('keydown', e => {
  const tag = (e.target.tagName || '').toLowerCase();
  const typing = tag === 'input' || tag === 'textarea' || tag === 'select' || e.target.isContentEditable;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); pOpen ? closeCmd() : openCmd(); }
  else if (e.key === '/' && !typing && !pOpen) { e.preventDefault(); openCmd(); }
  else if (e.key === 'Escape') { if (pOpen) closeCmd(); else if (drawerKey) closeDrawer(); }
});

/* ───────── 滚动 ───────── */
function onScroll() {
  const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
  $('#brushProgress').querySelector('i').style.width = (max > 0 ? Math.min(100, y / max * 100) : 0) + '%';
  $('#toTop').classList.toggle('show', y > 620);
  let cur = '';
  for (const id of ['rules', 'catalog', 'tally', 'colophon']) {
    const el = document.getElementById(id);
    if (el && el.getBoundingClientRect().top <= 150) cur = id;
  }
  $$('.nav-links a').forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + cur));
}
addEventListener('scroll', onScroll, { passive: true });
$('#toTop').addEventListener('click', () => scrollTo({ top: 0, behavior: REDUCED ? 'auto' : 'smooth' }));

/* ───────── 墨迹显影 ───────── */
if ('IntersectionObserver' in window && !REDUCED) {
  const io = new IntersectionObserver(es => es.forEach(en => {
    if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
  }), { threshold: .1 });
  const watch = () => $$('.roll,.entry,.tally-panel,.colo,.desk').forEach(el => {
    if (!el.classList.contains('reveal')) { el.classList.add('reveal'); io.observe(el); }
  });
  watch();
  new MutationObserver(watch).observe($('#results'), { childList: true });
} else {
  $$('.roll,.entry,.tally-panel,.colo,.desk').forEach(el => el.classList.add('in'));
}

/* ───────── 启动 ───────── */
renderChips();
renderResults();
renderTally();
onScroll();
})();
