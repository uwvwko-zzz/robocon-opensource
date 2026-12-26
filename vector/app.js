/* ══════════════════════════════════════════════════════════════
   VECTOR // ROBOCON 开源矢量库 — V6 / hy4flash
   纯原生 JS · 3D 陀螺仪 / 雷达极坐标 / 命令面板 / 树形数据结构
   ══════════════════════════════════════════════════════════════ */
(() => {
'use strict';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
let gyroDrawStatic = null, radarDrawStatic = null;
const store = {
  get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } },
};
const CLR = () => {
  const c = getComputedStyle(document.documentElement);
  return {
    neon: c.getPropertyValue('--neon').trim(), magenta: c.getPropertyValue('--magenta').trim(),
    cyan: c.getPropertyValue('--cyan').trim(), ink: c.getPropertyValue('--ink').trim(),
    dim: c.getPropertyValue('--dim').trim(), line: c.getPropertyValue('--line').trim(),
  };
};

/* ───────── 编目 ───────── */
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

const RULES = [
  { code: 'R01', title: '足式机器人挑战赛', sub: 'LEGGED CHALLENGE', groups: [
    { label: 'SPEC', items: [['V2.0', '2027年足式机器人挑战赛-V2.0.pdf'], ['V1.0', '2027年足式机器人挑战赛-V1.0.pdf']] },
  ]},
  { code: 'R02', title: '主赛道 · 女娲补天', sub: 'MAIN TRACK', groups: [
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
  { code: 'R03', title: '排球 · 沙排之王', sub: 'BEACH VOLLEYBALL', groups: [
    { label: 'SPEC', items: [['V1', '第二十六届全国大学生机器人大赛ROBOCON沙排之王比赛规则V1(1).pdf']] },
  ]},
  { code: 'R04', title: '智慧农业 · 五谷丰登', sub: 'AGRI DUEL', groups: [
    { label: '对抗赛', items: [['规则', '智慧农业_u201C五谷丰登_u201D机器人对抗赛主题与规则.pdf']] },
  ]},
  { code: 'R05', title: '智慧农业 · 长乐未秧', sub: 'AGRI MISSION', groups: [
    { label: '任务赛', items: [['规则', '智慧农业_u201C长乐未秧_u201D机器人任务赛主题与规则.pdf']] },
  ]},
];
const RULE_FILES = RULES.flatMap(r => r.groups.flatMap(g => g.items.map(i => i[1])));

const FLAT = [], SCHOOLS = [], schoolMap = new Map();
for (const [type, schoolRaw, subtitle, items] of catalog) {
  const school = schoolRaw.trim();
  const key = `${type}|${school}`;
  let g = schoolMap.get(key);
  if (!g) { g = { key, type, school, subtitle: (subtitle || '').trim(), items: [] }; schoolMap.set(key, g); SCHOOLS.push(g); }
  if (!g.subtitle && subtitle) g.subtitle = subtitle.trim();
  for (const [name, url, desc] of items) {
    const item = { key: `${key}|${name}`, name, url: url || '', desc: desc || '', platform: platformOf(url), type, school };
    g.items.push(item); FLAT.push(item);
  }
}
const STAMP = { '2026': '26', '2027': '27', docs: 'DOC' };
const CAT_LABEL = { '2026': '2026 工程', '2027': '2027 工程', docs: '学习文档' };

/* ───────── 状态 ───────── */
const qs = new URLSearchParams(location.search);
const state = {
  cat: qs.get('cat') || 'all', plat: qs.get('plat') || 'all',
  terms: (qs.get('q') || '').trim().toLowerCase().split(/\s+/).filter(Boolean),
  sort: qs.get('sort') || 'default', view: store.get('rc6-view', 'nodes'),
  favOnly: qs.get('fav') === '1', favs: new Set(store.get('rc6-favs', [])),
  mode: store.get('rc6-mode', 'dark'),
};
const saveFavs = () => store.set('rc6-favs', [...state.favs]);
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

/* ───────── 模式 ───────── */
function setMode(m) {
  state.mode = m;
  document.documentElement.dataset.mode = m;
  store.set('rc6-mode', m);
  const meta = $('meta[name="theme-color"]');
  if (meta) meta.content = m === 'light' ? '#edf3ef' : '#040608';
  if (gyroDrawStatic) gyroDrawStatic();
  if (radarDrawStatic) radarDrawStatic();
}
setMode(state.mode);
$('#modeBtn').addEventListener('click', () => setMode(state.mode === 'dark' ? 'light' : 'dark'));

/* ───────── Boot 序列 ───────── */
(function boot() {
  const el = $('#boot'), log = $('#bootLog'), bar = $('#bootBar') || $('.boot-bar i');
  if (REDUCED || sessionStorage.getItem('rc6-boot')) { el.remove(); return; }
  sessionStorage.setItem('rc6-boot', '1');
  const lines = [
    '> INIT VECTOR KERNEL .......... OK',
    `> MOUNT ${FLAT.length} OPEN SOURCE NODES ... OK`,
    `> LOAD ${RULE_FILES.length} SPEC SHEETS ....... OK`,
    '> CALIBRATE GYRO CORE ......... OK',
    '> ACCESS GRANTED',
  ];
  let i = 0;
  const timer = setInterval(() => {
    log.textContent += (i ? '\n' : '') + lines[i];
    bar.style.width = Math.round(((i + 1) / lines.length) * 100) + '%';
    i++;
    if (i >= lines.length) {
      clearInterval(timer);
      setTimeout(() => { el.classList.add('done'); setTimeout(() => el.remove(), 600); }, 220);
    }
  }, 135);
  el.addEventListener('click', () => { clearInterval(timer); el.classList.add('done'); setTimeout(() => el.remove(), 600); });
})();

/* ───────── 时钟 & 基础数字 ───────── */
function tickClock() {
  const d = new Date();
  $('#hudClock').textContent = [d.getHours(), d.getMinutes(), d.getSeconds()].map(n => String(n).padStart(2, '0')).join(':') + ' UTC+8';
}
tickClock(); setInterval(tickClock, 1000);

const upd = catalogUpdated || '—';
$('#updatedAt').textContent = upd;
$('#heroMetrics').innerHTML = [
  [FLAT.length, 'VECTORS'], [SCHOOLS.length, 'SCHOOLS'],
  [new Set(FLAT.map(i => i.platform)).size, 'ORIGINS'], [RULE_FILES.length, 'SPECS'],
].map(([n, l]) => `<div class="metric"><b>${n}</b><span>${l}</span></div>`).join('');
$('#uplinkSpec').innerHTML = [
  ['BUILD', 'VECTOR V6 / HY4FLASH'], ['CATALOG UPDATED', upd],
  ['TOTAL NODES', `${FLAT.length} / ${SCHOOLS.length} 校次`], ['LICENSE', 'UNOFFICIAL · PERSONAL'],
].map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('');

const tickHtml = `<span>${['ROBOCON OPEN SOURCE', 'VECTOR ARCHIVE', '2026 工程', '2027 工程', '学习文档', 'LEARN · BUILD · DEPLOY', 'NON-OFFICIAL'].map(s => esc(s) + '<em>✦</em>').join('')}</span>`;
$('#tickerIn').innerHTML = tickHtml + tickHtml;

/* ───────── 规则卡片 ───────── */
$('#ruleDeck').innerHTML = RULES.map(r => `
  <article class="rule-card">
    <div class="rule-top mono"><span>${r.code} // ${esc(r.sub)}</span><b>SPEC</b></div>
    <h3>${esc(r.title)}</h3>
    ${r.groups.map(g => `<div class="rule-grp">
      ${g.label !== 'SPEC' ? `<h4>${esc(g.label)}</h4>` : ''}
      <div class="ver-row">
        ${g.items.map(([v, file]) => {
          const href = '../docs/' + encodeURI(file);
          return `<a class="ver-chip" href="${esc(href)}" target="_blank" rel="noopener" title="打开 PDF">${esc(v)} ↗</a>
                  <button class="ver-chip view" type="button" data-pdf="${esc(href)}" data-title="${esc(r.title + ' ' + v)}">预览</button>`;
        }).join('')}
      </div>
    </div>`).join('')}
  </article>`).join('');

function openPdf(url, title) {
  const w = window.open(url, '_blank', 'noopener');
  if (!w) toast('浏览器拦截了弹窗，请允许后重试');
  else toast('已打开：' + title);
}
$('#ruleDeck').addEventListener('click', e => {
  const b = e.target.closest('[data-pdf]');
  if (b) openPdf(b.dataset.pdf, b.dataset.title);
});

/* ───────── 筛选 ───────── */
function catCount(c) { return c === 'all' ? FLAT.length : FLAT.filter(i => i.type === c).length; }
function platCount(p) { return FLAT.filter(i => i.platform === p).length; }
function renderChips() {
  $('#catChips').innerHTML = [['all', 'ALL'], ['2026', '2026'], ['2027', '2027'], ['docs', 'DOCS']].map(([id, l]) =>
    `<button type="button" class="chip ${state.cat === id ? 'on' : ''}" data-cat="${id}" aria-pressed="${state.cat === id}">${l}<b>${catCount(id)}</b></button>`).join('');
  const plats = [...new Set(FLAT.map(i => i.platform))].sort((a, b) => platCount(b) - platCount(a));
  $('#platChips').innerHTML = [['all', 'ALL'], ...plats.map(p => [p, p])].map(([id, l]) =>
    `<button type="button" class="chip ${state.plat === id ? 'on' : ''}" data-plat="${esc(id)}" aria-pressed="${state.plat === id}">${esc(l)}</button>`).join('');
  $$('.mode-switch button').forEach(b => {
    const on = b.dataset.view === state.view; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on));
  });
  $('#favBtn').setAttribute('aria-pressed', String(state.favOnly));
  $('#favCount').textContent = state.favs.size;
  $('#sort').value = state.sort;
}
$('#catChips').addEventListener('click', e => { const b = e.target.closest('[data-cat]'); if (b) { state.cat = b.dataset.cat; renderChips(); renderResults(); syncUrl(); } });
$('#platChips').addEventListener('click', e => { const b = e.target.closest('[data-plat]'); if (b) { state.plat = b.dataset.plat; renderChips(); renderResults(); syncUrl(); } });
$$('.mode-switch button').forEach(b => b.addEventListener('click', () => { state.view = b.dataset.view; store.set('rc6-view', state.view); renderChips(); renderResults(); }));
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
  state.cat = 'all'; state.plat = 'all'; state.terms = []; state.sort = 'default'; state.favOnly = false;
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
  for (const g of SCHOOLS) {
    const items = g.items.filter(matches);
    if (items.length) out.push({ ...g, items });
  }
  if (state.sort === 'school') out.sort((a, b) => a.school.localeCompare(b.school, 'zh-CN'));
  else if (state.sort === 'count') out.sort((a, b) => b.items.length - a.items.length);
  return out;
}

