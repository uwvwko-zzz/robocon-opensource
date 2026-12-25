/* ══════════════════════════════════════════════════════════════
   Robocon 开源档案 · 学术索引版
   学术档案 / 期刊索引风格
   ══════════════════════════════════════════════════════════════ */
(() => {
'use strict';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* ───────── 编目常量 ───────── */
const LABELS = { '2026': '二〇二六赛季 · 工程', '2027': '二〇二七赛季 · 工程', docs: '学习文档' };
const SHORT = { '2026': '2026 工程', '2027': '2027 工程', docs: '学习文档' };
const COLORS = { '2026': 'var(--indigo)', '2027': 'var(--ochre)', docs: 'var(--moss)' };
const LONG_DESC = 18;

const PLATFORMS = {
  'github.com': 'GitHub',
  'oshwhub.com': '立创开源',
  'bbs.robomaster.com': 'RoboMaster 论坛',
  'forum.aidlux.com': 'AidLux 论坛',
  'feishu.cn': '飞书文档',
  'notion.so': 'Notion',
  'zhihu.com': '知乎',
  'bilibili.com': 'B 站',
};
const platformOf = url => {
  if (!url) return '待补链接';
  try {
    const host = new URL(url).hostname.toLowerCase();
    for (const [d, n] of Object.entries(PLATFORMS)) if (host === d || host.endsWith('.' + d)) return n;
    return '站外文章';
  } catch { return '站外文章'; }
};

/* 逐条编目：每条资源带上所属赛季 / 学校 / 副题 */
const FLAT = [];
for (const [type, school, subtitle, items] of catalog) {
  for (const [name, url, desc] of items) {
    FLAT.push({
      type, school: school.trim(), subtitle: subtitle || '', name,
      url: url || '', desc: desc || '', platform: platformOf(url),
      key: `${type}|${school.trim()}|${name}`,
    });
  }
}

/* ───────── 状态 ───────── */
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* 隐私模式 */ } },
};
const state = {
  category: 'all', platform: 'all',
  view: store.get('rc3-view', 'cards'),
  sort: 'default', favOnly: false, terms: [],
  favs: new Set(store.get('rc3-flags', [])),
};
const saveFavs = () => store.set('rc3-flags', [...state.favs]);

/* ───────── 工具 ───────── */
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function el(tag, props = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') n.className = v;
    else if (k === 'html') n.innerHTML = v;
    else if (k === 'text') n.textContent = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (k === 'style') n.style.cssText = v;
    else n.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) {
    if (kid === null || kid === undefined || kid === false) continue;
    n.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  }
  return n;
}

