/* ══════════════════════════════════════════════════════════════
   SIGNAL · 信号站 — V1 reborn / GLM-5.4
   纯原生 JS · 频谱 Canvas · 调谐器 · 轨迹拖尾 · 极坐标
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
let specDrawStatic = null, polarDrawStatic = null;
const CLR = () => {
  const c = getComputedStyle(document.documentElement);
  return {
    amber: c.getPropertyValue('--amber').trim(), hi: c.getPropertyValue('--amber-hi').trim(),
    deep: c.getPropertyValue('--amber-deep').trim(), ember: c.getPropertyValue('--ember').trim(),
    ink: c.getPropertyValue('--ink').trim(), dim: c.getPropertyValue('--dim').trim(),
    line: c.getPropertyValue('--line-2').trim(), bg: c.getPropertyValue('--bg').trim(),
  };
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

/* ───────── 规则 ───────── */
const RULES = [
  { code: 'B01', title: '足式机器人挑战赛', sub: 'LEGGED', groups: [{ label: '', items: [['V2.0', '2027年足式机器人挑战赛-V2.0.pdf'], ['V1.0', '2027年足式机器人挑战赛-V1.0.pdf']] }] },
  { code: 'B02', title: '主赛道 · 女娲补天', sub: 'MAIN', groups: [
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
  { code: 'B03', title: '排球 · 沙排之王', sub: 'VOLLEY', groups: [{ label: '', items: [['V1', '第二十六届全国大学生机器人大赛ROBOCON沙排之王比赛规则V1(1).pdf']] }] },
  { code: 'B04', title: '智慧农业 · 五谷丰登', sub: 'AGRI-DUEL', groups: [{ label: '对抗赛', items: [['规则', '智慧农业_u201C五谷丰登_u201D机器人对抗赛主题与规则.pdf']] }] },
  { code: 'B05', title: '智慧农业 · 长乐未秧', sub: 'AGRI-MISSION', groups: [{ label: '任务赛', items: [['规则', '智慧农业_u201C长乐未秧_u201D机器人任务赛主题与规则.pdf']] }] },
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
const STAMP = { '2026': '26', '2027': '27', docs: 'DOC' };
const CAT_LABEL = { '2026': '2026 工程', '2027': '2027 工程', docs: '学习文档' };

/* ───────── 状态 ───────── */
const qs = new URLSearchParams(location.search);
const state = {
  cat: qs.get('cat') || 'all', plat: qs.get('plat') || 'all',
  terms: (qs.get('q') || '').trim().toLowerCase().split(/\s+/).filter(Boolean),
  sort: qs.get('sort') || 'default', view: store.get('glm2-view', 'grid'),
  favOnly: qs.get('fav') === '1', favs: new Set(store.get('glm2-favs', [])),
  lum: store.get('glm2-lum', 'night'),
};
const saveFavs = () => store.set('glm2-favs', [...state.favs]);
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

/* ───────── 亮度 ───────── */
function setLum(v) {
  state.lum = v;
  document.documentElement.dataset.lum = v;
  store.set('glm2-lum', v);
  const meta = $('meta[name="theme-color"]');
  if (meta) meta.content = v === 'day' ? '#f2eee6' : '#07070a';
  specDrawStatic?.(); polarDrawStatic?.();
}
setLum(state.lum);
$('#lumBtn').addEventListener('click', () => setLum(state.lum === 'night' ? 'day' : 'night'));

/* ───────── 基础读数 ───────── */
const upd = catalogUpdated || '—';
$('#updatedAt').textContent = upd;
$('#ruleCount').textContent = RULE_COUNT;
$('#readout').innerHTML = [
  [FLAT.length, 'SIGNALS'], [SCHOOLS.length, 'STATIONS'],
  [new Set(FLAT.map(i => i.platform)).size, 'SOURCES'], [RULE_COUNT, 'RULES'],
].map(([n, l]) => `<div><dt>${l}</dt><dd>${n}</dd></div>`).join('');
$('#spec').innerHTML = [
  ['BUILD', 'SIGNAL V1 / GLM-5.4'], ['CATALOG', upd], ['SIGNALS', `${FLAT.length} · ${SCHOOLS.length} 校次`], ['MODE', 'UNOFFICIAL'],
].map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('');
const rail = `<span>${['ROBOCON OPEN SOURCE', 'SIGNAL STATION', '2026 工程', '2027 工程', '学习文档', 'LEARN · BUILD · SHARE', '非官方整理'].map(s => esc(s) + '<em>◆</em>').join('')}</span>`;
$('#railIn').innerHTML = rail + rail;

/* ───────── 规则 ───────── */
$('#bands').innerHTML = RULES.map(r => `
  <article class="band">
    <div class="band-top mono"><span>${r.code} // ${esc(r.sub)}</span><b>SPEC</b></div>
    <h3>${esc(r.title)}</h3>
    ${r.groups.map(g => `<div class="band-grp">${g.label ? `<h4>${esc(g.label)}</h4>` : ''}
      <div class="chip-row">${g.items.map(([v, f]) => {
        const href = '../docs/' + encodeURIComponent(f);
        return `<a href="${esc(href)}" target="_blank" rel="noopener">${esc(v)} ↗</a><button type="button" data-pdf="${esc(href)}" data-title="${esc(r.title + ' ' + v)}">预览</button>`;
      }).join('')}</div></div>`).join('')}
  </article>`).join('');
$('#bands').addEventListener('click', e => {
  const b = e.target.closest('[data-pdf]');
  if (!b) return;
  const w = window.open(b.dataset.pdf, '_blank', 'noopener');
  toast(w ? '已打开 ' + b.dataset.title : '弹窗被拦截，请允许后重试');
});

/* ───────── 筛选 ───────── */
const catCount = c => c === 'all' ? FLAT.length : FLAT.filter(i => i.type === c).length;
const platCount = p => FLAT.filter(i => i.platform === p).length;
function renderChips() {
  $('#catChips').innerHTML = [['all', 'ALL'], ['2026', '2026'], ['2027', '2027'], ['docs', 'DOCS']].map(([id, l]) =>
    `<button type="button" class="chip ${state.cat === id ? 'on' : ''}" data-cat="${id}" aria-pressed="${state.cat === id}">${l}<b>${catCount(id)}</b></button>`).join('');
  const plats = [...new Set(FLAT.map(i => i.platform))].sort((a, b) => platCount(b) - platCount(a));
  $('#platChips').innerHTML = [['all', 'ALL'], ...plats.map(p => [p, p])].map(([id, l]) =>
    `<button type="button" class="chip ${state.plat === id ? 'on' : ''}" data-plat="${esc(id)}" aria-pressed="${state.plat === id}">${esc(l)}</button>`).join('');
  $$('.switch button').forEach(b => { const on = b.dataset.view === state.view; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
  $('#favBtn').setAttribute('aria-pressed', String(state.favOnly));
  $('#favCount').textContent = state.favs.size;
  $('#sort').value = state.sort;
}
$('#catChips').addEventListener('click', e => { const b = e.target.closest('[data-cat]'); if (b) { state.cat = b.dataset.cat; renderChips(); renderResults(); syncUrl(); } });
$('#platChips').addEventListener('click', e => { const b = e.target.closest('[data-plat]'); if (b) { state.plat = b.dataset.plat; renderChips(); renderResults(); syncUrl(); } });
$$('.switch button').forEach(b => b.addEventListener('click', () => { state.view = b.dataset.view; store.set('glm2-view', state.view); renderChips(); renderResults(); }));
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

/* ───────── 渲染 ───────── */
function renderResults() {
  const gs = groups();
  const total = gs.reduce((s, g) => s + g.items.length, 0);
  const active = state.cat !== 'all' || state.plat !== 'all' || state.terms.length || state.favOnly;
  $('#status').innerHTML = (active ? 'LOCKED ' : 'BAND ') + `<b>${total}</b> SIGNALS · <b>${gs.length}</b> STATIONS`;
  renderTuner(gs);
  const box = $('#results'), sil = $('#silence');
  if (!gs.length) { box.innerHTML = ''; sil.hidden = false; return; }
  sil.hidden = true;
  box.className = 'results ' + (state.view === 'list' ? 'list-view' : 'grid-view');

  if (state.view === 'list') {
    const rows = [];
    gs.forEach(g => g.items.forEach(it => {
      const on = state.favs.has(it.key);
      rows.push(`<div class="list-row">
        <span class="lr-id">${STAMP[g.type]}</span>
        <span class="lr-school">${esc(g.school)}<small>${esc(CAT_LABEL[g.type])}</small></span>
        <span>${it.url ? `<a href="${esc(it.url)}" target="_blank" rel="noopener" title="${esc(it.desc || it.name)}">${esc(it.name)}</a>` : esc(it.name)}</span>
        <span class="lr-pf">${esc(it.platform)}</span>
        <button class="lr-fav ${on ? 'on' : ''}" type="button" data-fav-item="${esc(it.key)}">${on ? '★' : '☆'}</button>
      </div>`);
    }));
    box.innerHTML = `<div class="list-inner"><div class="list-head"><span>ID</span><span>STATION</span><span>SIGNAL</span><span>SOURCE</span><span>★</span></div>${rows.join('')}</div>`;
    return;
  }

  box.innerHTML = gs.map(g => {
    const shown = g.items.slice(0, 4), extra = g.items.length - shown.length;
    const all = g.items.every(i => state.favs.has(i.key));
    return `<article class="cell">
      <div class="cell-head">
        <span class="cell-id t${esc(g.type)}">${STAMP[g.type]}</span>
        <div class="cell-htxt"><h3 class="cell-school">${esc(g.school)}</h3>${g.subtitle ? `<p class="cell-sub">${esc(g.subtitle)}</p>` : ''}</div>
        <button class="cell-fav ${all ? 'on' : ''}" type="button" data-fav-group="${esc(g.key)}" title="锁定整校">${all ? '★' : '☆'}</button>
      </div>
      <div class="cell-items">
        ${shown.map(it => it.url
          ? `<div class="cell-item"><a href="${esc(it.url)}" target="_blank" rel="noopener"><span class="ci-name">${esc(it.name)}</span>${it.desc ? `<span class="ci-desc">${esc(it.desc)}</span>` : ''}</a><span class="ci-tag">${esc(it.platform)}</span></div>`
          : `<div class="cell-item" style="opacity:.55"><span style="flex:1"><span class="ci-name">${esc(it.name)}</span>${it.desc ? `<span class="ci-desc">${esc(it.desc)}</span>` : ''}</span><span class="ci-tag">待补</span></div>`
        ).join('')}
      </div>
      <div class="cell-foot"><button class="cell-more" type="button" data-open="${esc(g.key)}"><span>TUNE ${g.items.length}${extra > 0 ? ' (+' + extra + ')' : ''}</span><span>→</span></button></div>
    </article>`;
  }).join('');
}
$('#results').addEventListener('click', e => {
  const fg = e.target.closest('[data-fav-group]');
  if (fg) {
    const g = schoolMap.get(fg.dataset.favGroup);
    const all = g.items.every(i => state.favs.has(i.key));
    g.items.forEach(i => all ? state.favs.delete(i.key) : state.favs.add(i.key));
    saveFavs(); renderChips(); renderResults(); toast((all ? '已解锁 ' : '已锁定 ') + g.school);
    return;
  }
  const fi = e.target.closest('[data-fav-item]');
  if (fi) { toggleFav(fi.dataset.favItem); return; }
  const op = e.target.closest('[data-open]');
  if (op) openPanel(op.dataset.open);
});
function toggleFav(key) {
  state.favs.has(key) ? state.favs.delete(key) : state.favs.add(key);
  saveFavs(); renderChips(); renderResults();
  if (panelKey) renderPanel(schoolMap.get(panelKey));
}

/* ───────── 调谐器（当前筛选结果的频段） ───────── */
let tunerTimer = null;
function renderTuner(gs) {
  const rail = $('#tunerRail');
  const items = gs.flatMap(g => g.items);
  const n = Math.min(48, items.length);
  const bars = Array.from({ length: n }, (_, i) => {
    const it = items[Math.floor(i * items.length / n)];
    const h = 10 + Math.round(Math.abs(Math.sin(i * 1.7 + 0.3)) * 34);
    return `<i data-k="${esc(it.key)}" style="left:${(i / n * 100).toFixed(2)}%;height:${h}px" title="${esc(it.school)} · ${esc(it.name)}"></i>`;
  }).join('');
  rail.innerHTML = bars || '<i style="left:0;height:4px;opacity:.2"></i>';
  if (!n) { $('#tunerName').textContent = '—'; $('#tunerVal').textContent = '—'; $('#tunerCursor').style.left = '50%'; return; }
  rail.querySelectorAll('i[data-k]').forEach(el => {
    el.addEventListener('pointerenter', () => tuneAt(el));
    el.addEventListener('click', () => {
      const key = el.dataset.k;
      const [type, school] = key.split('|');
      openPanel(`${type}|${school}`);
    });
  });
  clearTimeout(tunerTimer);
  let idx = 0;
  const sweep = () => {
    const bars = rail.querySelectorAll('i[data-k]');
    if (!bars.length) return;
    idx = (idx + 1) % bars.length;
    tuneAt(bars[idx], true);
    tunerTimer = setTimeout(sweep, 1600);
  };
  sweep();
}
function tuneAt(el, auto) {
  const rail = $('#tunerRail');
  rail.querySelectorAll('i').forEach(b => b.classList.toggle('on', b === el));
  const cursor = $('#tunerCursor');
  cursor.style.left = el.style.left;
  const key = el.dataset.k;
  if (!key) return;
  const it = FLAT.find(x => x.key === key);
  if (!it) return;
  $('#tunerName').textContent = `${it.school} · ${it.name}`;
  $('#tunerVal').textContent = `${it.platform} · ${CAT_LABEL[it.type]}`;
  if (auto) $('#scopeLabel').textContent = `CH1 · ${it.school}`;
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
  a.href = URL.createObjectURL(blob); a.download = `signal-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  toast('已导出 JSON');
});
function randomCatch() {
  const pool = groups().flatMap(g => g.items);
  const list = pool.length ? pool : FLAT;
  if (!list.length) return;
  const it = list[Math.floor(Math.random() * list.length)];
  toast('捕捉 → ' + it.name);
  if (it.url) window.open(it.url, '_blank', 'noopener');
  else openPanel(`${it.type}|${it.school}`);
}
$('#randomBtn').addEventListener('click', randomCatch);

/* ───────── 示波器：波形 + 极坐标 ───────── */
let polarData = null, polarStart = null;
function renderScopes() {
  const totals = new Map();
  for (const g of SCHOOLS) totals.set(g.school, (totals.get(g.school) || 0) + g.items.length);
  const top = [...totals.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12);
  const max = Math.max(1, ...top.map(t => t[1]));
  $('#wave').innerHTML = top.map(([name, n], i) =>
    `<div class="wv-row"><span class="wv-name" title="${esc(name)}">${esc(name)}</span><span class="wv-track"><span class="wv-fill" data-w="${(n / max * 100).toFixed(1)}" style="transition-delay:${i * 35}ms"></span></span><span class="wv-val">${n}</span></div>`).join('');
  setTimeout(() => $$('.wv-fill').forEach(el => { el.style.width = el.dataset.w + '%'; }), 60);

  const counts = {};
  FLAT.forEach(i => counts[i.platform] = (counts[i.platform] || 0) + 1);
  const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  const palette = ['#ffb040', '#ff6a2a', '#ffd27a', '#e8c9a0', '#b86a12', '#f4efe6'];
  polarData = { entries, palette, total: FLAT.length || 1 };
  $('#polarTotal').textContent = FLAT.length;
  $('#polarLegend').innerHTML = entries.map(([name, n], i) =>
    `<li><i style="background:${palette[i % palette.length]}"></i><span>${esc(name)}</span><b>${n}</b></li>`).join('');
}

/* ───────── 频谱 Canvas ───────── */
(function spectrum() {
  const cv = $('#spectrum');
  if (!cv) return;
  const ctx = cv.getContext('2d');
  let W = 0, H = 0, dpr = 1, bars = [], raf = null, mouse = -1;
  const N = 64;
  function resize() {
    const r = cv.getBoundingClientRect();
    dpr = Math.min(2, devicePixelRatio || 1);
    W = r.width; H = r.height;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    bars = Array.from({ length: N }, (_, i) => ({ v: Math.random(), t: Math.random() * 6.28, s: .6 + Math.random() * .8 }));
    if (REDUCED) draw();
  }
  function draw() {
    if (!W || !H) return;
    const c = CLR();
    ctx.clearRect(0, 0, W, H);
    // 网格
    ctx.strokeStyle = c.line; ctx.lineWidth = 1; ctx.globalAlpha = .35;
    for (let y = 1; y < 6; y++) { ctx.beginPath(); ctx.moveTo(0, H * y / 6); ctx.lineTo(W, H * y / 6); ctx.stroke(); }
    for (let x = 1; x < 10; x++) { ctx.beginPath(); ctx.moveTo(W * x / 10, 0); ctx.lineTo(W * x / 10, H); ctx.stroke(); }
    ctx.globalAlpha = 1;
    const now = performance.now() / 1000;
    const bw = W / N;
    const light = document.documentElement.dataset.lum === 'day';
    for (let i = 0; i < N; i++) {
      const b = bars[i];
      const v = REDUCED ? b.v : .25 + .75 * Math.abs(Math.sin(now * b.s + b.t) * Math.cos(now * .5 + i * .3));
      const h = v * (H - 50);
      const x = i * bw + bw * .22;
      const w = bw * .56;
      const near = mouse >= 0 ? Math.max(0, 1 - Math.abs(i - mouse) / 10) : 0;
      const grad = ctx.createLinearGradient(0, H - 20 - h, 0, H - 20);
      grad.addColorStop(0, c.hi); grad.addColorStop(.5, c.amber); grad.addColorStop(1, c.deep);
      ctx.fillStyle = grad;
      ctx.globalAlpha = .35 + near * .65;
      ctx.fillRect(x, H - 20 - h, w, h);
      ctx.globalAlpha = .9 + near * .1;
      ctx.fillRect(x, H - 20 - h - 2, w, 2);
      ctx.globalAlpha = 1;
    }
    // 基线
    ctx.strokeStyle = c.amber; ctx.lineWidth = 1; ctx.shadowColor = c.amber; ctx.shadowBlur = 10;
    ctx.beginPath(); ctx.moveTo(0, H - 20); ctx.lineTo(W, H - 20); ctx.stroke(); ctx.shadowBlur = 0;
    if (!REDUCED) raf = requestAnimationFrame(draw);
  }
  cv.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); mouse = Math.round((e.clientX - r.left) / W * N); });
  cv.addEventListener('pointerleave', () => { mouse = -1; });
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(cv); else addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => { if (REDUCED) return; if (document.hidden) cancelAnimationFrame(raf); else draw(); });
  specDrawStatic = draw;
  resize();
  if (REDUCED) draw(); else draw();
})();

/* ───────── 极坐标 Canvas ───────── */
(function polar() {
  const cv = $('#polarCanvas');
  if (!cv) return;
  const ctx = cv.getContext('2d');
  const W = 260, H = 260, R = 100, cx = W / 2, cy = H / 2;
  let angle = -Math.PI / 2, raf = null;
  function draw() {
    const c = CLR();
    ctx.clearRect(0, 0, W, H);
    ctx.strokeStyle = c.line; ctx.lineWidth = 1;
    for (const r of [R * .33, R * .66, R]) { ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(cx - R - 12, cy); ctx.lineTo(cx + R + 12, cy); ctx.moveTo(cx, cy - R - 12); ctx.lineTo(cx, cy + R + 12); ctx.stroke();
    if (!polarData) return;
    const { entries, palette, total } = polarData;
    let acc = 0;
    entries.forEach(([, n], i) => {
      const s = acc / total * Math.PI * 2 - Math.PI / 2; acc += n;
      const e = acc / total * Math.PI * 2 - Math.PI / 2;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, R, s, e); ctx.closePath();
      ctx.fillStyle = palette[i % palette.length] + (document.documentElement.dataset.lum === 'day' ? '55' : '40'); ctx.fill();
      ctx.strokeStyle = palette[i % palette.length]; ctx.lineWidth = 1.3; ctx.stroke();
    });
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(angle);
    const gr = ctx.createLinearGradient(0, 0, R, 0);
    gr.addColorStop(0, 'rgba(255,176,64,0)'); gr.addColorStop(1, c.amber);
    ctx.strokeStyle = gr; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(R, 0); ctx.stroke();
    ctx.beginPath(); ctx.arc(R, 0, 3, 0, Math.PI * 2); ctx.fillStyle = c.amber; ctx.fill();
    ctx.restore();
  }
  function loop() { angle += .014; draw(); raf = requestAnimationFrame(loop); }
  polarDrawStatic = draw;
  polarStart = () => { if (!REDUCED && !raf) loop(); else draw(); };
  document.addEventListener('visibilitychange', () => { if (REDUCED) return; if (document.hidden) cancelAnimationFrame(raf); else loop(); });
})();

/* ───────── 鼠标轨迹拖尾 ───────── */
(function trail() {
  const cv = $('#trace');
  if (!cv || REDUCED) { cv?.remove(); return; }
  const ctx = cv.getContext('2d');
  let W, H, dpr, pts = [], trail = [];
  function resize() {
    dpr = Math.min(2, devicePixelRatio || 1);
    W = cv.width = innerWidth * dpr; H = cv.height = innerHeight * dpr;
    cv.style.width = innerWidth + 'px'; cv.style.height = innerHeight + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    pts = Array.from({ length: Math.min(40, Math.round(innerWidth / 34)) }, () => ({
      x: Math.random() * innerWidth, y: Math.random() * innerHeight, vx: (Math.random() - .5) * .3, vy: (Math.random() - .5) * .3,
    }));
  }
  function draw() {
    const c = CLR();
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    const step = 64;
    ctx.strokeStyle = c.line; ctx.globalAlpha = .22; ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x < innerWidth; x += step) { ctx.moveTo(x, 0); ctx.lineTo(x, innerHeight); }
    for (let y = 0; y < innerHeight; y += step) { ctx.moveTo(0, y); ctx.lineTo(innerWidth, y); }
    ctx.stroke(); ctx.globalAlpha = 1;
    for (const p of pts) {
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0 || p.x > innerWidth) p.vx *= -1;
      if (p.y < 0 || p.y > innerHeight) p.vy *= -1;
      ctx.beginPath(); ctx.arc(p.x, p.y, 1.3, 0, Math.PI * 2); ctx.fillStyle = c.amber; ctx.globalAlpha = .7; ctx.fill(); ctx.globalAlpha = 1;
    }
    trail = trail.filter(t => performance.now() - t.t < 520);
    for (let i = 1; i < trail.length; i++) {
      const a = trail[i - 1], b = trail[i];
      const k = 1 - (performance.now() - b.t) / 520;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
      ctx.strokeStyle = c.amber; ctx.globalAlpha = k * .8; ctx.lineWidth = k * 2; ctx.shadowColor = c.amber; ctx.shadowBlur = 8; ctx.stroke();
    }
    ctx.globalAlpha = 1; ctx.shadowBlur = 0;
    requestAnimationFrame(draw);
  }
  addEventListener('pointermove', e => { trail.push({ x: e.clientX, y: e.clientY, t: performance.now() }); if (trail.length > 40) trail.shift(); }, { passive: true });
  addEventListener('resize', resize);
  resize(); draw();
})();

/* ───────── 面板 ───────── */
let panelKey = null;
function openPanel(key) {
  const g = schoolMap.get(key); if (!g) return;
  panelKey = key;
  $('#pTag').textContent = `${CAT_LABEL[g.type].toUpperCase()} · ${g.items.length} SIGNALS`;
  $('#pTitle').textContent = g.school;
  $('#pSub').textContent = g.subtitle || CAT_LABEL[g.type];
  renderPanel(g);
  $('#veil').hidden = false; $('#panel').classList.add('open'); $('#panel').setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
}
function renderPanel(g) {
  $('#pBody').innerHTML = g.items.map(it => {
    const on = state.favs.has(it.key);
    return `<div class="p-item">
      <div class="p-top"><span class="p-tag">${esc(it.platform)}</span><button class="p-fav ${on ? 'on' : ''}" type="button" data-fav-item="${esc(it.key)}">${on ? '★ 已锁定' : '☆ 锁定'}</button></div>
      <h3 class="p-title">${esc(it.name)}</h3>
      ${it.desc ? `<p class="p-desc">${esc(it.desc)}</p>` : ''}
      <div class="p-foot">${it.url ? `<a href="${esc(it.url)}" target="_blank" rel="noopener">OPEN SIGNAL ↗</a><button type="button" data-copy="${esc(it.url)}">复制链接</button>` : '<span style="color:var(--dim)">待补链接</span>'}</div>
    </div>`;
  }).join('');
}
function closePanel() {
  $('#panel').classList.remove('open'); $('#panel').setAttribute('aria-hidden', 'true');
  $('#veil').hidden = true; document.body.style.overflow = ''; panelKey = null;
}
$('#veil').addEventListener('click', closePanel);
$('#pClose').addEventListener('click', closePanel);
$('#pBody').addEventListener('click', e => {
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

/* ───────── 命令面板 ───────── */
const cmd = $('#cmd'), cmdVeil = $('#cmdVeil'), cmdInput = $('#cmdInput'), cmdList = $('#cmdList');
let cmdItems = [], cmdActive = 0, cmdOpen = false;
const CMDS = [
  { g: 'NAV', t: '规则谱', s: '5 组规则 PDF', h: 'GO', run: () => go('#rules') },
  { g: 'NAV', t: '信号源', s: '检索全部开源资源', h: 'GO', run: () => go('#station') },
  { g: 'NAV', t: '示波器', s: '学校与来源分布', h: 'GO', run: () => go('#scope') },
  { g: 'NAV', t: '信道', s: '联系与仓库', h: 'GO', run: () => go('#channel') },
  { g: 'SYS', t: '切换亮度', s: '暗房 ↔ 日光', h: 'LUM', run: () => setLum(state.lum === 'night' ? 'day' : 'night') },
  { g: 'SYS', t: '随机捕捉', s: '随机打开一个项目', h: 'RND', run: () => { closeCmd(); randomCatch(); } },
  { g: 'SYS', t: '仅看锁定', s: '切换收藏筛选', h: 'FAV', run: () => { state.favOnly = !state.favOnly; renderChips(); renderResults(); go('#station'); } },
  { g: 'SYS', t: '导出 JSON', s: '导出当前筛选', h: 'JSON', run: () => { closeCmd(); $('#exportBtn').click(); } },
  { g: 'SYS', t: '复制 QQ', s: '2478920603', h: 'COPY', run: () => { closeCmd(); copyText('2478920603', 'QQ 已复制'); } },
];
function go(h) { closeCmd(); $(h)?.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth' }); }
function renderCmd() {
  const q = cmdInput.value.trim().toLowerCase();
  const cmds = CMDS.filter(c => !q || `${c.t} ${c.s} ${c.g}`.toLowerCase().includes(q));
  const res = q ? FLAT.filter(i => `${i.school} ${i.name} ${i.desc} ${i.platform}`.toLowerCase().includes(q)).slice(0, 8) : FLAT.slice(0, 5);
  cmdItems = []; let html = '';
  if (cmds.length) {
    html += '<div class="cmd-group">COMMANDS</div>';
    cmds.forEach(c => { const i = cmdItems.length; cmdItems.push({ run: c.run });
      html += `<div class="cmd-item" data-i="${i}" role="option"><span class="cmd-ico">${c.h}</span><span class="cmd-body"><span class="cmd-title">${esc(c.t)}</span><span class="cmd-sub">${esc(c.s)}</span></span><span class="cmd-hint">↵</span></div>`; });
  }
  if (res.length) {
    html += `<div class="cmd-group">${q ? 'MATCHING SIGNALS' : 'RECENT SIGNALS'}</div>`;
    res.forEach(it => { const i = cmdItems.length;
      cmdItems.push({ run: () => { closeCmd(); if (it.url) window.open(it.url, '_blank', 'noopener'); else openPanel(`${it.type}|${it.school}`); } });
      html += `<div class="cmd-item" data-i="${i}" role="option"><span class="cmd-ico">${STAMP[it.type]}</span><span class="cmd-body"><span class="cmd-title">${esc(it.name)}</span><span class="cmd-sub">${esc(it.school)} · ${esc(it.platform)}</span></span><span class="cmd-hint">${it.url ? '↗' : '·'}</span></div>`; });
  }
  cmdList.innerHTML = html || '<div class="cmd-group">NO CARRIER</div>';
  cmdActive = 0; updActive();
  $$('.cmd-item', cmdList).forEach(el => {
    el.addEventListener('mousemove', () => { cmdActive = +el.dataset.i; updActive(); });
    el.addEventListener('click', () => cmdItems[+el.dataset.i]?.run());
  });
}
function updActive() {
  $$('.cmd-item', cmdList).forEach(el => el.classList.toggle('active', +el.dataset.i === cmdActive));
  $('.cmd-item.active', cmdList)?.scrollIntoView({ block: 'nearest' });
}
function openCmd() {
  cmdOpen = true; cmd.hidden = false; cmdVeil.hidden = false;
  document.body.style.overflow = 'hidden'; cmdInput.value = ''; renderCmd();
  requestAnimationFrame(() => cmdInput.focus());
}
function closeCmd() { if (!cmdOpen) return; cmdOpen = false; cmd.hidden = true; cmdVeil.hidden = true; document.body.style.overflow = ''; }
$('#openCmd').addEventListener('click', openCmd);
cmdVeil.addEventListener('click', closeCmd);
cmdInput.addEventListener('input', renderCmd);
cmdInput.addEventListener('keydown', e => {
  if (e.key === 'ArrowDown') { e.preventDefault(); cmdActive = Math.min(cmdItems.length - 1, cmdActive + 1); updActive(); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); cmdActive = Math.max(0, cmdActive - 1); updActive(); }
  else if (e.key === 'Enter') { e.preventDefault(); cmdItems[cmdActive]?.run(); }
});
addEventListener('keydown', e => {
  const tag = (e.target.tagName || '').toLowerCase();
  const typing = tag === 'input' || tag === 'textarea' || tag === 'select' || e.target.isContentEditable;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); cmdOpen ? closeCmd() : openCmd(); }
  else if (e.key === '/' && !typing && !cmdOpen) { e.preventDefault(); openCmd(); }
  else if (e.key === 'Escape') { if (cmdOpen) closeCmd(); else if (panelKey) closePanel(); }
});

/* ───────── 滚动 ───────── */
function onScroll() {
  $('#toTop').classList.toggle('show', scrollY > 600);
  let cur = '';
  for (const id of ['rules', 'station', 'scope', 'channel']) {
    const el = document.getElementById(id);
    if (el && el.getBoundingClientRect().top <= 150) cur = id;
  }
  $$('.bench-nav a').forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + cur));
}
addEventListener('scroll', onScroll, { passive: true });
$('#toTop').addEventListener('click', () => scrollTo({ top: 0, behavior: REDUCED ? 'auto' : 'smooth' }));

/* ───────── 启动 ───────── */
renderScopes();
polarStart();
renderChips();
renderResults();
onScroll();
})();
