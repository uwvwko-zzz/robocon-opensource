const labels = { '2026': '2026 项目 / 工程', '2027': '2027 项目 / 工程', docs: '学习文档' };
const results = document.querySelector('#results');
const search = document.querySelector('#search');
const filters = [...document.querySelectorAll('[data-filter]')];
let category = 'all';

function element(tag, content, className) {
  const node = document.createElement(tag);
  if (content) node.textContent = content;
  if (className) node.className = className;
  return node;
}

const schoolCount = type => new Set(catalog.filter(entry => type === 'all' || entry[0] === type).map(entry => entry[1].trim())).size;
const resourceCount = type => catalog.reduce((sum, entry) => sum + (type === 'all' || entry[0] === type ? entry[3].length : 0), 0);

function resource([name, url, description]) {
  const row = element('li', '', 'resource');
  const title = element(url ? 'a' : 'span', name, 'resource-title');
  if (url) {
    title.href = url;
    title.target = '_blank';
    title.rel = 'noopener noreferrer';
    const host = new URL(url).hostname;
    const platform = { 'github.com': 'GitHub', 'oshwhub.com': '立创开源硬件平台', 'bbs.robomaster.com': 'RoboMaster 论坛', 'forum.aidlux.com': 'AidLux 论坛', 'feishu.cn': '飞书文档' }[host] || '站外文章';
    title.append(element('span', platform + ' ↗', 'source'));
  } else {
    title.append(element('span', '待补链接', 'source'));
  }
  row.append(title);
  if (description) row.append(element('p', description));
  return row;
}

// 把“战队 · 简称”这类补充说明拆成小标签，过长的片段按原样显示
function chips(text, parent) {
  for (const part of text.split('·').map(part => part.trim()).filter(Boolean)) {
    parent.append(element('span', part, part.length <= 12 ? 'chip' : 'text'));
  }
}

// 说明超过这个长度的，在行内默认只显示一行，由整行的开关展开
const LONG_DESCRIPTION = 18;

function render() {
  const terms = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matches = catalog
    .filter(([type]) => category === 'all' || type === category)
    .map(([type, school, subtitle, items]) => [
      type, school.trim(), subtitle, items.filter(item =>
        terms.every(term => [labels[type], school, subtitle, ...item].join(' ').toLowerCase().includes(term)))
    ])
    .filter(([, , , items]) => items.length);

  results.replaceChildren();
  results.classList.toggle('searching', terms.length > 0);
  document.querySelector('#status').textContent =
    '显示 ' + matches.reduce((count, entry) => count + entry[3].length, 0) + ' 条资源';
  if (!matches.length) {
    results.append(element('p', '没有找到符合条件的资源，试试其他关键词。', 'empty'));
    return;
  }

  for (const [type, label] of Object.entries(labels)) {
    const entries = matches.filter(entry => entry[0] === type);
    if (!entries.length) continue;
    const section = element('section', '', 'group');
    section.dataset.type = type;
    section.id = 'group-' + type;
    section.append(element('h3', label, 'group-title'));
    const list = element('div', '', 'list');
    for (const [index, [, school, subtitle, items]] of entries.entries()) {
      // 每所学校一整行：左侧校名，右侧资源
      const row = element('article', '', 'card row');
      row.style.transitionDelay = Math.min(index, 11) * 40 + 'ms';
      const head = element('div', '', 'school');
      head.append(element('h3', school));
      const meta = element('div', '', 'chips');
      if (subtitle) chips(subtitle, meta);
      meta.append(element('span', items.length + ' 项', 'chip count'));
      if (items.some(item => (item[2] || '').length > LONG_DESCRIPTION)) {
        const toggle = element('button', '展开说明', 'toggle-desc');
        toggle.type = 'button';
        toggle.setAttribute('aria-expanded', 'false');
        meta.append(toggle);
      }
      head.append(meta);
      const resources = element('ul', '', 'items');
      resources.append(...items.map(resource));
      row.append(head, resources);
      list.append(row);
    }
    section.append(list);
    results.append(section);
  }
  reveal();
}

for (const filter of filters) {
  filter.querySelector('.n').textContent = resourceCount(filter.dataset.filter);
  filter.addEventListener('click', () => {
    category = filter.dataset.filter;
    for (const button of filters) button.setAttribute('aria-pressed', String(button === filter));
    render();
  });
}
search.addEventListener('input', render);

