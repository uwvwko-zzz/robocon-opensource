/* ══════════════════════════════════════════════════════════════
   Robocon 开源档案 · 前端版本切换器
   可选：墨枢（MiMo）/ 信号站（GLM-5.4）/ VECTOR（hy4flash）/ 机械图鉴（Kimi）/ 深寻（DeepSeek）/ 学术索引版（MiniMax）
   ══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var HERE = location.pathname.replace(/[^/]*$/, '');
  var ROOT = /\/(legacy|deepseek|kimi|vector|mimo)\/$/.test(HERE) ? HERE.replace(/(legacy|deepseek|kimi|vector|mimo)\/$/, '') : HERE;

  var VERSIONS = [
    { id: 'v7', name: '墨枢',     author: 'MiMo',     desc: '水墨鎏金 · 东方雅集', url: ROOT + 'mimo/index.html' },
    { id: 'v1', name: '信号站',   author: 'GLM-5.4',  desc: '暗房光学 · 琥珀信号', url: ROOT + 'legacy/index-glm.html' },
    { id: 'v6', name: 'VECTOR',   author: 'hy4flash', desc: '矢量机库 · 荧光 HUD', url: ROOT + 'vector/index.html' },
    { id: 'v5', name: '机械图鉴', author: 'Kimi',     desc: '工业图鉴 · 硬边排版', url: ROOT + 'kimi/index.html' },
    { id: 'v4', name: '深寻',     author: 'DeepSeek', desc: '深海观测 · 旗舰交互', url: ROOT + 'deepseek/index.html' },
    { id: 'v3', name: '档案版',   author: 'MiniMax',  desc: '学术索引 · 默认',     url: ROOT + 'index.html' },
  ];

  var file = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  var path = location.pathname.toLowerCase();
  var current = /\/mimo\//.test(path) ? VERSIONS[0]
    : file === 'index-glm.html' ? VERSIONS[1]
    : /\/vector\//.test(path) ? VERSIONS[2]
    : /\/kimi\//.test(path) ? VERSIONS[3]
    : /\/deepseek\//.test(path) ? VERSIONS[4] : VERSIONS[5];

  var css = [
    '.fs-switch{position:fixed;left:16px;bottom:16px;z-index:120;font:13px/1.5 "PingFang SC","Microsoft YaHei",system-ui,sans-serif;}',
    '.fs-switch *{box-sizing:border-box;}',
    '.fs-toggle{display:flex;align-items:center;gap:8px;height:34px;padding:0 12px;border:1px solid rgba(128,128,128,.45);border-radius:999px;background:rgba(128,128,128,.14);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);color:inherit;cursor:pointer;box-shadow:0 4px 16px rgba(0,0,0,.18);transition:transform .2s,background .2s,border-color .2s;}',
    '.fs-toggle:hover{transform:translateY(-2px);border-color:rgba(178,58,46,.7);}',
    '.fs-dot{width:7px;height:7px;border-radius:50%;background:#b23a2e;box-shadow:0 0 8px #b23a2e;flex:none;}',
    '.fs-toggle b{font-weight:700;white-space:nowrap;}',
    '.fs-toggle .fs-model{opacity:.62;font:500 10.5px/1 ui-monospace,Consolas,monospace;letter-spacing:.06em;}',
    '.fs-toggle .fs-caret{opacity:.5;font-size:10px;transition:transform .25s;}',
    '.fs-switch.open .fs-caret{transform:rotate(180deg);}',
    '.fs-panel{position:absolute;left:0;bottom:42px;width:302px;padding:6px;border:1px solid rgba(128,128,128,.45);border-radius:12px;background:rgba(140,140,140,.16);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);box-shadow:0 16px 40px rgba(0,0,0,.28);opacity:0;visibility:hidden;transform:translateY(8px) scale(.97);transform-origin:0 100%;transition:opacity .22s,transform .28s cubic-bezier(.16,1,.3,1),visibility .22s;}',
    '.fs-switch.open .fs-panel{opacity:1;visibility:visible;transform:none;}',
    '.fs-cap{padding:7px 10px 8px;font:600 10px/1 ui-monospace,Consolas,monospace;letter-spacing:.18em;opacity:.55;text-transform:uppercase;}',
    '.fs-item{display:flex;align-items:center;gap:10px;padding:9px 10px;border-radius:8px;color:inherit;text-decoration:none;transition:background .18s;}',
    '.fs-item:hover{background:rgba(128,128,128,.22);}',
    '.fs-item.on{background:rgba(178,58,46,.18);}',
    '.fs-num{display:grid;place-items:center;width:26px;height:26px;flex:none;border:1px solid currentColor;border-radius:6px;font:700 10px/1 ui-monospace,Consolas,monospace;opacity:.8;}',
    '.fs-item.on .fs-num{color:#b23a2e;}',
    '.fs-info{min-width:0;flex:1;}',
    '.fs-info b{display:block;font-size:13.5px;font-weight:700;}',
    '.fs-info span{display:block;font-size:11px;opacity:.6;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
    '.fs-who{flex:none;padding:2px 6px;border:1px solid rgba(128,128,128,.5);border-radius:4px;font:500 9.5px/1.4 ui-monospace,Consolas,monospace;opacity:.75;}',
    '.fs-tick{flex:none;color:#b23a2e;font-size:13px;}',
    '@media(max-width:520px){.fs-switch{left:12px;bottom:12px;}.fs-panel{width:282px;}}'
  ].join('');
  var st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  var root = document.createElement('div');
  root.className = 'fs-switch';
  var items = VERSIONS.map(function (v) {
    var on = v.id === current.id;
    return '<a class="fs-item' + (on ? ' on' : '') + '" href="' + v.url + '" role="menuitem"' + (on ? ' aria-current="page"' : '') + '>'
      + '<span class="fs-num">' + v.id.toUpperCase() + '</span>'
      + '<span class="fs-info"><b>' + v.name + '</b><span>' + v.desc + '</span></span>'
      + '<span class="fs-who">' + v.author + '</span>'
      + (on ? '<span class="fs-tick">✓</span>' : '')
      + '</a>';
  }).join('');
  root.innerHTML = '<div class="fs-panel" role="menu" aria-label="前端版本切换">'
    + '<div class="fs-cap">Frontend · 选择前端</div>' + items + '</div>'
    + '<button class="fs-toggle" type="button" aria-haspopup="menu" aria-expanded="false" aria-label="切换前端版本">'
    + '<span class="fs-dot"></span><b>' + current.name + '</b>'
    + '<span class="fs-model">' + current.author + '</span>'
    + '<span class="fs-caret">▲</span></button>';
  document.body.appendChild(root);

  var toggle = root.querySelector('.fs-toggle');
  function setOpen(open) {
    root.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
  }
  toggle.addEventListener('click', function (e) { e.stopPropagation(); setOpen(!root.classList.contains('open')); });
  document.addEventListener('click', function (e) { if (!root.contains(e.target)) setOpen(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setOpen(false); });
})();