function highlight(text, terms) {
  if (!terms.length) return esc(text);
  const pat = terms.map(t => esc(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).filter(Boolean).join('|');
  return pat ? esc(text).replace(new RegExp(`(${pat})`, 'gi'), '<mark>$1</mark>') : esc(text);
}
const matchItem = (it, terms) => !terms.length || terms.every(t =>
  `${LABELS[it.type]} ${it.school} ${it.subtitle} ${it.name} ${it.desc} ${it.platform}`.toLowerCase().includes(t));

const schoolsOf = type => new Set(FLAT.filter(i => type === 'all' || i.type === type).map(i => i.school)).size;
const countOf = (type, plat = 'all') => FLAT.filter(i =>
  (type === 'all' || i.type === type) && (plat === 'all' || i.platform === plat)).length;

/* ───────── §1 规则 ───────── */
const RULES = [
  { title: '足式机器人挑战赛', groups: [['', [['V2.0', './docs/2027年足式机器人挑战赛-V2.0.pdf'], ['V1.0', './docs/2027年足式机器人挑战赛-V1.0.pdf']]]] },
  { title: '主赛道 · 女娲补天', groups: [
    ['竞技赛', [['V4', './docs/第二十六届全国大学生机器人大赛女娲补天竞技赛规则V4.pdf'], ['V3', './docs/第二十六届全国大学生机器人大赛女娲补天竞技赛规则V3.pdf'], ['V2', './docs/第二十六届全国大学生机器人大赛女娲补天竞技赛规则V2.pdf'], ['V1', './docs/第二十六届全国大学生机器人大赛女娲补天竞技赛规则V1.pdf']]],
    ['技能挑战赛', [['V2', './docs/第二十六届全国大学生机器人大赛女娲补天技能挑战赛规则V2.pdf'], ['V1', './docs/第二十六届全国大学生机器人大赛女娲补天技能挑战赛规则V1.pdf']]],
  ] },
  { title: '排球 · 沙排之王', groups: [['', [['V1', './docs/第二十六届全国大学生机器人大赛ROBOCON沙排之王比赛规则V1(1).pdf']]]] },
  { title: '智慧农业 · 五谷丰登', groups: [['对抗赛', [['规则', './docs/智慧农业_u201C五谷丰登_u201D机器人对抗赛主题与规则.pdf']]]] },
  { title: '智慧农业 · 长乐未秧', groups: [['任务赛', [['规则', './docs/智慧农业_u201C长乐未秧_u201D机器人任务赛主题与规则.pdf']]]] },
];
function renderRules() {
  $('#rules-grid').replaceChildren(...RULES.map(r => el('article', { class: 'rule' },
    el('h3', { text: r.title }),
    ...r.groups.map(([label, vs]) => el('div', { class: 'rg' },
      label && el('h4', { text: label }),
      el('div', { class: 'vs' }, ...vs.map(([v, href]) => el('a', {
        class: 'ver', href, target: '_blank', rel: 'noopener', 'aria-label': `${r.title} ${v} PDF`,
      }, v))),
    )),
  )));
}

/* ───────── 卷首：目次 + 数字 ───────── */
function renderFront() {
  const items = [
    ['§1', '比赛规则', RULES.reduce((s, r) => s + r.groups.reduce((x, g) => x + g[1].length, 0), 0), '份', '#rules'],
    ...Object.keys(LABELS).map((t, i) => [`§2.${i + 1}`, SHORT[t], countOf(t), '条', '#directory']),
    ['§3', '数据统计', schoolsOf('all'), '校', '#stats'],
  ];
  $('#fp-toc').replaceChildren(...items.map(([no, nm, ct, unit, href]) => el('li', {},
    el('a', { href },
      el('span', { class: 'no', text: no }),
      el('span', { class: 'nm', text: nm }),
      el('span', { class: 'dots' }),
      el('span', { class: 'ct', text: `${ct} ${unit}` }),
    ),
  )));

  const figs = [[schoolsOf('all'), '所高校'], [FLAT.length, '条资源'], [new Set(FLAT.map(i => i.platform)).size, '个来源']];
  $('#fp-figs').replaceChildren(...figs.map(([n, l]) => el('div', {}, el('b', { text: String(n) }), el('span', { text: l }))));
}

/* ───────── 筛选标签 ───────── */
function renderTabs() {
  const cats = [['all', '全部'], ...Object.keys(LABELS).map(t => [t, SHORT[t]])];
  $('#cat-tabs').replaceChildren(...cats.map(([k, label]) => {
    const b = el('button', {
      class: 'tab', type: 'button', 'aria-pressed': String(state.category === k),
      style: `--c:${COLORS[k] || 'var(--seal)'}`,
    }, label, el('span', { class: 'n', text: countOf(k, state.platform) }));
    b.addEventListener('click', () => { state.category = k; renderTabs(); render(); });
    return b;
  }));

  const plats = ['all', ...new Set(FLAT.map(i => i.platform))];
  $('#plat-tabs').replaceChildren(...plats.map(p => {
    const b = el('button', { class: 'tab', type: 'button', 'aria-pressed': String(state.platform === p) },
      p === 'all' ? '全部来源' : p, el('span', { class: 'n', text: countOf(state.category, p) }));
    b.addEventListener('click', () => { state.platform = p; renderTabs(); render(); });
    return b;
  }));
}

/* ───────── 条目卡片 ───────── */
function entCard(it, terms) {
  const fav = state.favs.has(it.key);
  const title = it.url
    ? el('a', { class: 'ent-t', href: it.url, target: '_blank', rel: 'noopener noreferrer',
        html: `${highlight(it.name, terms)}<span class="src">${esc(it.platform)} ↗</span>` })
    : el('span', { class: 'ent-t', html: `${highlight(it.name, terms)}<span class="src">待补链接</span>` });
  const card = el('li', { class: 'ent' }, title,
    it.desc && el('p', { html: highlight(it.desc, terms) }),
    el('button', { class: `flag${fav ? ' on' : ''}`, type: 'button', title: fav ? '撤去批注' : '加批注', 'aria-label': fav ? '撤去批注' : '加批注' }, fav ? '⚑' : '⚐'),
  );
  card.querySelector('.flag').addEventListener('click', e => { e.preventDefault(); toggleFav(it.key); });
  return card;
}

/* ───────── 三种版式 ───────── */
function filtered() {
  const list = FLAT.filter(it =>
    (state.category === 'all' || it.type === state.category) &&
    (state.platform === 'all' || it.platform === state.platform) &&
    (!state.favOnly || state.favs.has(it.key)) &&
    matchItem(it, state.terms));
  if (state.sort === 'school') list.sort((a, b) => a.school.localeCompare(b.school, 'zh'));
  else if (state.sort === 'count') {
    const c = {};
    for (const it of list) c[it.school] = (c[it.school] || 0) + 1;
    list.sort((a, b) => (c[b.school] - c[a.school]) || a.school.localeCompare(b.school, 'zh'));
  }
  return list;
}

const groupBySchool = list => {
  const m = new Map();
  for (const it of list) {
    if (!m.has(it.school)) m.set(it.school, { subtitle: it.subtitle, items: [] });
    m.get(it.school).items.push(it);
  }
  return m;
};

function viewCards(list, terms) {
  const groups = {};
  for (const it of list) (groups[it.type] ||= []).push(it);
  return Object.keys(LABELS).filter(t => groups[t]?.length).map(type => el('section', { class: 'chapter', style: `--c:${COLORS[type]}` },
    el('h3', { class: 'chapter-h' }, LABELS[type], el('span', { class: 'cn', text: `${groups[type].length} 条` })),
    el('div', { class: 'slips' }, ...[...groupBySchool(groups[type])].map(([school, { subtitle, items }]) => {
      const marks = el('div', { class: 'marks' },
        ...subtitle.split('·').map(s => s.trim()).filter(Boolean).map(p => el('span', { class: p.length <= 12 ? 'mk' : 'mk loose', text: p })),
        el('span', { class: 'mk num', text: `${items.length} 项` }),
      );
      if (items.some(i => i.desc.length > LONG_DESC)) {
        const f = el('button', { class: 'fold', type: 'button', 'aria-expanded': 'false' }, '展读');
        f.addEventListener('click', () => {
          const c = f.closest('.slipcard');
          const on = c.classList.toggle('open');
          f.textContent = on ? '收起' : '展读';
          f.setAttribute('aria-expanded', String(on));
        });
        marks.append(f);
      }
      const sb = el('button', { class: 'sch-btn', type: 'button', title: '调阅全目' }, school);
      sb.addEventListener('click', () => openSlip(school, items));
      return el('article', { class: 'slipcard' },
        el('div', { class: 'sch' }, el('h3', {}, sb), marks),
        el('ul', { class: 'ents' }, ...items.map(i => entCard(i, terms))),
      );
    })),
  ));
}

function viewLedger(list, terms) {
  return [el('div', { class: 'ledger-wrap' }, el('table', {},
    el('thead', {}, el('tr', {}, ...['学校', '赛季', '条目', '来源', '说明'].map(h => el('th', { text: h })))),
    el('tbody', {}, ...list.map(it => el('tr', {},
      el('td', { class: 'sch-c', html: highlight(it.school, terms) }),
      el('td', { html: `<span class="pl">${esc(SHORT[it.type])}</span>` }),
      el('td', {}, it.url
        ? el('a', { href: it.url, target: '_blank', rel: 'noopener noreferrer', html: highlight(it.name, terms) })
        : el('span', { html: highlight(it.name, terms) })),
      el('td', { html: `<span class="pl">${esc(it.platform)}</span>` }),
      el('td', { html: highlight(it.desc || '—', terms) }),
    ))),
  ))];
}

function viewChrono(list, terms) {
  const groups = {};
  for (const it of list) (groups[it.type] ||= []).push(it);
  return [el('div', { class: 'chrono' }, ...Object.keys(LABELS).filter(t => groups[t]).map(type => el('div', { class: 'chrono-y', style: `--c:${COLORS[type]}` },
    el('div', { class: 'yl', text: `${type} · ${LABELS[type]}` }),
    el('div', { class: 'slips' }, ...[...groupBySchool(groups[type])].map(([school, { items }]) => el('article', { class: 'slipcard' },
      el('div', { class: 'sch' },
        el('h3', { text: school }),
        el('div', { class: 'marks' }, el('span', { class: 'mk num', text: `${items.length} 项` }))),
      el('ul', { class: 'ents' }, ...items.map(i => entCard(i, terms))),
    ))),
  )))];
}

/* ───────── 主渲染 ───────── */
function render() {
  const list = filtered();
  const out = $('#results');
  $('#status').textContent = `共录 ${list.length} 条`;
  $('#fav-count').textContent = state.favs.size;

  if (!list.length) {
    out.replaceChildren(el('div', { class: 'nothing' },
      el('b', { text: '未检索到相符条目' }),
      el('span', { text: state.favOnly ? '批注夹为空，或筛选过严。' : '请易词重试，或复原全部筛选。' }),
    ));
    return;
  }
  const nodes = state.view === 'ledger' ? viewLedger(list, state.terms)
    : state.view === 'chrono' ? viewChrono(list, state.terms)
      : viewCards(list, state.terms);
  out.replaceChildren(...nodes);
}

/* ───────── 批注（收藏） ───────── */
function toggleFav(key) {
  state.favs.has(key) ? state.favs.delete(key) : state.favs.add(key);
  saveFavs();
  render();
}

/* ───────── 调阅抽屉 ───────── */
let lastFocus = null;
function openSlip(school, items) {
  lastFocus = document.activeElement;
  $('#slip-no').textContent = `${SHORT[items[0].type]} · ${items.length} 项`;
  $('#slip-title').textContent = school;
  $('#slip-body').replaceChildren(...items.map(i => entCard(i, [])));
  $('#drawer-veil').hidden = false;
  const d = $('#drawer');
  d.classList.add('open');
  d.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  $('#drawer-close').focus();
}
function closeSlip() {
  $('#drawer').classList.remove('open');
  $('#drawer').setAttribute('aria-hidden', 'true');
  $('#drawer-veil').hidden = true;
  document.body.style.overflow = '';
  lastFocus?.focus?.();
}

/* ───────── 检索面板 ───────── */
let cmdItems = [], cmdIdx = 0;
const COMMANDS = [
  { id: 'view-cards', title: '改用卡片版式' },
  { id: 'view-ledger', title: '改用账册版式' },
  { id: 'view-chrono', title: '改用年表版式' },
  { id: 'theme', title: '切换昼夜' },
  { id: 'fav', title: '仅看批注' },
  { id: 'reset', title: '复原全部筛选' },
  { id: 'export', title: '导出当前条目为 JSON' },
  { id: 'rules', title: '翻至 §1 比赛规则' },
  { id: 'stats', title: '翻至 §3 数据统计' },
];
const buildCmd = q => {
  const s = q.trim().toLowerCase();
  if (!s) return [...COMMANDS, ...FLAT.slice(0, 40)];
  return [...COMMANDS.filter(c => c.title.toLowerCase().includes(s)), ...FLAT.filter(it => matchItem(it, [s])).slice(0, 30)];
};
function renderCmd() {
  const box = $('#cmd-list');
  if (!cmdItems.length) { box.replaceChildren(el('div', { class: 'fp-none', text: '无相符条目' })); return; }
  box.replaceChildren(...cmdItems.map((it, i) => {
    const isCmd = !!it.id;
    const node = el('div', { class: 'fpi', role: 'option', 'aria-selected': String(i === cmdIdx) },
      el('span', { class: 'k', text: isCmd ? '§' : '·' }),
      el('div', { class: 'm' },
        el('div', { class: 't', text: it.title || it.name }),
        el('div', { class: 's', text: isCmd ? '指令' : `${it.school} · ${it.desc || ''}` }),
      ),
      el('span', { class: 'g', text: isCmd ? '指令' : it.platform }),
    );
    node.addEventListener('mouseenter', () => { cmdIdx = i; markCmd(); });
    node.addEventListener('click', () => runCmd(it));
    return node;
  }));
  markCmd();
}
function markCmd() {
  const nodes = $$('.fpi', $('#cmd-list'));
  nodes.forEach((n, i) => n.setAttribute('aria-selected', String(i === cmdIdx)));
  nodes[cmdIdx]?.scrollIntoView({ block: 'nearest' });
}
function runCmd(it) {
  if (it.id) {
    if (it.id.startsWith('view-')) setView(it.id.slice(5));
    else if (it.id === 'theme') toggleTheme();
    else if (it.id === 'fav') { state.favOnly = !state.favOnly; $('#fav-only').checked = state.favOnly; render(); }
    else if (it.id === 'reset') resetAll();
    else if (it.id === 'export') exportJson();
    else if (it.id === 'rules') $('#rules').scrollIntoView({ behavior: 'smooth' });
    else if (it.id === 'stats') $('#stats').scrollIntoView({ behavior: 'smooth' });
  } else if (it.url) window.open(it.url, '_blank', 'noopener');
  closeCmd();
}
function openCmd(prefill = '') {
  lastFocus = document.activeElement;
  $('#cmd-veil').hidden = false;
  $('#cmd').hidden = false;
  const input = $('#cmd-input');
  input.value = prefill;
  cmdItems = buildCmd(prefill); cmdIdx = 0;
  renderCmd();
  document.body.style.overflow = 'hidden';
  input.focus(); input.select();
}
function closeCmd() {
  $('#cmd').hidden = true;
  $('#cmd-veil').hidden = true;
  document.body.style.overflow = '';
  lastFocus?.focus?.();
}

/* ───────── 版式 / 昼夜 / 复原 / 导出 ───────── */
function setView(v) {
  state.view = v;
  store.set('rc3-view', v);
  $$('[data-view]').forEach(b => {
    const on = b.dataset.view === v;
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', String(on));
  });
  render();
}
function applyTheme(t) {
  document.documentElement.dataset.theme = t;
  store.set('rc3-theme', t);
  $('#theme-toggle').textContent = t === 'night' ? '昼' : '夜';
}
function toggleTheme() { applyTheme(document.documentElement.dataset.theme === 'night' ? 'paper' : 'night'); }

function resetAll() {
  Object.assign(state, { category: 'all', platform: 'all', favOnly: false, sort: 'default', terms: [] });
  $('#search').value = '';
  $('#clear-search').hidden = true;
  $('#fav-only').checked = false;
  $('#sort').value = 'default';
  renderTabs(); render();
}
function exportJson() {
  const data = filtered().map(({ key, ...rest }) => rest);
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a = el('a', { href: URL.createObjectURL(blob), download: `robocon-index-${data.length}.json` });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/* ───────── §3 统计 ───────── */
function renderStats() {
  const plats = {};
  for (const it of FLAT) plats[it.platform] = (plats[it.platform] || 0) + 1;
  const withDesc = FLAT.filter(i => i.desc).length;
  const figs = [
    [FLAT.length, '条目总数'], [schoolsOf('all'), '收录高校'],
    [Object.keys(plats).length, '来源平台'], [`${Math.round(withDesc / FLAT.length * 100)}%`, '附说明'],
  ];
  $('#figs').replaceChildren(...figs.map(([v, l]) => el('div', { class: 'fig' }, el('b', { text: String(v) }), el('span', { text: l }))));

  const rows = (entries, color) => {
    const max = entries[0]?.[1] || 1;
    return entries.map(([n, c]) => el('div', { class: 'trow', style: `--c:${color}` },
      el('span', { class: 'nm', text: n, title: n }),
      el('div', { class: 'bar' }, el('i', { style: `width:${c / max * 100}%` })),
      el('span', { class: 'v', text: c }),
    ));
  };
  const sc = {};
  for (const it of FLAT) sc[it.school] = (sc[it.school] || 0) + 1;
  $('#t-schools').replaceChildren(...rows(Object.entries(sc).sort((a, b) => b[1] - a[1]).slice(0, 12), 'var(--indigo)'));
  $('#t-platforms').replaceChildren(...rows(Object.entries(plats).sort((a, b) => b[1] - a[1]), 'var(--seal)'));

  $('#colo-meta').replaceChildren(
    el('dt', { text: '更新' }), el('dd', { text: catalogUpdated }),
    el('dt', { text: '条目' }), el('dd', { text: `${FLAT.length} 条 / ${schoolsOf('all')} 校` }),
    el('dt', { text: '版式' }), el('dd', { text: '卡片 · 账册 · 年表' }),
    el('dt', { text: '体例' }), el('dd', { text: '个人整理，非官方' }),
  );
}

/* ───────── 事件 ───────── */
function bind() {
  const search = $('#search');
  search.addEventListener('input', () => {
    state.terms = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    $('#clear-search').hidden = !search.value;
    render();
  });
  $('#clear-search').addEventListener('click', () => {
    search.value = ''; state.terms = []; $('#clear-search').hidden = true; render(); search.focus();
  });
  $$('[data-view]').forEach(b => b.addEventListener('click', () => setView(b.dataset.view)));
  $('#sort').addEventListener('change', e => { state.sort = e.target.value; render(); });
  $('#fav-only').addEventListener('change', e => { state.favOnly = e.target.checked; render(); });
  $('#export-btn').addEventListener('click', exportJson);
  $('#theme-toggle').addEventListener('click', toggleTheme);
  $('#open-cmd').addEventListener('click', () => openCmd());
  $('#fp-search').addEventListener('click', () => openCmd());
  $('#drawer-close').addEventListener('click', closeSlip);
  $('#drawer-veil').addEventListener('click', closeSlip);
  $('#cmd-veil').addEventListener('click', closeCmd);

  $('#cmd-input').addEventListener('input', e => { cmdItems = buildCmd(e.target.value); cmdIdx = 0; renderCmd(); });
  $('#cmd-input').addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); cmdIdx = Math.min(cmdIdx + 1, cmdItems.length - 1); markCmd(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); cmdIdx = Math.max(cmdIdx - 1, 0); markCmd(); }
    else if (e.key === 'Enter') { e.preventDefault(); if (cmdItems[cmdIdx]) runCmd(cmdItems[cmdIdx]); }
  });

  addEventListener('keydown', e => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openCmd(); }
    else if (e.key === 'Escape') {
      if (!$('#cmd').hidden) closeCmd();
      else if ($('#drawer').classList.contains('open')) closeSlip();
    } else if (e.key === '/' && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName)) {
      e.preventDefault();
      $('#directory').scrollIntoView({ behavior: 'smooth' });
      search.focus({ preventScroll: true });
    }
  });

  $('#copy').addEventListener('click', async () => {
    const s = $('#copy-status');
    try { await navigator.clipboard.writeText('2478920603'); s.textContent = '已复制'; }
    catch { s.textContent = '请手动复制：2478920603'; }
    setTimeout(() => { s.textContent = ''; }, 2600);
  });

  $('#to-top').addEventListener('click', () => scrollTo({ top: 0, behavior: 'smooth' }));
  addEventListener('scroll', () => $('#to-top').classList.toggle('on', scrollY > 460), { passive: true });
}

/* ───────── 启动 ───────── */
applyTheme(store.get('rc3-theme', 'paper'));
renderRules();
renderFront();
renderTabs();
renderStats();
setView(state.view);
bind();

const upd = $('#catalog-updated');
upd.dateTime = catalogUpdated;
upd.textContent = catalogUpdated;
$('#mast-updated').textContent = `更新 ${catalogUpdated}`;
})();