/* ───────── 结果渲染 ───────── */
function renderResults() {
  const gs = groups();
  const total = gs.reduce((s, g) => s + g.items.length, 0);
  const active = state.cat !== 'all' || state.plat !== 'all' || state.terms.length || state.favOnly;
  $('#status').innerHTML = active
    ? `MATCH <b>${total}</b> VECTORS · <b>${gs.length}</b> NODES`
    : `INDEX <b>${FLAT.length}</b> VECTORS · <b>${SCHOOLS.length}</b> NODES`;

  const box = $('#results'), voidBox = $('#void');
  if (!gs.length) { box.innerHTML = ''; voidBox.hidden = false; return; }
  voidBox.hidden = true;
  box.className = 'results ' + (state.view === 'stream' ? 'stream-view' : 'nodes-view');

  if (state.view === 'stream') {
    const rows = [];
    gs.forEach(g => g.items.forEach(item => {
      const on = state.favs.has(item.key);
      rows.push(`<div class="stream-row">
        <span class="sr-id">${STAMP[g.type]}</span>
        <span class="sr-school">${esc(g.school)}<small>${esc(CAT_LABEL[g.type])}</small></span>
        <span class="sr-name">${item.url ? `<a href="${esc(item.url)}" target="_blank" rel="noopener" title="${esc(item.desc || item.name)}">${esc(item.name)}</a>` : esc(item.name)}</span>
        <span class="sr-pf">${esc(item.platform)}</span>
        <button class="sr-fav ${on ? 'on' : ''}" type="button" data-fav-item="${esc(item.key)}" title="收藏">${on ? '★' : '☆'}</button>
      </div>`);
    }));
    box.innerHTML = `<div class="stream-inner">
      <div class="stream-head"><span>ID</span><span>NODE</span><span>VECTOR</span><span>ORIGIN</span><span>★</span></div>
      ${rows.join('')}</div>`;
    return;
  }

  box.innerHTML = gs.map(g => {
    const shown = g.items.slice(0, 4), extra = g.items.length - shown.length;
    const allFav = g.items.every(i => state.favs.has(i.key));
    return `<article class="node">
      <div class="node-head">
        <span class="node-id t${esc(g.type)}">${STAMP[g.type]}</span>
        <div class="node-htxt"><h3 class="node-school">${esc(g.school)}</h3>${g.subtitle ? `<p class="node-sub">${esc(g.subtitle)}</p>` : ''}</div>
        <button class="node-fav ${allFav ? 'on' : ''}" type="button" data-fav-group="${esc(g.key)}" title="收藏整校">${allFav ? '★' : '☆'}</button>
      </div>
      <div class="node-items">
        ${shown.map(item => item.url
          ? `<div class="node-item"><a href="${esc(item.url)}" target="_blank" rel="noopener"><span class="ni-name">${esc(item.name)}</span>${item.desc ? `<span class="ni-desc">${esc(item.desc)}</span>` : ''}</a><span class="ni-tag">${esc(item.platform)}</span></div>`
          : `<div class="node-item" style="opacity:.55"><div class="ni-txt"><span class="ni-name">${esc(item.name)}</span>${item.desc ? `<span class="ni-desc">${esc(item.desc)}</span>` : ''}</div><span class="ni-tag">待补</span></div>`
        ).join('')}
      </div>
      <div class="node-foot"><button class="node-more" type="button" data-open="${esc(g.key)}"><span>INSPECT ALL // ${g.items.length}${extra > 0 ? ' (+' + extra + ')' : ''}</span><span>→</span></button></div>
    </article>`;
  }).join('');
}
$('#results').addEventListener('click', e => {
  const fg = e.target.closest('[data-fav-group]');
  if (fg) {
    const g = schoolMap.get(fg.dataset.favGroup);
    const all = g.items.every(i => state.favs.has(i.key));
    g.items.forEach(i => all ? state.favs.delete(i.key) : state.favs.add(i.key));
    saveFavs(); renderChips(); renderResults(); toast((all ? '已取消 ' : '已收藏 ') + g.school);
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
  a.href = URL.createObjectURL(blob); a.download = `vector-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  toast('已导出 ' + gs.reduce((s, g) => s + g.items.length, 0) + ' 条矢量');
});
function randomJump() {
  const pool = groups().flatMap(g => g.items);
  const list = pool.length ? pool : FLAT;
  if (!list.length) return;
  const it = list[Math.floor(Math.random() * list.length)];
  toast('跃迁 → ' + it.name);
  if (it.url) window.open(it.url, '_blank', 'noopener');
  else openDrawer(`${it.type}|${it.school}`);
}
$('#randomBtn').addEventListener('click', randomJump);

/* ───────── 遥测：条形波 & 雷达 ───────── */
function renderTelemetry() {
  const totals = new Map();
  for (const g of SCHOOLS) totals.set(g.school, (totals.get(g.school) || 0) + g.items.length);
  const top = [...totals.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12);
  const max = Math.max(1, ...top.map(t => t[1]));
  $('#waveBars').innerHTML = top.map(([name, n], i) =>
    `<div class="wb-row"><span class="wb-name" title="${esc(name)}">${esc(name)}</span>
      <span class="wb-track"><span class="wb-fill" data-w="${(n / max * 100).toFixed(1)}" style="transition-delay:${i * 35}ms"></span></span>
      <span class="wb-val">${n}</span></div>`).join('');
  setTimeout(() => $$('.wb-fill').forEach(el => { el.style.width = el.dataset.w + '%'; }), 60);

  const counts = {};
  FLAT.forEach(i => counts[i.platform] = (counts[i.platform] || 0) + 1);
  const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  const palette = ['#54ffb2', '#ff3e9d', '#4ae6ff', '#ffd166', '#a78bfa', '#ff8a5b'];
  const total = FLAT.length || 1;
  $('#radarTotal').textContent = total;
  $('#radarLegend').innerHTML = entries.map(([name, n], i) =>
    `<div class="rl-row"><i style="background:${palette[i % palette.length]}"></i><span>${esc(name)}</span><b>${n} · ${(n / total * 100).toFixed(0)}%</b></div>`).join('');
  return { entries, palette, total };
}
let radarData = null, radarStart = null;
(function radar() {
  const canvas = $('#radarCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let angle = -Math.PI / 2, raf = null;
  const W = 280, H = 280, R = 104, cx = W / 2, cy = H / 2;
  function draw() {
    const c = CLR();
    ctx.clearRect(0, 0, W, H);
    // 同心圈 + 十字
    ctx.strokeStyle = c.line; ctx.lineWidth = 1;
    for (const r of [R * .35, R * .7, R]) { ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(cx - R - 10, cy); ctx.lineTo(cx + R + 10, cy);
    ctx.moveTo(cx, cy - R - 10); ctx.lineTo(cx, cy + R + 10); ctx.stroke();
    if (!radarData) return;
    const { entries, palette, total } = radarData;
    let acc = 0;
    entries.forEach(([, n], i) => {
      const start = acc / total * Math.PI * 2 - Math.PI / 2;
      acc += n;
      const end = acc / total * Math.PI * 2 - Math.PI / 2;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, R, start, end); ctx.closePath();
      ctx.fillStyle = (palette[i % palette.length] + '38'); ctx.fill();
      ctx.strokeStyle = palette[i % palette.length]; ctx.lineWidth = 1.4; ctx.stroke();
    });
    // 扫描指针
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(angle);
    const gr = ctx.createLinearGradient(0, 0, R, 0);
    gr.addColorStop(0, 'rgba(84,255,178,0)'); gr.addColorStop(1, c.neon);
    ctx.strokeStyle = gr; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(R, 0); ctx.stroke();
    ctx.beginPath(); ctx.arc(R, 0, 3, 0, Math.PI * 2); ctx.fillStyle = c.neon; ctx.fill();
    ctx.restore();
  }
  function loop() { angle += .012; draw(); raf = requestAnimationFrame(loop); }
  radarDrawStatic = draw;
  radarStart = () => { if (!REDUCED && !raf) loop(); else draw(); };
  document.addEventListener('visibilitychange', () => { if (REDUCED) return; if (document.hidden) cancelAnimationFrame(raf); else loop(); });
})();
// 注意：radarData 由下方赋值后启动

/* ───────── 3D 陀螺仪核心 ───────── */
(function gyro() {
  const canvas = $('#gyroCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, dpr = 1, mx = 0, my = 0, hovering = false, raf = null;
  let rx = .35, ry = .4, rz = 0, t = 0;

  function resize() {
    const r = canvas.getBoundingClientRect();
    dpr = Math.min(2, devicePixelRatio || 1);
    W = r.width; H = r.height;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (REDUCED) draw();
  }
  function proj(p, scale) {
    // rotate X
    let y = p[1] * Math.cos(rx) - p[2] * Math.sin(rx);
    let z = p[1] * Math.sin(rx) + p[2] * Math.cos(rx);
    let x = p[0];
    // rotate Y
    let x2 = x * Math.cos(ry) + z * Math.sin(ry);
    let z2 = -x * Math.sin(ry) + z * Math.cos(ry);
    // rotate Z
    let x3 = x2 * Math.cos(rz) - y * Math.sin(rz);
    let y3 = x2 * Math.sin(rz) + y * Math.cos(rz);
    const f = 3.2 / (3.2 + z2 * .65);
    return { x: W / 2 + x3 * scale * f, y: H / 2 + y3 * scale * f, z: z2, f };
  }
  function line(a, b, color, width = 1) {
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke();
  }
  function draw() {
    if (!W || !H) return;
    const c = CLR();
    const scale = Math.min(W, H) * .27;
    ctx.clearRect(0, 0, W, H);

    // 目标坐标十字
    ctx.strokeStyle = c.line; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(W / 2, 16); ctx.lineTo(W / 2, H - 16);
    ctx.moveTo(16, H / 2); ctx.lineTo(W - 16, H / 2); ctx.stroke();

    // 动态旋转目标
    if (!REDUCED) {
      if (hovering) { rx += (my / H - .5) * 1.2 - rx * .08; ry += (mx / W - .5) * 2.4 - ry * .08; }
      else { rx = .35 + Math.sin(t * .55) * .22; ry += .007; }
      rz = Math.sin(t * .3) * .14;
      t += .016;
    }

    const cube = [[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]];
    const edges = [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];
    const inner = cube.map(p => proj(p.map(v => v * .55), scale));
    const outer = cube.map(p => proj(p, scale));

    // 外框
    edges.forEach(([a, b]) => line(outer[a], outer[b], 'rgba(84,255,178,.22)', 1));
    // 内框
    edges.forEach(([a, b]) => line(inner[a], inner[b], c.neon, 1.4));
    // 连杆
    edges.forEach(([a, b]) => line(inner[a], outer[b], c.magenta + '88', 1));

    // 三轴环
    for (let axis = 0; axis < 3; axis++) {
      const pts = [];
      for (let i = 0; i <= 64; i++) {
        const a = i / 64 * Math.PI * 2;
        let p;
        if (axis === 0) p = [Math.cos(a) * 1.32, Math.sin(a) * 1.32, 0];
        else if (axis === 1) p = [Math.cos(a) * 1.32, 0, Math.sin(a) * 1.32];
        else p = [0, Math.cos(a) * 1.32, Math.sin(a) * 1.32];
        pts.push(proj(p, scale));
      }
      ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
      ctx.strokeStyle = [c.neon + 'aa', c.magenta + '99', c.cyan + '99'][axis];
      ctx.lineWidth = axis === 0 ? 1.5 : 1; ctx.stroke();
    }

    // 顶点光点
    outer.forEach(p => {
      ctx.beginPath(); ctx.arc(p.x, p.y, 2.3 * p.f, 0, Math.PI * 2);
      ctx.fillStyle = c.neon; ctx.fill();
    });
    inner.forEach(p => {
      ctx.beginPath(); ctx.arc(p.x, p.y, 3.2 * p.f, 0, Math.PI * 2);
      ctx.fillStyle = c.magenta; ctx.fill();
    });
    // 中心核
    const core = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, 30);
    core.addColorStop(0, c.neon); core.addColorStop(1, 'transparent');
    ctx.fillStyle = core; ctx.beginPath(); ctx.arc(W / 2, H / 2, 30, 0, Math.PI * 2); ctx.fill();

    const deg = v => (v * 180 / Math.PI % 360).toFixed(1);
    $('#gyroReadout').textContent = `ROLL ${deg(rx)}° · PITCH ${deg(ry)}° · YAW ${deg(rz)}°`;
    $('#gyroNode').textContent = `NODE ${String(Math.floor((Math.abs(Math.sin(t * .4)) * FLAT.length))).padStart(2, '0')}/${FLAT.length}`;
  }
  function loop() { draw(); raf = requestAnimationFrame(loop); }
  canvas.addEventListener('pointermove', e => {
    const r = canvas.getBoundingClientRect();
    hovering = true; mx = e.clientX - r.left; my = e.clientY - r.top;
  });
  canvas.addEventListener('pointerleave', () => { hovering = false; });
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas);
  else addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => { if (REDUCED) return; if (document.hidden) cancelAnimationFrame(raf); else loop(); });
  gyroDrawStatic = draw;
  resize();
  if (REDUCED) draw(); else loop();
})();

/* ───────── 背景网格 Canvas ───────── */
(function bgGrid() {
  const canvas = $('#bgGrid');
  if (!canvas || REDUCED) { canvas?.remove(); return; }
  const ctx = canvas.getContext('2d');
  let W, H, pts = [], mouse = { x: -999, y: -999 };
  function resize() {
    const dpr = Math.min(2, devicePixelRatio || 1);
    W = canvas.width = innerWidth * dpr; H = canvas.height = innerHeight * dpr;
    canvas.style.width = innerWidth + 'px'; canvas.style.height = innerHeight + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    pts = Array.from({ length: Math.min(48, Math.round(innerWidth * innerHeight / 32000)) }, () => ({
      x: Math.random() * innerWidth, y: Math.random() * innerHeight,
      vx: (Math.random() - .5) * .18, vy: (Math.random() - .5) * .18,
    }));
  }
  function draw() {
    const c = CLR();
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    const step = 48;
    ctx.strokeStyle = c.line.replace(/[\d.]+\)$/, '.12)');
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x < innerWidth; x += step) { ctx.moveTo(x, 0); ctx.lineTo(x, innerHeight); }
    for (let y = 0; y < innerHeight; y += step) { ctx.moveTo(0, y); ctx.lineTo(innerWidth, y); }
    ctx.stroke();
    for (const p of pts) {
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0 || p.x > innerWidth) p.vx *= -1;
      if (p.y < 0 || p.y > innerHeight) p.vy *= -1;
      const d = Math.hypot(p.x - mouse.x, p.y - mouse.y);
      if (d < 130 && d > 1) { ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(mouse.x, mouse.y); ctx.strokeStyle = c.neon + '33'; ctx.stroke(); }
      ctx.beginPath(); ctx.arc(p.x, p.y, 1.4, 0, Math.PI * 2); ctx.fillStyle = c.neon + '88'; ctx.fill();
    }
    requestAnimationFrame(draw);
  }
  addEventListener('resize', resize);
  addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
  addEventListener('pointerleave', () => { mouse = { x: -999, y: -999 }; });
  resize(); draw();
})();

/* ───────── 抽屉 ───────── */
let drawerKey = null;
function openDrawer(key) {
  const g = schoolMap.get(key); if (!g) return;
  drawerKey = key;
  $('#dTag').textContent = `${CAT_LABEL[g.type].toUpperCase()} // ${g.items.length} VECTORS`;
  $('#dTitle').textContent = g.school;
  $('#dSub').textContent = g.subtitle || CAT_LABEL[g.type];
  renderDrawer(g);
  $('#mask').hidden = false;
  $('#drawer').classList.add('open');
  $('#drawer').setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
}
function renderDrawer(g) {
  $('#dBody').innerHTML = g.items.map(it => {
    const on = state.favs.has(it.key);
    return `<div class="d-item">
      <div class="d-top"><span class="d-tag">${esc(it.platform)}</span><button class="d-fav ${on ? 'on' : ''}" type="button" data-fav-item="${esc(it.key)}">${on ? '★ 已收藏' : '☆ 收藏'}</button></div>
      <h3 class="d-title">${esc(it.name)}</h3>
      ${it.desc ? `<p class="d-desc">${esc(it.desc)}</p>` : ''}
      <div class="d-foot">${it.url ? `<a href="${esc(it.url)}" target="_blank" rel="noopener">OPEN VECTOR ↗</a><button type="button" data-copy="${esc(it.url)}">复制链接</button>` : '<span style="color:var(--dim)">待补链接</span>'}</div>
    </div>`;
  }).join('');
}
function closeDrawer() {
  $('#drawer').classList.remove('open'); $('#drawer').setAttribute('aria-hidden', 'true');
  $('#mask').hidden = true; document.body.style.overflow = ''; drawerKey = null;
}
$('#mask').addEventListener('click', closeDrawer);
$('#dClose').addEventListener('click', closeDrawer);
$('#dBody').addEventListener('click', e => {
  const f = e.target.closest('[data-fav-item]');
  if (f) { toggleFav(f.dataset.favItem); return; }
  const c = e.target.closest('[data-copy]');
  if (c) copyText(c.dataset.copy, '链接已复制');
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
const pal = $('#palette'), palMask = $('#cmdMask'), palInput = $('#palInput'), palList = $('#palList');
let palItems = [], palActive = 0, palOpen = false;
const CMDS = [
  { g: 'NAV', t: '赛题规则', s: '查看 5 组规则 PDF', h: 'GOTO', run: () => go('#rules') },
  { g: 'NAV', t: '开源矢量库', s: '检索与浏览全部资源', h: 'GOTO', run: () => go('#archive') },
  { g: 'NAV', t: '遥测面板', s: '学校与平台分布', h: 'GOTO', run: () => go('#telemetry') },
  { g: 'NAV', t: '接入补充', s: '联系方式与仓库', h: 'GOTO', run: () => go('#uplink') },
  { g: 'SYS', t: '切换光/暗模式', s: 'DARK <-> LIGHT', h: 'MODE', run: () => setMode(state.mode === 'dark' ? 'light' : 'dark') },
  { g: 'SYS', t: '随机跃迁', s: '随机打开一个开源项目', h: 'RAND', run: () => { closePal(); randomJump(); } },
  { g: 'SYS', t: '仅看收藏', s: '切换收藏筛选', h: 'FAV', run: () => { state.favOnly = !state.favOnly; renderChips(); renderResults(); go('#archive'); } },
  { g: 'SYS', t: '导出 JSON', s: '导出当前筛选结果', h: 'JSON', run: () => { closePal(); $('#exportBtn').click(); } },
  { g: 'SYS', t: '复制 QQ', s: '2478920603', h: 'COPY', run: () => { closePal(); copyText('2478920603', 'QQ 已复制'); } },
];
function go(hash) { closePal(); $(hash)?.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth' }); }
function renderPal() {
  const q = palInput.value.trim().toLowerCase();
  const cmds = CMDS.filter(c => !q || `${c.t} ${c.s} ${c.g}`.toLowerCase().includes(q));
  const res = q ? FLAT.filter(i => `${i.school} ${i.name} ${i.desc} ${i.platform}`.toLowerCase().includes(q)).slice(0, 8) : FLAT.slice(0, 5);
  palItems = []; let html = '';
  if (cmds.length) {
    html += '<div class="pal-group">COMMANDS</div>';
    cmds.forEach(c => {
      const i = palItems.length; palItems.push({ run: c.run });
      html += `<div class="pal-item" data-i="${i}" role="option"><span class="pal-ico">${c.h.slice(0, 2)}</span><span class="pal-body"><span class="pal-title">${esc(c.t)}</span><span class="pal-sub">${esc(c.s)}</span></span><span class="pal-hint">↵</span></div>`;
    });
  }
  if (res.length) {
    html += `<div class="pal-group">${q ? 'MATCHING VECTORS' : 'RECENT VECTORS'}</div>`;
    res.forEach(it => {
      const i = palItems.length;
      palItems.push({ run: () => { closePal(); if (it.url) window.open(it.url, '_blank', 'noopener'); else openDrawer(`${it.type}|${it.school}`); } });
      html += `<div class="pal-item" data-i="${i}" role="option"><span class="pal-ico">${STAMP[it.type]}</span><span class="pal-body"><span class="pal-title">${esc(it.name)}</span><span class="pal-sub">${esc(it.school)} · ${esc(it.platform)}</span></span><span class="pal-hint">${it.url ? '↗' : '·'}</span></div>`;
    });
  }
  palList.innerHTML = html || '<div class="pal-group">NO SIGNAL</div>';
  palActive = 0; updActive();
  $$('.pal-item', palList).forEach(el => {
    el.addEventListener('mousemove', () => { palActive = +el.dataset.i; updActive(); });
    el.addEventListener('click', () => palItems[+el.dataset.i]?.run());
  });
}
function updActive() {
  $$('.pal-item', palList).forEach(el => el.classList.toggle('active', +el.dataset.i === palActive));
  $('.pal-item.active', palList)?.scrollIntoView({ block: 'nearest' });
}
function openPal() {
  palOpen = true; pal.hidden = false; palMask.hidden = false;
  document.body.style.overflow = 'hidden'; palInput.value = ''; renderPal();
  requestAnimationFrame(() => palInput.focus());
}
function closePal() {
  if (!palOpen) return;
  palOpen = false; pal.hidden = true; palMask.hidden = true;
  document.body.style.overflow = '';
}
$('#cmdBtn').addEventListener('click', openPal);
$('#cmdHero').addEventListener('click', openPal);
palMask.addEventListener('click', closePal);
palInput.addEventListener('input', renderPal);
palInput.addEventListener('keydown', e => {
  if (e.key === 'ArrowDown') { e.preventDefault(); palActive = Math.min(palItems.length - 1, palActive + 1); updActive(); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); palActive = Math.max(0, palActive - 1); updActive(); }
  else if (e.key === 'Enter') { e.preventDefault(); palItems[palActive]?.run(); }
});
addEventListener('keydown', e => {
  const tag = (e.target.tagName || '').toLowerCase();
  const typing = tag === 'input' || tag === 'textarea' || tag === 'select' || e.target.isContentEditable;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); palOpen ? closePal() : openPal(); }
  else if (e.key === '/' && !typing && !palOpen) { e.preventDefault(); openPal(); }
  else if (e.key === 'Escape') { if (palOpen) closePal(); else if (drawerKey) closeDrawer(); }
});

/* ───────── 滚动 ───────── */
function onScroll() {
  const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
  $('#toTop').classList.toggle('show', y > 600);
  let cur = '';
  for (const id of ['rules', 'archive', 'telemetry', 'uplink']) {
    const el = document.getElementById(id);
    if (el && el.getBoundingClientRect().top <= 150) cur = id;
  }
  $$('.hud-nav a').forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + cur));
}
addEventListener('scroll', onScroll, { passive: true });
$('#toTop').addEventListener('click', () => scrollTo({ top: 0, behavior: REDUCED ? 'auto' : 'smooth' }));

/* ───────── 启动 ───────── */
radarData = renderTelemetry();
radarStart();
renderChips();
renderResults();
onScroll();
})();