// 一键展开 / 收起某一行里的全部长说明
results.addEventListener('click', event => {
  const toggle = event.target.closest('.toggle-desc');
  if (!toggle) return;
  const row = toggle.closest('.row');
  const expanded = row.classList.toggle('expanded');
  toggle.textContent = expanded ? '收起说明' : '展开说明';
  toggle.setAttribute('aria-expanded', String(expanded));
});

const updated = document.querySelector('#catalog-updated');
updated.dateTime = catalogUpdated;
updated.textContent = catalogUpdated;

for (const [number, label] of [[schoolCount('all'), '所高校'], [resourceCount('all'), '条资源']]) {
  const stat = element('span', '', '');
  stat.append(element('b', number), label);
  document.querySelector('#stats').append(stat);
}

// 首屏速览：点击某一行等于选择对应分类并跳到目录
const overview = document.querySelector('#overview');
for (const type of Object.keys(labels)) {
  const row = element('button', '', 'overview-row');
  row.type = 'button';
  row.dataset.type = type;
  row.append(element('i', '', 'dot'), element('span', labels[type]), element('span', schoolCount(type) + ' 所学校 · ' + resourceCount(type) + ' 条', 'meta'), element('b', '›'));
  row.addEventListener('click', () => {
    filters.find(button => button.dataset.filter === type).click();
    document.querySelector('#directory').scrollIntoView({ behavior: 'smooth' });
  });
  overview.append(row);
}
document.querySelector('#rule-count').textContent = document.querySelectorAll('.pill').length + ' 份 PDF';

document.querySelector('#copy').addEventListener('click', async () => {
  const status = document.querySelector('#copy-status');
  try {
    await navigator.clipboard.writeText('2478920603');
    status.textContent = '已复制 QQ 号';
  } catch {
    status.textContent = '请手动复制 QQ 号 2478920603';
  }
});

/* ── 卡片入场 ──
   可视区内的卡片渲染后立即显示，不等待观察器；可视区外的滚动到附近再显示。
   观察器不可用或始终没有触发时，兜底全部显示。 */
const observer = 'IntersectionObserver' in window ? new IntersectionObserver(
  (entries, instance) => {
    instance.observerFired = true;
    entries.forEach(entry => entry.isIntersecting && entry.target.classList.add('in'));
  },
  { threshold: 0.08, rootMargin: '0px 0px 200px 0px' }
) : null;
function reveal() {
  if (observer) observer.disconnect();
  const pending = [];
  for (const card of results.querySelectorAll('.card')) {
    if (card.classList.contains('in')) continue;
    if (!observer || card.getBoundingClientRect().top < innerHeight) card.classList.add('in');
    else pending.push(card);
  }
  if (observer && pending.length) {
    pending.forEach(card => observer.observe(card));
    // 观察器开始观察后应很快给出首次回调；迟迟没有说明它不可用，直接全部显示
    observer.observerFired = false;
    setTimeout(() => {
      if (!observer.observerFired) pending.forEach(card => card.classList.add('in'));
    }, 1500);
  }
}

render();

/* ── 卡片聚光灯与 3D 倾斜（只对规则卡片做倾斜，整行的资源条只做光点） ── */
const tiltPreference = matchMedia('(any-pointer: fine) and (prefers-reduced-motion: no-preference)');
document.addEventListener('pointermove', event => {
  if (!tiltPreference.matches || event.pointerType !== 'mouse') return;
  const card = event.target.closest('.card');
  if (!card) return;
  const rect = card.getBoundingClientRect();
  const px = (event.clientX - rect.left) / rect.width;
  const py = (event.clientY - rect.top) / rect.height;
  card.style.setProperty('--mx', px * 100 + '%');
  card.style.setProperty('--my', py * 100 + '%');
  if (!card.classList.contains('rule-card')) return;
  card.style.setProperty('--tilt-y', (px - 0.5) * 6 + 'deg');
  card.style.setProperty('--tilt-x', (0.5 - py) * 6 + 'deg');
}, { passive: true });
document.addEventListener('pointerout', event => {
  const card = event.target.closest('.card');
  // 在卡片内部的子元素之间移动时也会触发 pointerout，此时不重置
  if (!card || (event.relatedTarget && card.contains(event.relatedTarget))) return;
  card.style.setProperty('--mx', '50%');
  card.style.setProperty('--my', '50%');
  card.style.setProperty('--tilt-x', '0deg');
  card.style.setProperty('--tilt-y', '0deg');
}, { passive: true });

/* ── 回到顶部 ── */
const topBtn = document.querySelector('#top-btn');
function toggleTop() {
  const show = window.scrollY > 500;
  topBtn.hidden = !show;
  topBtn.classList.toggle('show', show);
}
window.addEventListener('scroll', toggleTop, { passive: true });
topBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

/* ── 顶部滚动进度条 ── */
const progress = document.querySelector('#progress');
function updateProgress() {
  const range = document.documentElement.scrollHeight - innerHeight;
  progress.style.width = (range > 0 ? Math.min(window.scrollY / range, 1) * 100 : 0) + '%';
}
window.addEventListener('scroll', updateProgress, { passive: true });
addEventListener('resize', updateProgress);
updateProgress();

/* ── 鼠标拖尾：青 → 紫 → 玫红的发光光带，快速移动甩出火花，点击爆开一圈 ── */
if (matchMedia('(any-pointer: fine) and (prefers-reduced-motion: no-preference)').matches) {
  const canvas = document.createElement('canvas');
  canvas.className = 'trail';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);
  const ctx = canvas.getContext('2d');
  const HUES = [[34, 211, 238], [167, 139, 250], [251, 113, 133]];
  let width, height, points = [], sparks = [], rings = [], running = false, last = null;

  function resize() {
    const ratio = Math.min(devicePixelRatio || 1, 2);
    width = innerWidth;
    height = innerHeight;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }
  resize();
  addEventListener('resize', resize);

  // t 取 0~1，沿光带在三种颜色之间过渡
  function color(t) {
    const [a, b] = t < 0.5 ? [HUES[0], HUES[1]] : [HUES[1], HUES[2]];
    const k = t < 0.5 ? t * 2 : t * 2 - 1;
    return a.map((channel, index) => Math.round(channel + (b[index] - channel) * k));
  }
  const rgba = (rgb, alpha) => `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${alpha})`;

  function burst(x, y, count, speed) {
    for (let index = 0; index < count; index++) {
      const angle = (Math.PI * 2 * index) / count + Math.random() * 0.4;
      const velocity = speed * (0.4 + Math.random() * 0.6);
      sparks.push({ x, y, vx: Math.cos(angle) * velocity, vy: Math.sin(angle) * velocity, life: 1, hue: HUES[index % 3] });
    }
  }

  addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse') return;
    const { clientX: x, clientY: y } = event;
    if (last) {
      const distance = Math.hypot(x - last.x, y - last.y);
      if (distance < 4) return;
      if (distance > 28) burst(x, y, 2, distance / 4);
    }
    last = { x, y };
    points.push({ x, y, life: 1 });
    if (points.length > 40) points.shift();
    start();
  }, { passive: true });

  addEventListener('pointerdown', event => {
    if (event.pointerType !== 'mouse') return;
    burst(event.clientX, event.clientY, 20, 5);
    rings.push({ x: event.clientX, y: event.clientY, radius: 0, life: 1 });
    start();
  }, { passive: true });

  function start() {
    if (running) return;
    running = true;
    requestAnimationFrame(frame);
  }

  function frame() {
    ctx.clearRect(0, 0, width, height);
    if (!points.length && !sparks.length && !rings.length) {
      running = false;
      return;
    }
    ctx.globalCompositeOperation = 'lighter';

    points = points.filter(point => (point.life -= 0.035) > 0);
    ctx.lineCap = 'round';
    for (let index = 1; index < points.length; index++) {
      const from = points[index - 1], to = points[index];
      const rgb = color(index / points.length);
      ctx.strokeStyle = rgba(rgb, to.life);
      ctx.shadowColor = rgba(rgb, 1);
      ctx.shadowBlur = 16;
      ctx.lineWidth = to.life * 5;
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();
    }

    sparks = sparks.filter(spark => (spark.life -= 0.025) > 0);
    ctx.shadowBlur = 8;
    for (const spark of sparks) {
      spark.x += spark.vx;
      spark.y += spark.vy;
      spark.vx *= 0.94;
      spark.vy = spark.vy * 0.94 + 0.08;
      ctx.fillStyle = rgba(spark.hue, spark.life);
      ctx.shadowColor = rgba(spark.hue, 1);
      ctx.beginPath();
      ctx.arc(spark.x, spark.y, spark.life * 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    rings = rings.filter(ring => (ring.life -= 0.05) > 0);
    for (const ring of rings) {
      ring.radius += 7;
      ctx.strokeStyle = rgba(HUES[0], ring.life * 0.8);
      ctx.lineWidth = 2 * ring.life;
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
    requestAnimationFrame(frame);
  }
}

toggleTop();
