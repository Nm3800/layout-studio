/* Layout Studio — 统一编辑器交互层（电脑 / 手机自适应，依赖 scene.js 暴露的 window.LB） */
(function () {
  'use strict';

  const LB = window.LB;
  if (!LB) {
    document.body.innerHTML = '<pre style="padding:24px;font-size:14px">scene.js 加载失败，请确认文件与 index.html 在同一目录。</pre>';
    return;
  }

  /* ====================================================================== *
   * 0. 小工具
   * ====================================================================== */
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  function el(tag, attrs, ...kids) {
    const node = document.createElement(tag);
    if (attrs) {
      for (const k in attrs) {
        const v = attrs[k];
        if (v == null || v === false) continue;
        if (k === 'class') node.className = v;
        else if (k === 'text') node.textContent = String(v);
        else if (k === 'html') node.innerHTML = v;
        else if (k === 'style') {
          if (typeof v === 'string') node.style.cssText = v;
          else Object.assign(node.style, v);
        } else if (k.slice(0, 2) === 'on' && typeof v === 'function') node.addEventListener(k.slice(2).toLowerCase(), v);
        else if (v === true) node.setAttribute(k, '');
        else node.setAttribute(k, String(v));
      }
    }
    const append = (kid) => {
      if (kid == null || kid === false) return;
      if (Array.isArray(kid)) { kid.forEach(append); return; }
      node.appendChild(typeof kid === 'string' || typeof kid === 'number' ? document.createTextNode(String(kid)) : kid);
    };
    kids.forEach(append);
    return node;
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function truncate(s, n) {
    s = String(s == null ? '' : s);
    return s.length > n ? s.slice(0, n) + '…' : s;
  }
  function cloneScene(scene) { return JSON.parse(JSON.stringify(scene)); }
  function isNarrow() {
    try { return window.matchMedia('(max-width: 820px)').matches; } catch (e) { return window.innerWidth <= 820; }
  }

  const ICONS = {
    login: '<path d="M14 4h5a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-5M3 12h12m-5-5 5 5-5 5"/>',
    signup: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20v-1.5a5 5 0 0 1 5-5h3a5 5 0 0 1 5 5V20m3-14v6m-3-3h6"/>',
    search: '<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>',
    lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 5v2"/>',
    unlock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8-1m-4 9v2"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    eyeOff: '<path d="m3 3 18 18M9 5.5a11 11 0 0 1 3-.5c6.5 0 10 7 10 7a20 20 0 0 1-3 4M6 7c-3 2-4 5-4 5s3.5 7 10 7q2 0 4-1M9 10a3.5 3.5 0 0 0 5 5"/>',
    desktop: '<rect x="2.5" y="4" width="19" height="13" rx="2"/><path d="M8 21h8m-4-4v4"/>',
    tablet: '<rect x="4" y="2" width="16" height="20" rx="2.5"/><path d="M11 18.5h2"/>',
    mobile: '<rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M11 18.5h2"/>',
    play: '<path d="M6 4.8v14.4a1 1 0 0 0 1.5.9l12-7.2a1 1 0 0 0 0-1.8l-12-7.2a1 1 0 0 0-1.5.9Z"/>',
    code: '<path d="m7.5 7-5 5 5 5m9-10 5 5-5 5m-3-14-4 18"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 5 2.2c-1 .8-2 1-2 2.5m0 3h.01"/>',
    keyboard: '<rect x="1.5" y="5" width="21" height="14" rx="2.5"/><path d="M5 9h.1m3.4 0h.1m3.4 0h.1m3.4 0h.1m3.4 0h.1M5 12h.1m3.4 0h.1m3.4 0h.1m3.4 0h.1m3.4 0h.1M8 15.2h8"/>',
    settings: '<path d="M3 7h5m4 0h9M3 17h9m4 0h5"/><circle cx="10" cy="7" r="2.5"/><circle cx="14" cy="17" r="2.5"/>',
    free: '<path d="m4 3 16 8-7 2-3 7zM14 14l6 6"/>',
    flow: '<path d="M4 6h11M4 12h8M4 18h5m9-8v10m-3-3 3 3 3-3"/>',
    layers: '<path d="m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5"/>',
    add: '<path d="M12 4v16M4 12h16"/>',
    folder: '<path d="M3 6a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>',
    check: '<path d="m4 12 5 5L20 6"/>',
    undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
    redo: '<path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/>',
    spark: '<path d="M12 3l1.7 4.5L18 9l-4.3 1.5L12 15l-1.7-4.5L6 9l4.3-1.5z"/><path d="M18.5 14.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>',
    download: '<path d="M12 4v11"/><path d="M7 11l5 5 5-5"/><path d="M5 20h14"/>',
    block: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18"/>',
    card: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 9h8M8 13h5"/>',
    grid: '<rect x="3" y="4" width="5" height="16" rx="1.2"/><rect x="9.5" y="4" width="5" height="16" rx="1.2"/><rect x="16" y="4" width="5" height="16" rx="1.2"/>',
    heading: '<path d="M4 6v12M10 6v12M4 12h6"/><path d="M14 9l2.5-3v12"/>',
    text: '<path d="M4 6h16M4 12h16M4 18h10"/>',
    button: '<rect x="3" y="7" width="18" height="10" rx="5"/><path d="M9 12h6"/>',
    input: '<rect x="3" y="7" width="18" height="10" rx="2"/><path d="M7 10v4"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="M21 16l-5-5-6 6-2-2-5 5"/>',
    badge: '<rect x="3" y="8" width="18" height="8" rx="4"/><circle cx="8" cy="12" r="1"/>',
    divider: '<path d="M4 12h16"/><path d="M4 6h6M14 6h6M4 18h6M14 18h6" opacity="0.4"/>',
    moveUp: '<path d="M12 19V5"/><path d="M6 11l6-6 6 6"/>',
    moveDown: '<path d="M12 5v14"/><path d="M6 13l6 6 6-6"/>',
    trash: '<path d="M4 7h16"/><path d="M9 7V5h6v2"/><path d="M6 7l1 13h10l1-13"/>',
    grip: '<circle cx="9" cy="6" r="1.2"/><circle cx="15" cy="6" r="1.2"/><circle cx="9" cy="12" r="1.2"/><circle cx="15" cy="12" r="1.2"/><circle cx="9" cy="18" r="1.2"/><circle cx="15" cy="18" r="1.2"/>',
    row: '<rect x="3" y="8" width="7" height="8" rx="1.6"/><rect x="14" y="8" width="7" height="8" rx="1.6"/>',
    grid2: '<rect x="3" y="4" width="8" height="16" rx="1.6"/><rect x="13" y="4" width="8" height="16" rx="1.6"/>',
    grid4: '<rect x="3" y="4" width="3.6" height="16" rx="1"/><rect x="7.8" y="4" width="3.6" height="16" rx="1"/><rect x="12.6" y="4" width="3.6" height="16" rx="1"/><rect x="17.4" y="4" width="3.6" height="16" rx="1"/>',
    upload: '<path d="M12 16V5"/><path d="M7 9l5-5 5 5"/><path d="M5 19h14"/>',
    top: '<path d="M5 4h14"/><path d="M12 20V9"/><path d="M7 13l5-5 5 5"/>',
    bottom: '<path d="M5 20h14"/><path d="M12 4v11"/><path d="M7 11l5 5 5-5"/>',
    importIcon: '<path d="M12 4v11"/><path d="M7 11l5 5 5-5"/><path d="M5 20h14"/>',
  };

  function svgIcon(name, size) {
    const s = size || 18;
    return '<svg class="ic" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + (ICONS[name] || '') + '</svg>';
  }

  /* ====================================================================== *
   * 1. 常量与状态
   * ====================================================================== */
  const PALETTE = [
    { kind: 'Row', label: '横向容器', icon: 'row' },
    { kind: 'Block', label: '区块', icon: 'block' },
    { kind: 'Card', label: '卡片', icon: 'card' },
    { kind: 'Grid3', label: '三栏网格', icon: 'grid' },
    { kind: 'Grid2', label: '双列网格', icon: 'grid2' },
    { kind: 'Grid4', label: '四列网格', icon: 'grid4' },
    { kind: 'Heading', label: '标题', icon: 'heading' },
    { kind: 'Text', label: '正文', icon: 'text' },
    { kind: 'Button', label: '按钮', icon: 'button' },
    { kind: 'Input', label: '输入框', icon: 'input' },
    { kind: 'Image', label: '图片', icon: 'image' },
    { kind: 'Badge', label: '徽章', icon: 'badge' },
    { kind: 'Login', label: '登录栏', icon: 'login' },
    { kind: 'Signup', label: '注册表单', icon: 'signup' },
    { kind: 'Search', label: '搜索栏', icon: 'search' },
    { kind: 'Logo', label: '商标', icon: 'spark' },
    { kind: 'Divider', label: '分隔线', icon: 'divider' },
  ];

  const TYPE_ICONS = { Stack: 'block', Grid: 'grid', Heading: 'heading', Text: 'text', Button: 'button', Input: 'input', Image: 'image', Logo:'spark', Badge: 'badge', Divider: 'divider' };

  const SUGGESTIONS = [
    '给我一个登录栏',
    '给我生成一个商标',
    '把标题改成 让协作更简单',
    '整体居中',
    '换成深色主题',
    '第二栏突出显示',
    '生成三个不同风格的按钮',
    '给它加上边框',
    '加一个按钮叫 立即体验',
    '间距大一点',
    '生成定价页',
  ];

  const TEMPLATE_PREVIEWS = {
    landing: '<svg viewBox="0 0 56 40" width="52" height="38"><rect x="0.6" y="0.6" width="54.8" height="38.8" rx="4.5" fill="none" stroke="currentColor" stroke-opacity=".22"/><rect x="6" y="7" width="9" height="2.6" rx="1.3" fill="currentColor" fill-opacity=".55"/><rect x="41" y="6" width="9" height="4.2" rx="2.1" fill="currentColor" fill-opacity=".8"/><rect x="15" y="14" width="26" height="4.6" rx="2" fill="currentColor" fill-opacity=".72"/><rect x="20" y="21" width="16" height="2.4" rx="1.2" fill="currentColor" fill-opacity=".32"/><rect x="6" y="28.5" width="13" height="6.2" rx="1.8" fill="currentColor" fill-opacity=".2"/><rect x="21.5" y="28.5" width="13" height="6.2" rx="1.8" fill="currentColor" fill-opacity=".2"/><rect x="37" y="28.5" width="13" height="6.2" rx="1.8" fill="currentColor" fill-opacity=".2"/></svg>',
    pricing: '<svg viewBox="0 0 56 40" width="52" height="38"><rect x="0.6" y="0.6" width="54.8" height="38.8" rx="4.5" fill="none" stroke="currentColor" stroke-opacity=".22"/><rect x="18" y="6" width="20" height="3.2" rx="1.6" fill="currentColor" fill-opacity=".65"/><rect x="5" y="13" width="14" height="21" rx="2.4" fill="currentColor" fill-opacity=".16"/><rect x="21" y="12" width="14" height="23" rx="2.4" fill="currentColor" fill-opacity=".55"/><rect x="37" y="13" width="14" height="21" rx="2.4" fill="currentColor" fill-opacity=".16"/><rect x="23.5" y="17" width="9" height="2.4" rx="1.2" fill="#fff" fill-opacity=".85"/><rect x="23.5" y="22" width="9" height="2.4" rx="1.2" fill="#fff" fill-opacity=".6"/><rect x="23.5" y="28" width="9" height="3.4" rx="1.7" fill="#fff" fill-opacity=".9"/></svg>',
  };

  const SCENE_KEY = 'layout-studio-scene-v1';
  const MODE_KEY = 'layout-studio-mode-v1';
  const AI_KEY = 'layout-studio-ai-v1';
  const BP_KEY = 'layout-studio-bp-v1';
  const SNAP_KEY = 'layout-studio-snap-v1';
  const GRAB_KEY = 'layout-studio-grab-v1';
  const DRAFT_KEY = 'layout-studio-drafts-v1';
  const LONG_PRESS_MS = 300;
  const DRAG_SLOP = 10;
  const SNAP_PX = 6;
  const GRID_SNAP = 8;
  const ZOOM_MIN = 0.5;
  const ZOOM_MAX = 1.5;
  const MAX_DRAFTS = 10;
  const BPS = ['desktop', 'tablet', 'mobile'];

  const state = {
    scene: null,
    selectedId: null,
    pane: 'insert',
    multiMode: false,
    multi: [], // 多选时除主选中外的其它 id
    history: { past: [], future: [] },
    breakpoint: 'desktop',
    placeMode: 'free', // 'free' 自由摆放（默认） | 'flow' 排序
    drag: null,
    resize: null, // 拖动宽度手柄时的上下文
    pinch: null, // 双指缩放
    zoom: 1,
    fit: 1,
    snapMode: 'element', // 'element' 吸附元素 | 'grid' 8px 网格 | 'off' 关闭
    grabMode: 'inner', // 选中容器后长按内部：'block' 拖整块 | 'inner' 只拖按到的
    frameW: 0,
    editing: null, // 原位改字上下文 { id, el, commit, cancel }
    lastTap: null, // 触屏双击检测 { id, t }
    aiBusy: false,
    sheet: null, // 'add' | 'props' | null（窄屏底部抽屉）
  };

  /* DOM 引用 */
  const mount = $('#sceneMount');
  const frame = $('#canvasFrame');
  const viewport = $('#canvasViewport');
  const overlay = $('#canvasOverlay');
  const dragLayer = $('#dragLayer');
  const toastLayer = $('#toastLayer');
  const modalRoot = $('#modalRoot');
  const propsBody = $('#propsBody');
  const selChip = $('#selChip');
  const themeWrap = el('div', { id: 'themePanel' });
  const paletteWrap = $('#palette');
  const templatesWrap = $('#templates');
  const cmdInput = $('#cmdInput');
  const cmdRun = $('#cmdRun');
  const cmdMode = $('#cmdMode');
  const leftPanel = $('#leftPanel');
  const rightPanel = $('#rightPanel');
  const sheetMask = $('#sheetMask');
  const handleEl = $('#dragHandle');
  const dockLabel = $('#dockLabel');
  const canvasTip = $('#canvasTip');
  const resizeEl = $('#resizeHandles');
  const zoomLabel = $('#zoomLabel');
  const draftList = $('#draftList');
  const bpPanel = el('div', { id: 'bpPanel' });

  let hoverEl = null;
  let ptr = null;
  let inertiaRaf = 0;
  let scrollRaf = 0;
  let handleRaf = 0;
  let resizeRaf = 0;
  const pinchTouches = new Map();

  /* ====================================================================== *
   * 2. 提示 / 历史 / 提交事务 / 本地保存
   * ====================================================================== */
  function toast(msg, kind, retry) {
    const t = el('div', { class: 'toast' + (kind ? ' is-' + kind : ''), text: msg });
    if (retry) t.append(el('button',{type:'button',class:'retry-local',text:'仅本次用本机重试',
      onclick:()=>{t.remove(); retry();}}));
    toastLayer.appendChild(t);
    while (toastLayer.children.length > 1) toastLayer.removeChild(toastLayer.firstChild);
    setTimeout(() => { if (t.parentNode) t.parentNode.removeChild(t); }, retry ? 9000 : kind === 'error' ? 4200 : kind ? 2400 : 1600);
  }

  let revision = 0;
  function saveScene() {
    revision++;
    const status = $('#saveStatus');
    try {
      localStorage.setItem(SCENE_KEY, LB.toSceneJson(state.scene));
      status.textContent = '已保存在本机';
      status.classList.remove('is-warning');
    } catch (e) {
      if (!status.classList.contains('is-warning')) toast('本机存储不可用，请导出 scene.json 备份', 'warn');
      status.textContent = '未保存，请导出备份';
      status.classList.add('is-warning');
    }
  }
  function loadSavedScene() {
    try {
      const raw = localStorage.getItem(SCENE_KEY);
      if (!raw) return null;
      const s = JSON.parse(raw);
      if (!s || LB.validateScene(s).length) return null;
      return s;
    } catch (e) { return null; }
  }

  function updateTopbar() {
    const undoBtn = $('#btnUndo');
    const redoBtn = $('#btnRedo');
    const u = state.history.past[state.history.past.length - 1];
    const r = state.history.future[state.history.future.length - 1];
    undoBtn.disabled = !u;
    redoBtn.disabled = !r;
    undoBtn.title = u ? '撤销：' + u.label + ' (Ctrl/⌘+Z)' : '撤销 (Ctrl/⌘+Z)';
    redoBtn.title = r ? '重做：' + r.label + ' (Ctrl/⌘+Shift+Z)' : '重做 (Ctrl/⌘+Shift+Z)';
  }

  function pushHistoryEntry(snapshot, label) {
    state.history.past.push({ scene: snapshot, label: label || '修改' });
    if (state.history.past.length > 80) state.history.past.shift();
    state.history.future = [];
  }

  function commitScene(nextScene, label) {
    pushHistoryEntry(cloneScene(state.scene), label || '修改');
    state.scene = nextScene;
    if (!LB.findNode(state.scene, state.selectedId)) state.selectedId = state.scene.root.id;
    pruneMulti();
    saveScene();
    renderAll();
    updateTopbar();
  }

  function pruneMulti() {
    if (!state.multi.length) return;
    if (state.selectedId === state.scene.root.id || protectedBy(state.selectedId)) state.multi = [];
    state.multi = state.multi.filter((id) => id !== state.selectedId && id !== state.scene.root.id &&
      !!LB.findNode(state.scene, id) && !protectedBy(id));
  }

  /* 当前选中的全部节点 id（主选中在前） */
  function selectionIds() {
    return [state.selectedId].concat(state.multi.filter((id) => id !== state.selectedId));
  }

  function commitOps(ops, label) {
    const res = LB.applyOps(state.scene, ops);
    if (!res.ok) {
      toast('操作未通过校验：' + res.errors[0], 'error');
      return false;
    }
    commitScene(res.scene, label);
    return true;
  }

  function undo() {
    if (!state.history.past.length) { toast('没有可撤销的操作了', 'warn'); return; }
    const entry = state.history.past.pop();
    state.history.future.push({ scene: cloneScene(state.scene), label: entry.label });
    state.scene = entry.scene;
    if (!LB.findNode(state.scene, state.selectedId)) state.selectedId = state.scene.root.id;
    pruneMulti();
    saveScene();
    renderAll();
    updateTopbar();
    toast('已撤销：' + entry.label);
  }

  function redo() {
    if (!state.history.future.length) { toast('没有可重做的操作了', 'warn'); return; }
    const entry = state.history.future.pop();
    state.history.past.push({ scene: cloneScene(state.scene), label: entry.label });
    state.scene = entry.scene;
    if (!LB.findNode(state.scene, state.selectedId)) state.selectedId = state.scene.root.id;
    pruneMulti();
    saveScene();
    renderAll();
    updateTopbar();
    toast('已重做：' + entry.label);
  }

  /* ====================================================================== *
   * 3. 选择 / 把手 / 节点操作
   * ====================================================================== */
  function select(id, opts) {
    opts = opts || {};
    if (!LB.findNode(state.scene, id)) id = state.scene.root.id;
    if (!opts.keepMulti) state.multi = [];
    const same = state.selectedId === id;
    state.selectedId = id;
    applySelectionClasses();
    if (same && !opts.force) { renderProps(); scheduleHandle(); return; }
    propsBody.scrollTop = 0;
    renderProps();
    scheduleHandle();
  }

  function protectedBy(id) {
    return LB.findPath(state.scene, id).find((n) => n.props.locked || n.props.hidden);
  }

  function toggleFlag(id, key) {
    const info = LB.findNode(state.scene, id);
    if (!info || info.isRoot) { toast('请先选中一个图层'); return; }
    const next = !info.node.props[key];
    const label = key === 'locked' ? (next ? '锁定' : '解锁') : (next ? '隐藏' : '显示');
    if (patchNode(id, { [key]: next }, label + nodeLabel(info.node))) {
      if (next && key === 'hidden') toast('已隐藏，可在「图层」中恢复');
      if (!next && key === 'hidden') revealSelection(id);
    }
  }

  function switchPane(pane) {
    state.pane = pane;
    if (pane !== 'layers') state.multiMode = false;
    $$('[data-pane]').forEach((btn) => {
      const active = btn.dataset.pane === pane;
      btn.setAttribute('aria-pressed', String(active));
      $('#' + btn.dataset.pane + 'Pane').hidden = !active;
    });
    if (pane === 'drafts') renderDraftList();
    if (pane === 'layers') renderLayers();
  }

  function renderLayers() {
    if (state.pane !== 'layers') return;
    const list = $('#layerList');
    const selected = new Set(selectionIds());
    $('#multiMode').textContent = state.multiMode ? '完成多选' : '多选';
    $('#multiMode').setAttribute('aria-pressed', String(state.multiMode));
    const rows = document.createDocumentFragment();
    function visit(node, depth, inherited) {
      const p = node.props;
      const label = p.text || p.alt || p.label || nodeLabel(node);
      const row = el('div', { class: 'layer-row' + (selected.has(node.id) ? ' is-active' : '') +
        (inherited || p.hidden ? ' is-muted' : ''), style: { paddingLeft: Math.min(depth, 6) * 10 + 'px' } });
      const pick = el('button', { type: 'button', class: 'layer-select', title: label, 'aria-pressed': String(selected.has(node.id)),
        onclick: (e) => {
          if (depth && (e.shiftKey || state.multiMode)) toggleMultiSelect(node.id);
          else select(node.id);
          revealSelection(node.id);
        },
      }, el('span', { html: svgIcon(depth ? TYPE_ICONS[node.type] : 'layers', 15) }),
        el('span', { text: label }));
      row.appendChild(pick);
      if (depth) {
        const action = (key, icon, title) => el('button', {
          class: 'layer-btn' + (p[key] ? ' is-on' : ''), type: 'button', title, 'aria-label': title + ' ' + label,
          html: svgIcon(icon, 15), disabled: !!inherited || (key === 'hidden' && !!p.locked),
          onclick: () => toggleFlag(node.id, key),
        });
        row.append(action('locked', p.locked ? 'lock' : 'unlock', p.locked ? '解锁' : '锁定'),
          action('hidden', p.hidden ? 'eyeOff' : 'eye', p.hidden ? '显示' : '隐藏'));
      }
      rows.appendChild(row);
      for (const child of node.children || []) visit(child, depth + 1, inherited || p.hidden || p.locked);
    }
    visit(state.scene.root, 0, false);
    list.replaceChildren(rows);
  }

  /* Shift+点击：把元素加入 / 移出多选 */
  function toggleMultiSelect(id) {
    const info = LB.findNode(state.scene, id);
    if (!info || info.isRoot) return;
    if (protectedBy(id)) { toast('请先显示并解锁图层'); return; }
    if (protectedBy(state.selectedId)) { select(id); return; }
    if (id === state.selectedId) {
      if (!state.multi.length) { select(state.scene.root.id); return; }
      state.selectedId = state.multi.shift();
    } else {
      const i = state.multi.indexOf(id);
      if (i >= 0) state.multi.splice(i, 1);
      else if (state.selectedId === state.scene.root.id) state.selectedId = id;
      else state.multi.push(id);
    }
    applySelectionClasses();
    renderProps();
    scheduleHandle();
  }

  function applySelectionClasses() {
    $$('.is-selected', mount).forEach((n) => n.classList.remove('is-selected'));
    const rootId = state.scene.root.id;
    for (const id of selectionIds()) {
      const target = id === rootId ? $('.lb-root-inner', mount) : mount.querySelector('[data-node-id="' + id + '"]');
      if (target) target.classList.add('is-selected');
    }
    scheduleHandle();
  }

  function zoomFactor() { return state.zoom * state.fit; }

  // 小屏显示大断点时保留实际布局宽度，适配比例与用户双指缩放独立。
  function fitDevice(target, available, bp) {
    let width = 0;
    if (bp === 'desktop') {
      if (isNarrow()) width = 1120;
      else if (available < 820) width = 820;
    } else if (bp === 'tablet') width = 768;
    else if (!isNarrow()) width = 390;
    const fit = width && available ? Math.min(1, available / width) : 1;
    target.style.width = width ? width + 'px' : '';
    target.style.zoom = fit === 1 ? '' : String(fit);
    return fit;
  }

  /* 「拖动」把手 + 宽度缩放手柄：位置计算都相对画布 frame（考虑画布缩放） */
  function scheduleHandle() {
    if (handleRaf) return;
    handleRaf = requestAnimationFrame(() => { handleRaf = 0; updateHandle(); updateResizeHandles(); });
  }
  function scheduleResizeHandles() {
    if (resizeRaf) return;
    resizeRaf = requestAnimationFrame(() => { resizeRaf = 0; updateResizeHandles(); });
  }
  function updateHandle() {
    const info = state.selectedId ? LB.findNode(state.scene, state.selectedId) : null;
    const target = info && !info.isRoot && !protectedBy(info.node.id) && state.multi.length === 0 && !state.drag && !state.resize && !state.sheet && state.scene
      ? mount.querySelector('[data-node-id="' + state.selectedId + '"]') : null;
    if (!target) { handleEl.classList.remove('is-on', 'is-inside'); return; }
    const z = zoomFactor();
    const fr = frame.getBoundingClientRect();
    const vr = viewport.getBoundingClientRect();
    const r = target.getBoundingClientRect();
    if (r.bottom < vr.top - 4 || r.top > vr.bottom + 4) { handleEl.classList.remove('is-on'); return; }
    let cx = (r.left + r.width / 2 - fr.left) / z;
    cx = Math.max(44, Math.min((fr.width / z || 360) - 44, cx));
    let top = (r.top - fr.top) / z - 36;
    let inside = false;
    if (top < (vr.top - fr.top) / z + 2) { inside = true; top = (r.top - fr.top) / z + 5; }
    handleEl.style.left = Math.round(cx) + 'px';
    handleEl.style.top = Math.round(top) + 'px';
    handleEl.classList.toggle('is-inside', inside);
    handleEl.classList.add('is-on');
    const lbl = handleEl.querySelector('span');
    if (lbl) lbl.textContent = '拖动·' + truncate(nodeLabel(info.node), 6);
  }

  /* 选中的自由元素：左右两侧和四角的宽度缩放手柄 */
  function updateResizeHandles() {
    if (!resizeEl) return;
    const info = state.selectedId ? LB.findNode(state.scene, state.selectedId) : null;
    const node = info && !info.isRoot ? info.node : null;
    const target = node && !protectedBy(node.id) && node.props && node.props.free && !state.drag && !state.resize && !state.sheet && state.multi.length === 0
      ? mount.querySelector('[data-node-id="' + state.selectedId + '"]') : null;
    if (!target) { resizeEl.classList.remove('is-on'); return; }
    const z = zoomFactor();
    const fr = frame.getBoundingClientRect();
    const vr = viewport.getBoundingClientRect();
    const r = target.getBoundingClientRect();
    if (r.bottom < vr.top - 4 || r.top > vr.bottom + 4) { resizeEl.classList.remove('is-on'); return; }
    resizeEl.style.left = ((r.left - fr.left) / z) + 'px';
    resizeEl.style.top = ((r.top - fr.top) / z) + 'px';
    resizeEl.style.width = (r.width / z) + 'px';
    resizeEl.style.height = (r.height / z) + 'px';
    resizeEl.classList.toggle('narrow-node', r.width / z < 62);
    resizeEl.classList.toggle('short-node', r.height / z < 42);
    resizeEl.classList.add('is-on');
  }

  function revealSelection(id) {
    if (!id || id === state.scene.root.id) return;
    const target = mount.querySelector('[data-node-id="' + id + '"]');
    if (!target) return;
    if (target.tagName==='IMG' && !target.complete) {
      target.addEventListener('load',()=>{if (target.isConnected && state.selectedId===id) revealSelection(id);},{once:true});
      return;
    }
    const vr = viewport.getBoundingClientRect();
    const nr = target.getBoundingClientRect();
    const margin = 14;
    if (nr.top >= vr.top + margin && nr.bottom <= vr.bottom - margin) return;
    const top = viewport.scrollTop + (nr.top - vr.top) - Math.max(24, (vr.height - nr.height) / 2);
    try { viewport.scrollTo({ top: Math.max(0, top), behavior: 'smooth' }); } catch (e) { viewport.scrollTop = Math.max(0, top); }
  }

  function nodeLabel(node) {
    if (!node) return '';
    if (node.id === state.scene.root.id) return '页面';
    if (node.type === 'Stack') return (node.props.surface && node.props.surface !== 'none') ? '卡片' : '堆叠容器';
    return LB.TYPE_LABELS[node.type] || node.type;
  }

  /* ---- 自由定位相关的小工具 ---- */
  function parentWidthOf(id) {
    const elx = mount.querySelector('[data-node-id="' + id + '"]');
    const pe = elx && elx.parentElement;
    return pe ? pe.clientWidth : 0;
  }

  /* 同级自由元素里的最大 z（排除 excludeIds） */
  function maxFreeZ(parentId, excludeIds) {
    const info = LB.findNode({root:LB.renderRoot(state.scene,state.breakpoint)}, parentId);
    let m = 0;
    if (info && info.node.children) {
      for (const c of info.node.children) {
        if (excludeIds && excludeIds.indexOf(c.id) >= 0) continue;
        const p = c.props || {};
        if (p.free) m = Math.max(m, p.z || 1);
      }
    }
    return m;
  }

  function clampRecX(x, w, pw) {
    if (!(pw > 0) || !(w > 0)) return x;
    const minX = w > 48 ? -(w - 48) : 0;
    const maxX = Math.max(minX, pw - Math.min(48, w));
    return Math.max(minX, Math.min(maxX, x));
  }

  function duplicateSelected() {
    const info = LB.findNode(state.scene, state.selectedId);
    if (!info) return;
    if (info.isRoot) { toast('先选中页面里的一个元素再复制，例如一张卡片', 'warn'); return; }
    const copy = LB.reId(info.node);
    if (copy.props && copy.props.free) {
      const pw = parentWidthOf(info.node.id);
      const eff = LB.resolveFree(info.node, state.breakpoint, pw) || { x: 0, y: 0, w: 0 };
      const nz = Math.min(9999, maxFreeZ(info.parent.id, [info.node.id]) + 1);
      const patch = LB.freePatch(copy, state.breakpoint, { x: clampRecX(eff.x + 16, eff.w, pw), y: eff.y + 16, w: eff.w, z: nz }, pw);
      copy.props.freeBy = {};
      Object.assign(copy.props, patch);
    }
    if (commitOps([{ op: 'add_node', parentId: info.parent.id, index: info.index + 1, node: copy }], '复制元素')) {
      select(copy.id);
      revealSelection(copy.id);
      toast('已复制' + nodeLabel(info.node));
    }
  }

  function deleteSelected() {
    const ids = selectionIds();
    if (ids.length > 1) {
      const scene = state.scene;
      const infos = ids.map((id) => LB.findNode(scene, id)).filter((i) => i && !i.isRoot);
      const tops = infos.filter((i) => !infos.some((o) => o !== i && LB.isDescendantOf(o.node, i.node.id)));
      if (!tops.length) { toast('不能删除整个页面；先选中一个元素再删', 'warn'); return; }
      const anchor = tops[0].parent.id;
      const ops = tops.map((i) => ({ op: 'remove_node', id: i.node.id }));
      if (commitOps(ops, '删除 ' + tops.length + ' 个元素')) {
        select(anchor);
        toast('已删除 ' + tops.length + ' 个元素');
      }
      return;
    }
    const info = LB.findNode(state.scene, state.selectedId);
    if (!info) return;
    if (info.isRoot) { toast('不能删除整个页面；先选中一个元素再删', 'warn'); return; }
    const parentId = info.parent.id;
    const label = nodeLabel(info.node);
    if (commitOps([{ op: 'remove_node', id: info.node.id }], '删除' + label)) {
      select(parentId);
      toast('已删除' + label);
    }
  }

  function moveSelected(dir) {
    const info = LB.findNode(state.scene, state.selectedId);
    if (!info || info.isRoot) return;
    const parent = info.parent;
    const newIndex = info.index + dir;
    if (newIndex < 0 || newIndex >= parent.children.length) return;
    const id = info.node.id;
    if (commitOps([{ op: 'move_node', id: id, parentId: parent.id, index: newIndex }], dir < 0 ? '上移元素' : '下移元素')) {
      revealSelection(id);
    }
  }

  /* 在「正常排版」与「自由定位」之间切换当前选中元素 */
  function toggleFreePosition() {
    const info = LB.findNode(state.scene, state.selectedId);
    if (!info) return;
    if (info.isRoot) { toast('先选中页面里的一个元素，再设为自由摆放', 'warn'); return; }
    const id = info.node.id;
    const label = nodeLabel(info.node);
    if (info.node.props && info.node.props.free) {
      if (commitOps([{ op: 'update_props', id: id, patch: { free: false, canvas: false, x: 0, y: 0, w: 0, z: 0, freeBy: {} } }], '取消自由定位')) {
        toast('已把' + label + '放回正常排版');
        revealSelection(id);
      }
      return;
    }
    const elx = mount.querySelector('[data-node-id="' + id + '"]');
    const parentEl = elx && elx.parentElement;
    if (!elx || !parentEl) return;
    const z = zoomFactor();
    const r = elx.getBoundingClientRect();
    const pr = parentEl.getBoundingClientRect();
    const x = Math.round((r.left - pr.left - (parentEl.clientLeft || 0)) / z);
    const y = Math.round((r.top - pr.top - (parentEl.clientTop || 0)) / z);
    const w = Math.max(24, Math.round(r.width / z));
    const pw = parentEl.clientWidth;
    const nz = Math.min(9999, maxFreeZ(info.parent.id, [id]) + 1);
    const patch = LB.freePatch(info.node, state.breakpoint, { x: x, y: y, w: w, z: nz }, pw);
    if (commitOps([{ op: 'update_props', id: id, patch: patch }], '自由摆放')) {
      toast('已设为自由定位，拖动元素可放到任意位置');
    }
  }

  /* 把多选中的所有元素在原地转为自由定位（保持当前位置不变） */
  function freeSelected() {
    const scene = state.scene;
    const ids = selectionIds();
    const infos = ids.map((id) => LB.findNode(scene, id)).filter((i) => i && !i.isRoot);
    if (!infos.length) return;
    const z = zoomFactor();
    const ops = [];
    for (const info of infos) {
      if (info.node.props && info.node.props.free) continue;
      const elx = mount.querySelector('[data-node-id="' + info.node.id + '"]');
      const parentEl = elx && elx.parentElement;
      if (!elx || !parentEl) continue;
      const r = elx.getBoundingClientRect();
      const pr = parentEl.getBoundingClientRect();
      const pw = parentEl.clientWidth;
      const x = Math.round((r.left - pr.left - (parentEl.clientLeft || 0)) / z);
      const y = Math.round((r.top - pr.top - (parentEl.clientTop || 0)) / z);
      const w = Math.max(24, Math.round(r.width / z));
      const nz = Math.min(9999, maxFreeZ(info.parent.id, ids) + 1);
      ops.push({ op: 'update_props', id: info.node.id, patch: LB.freePatch(info.node, state.breakpoint, { x: clampRecX(x, w, pw), y: y, w: w, z: nz }, pw) });
    }
    if (!ops.length) { toast('所选元素已经是自由定位了', 'info'); return; }
    if (commitOps(ops, '自由摆放 ' + ops.length + ' 个元素')) toast('已把 ' + ops.length + ' 个元素设为自由定位，可随意拖动');
  }

  /* 方向键微调选中的自由元素（1px；Shift 为 10px） */
  function nudgeSelected(dx, dy) {
    const scene = state.scene;
    const ops = [];
    for (const id of selectionIds()) {
      const info = LB.findNode(scene, id);
      if (!info || info.isRoot || !(info.node.props && info.node.props.free)) continue;
      const pw = parentWidthOf(id);
      const eff = LB.resolveFree(info.node, state.breakpoint, pw) || { x: 0, y: 0, w: 0, z: 1 };
      const rec = { x: clampRecX(eff.x + dx, eff.w, pw), y: Math.max(-4000, Math.min(8000, eff.y + dy)), w: eff.w, z: eff.z || info.node.props.z || 1 };
      ops.push({ op: 'update_props', id: id, patch: LB.freePatch(info.node, state.breakpoint, rec, pw) });
    }
    if (!ops.length) return;
    commitOps(ops, '微调位置');
  }

  /* 层级调整：top / bottom / up / down（up/down 仅对主选中元素与相邻自由元素交换） */
  function restackSelected(dir) {
    const scene = state.scene;
    const ids = selectionIds().filter((id) => {
      const i = LB.findNode(scene, id);
      return i && !i.isRoot && i.node.props && i.node.props.free;
    });
    if (!ids.length) { toast('先选中自由定位的元素，再调整层级', 'warn'); return; }
    const byParent = new Map();
    const projected = {root:LB.renderRoot(scene,state.breakpoint)};
    for (const id of ids) {
      const i = LB.findNode(projected, id);
      if (!i) continue;
      if (!byParent.has(i.parent.id)) byParent.set(i.parent.id, []);
      byParent.get(i.parent.id).push(id);
    }
    const ops = [];
    for (const entry of byParent) {
      const sel = entry[1];
      const pinfo = LB.findNode(projected, entry[0]);
      if (!pinfo) continue;
      const order = (pinfo.node.children || [])
        .filter((c) => c.props && c.props.free)
        .map((c, idx) => ({ c: c, idx: idx }))
        .sort((a, b) => ((a.c.props.z || 1) - (b.c.props.z || 1)) || (a.idx - b.idx))
        .map((o) => o.c);
      const selSet = new Set(sel);
      const chosen = order.filter((n) => selSet.has(n.id));
      const rest = order.filter((n) => !selSet.has(n.id));
      let next;
      if (dir === 'top') next = rest.concat(chosen);
      else if (dir === 'bottom') next = chosen.concat(rest);
      else {
        next = order.slice();
        const idx = next.findIndex((n) => n.id === state.selectedId);
        if (idx < 0) continue;
        const j = dir === 'up' ? idx + 1 : idx - 1;
        if (j < 0 || j >= next.length) { toast(dir === 'up' ? '已经在最上层了' : '已经在最下层了'); return; }
        const tmp = next[idx]; next[idx] = next[j]; next[j] = tmp;
      }
      next.forEach((n, i) => {
        const z = i + 1;
        const hasOwn = n.props.freeBy && n.props.freeBy[state.breakpoint];
        if ((n.props.z || 1) === z && hasOwn) return;
        const pwid = parentWidthOf(n.id);
        const eff = LB.resolveFree(n, state.breakpoint, pwid) || { x: 0, y: 0, w: 0 };
        ops.push({ op: 'update_props', id: n.id, patch: LB.freePatch(n, state.breakpoint, { x: eff.x, y: eff.y, w: eff.w, z: z }, pwid) });
      });
    }
    if (!ops.length) return;
    const labels = { top: '置顶图层', bottom: '置底图层', up: '上移一层', down: '下移一层' };
    if (commitOps(ops, labels[dir])) {
      toast({ top: '已把选中元素放到最上层', bottom: '已把选中元素放到最底层', up: '已上移一层', down: '已下移一层' }[dir]);
    }
  }

  // 等距分布固定首尾，以边缘之间的空白为间距，避免逐项取整累计误差。
  function distribute(items, horizontal) {
    if (items.length < 3) { toast('请选择至少三个元素'); return false; }
    const axis = horizontal ? 'x' : 'y';
    const size = horizontal ? 'w' : 'h';
    items.sort((a, b) => a[axis] - b[axis]);
    const last = items[items.length - 1];
    let pos = items[0][axis];
    const space = last[axis] + last[size] - pos - items.reduce((sum, it) => sum + it[size], 0);
    if (space < 0) { toast('可用空间不足，请先拉开首尾元素', 'warn'); return false; }
    const gap = space / (items.length - 1);
    for (const it of items) {
      it.distributed = Math.round(pos);
      pos += it[size] + gap;
    }
    return true;
  }

  /* 对齐多选元素（只在选中的自由元素之间对齐；非自由元素会先原地转为自由定位） */
  function alignSelected(kind) {
    const scene = state.scene;
    const infos = selectionIds().map((id) => LB.findNode(scene, id)).filter((i) => i && !i.isRoot);
    if (infos.length < 2) { toast('先 Shift+点击 多选至少两个元素再对齐', 'warn'); return; }
    const z = zoomFactor();
    const items = [];
    for (const info of infos) {
      const elx = mount.querySelector('[data-node-id="' + info.node.id + '"]');
      if (!elx || !elx.parentElement) continue;
      const parentEl = elx.parentElement;
      const sr = elx.getBoundingClientRect();
      const pr = parentEl.getBoundingClientRect();
      items.push({
        info: info, parentEl: parentEl, pw: parentEl.clientWidth,
        x: Math.round((sr.left - pr.left - (parentEl.clientLeft || 0)) / z),
        y: Math.round((sr.top - pr.top - (parentEl.clientTop || 0)) / z),
        w: Math.round(sr.width / z), h: Math.round(sr.height / z),
      });
    }
    if (items.length < 2) return;
    const crossParent = items.some(it=>it.parentEl !== items[0].parentEl);
    if (crossParent) {
      const page = $('.lb-root-inner', mount), origin = page.getBoundingClientRect();
      for (const it of items) {
        const r = it.parentEl.getBoundingClientRect();
        it.x += Math.round((r.left-origin.left)/z) + it.parentEl.clientLeft;
        it.y += Math.round((r.top-origin.top)/z) + it.parentEl.clientTop;
        it.pw = page.clientWidth;
      }
    }
    const spacing = kind === 'spaceX' || kind === 'spaceY';
    if (spacing && !distribute(items, kind === 'spaceX')) return;
    const minX = Math.min.apply(null, items.map((i) => i.x));
    const maxX = Math.max.apply(null, items.map((i) => i.x + i.w));
    const minY = Math.min.apply(null, items.map((i) => i.y));
    const maxY = Math.max.apply(null, items.map((i) => i.y + i.h));
    const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
    const ops = [];
    let zNext = 0;
    for (const it of items) {
      const p = it.info.node.props || {};
      let nx = it.x, ny = it.y;
      if (kind === 'spaceX') nx = it.distributed;
      else if (kind === 'spaceY') ny = it.distributed;
      else if (kind === 'left') nx = minX;
      else if (kind === 'hcenter') nx = Math.round(cx - it.w / 2);
      else if (kind === 'right') nx = maxX - it.w;
      else if (kind === 'top') ny = minY;
      else if (kind === 'vmiddle') ny = Math.round(cy - it.h / 2);
      else if (kind === 'bottom') ny = maxY - it.h;
      if (!crossParent && p.free && p.freeBy && p.freeBy[state.breakpoint] && nx === it.x && ny === it.y) continue;
      let zz;
      if (p.free) zz = LB.resolveFree(it.info.node, state.breakpoint, it.pw).z || 1;
      else { if (!zNext) zNext = maxFreeZ(it.info.parent.id, selectionIds()) + 1; zz = Math.min(9999, zNext++); }
      nx = clampRecX(nx, it.w, it.pw);
      ops.push({ op: 'update_props', id: it.info.node.id, patch: LB.freePatch(it.info.node, state.breakpoint, { x: nx, y: ny, w: it.w, z: zz, canvas: crossParent ? it.info.parent.id!==scene.root.id : undefined }, it.pw) });
    }
    const verb = spacing ? '等距分布' : '对齐';
    if (!ops.length) { toast('所选元素已经' + verb); return; }
    if (commitOps(ops, verb + '元素')) toast('已' + verb + ' ' + items.length + ' 个元素');
  }

  function patchNode(id, patch, label) {
    return commitOps([{ op: 'update_props', id: id, patch: patch }], label || '修改属性');
  }

  function liveProp(id, key, value) {
    const info = LB.findNode(state.scene, id);
    if (!info || protectedBy(id)) return;
    if (info.node.type==='Logo' && info.node.props.free && key==='size') {
      const pw=parentWidthOf(id);
      const rec=LB.resolveFree(info.node,state.breakpoint,pw);
      if (rec.w) {
        rec.w=Math.min(pw,Math.max(18,Math.round(rec.w * value / LB.prop(info.node,'size'))));
        rec.x=clampRecX(rec.x,rec.w,pw);
        Object.assign(info.node.props,LB.freePatch(info.node,state.breakpoint,rec,pw));
      }
    }
    info.node.props[key] = value;
    renderCanvas();
  }

  /* 自由节点滑块/数字框的实时预览：直接改写当前断点的摆放记录（不产生历史） */
  function liveFreeProp(id, key, value) {
    const info = LB.findNode(state.scene, id);
    if (!info || info.isRoot || protectedBy(id)) return;
    const pw = parentWidthOf(id);
    const eff = LB.resolveFree(info.node, state.breakpoint, pw) || { x: 0, y: 0, w: 0, z: info.node.props.z || 1 };
    const rec = { x: eff.x, y: eff.y, w: eff.w, z: eff.z || info.node.props.z || 1 };
    if (key === 'w') rec.w = Math.max(40, Math.min(value, Math.max(40, pw || value)));
    else if (key === 'x') rec.x = clampRecX(value, rec.w, pw);
    else if (key === 'y') rec.y = value;
    else return;
    Object.assign(info.node.props, LB.freePatch(info.node, state.breakpoint, rec, pw));
    renderCanvas();
  }

  /* 通用滑块：拖动时实时预览，松手后合并成一条撤销记录
   * opts: { numeric: true 带数字步进框, unit: 'px', live: 自定义实时写入函数 } */
  function liveRange(id, key, current, min, max, format, label, opts) {
    opts = opts || {};
    const wrap = el('div', { class: 'range-wrap' });
    const input = el('input', { type: 'range', class: 'range', min: String(min), max: String(max), step: '1' });
    input.value = String(current);
    const apply = opts.live || ((v) => liveProp(id, key, v));
    let before = null;
    let num = null, val = null;
    function sync(v) {
      input.value = String(v);
      if (num) num.value = String(Math.round(v));
      if (val) val.textContent = format(v);
    }
    function onInput(v, fromNumber) {
      v = Math.max(min, Math.min(max, Math.round(v)));
      if (!isFinite(v)) return;
      if (!before) before = cloneScene(state.scene);
      if (!fromNumber) sync(v); else { input.value = String(v); if (val) val.textContent = format(v); }
      apply(v);
    }
    function onCommit() {
      if (!before) return;
      const snap = before;
      before = null;
      if (JSON.stringify(snap) === JSON.stringify(state.scene)) return;
      pushHistoryEntry(snap, label);
      saveScene();
      renderAll();
      updateTopbar();
    }
    input.addEventListener('input', () => onInput(Number(input.value)));
    input.addEventListener('change', onCommit);
    wrap.append(input);
    if (opts.numeric) {
      num = el('input', { type: 'number', class: 'range-num', min: String(min), max: String(max), step: '1', 'aria-label': label });
      num.value = String(Math.round(current));
      num.addEventListener('input', () => { if (num.value === '' || num.value === '-') return; onInput(Number(num.value), true); });
      num.addEventListener('change', () => { onInput(Number(num.value || 0)); onCommit(); });
      num.addEventListener('blur', onCommit);
      wrap.append(num);
      if (opts.unit) wrap.append(el('span', { class: 'range-unit', text: opts.unit }));
    } else {
      val = el('span', { class: 'range-val', text: format(current) });
      wrap.append(val);
    }
    return wrap;
  }

  /* ====================================================================== *
   * 4. 画布渲染
   * ====================================================================== */
  function renderCanvas() {
    hoverEl = null;
    overlay.replaceChildren();
    const scene = state.scene;
    const rootNode = LB.renderRoot(scene, state.breakpoint);

    const wrap = el('div', { class: 'lb-scene', 'data-font': scene.theme.font });
    const vars = LB.cssVars(scene.theme);
    for (const k in vars) wrap.style.setProperty(k, vars[k]);

    const rootOuter = el('div', { class: 'lb-root', 'data-node-id': rootNode.id });

    const rp = rootNode.props || {};
    const rootInner = el('div', {
      class: 'lb-root-inner' + (state.selectedId === rootNode.id ? ' is-selected' : ''),
      'data-container-id': rootNode.id,
    });
    const gapToken = rp.gap != null ? rp.gap : LB.ROOT_DEFAULTS.gap;
    const padToken = rp.pad != null ? rp.pad : LB.ROOT_DEFAULTS.pad;
    const alignMap = { start: 'flex-start', center: 'center', end: 'flex-end', stretch: 'stretch' };
    rootInner.style.gap = LB.SPACE[gapToken] + 'px';
    rootInner.style.padding = LB.SPACE[padToken] + 'px';
    rootInner.style.alignItems = alignMap[rp.align || 'stretch'];
    const maxW = LB.MAX_WIDTHS[rp.maxW || 'page'];
    if (maxW) rootInner.style.maxWidth = maxW + 'px';
    if ((LB.SPACE[padToken] || 0) >= 40) rootInner.classList.add('lb-root-pad-lg');

    for (const child of rootNode.children || []) if (!child.props.hidden) rootInner.appendChild(buildNodeEl(child));
    rootOuter.appendChild(rootInner);
    wrap.appendChild(rootOuter);
    mount.replaceChildren(wrap);
    applyFreeLayout();
    updateFreeContainers();
    applySelectionClasses();
    clearDropUI();
    scheduleHandle();
  }

  /* 挂载后统一应用自由定位样式：按当前断点解析坐标（其他断点自动等比缩放并钳制在父容器内） */
  function applyFreeStyle(nodeEl, node) {
    if (!nodeEl || !node) return;
    const p = node.props || {};
    if (!p.free) return;
    const parentEl = nodeEl.parentElement;
    const pw = parentEl ? parentEl.clientWidth : 0;
    const rec = LB.resolveFree(node, state.breakpoint, pw) || { x: 0, y: 0, w: 0, z: 0 };
    nodeEl.classList.add('lb-free');
    nodeEl.style.position = 'absolute';
    nodeEl.style.left = rec.x + 'px';
    nodeEl.style.top = rec.y + 'px';
    if (rec.w > 0) nodeEl.style.width = rec.w + 'px';
    nodeEl.style.margin = '0';
    nodeEl.style.maxWidth = 'none';
    nodeEl.style.zIndex = String(rec.z || p.z || 1);
  }

  /* 重算所有自由节点的位置与层级（窗口宽 / 缩放变化时调用，不重建 DOM） */
  function applyFreeLayout(scope = mount) {
    const nodes = $$('.lb-free', scope);
    for (const nodeEl of nodes) {
      const id = nodeEl.getAttribute('data-node-id');
      const info = LB.findNode(state.scene, id);
      if (info) applyFreeStyle(nodeEl, info.node);
    }
  }

  /* 自由定位子元素脱离文档流后的容器保底尺寸：
   *  - 子元素全部自由定位：按子元素范围保留保底宽高（至少 72px 高 / 48px 宽），容器不塌缩；
   *  - 部分子元素自由定位：被拖得比正常内容更低时把容器撑高，避免压住下面兄弟。 */
  function updateFreeContainers(scope = mount) {
    const boxes = $$('.lb-root-inner, .lb-stack, .lb-grid', scope).reverse();
    for (const box of boxes) {
      const kids = Array.from(box.children).filter((k) => k.getAttribute && k.getAttribute('data-node-id'));
      const freeKids = kids.filter((k) => k.classList.contains('lb-free'));
      if (!freeKids.length) {
        box.style.minHeight = ''; box.style.minWidth = ''; box.classList.remove('lb-has-free-only');
        continue;
      }
      const cs = getComputedStyle(box);
      const padB = parseFloat(cs.paddingBottom) || 0;
      const padR = parseFloat(cs.paddingRight) || 0;
      let freeB = 0, freeR = 0;
      for (const k of freeKids) {
        freeB = Math.max(freeB, k.offsetTop + k.offsetHeight);
        freeR = Math.max(freeR, k.offsetLeft + k.offsetWidth);
      }
      if (freeKids.length === kids.length) {
        box.classList.add('lb-has-free-only');
        box.style.minHeight = Math.max(72, Math.ceil(freeB + padB + 4)) + 'px';
        box.style.minWidth = Math.max(48, Math.ceil(freeR + padR + 4)) + 'px';
      } else {
        let flowB = 0;
        for (const k of kids) { if (!k.classList.contains('lb-free')) flowB = Math.max(flowB, k.offsetTop + k.offsetHeight); }
        box.classList.remove('lb-has-free-only');
        box.style.minWidth = '';
        box.style.minHeight = freeB > flowB ? Math.ceil(freeB + padB + 4) + 'px' : '';
      }
    }
  }

  function buildNodeEl(node) {
    const nodeEl = buildNodeCore(node);
    const p = node.props || {};
    if (p.free) nodeEl.classList.add('lb-free');
    if (p.fontSize != null || p.mobileFontSize != null) {
      const {desktop, mobile} = LB.fontSizes(node);
      nodeEl.classList.add('lb-custom-size');
      nodeEl.style.setProperty('--type-size',desktop+'px');
      nodeEl.style.setProperty('--type-size-mobile',mobile+'px');
    }
    if (node.type==='Button') Object.assign(nodeEl.style, LB.buttonStyle(p));
    if (p.border != null) nodeEl.style.border = LB.borderStyle(p);
    if (p.locked) nodeEl.classList.add('is-locked');
    return nodeEl;
  }

  function toneCls(t) {
    return t === 'muted' ? ' lb-tone-muted' : (t === 'accent' ? ' lb-tone-accent' : '');
  }

  function buildNodeCore(node) {
    const p = (k) => LB.prop(node, k);
    const sel = state.selectedId === node.id ? ' is-selected' : '';

    function maxWStyle() {
      const px = LB.MAX_WIDTHS[p('maxW')];
      if (!px) return {};
      return { maxWidth: px + 'px', marginLeft: 'auto', marginRight: 'auto' };
    }

    switch (node.type) {
      case 'Stack': {
        const style = Object.assign({
          flexDirection: p('direction') === 'row' ? 'row' : 'column',
          gap: LB.SPACE[p('gap')] + 'px',
          padding: LB.SPACE[p('pad')] + 'px',
          alignItems: { start: 'flex-start', center: 'center', end: 'flex-end', stretch: 'stretch' }[p('align')],
          justifyContent: { start: 'flex-start', center: 'center', end: 'flex-end', between: 'space-between' }[p('justify')],
        }, maxWStyle());
        const surface = p('surface');
        const cls = 'lb-node lb-stack' + (surface && surface !== 'none' ? ' lb-surface-' + surface : '') + sel;
        const box = el('div', { class: cls, 'data-node-id': node.id, 'data-container-id': node.id, style: style });
        for (const child of node.children || []) if (!child.props.hidden) box.appendChild(buildNodeEl(child));
        return box;
      }
      case 'Grid': {
        const style = Object.assign({
          gap: LB.SPACE[p('gap')] + 'px',
          padding: LB.SPACE[p('pad')] + 'px',
        }, maxWStyle());
        const surface = p('surface');
        const cls = 'lb-node lb-grid' + (surface && surface !== 'none' ? ' lb-surface-' + surface : '') + sel;
        const box = el('div', { class: cls, 'data-node-id': node.id, 'data-container-id': node.id, style: style });
        box.style.setProperty('--cols', String(p('cols') || 3));
        for (const child of node.children || []) if (!child.props.hidden) box.appendChild(buildNodeEl(child));
        return box;
      }
      case 'Heading':
        return el('h' + p('level'), {
          class: 'lb-node lb-heading lb-h' + p('level') + ' lb-w-' + (p('weight') || 'medium') + toneCls(p('tone')) + (p('align') === 'center' ? ' lb-ta-center' : '') + sel,
          'data-node-id': node.id,
          text: p('text') || '',
        });
      case 'Text':
        return el('p', {
          class: 'lb-node lb-text lb-text-' + p('size') + ' lb-w-' + (p('weight') || 'normal') + toneCls(p('tone')) + (p('align') === 'center' ? ' lb-ta-center' : '') + sel,
          'data-node-id': node.id,
          text: p('text') || '',
        });
      case 'Button':
        return el('button', {
          type: 'button',
          class: 'lb-node lb-btn lb-btn-' + p('variant') + (p('width') === 'full' ? ' lb-btn-full' : '') + sel,
          'data-node-id': node.id,
          text: p('text') || '',
        });
      case 'Input': {
        const wrap = el('div', { class: 'lb-node lb-input-wrap' + sel, 'data-node-id': node.id });
        const label = p('label') || '';
        if (label) wrap.appendChild(el('span', { class: 'lb-input-label', text: label }));
        const inp = el('input', { class: 'lb-input', type: 'text', tabindex: '-1', readonly: true });
        inp.setAttribute('placeholder', p('placeholder') || '');
        wrap.appendChild(inp);
        return wrap;
      }
      case 'Image': {
        const ratio = String(p('ratio') || '16:9').replace(':', ' / ');
        const src = p('src') || '';
        if (src) {
          const img = el('img', { class: 'lb-node lb-image' + sel, 'data-node-id': node.id, alt: p('alt') || '' });
          img.draggable = false;
          img.setAttribute('src', src);
          img.style.aspectRatio = ratio;
          return img;
        }
        const ph = el('div', { class: 'lb-node lb-image-ph' + sel, 'data-node-id': node.id, text: '图片占位' });
        ph.style.aspectRatio = ratio;
        return ph;
      }
      case 'Logo':
        return el('img',{class:'lb-node lb-logo'+sel,'data-node-id':node.id,alt:p('text')||'品牌图标',
          draggable:'false',src:LB.logoSource(node.props)});
      case 'Badge':
        return el('span', { class: 'lb-node lb-badge lb-badge-' + p('tone') + sel, 'data-node-id': node.id, text: p('text') || '' });
      case 'Divider':
        return el('hr', { class: 'lb-node lb-divider' + sel, 'data-node-id': node.id });
      default:
        return el('div', { class: 'lb-node' + sel, 'data-node-id': node.id, text: node.type });
    }
  }

  function clearHover() {
    if (hoverEl) { hoverEl.classList.remove('is-hover'); hoverEl = null; }
  }

  function onHoverMove(e) {
    if (state.drag || ptr || isModalOpen()) return;
    if (e.pointerType && e.pointerType !== 'mouse') return;
    const t = e.target && e.target.closest ? e.target.closest('[data-node-id]') : null;
    if (!t || !mount.contains(t)) { clearHover(); return; }
    if (hoverEl === t) return;
    clearHover();
    hoverEl = t;
    hoverEl.classList.add('is-hover');
  }

  /* ====================================================================== *
   * 5. 拖拽引擎：自由摆放（默认）+ 排序（插入/重排），鼠标与触摸统一用 Pointer Events
   * ====================================================================== */
  function containerDom(id) {
    return mount.querySelector('[data-container-id="' + id + '"]');
  }

  function findNodeEl(target) {
    if (!target || !target.closest) return null;
    const nodeEl = target.closest('[data-node-id]');
    return nodeEl && mount.contains(nodeEl) ? nodeEl : null;
  }

  /* 手指/鼠标落在「已选中元素」的子节点上时拖的是选中的那个元素（方便整块拖动卡片；可在属性面板切换为「只拖按到的」） */
  function dragTargetFor(nodeId) {
    if (state.grabMode !== 'block') return nodeId;
    const selInfo = LB.findNode(state.scene, state.selectedId);
    if (selInfo && !selInfo.isRoot && LB.isDescendantOf(selInfo.node, nodeId)) return state.selectedId;
    return nodeId;
  }

  function clearDropUI() {
    overlay.replaceChildren();
    $$('.is-drop-target', mount).forEach((n) => n.classList.remove('is-drop-target'));
  }

  function cleanupDrag(d) {
    stopAutoScroll();
    if (d) {
      d.preview?.remove();
      if (d.slot && d.slot.parentNode) d.slot.remove();
      if (Array.isArray(d.items)) d.items.forEach((it) => { if (it.slot && it.slot.parentNode) it.slot.remove(); });
    }
    dragLayer.replaceChildren();
    overlay.replaceChildren();
    $$('.is-dragging', mount).forEach((n) => n.classList.remove('is-dragging'));
    $$('.is-free-drag', mount).forEach((n) => n.classList.remove('is-free-drag', 'is-group-drag'));
    $$('.is-drop-target', mount).forEach((n) => n.classList.remove('is-drop-target'));
    frame.classList.remove('is-dragging-mode');
    // 底部元素脱离文档流时，原占位消失会使浏览器强制回滚，保持落点直到用户向上滚动。
    if (d?.mode!=='free' || viewport.scrollTop<=0) frame.style.minHeight = '';
    const sceneEl = $('.lb-scene', mount);
    if (sceneEl) sceneEl.classList.remove('is-drag-active');
    scheduleHandle();
  }

  function cancelDrag() {
    if (!state.drag) return;
    const d = state.drag;
    state.drag = null;
    cleanupDrag(d);
    if (d.mode === 'free') renderCanvas();
  }

  function dragChipHtml(icon, label) {
    return svgIcon(icon, 14) + '<span class="drag-chip-label">' + esc(label) + '</span>';
  }

  function makeGhost(d) {
    d.ghostEl = el('div', { class: 'drag-chip', html: dragChipHtml(d.icon, d.label) });
    dragLayer.replaceChildren(d.ghostEl);
    frame.classList.add('is-dragging-mode');
    const sceneEl = $('.lb-scene', mount);
    if (sceneEl) sceneEl.classList.add('is-drag-active');
  }

  function positionGhost(x, y) {
    const d = state.drag;
    if (d && d.ghostEl) d.ghostEl.style.transform = 'translate(' + (x + 12) + 'px,' + (y + 14) + 'px)';
  }

  function startDrag(o) {
    const info = LB.findNode(state.scene, o.id);
    if (!info || info.isRoot || state.drag) return;
    if (protectedBy(o.id)) { toast('图层已锁定，请先解锁'); return; }
    const node = info.node;
    if (state.selectedId !== o.id) select(o.id);
    clearHover();
    handleEl.classList.remove('is-on');

    const txt = node.props && typeof node.props.text === 'string' && node.props.text ? ' · ' + truncate(node.props.text, 12) : '';
    const d = {
      kind: 'move',
      id: o.id,
      label: nodeLabel(node) + txt,
      icon: TYPE_ICONS[node.type] || 'block',
      mode: 'flow',
      drop: null,
      ghostEl: null,
      pointerX: o.x,
      pointerY: o.y,
    };
    const src = mount.querySelector('[data-node-id="' + o.id + '"]');
    const nodeIsFree = !!(node.props && node.props.free);
    state.drag = d;

    // 自由摆放：默认模式；已经自由定位的元素在任何模式下都继续自由拖动
    if (src && (state.placeMode === 'free' || nodeIsFree)) {
      if (startFreeDrag(d, src, info, o, o.startX != null ? o.startX : o.x, o.startY != null ? o.startY : o.y)) {
        kickAutoScroll();
        return;
      }
      d.mode = 'flow';
    }

    if (src) src.classList.add('is-dragging');
    makeGhost(d);
    positionGhost(o.x, o.y);
    updateDropTarget(o.x, o.y);
    kickAutoScroll();
  }

  /* ---- 自由摆放（绝对定位拖动） ---- */
  /* 在原来的排版位置放一个虚线占位，拖动期间兄弟元素不跳动；松手/取消时移除 */
  function makeSlot(parentEl, rect, z) {
    const slot = el('div', { class: 'lb-free-slot' });
    slot.style.height = Math.max(8, Math.round(rect.height / z)) + 'px';
    const cs = getComputedStyle(parentEl);
    if (cs.display === 'flex' && cs.flexDirection && cs.flexDirection.indexOf('row') === 0) {
      slot.style.width = Math.max(8, Math.round(rect.width / z)) + 'px';
    }
    return slot;
  }

  function startFreeDrag(d, src, info, o, anchorX, anchorY) {
    const parentEl = src.parentElement;
    if (!parentEl) return false;
    const z = zoomFactor();
    const sr = src.getBoundingClientRect();
    const p = info.node.props || {};
    const wasFree = !!p.free;
    const w = Math.max(24, Math.round(sr.width / z));
    const pr = parentEl.getBoundingClientRect();
    const originX = pr.left + parentEl.clientLeft * z;
    const originY = pr.top + parentEl.clientTop * z;
    const pw = parentEl.clientWidth;

    d.mode = 'free';
    d.wasFree = wasFree;
    d.slot = null;
    d.w = w;
    d.srcEl = src;
    d.parentEl = parentEl;
    d.zoom = z;
    d.altKey = !!o.altKey;
    d.grabDX = anchorX - sr.left;
    d.grabDY = anchorY - sr.top;
    d.fx = clampRecX(Math.round((sr.left - originX) / z), w, pw);
    d.fy = Math.round((sr.top - originY) / z);
    if (wasFree) {
      const rec = LB.resolveFree(info.node, state.breakpoint, pw);
      if (rec) { d.fx = rec.x; d.fy = rec.y; d.w = rec.w || w; }
    } else {
      d.slot = makeSlot(parentEl, sr, z);
      parentEl.insertBefore(d.slot, src);
    }

    src.classList.remove('is-dragging');
    src.classList.add('is-free-drag');
    src.style.position = 'absolute';
    src.style.left = d.fx + 'px';
    src.style.top = d.fy + 'px';
    src.style.width = d.w + 'px';
    src.style.margin = '0';
    src.style.maxWidth = 'none';
    src.style.pointerEvents = 'none';
    src.style.zIndex = '9999';

    d.x0 = d.fx;
    d.y0 = d.fy;
    prepareDrag(d);
    updateFreeDrag(o.x, o.y);
    return true;
  }

  // 起拖时占位已固定布局。只量一次兄弟元素，吸附与间距共用同一组未缩放坐标。
  function prepareDrag(d) {
    frame.classList.add('is-dragging-mode');
    resizeEl.classList.remove('is-on');
    handleEl.classList.remove('is-on');
    const z = d.zoom;
    const page = mount.querySelector('.lb-root-inner');
    const pageRect = page.getBoundingClientRect();
    d.page = page;
    d.pageWidth = page.clientWidth;
    for (const it of d.items || [d]) {
      const r = (it.el || d.srcEl).getBoundingClientRect();
      it.pageX = Math.round((r.left - pageRect.left) / z);
      it.pageY = Math.round((r.top - pageRect.top) / z);
      it.height = Math.round(r.height / z);
      it.parentHeight = it.parentEl.clientHeight;
    }
    const parent = d.parentEl;
    const pr = parent.getBoundingClientRect();
    const fr = frame.getBoundingClientRect();
    const left = pr.left + parent.clientLeft * z, top = pr.top + parent.clientTop * z;
    const pw = parent.clientWidth, ph = parent.clientHeight;
    const xs = [0, pw / 2, pw], ys = [0, ph / 2, ph];
    const siblings = [];
    for (const child of parent.children) {
      if (child === d.srcEl || !child.dataset.nodeId || d.groupSet?.has(child)) continue;
      const r = child.getBoundingClientRect();
      if (!r.width && !r.height) continue;
      const x = (r.left - left) / z, y = (r.top - top) / z;
      const w = r.width / z, h = r.height / z;
      siblings.push({ x, y, right: x + w, bottom: y + h });
      xs.push(x, x + w / 2, x + w);
      ys.push(y, y + h / 2, y + h);
    }
    d.geometry = { pw, ph, xs, ys, siblings, ox: (left - fr.left) / z, oy: (top - fr.top) / z,
      frameH: frame.clientHeight, h: d.srcEl.getBoundingClientRect().height / z };
  }

  function snapAxis(value, size, targets) {
    let delta = SNAP_PX + 1, line = null;
    for (const t of targets) {
      for (const offset of [0, size / 2, size]) {
        const diff = t - (value + offset);
        if (Math.abs(diff) <= SNAP_PX && Math.abs(diff) < Math.abs(delta)) {
          line = t;
          delta = diff;
        }
      }
    }
    return { value: line == null ? value : value + delta, line };
  }

  // 各轴只标注最近的一段净距。兄弟节点在另一轴有交集时优先参考它，否则参考父容器。
  function measureGaps(d) {
    const { pw, ph, h, siblings } = d.geometry;
    const x = d.fx, y = d.fy, right = x + d.w, bottom = y + h;
    let horizontal, vertical;
    function offer(axis, start, end, pos) {
      const length = Math.round(end - start);
      if (length <= 0) return;
      const gap = { axis, start, length, pos };
      if (axis === 'h' && (!horizontal || length < horizontal.length)) horizontal = gap;
      if (axis === 'v' && (!vertical || length < vertical.length)) vertical = gap;
    }
    for (const other of siblings) {
      const y1 = Math.max(y, other.y), y2 = Math.min(bottom, other.bottom);
      const x1 = Math.max(x, other.x), x2 = Math.min(right, other.right);
      if (y1 < y2) {
        offer('h', other.right, x, (y1 + y2) / 2);
        offer('h', right, other.x, (y1 + y2) / 2);
      }
      if (x1 < x2) {
        offer('v', other.bottom, y, (x1 + x2) / 2);
        offer('v', bottom, other.y, (x1 + x2) / 2);
      }
    }
    if (!horizontal && x >= 0 && right <= pw) {
      offer('h', 0, x, y + h / 2);
      offer('h', right, pw, y + h / 2);
    }
    if (!vertical && y >= 0 && bottom <= ph) {
      offer('v', 0, y, x + d.w / 2);
      offer('v', bottom, ph, x + d.w / 2);
    }
    return [horizontal, vertical].filter(Boolean);
  }

  function updateFreeDrag(x, y) {
    const d = state.drag;
    if (!d || d.mode !== 'free') return;
    const { pw, ph, ox, oy, xs, ys, h, frameH } = d.geometry;
    const fr = frame.getBoundingClientRect();
    const mode = d.altKey ? 'off' : state.snapMode;
    const nx = (x - d.grabDX - fr.left) / d.zoom - ox;
    const ny = (y - d.grabDY - fr.top) / d.zoom - oy;
    const snap = (n, size, targets) => mode === 'element' ? snapAxis(n, size, targets) :
      { value: mode === 'grid' ? Math.round(n / GRID_SNAP) * GRID_SNAP : n, line: null };
    const sx = snap(nx, d.w, xs), sy = snap(ny, h, ys);
    let dx = Math.round(sx.value) - d.x0, dy = Math.round(sy.value) - d.y0;
    // 组合只用一个位移量，任一成员触边时整个组一起停止。
    const items = d.items || [d];
    for (const it of items) {
      dx = clampRecX(it.pageX + dx, it.w, d.pageWidth) - it.pageX;
      dy = Math.max(0, Math.min(8000, it.pageY + dy)) - it.pageY;
    }
    d.pointerX = x;
    d.pointerY = y;
    d.fx = d.x0 + dx;
    d.fy = d.y0 + dy;
    for (const it of items) {
      it.fx = it.x0 + dx;
      it.fy = it.y0 + dy;
      (it.el || d.srcEl).style.transform = 'translate3d(' + dx + 'px,' + dy + 'px,0)';
    }
    frame.style.minHeight = Math.ceil(Math.max(frameH, oy + d.fy + h + 12)) + 'px';
    const lines = [];
    if (sx.line != null && Math.round(sx.value) === d.fx) lines.push(el('div', {
      class: 'snap-guide v', style: { left: ox + sx.line + 'px', top: oy + 'px', height: ph + 'px' },
    }));
    if (sy.line != null && Math.round(sy.value) === d.fy) lines.push(el('div', {
      class: 'snap-guide h', style: { left: ox + 'px', top: oy + sy.line + 'px', width: pw + 'px' },
    }));
    for (const gap of measureGaps(d)) {
      const horiz = gap.axis === 'h';
      const style = { left: ox + (horiz ? gap.start : gap.pos) + 'px',
        top: oy + (horiz ? gap.pos : gap.start) + 'px', [horiz ? 'width' : 'height']: gap.length + 'px' };
      lines.push(el('div', { class: 'gap-guide ' + gap.axis, style },
        el('span', { text: gap.length + ' px', style: { transform: 'scale(' + (1 / d.zoom) + ')' } })));
    }
    overlay.replaceChildren(...lines);
    d.pending = false;
  }

  /* 多选整组拖动：相对按下点整体平移，吸附以主选中元素为基准 */
  function startGroupDrag(p) {
    const scene = state.scene;
    const z = zoomFactor();
    const infos = selectionIds().map((id) => LB.findNode(scene, id)).filter((i) => i && !i.isRoot);
    const tops = infos.filter((i) => !infos.some((o) => o !== i && LB.isDescendantOf(o.node, i.node.id)));
    const items = [];
    for (const info of tops) {
      const elx = mount.querySelector('[data-node-id="' + info.node.id + '"]');
      if (!elx || !elx.parentElement) continue;
      const parentEl = elx.parentElement;
      const sr = elx.getBoundingClientRect();
      const pr = parentEl.getBoundingClientRect();
      const originX = pr.left + parentEl.clientLeft * z, originY = pr.top + parentEl.clientTop * z;
      const pw = parentEl.clientWidth;
      const wasFree = !!(info.node.props && info.node.props.free);
      const w = Math.max(24, Math.round(sr.width / z));
      let x0 = Math.round((sr.left - originX) / z), y0 = Math.round((sr.top - originY) / z);
      if (wasFree) { const rec = LB.resolveFree(info.node, state.breakpoint, pw); if (rec) { x0 = rec.x; y0 = rec.y; } }
      items.push({ id: info.node.id, info: info, el: elx, parentEl: parentEl, pw: pw, x0: x0, y0: y0, w: w, wasFree: wasFree, slot: null, fx: x0, fy: y0 });
    }
    if (items.length < 2) return false;
    for (const it of items) {
      if (!it.wasFree) { it.slot = makeSlot(it.parentEl, it.el.getBoundingClientRect(), z); it.parentEl.insertBefore(it.slot, it.el); }
      it.el.classList.remove('is-dragging');
      it.el.classList.add('is-free-drag', 'is-group-drag');
      it.el.style.position = 'absolute';
      it.el.style.left = it.x0 + 'px';
      it.el.style.top = it.y0 + 'px';
      it.el.style.width = it.w + 'px';
      it.el.style.margin = '0';
      it.el.style.maxWidth = 'none';
      it.el.style.pointerEvents = 'none';
      it.el.style.zIndex = '9999';
    }
    const anchor = items.find((it) => it.id === state.selectedId) || items[0];
    const ar = anchor.el.getBoundingClientRect();
    state.drag = {
      kind: 'group', mode: 'free', id: anchor.id, items: items, anchorId: anchor.id,
      srcEl: anchor.el, parentEl: anchor.parentEl, w: anchor.w,
      groupSet: new Set(items.map((i) => i.el)),
      zoom: z, altKey: !!p.altKey, x0: anchor.x0, y0: anchor.y0,
      grabDX: p.startX - ar.left, grabDY: p.startY - ar.top,
      pointerX: p.lastX, pointerY: p.lastY, fx: anchor.x0, fy: anchor.y0,
    };
    prepareDrag(state.drag);
    updateFreeDrag(p.lastX, p.lastY);
    kickAutoScroll();
    return true;
  }

  /* ---- 自动滚屏（拖到画布视口上下边缘时） ---- */
  function kickAutoScroll() {
    if (!scrollRaf) scrollRaf = requestAnimationFrame(autoScrollStep);
  }
  function stopAutoScroll() {
    if (scrollRaf) { cancelAnimationFrame(scrollRaf); scrollRaf = 0; }
  }
  function autoScrollStep() {
    scrollRaf = 0;
    const d = state.drag;
    if (!d) return;
    const r = viewport.getBoundingClientRect();
    const edge = 56;
    let v = 0;
    if (d.pointerY < r.top + edge) v = -Math.min(16, Math.ceil((r.top + edge - d.pointerY) / 4));
    else if (d.pointerY > r.bottom - edge) v = Math.min(16, Math.ceil((d.pointerY - (r.bottom - edge)) / 4));
    const before = viewport.scrollTop;
    viewport.scrollTop = before + v;
    const scrolled = viewport.scrollTop !== before;
    if (scrolled || d.pending) {
      if (d.mode === 'free') updateFreeDrag(d.pointerX, d.pointerY);
      else updateDropTarget(d.pointerX, d.pointerY);
    }
    if (scrolled) kickAutoScroll();
  }

  function finishDrag() {
    const d = state.drag;
    if (!d) return;
    if (d.pending) updateFreeDrag(d.pointerX, d.pointerY);
    state.drag = null;

    if (d.mode === 'free') {
      const items = d.items || [d];
      cleanupDrag(d);
      if (d.fx == null || items.every(it => it.fx === it.x0 && it.fy === it.y0)) {
        renderCanvas();
        return;
      }
      const pageRect = d.page.getBoundingClientRect();
      const ops = [];
      const ids = items.map(it => it.id);
      let nextZ = maxFreeZ(state.scene.root.id, ids) + 1;
      for (const it of items) {
        const info = LB.findNode(state.scene, it.id);
        if (!info || info.isRoot) continue;
        const parent = it.parentEl, rect = parent.getBoundingClientRect();
        const x = it.pageX + it.fx - it.x0, y = it.pageY + it.fy - it.y0;
        // 行内容器在移除占位后会收缩或重新居中。越界和重排都以实际落点为准。
        const shifted = Math.abs((rect.left - pageRect.left) / d.zoom + parent.clientLeft + it.fx - x) > 1 ||
          Math.abs((rect.top - pageRect.top) / d.zoom + parent.clientTop + it.fy - y) > 1;
        const canvas = info.parent !== state.scene.root && (parent === d.page || shifted ||
          it.fx < 0 || it.fy < 0 || it.fx + it.w > parent.clientWidth || it.fy + it.height > it.parentHeight);
        const pw = canvas ? d.pageWidth : parent.clientWidth;
        const cur = LB.resolveFree(info.node, state.breakpoint, pw);
        const z = cur?.z || Math.min(9999, Math.max(nextZ++, maxFreeZ(info.parent.id, ids) + 1));
        const rec = { x: canvas ? x : it.fx, y: canvas ? y : it.fy, w: it.w, z, canvas };
        ops.push({ op: 'update_props', id: it.id, patch: LB.freePatch(info.node, state.breakpoint, rec, pw) });
      }
      if (!ops.length || !commitOps(ops, '自由摆放')) renderCanvas();
      else if (ops.length > 1) toast('已移动 ' + ops.length + ' 个元素');
      return;
    }

    const drop = d.drop;
    cleanupDrag(d);
    if (!drop) return;
    if (d.kind === 'new') {
      const node = d.newNode || LB.createNode(d.kindName, {});
      if (drop.rec) Object.assign(node.props, LB.freePatch(node, state.breakpoint, drop.rec, drop.pw));
      if (commitOps([{ op: 'add_node', parentId: drop.containerId, index: drop.index, node: node }], '添加' + d.label)) {
        select(node.id);
      }
      return;
    }
    const info = LB.findNode(state.scene, d.id);
    if (!info || info.isRoot) return;
    if (info.parent.id === drop.containerId && info.index === drop.index) return; // 原地不动
    const label = nodeLabel(info.node);
    if (commitOps([{ op: 'move_node', id: d.id, parentId: drop.containerId, index: drop.index }], '移动' + label)) {
      toast('已移动' + label);
      revealSelection(d.id);
    }
  }

  /* ---- 排序模式的落点判定与插入指示线 ---- */
  // 自由模式从组件库拖入时直接预览最终落点。排序模式仍走原来的插入线。
  function previewInsert(d, x, y) {
    const page = $('.lb-root-inner', mount);
    const hit = document.elementFromPoint(x,y);
    if (!page || !hit || !frame.contains(hit)) {
      d.drop = null;
      d.preview?.remove();
      d.preview = null;
      d.ghostEl.style.visibility = '';
      return;
    }
    const pw = page.clientWidth, scale = zoomFactor(), rect = page.getBoundingClientRect();
    if (!d.preview) {
      d.newNode = LB.createNode(d.kindName,{});
      const n = d.newNode, auto = ['Button','Badge','Heading','Logo'].includes(n.type);
      d.preview = buildNodeEl(n);
      const limit = {Grid:760, Stack:420, Image:320, Input:280, Divider:320}[n.type] || 340;
      Object.assign(d.preview.style, {position:'absolute', margin:'0', pointerEvents:'none', opacity:'.8', left:'0', top:'0',
        width:auto?'max-content':Math.min(pw,limit)+'px',maxWidth:pw+'px', zIndex:9999});
      page.appendChild(d.preview);
      d.insertZ = Math.min(9999,maxFreeZ(state.scene.root.id, [])+1);
      d.ghostEl.style.visibility = 'hidden';
    }
    const w = d.preview.offsetWidth, h = d.preview.offsetHeight;
    const round = n => state.snapMode==='grid' && !d.altKey ? Math.round(n/GRID_SNAP)*GRID_SNAP : Math.round(n);
    const left = Math.max(0,Math.min(pw-w,round((x-rect.left)/scale-w/2)));
    const top = Math.max(0,Math.min(8000,round((y-rect.top)/scale-h/2)));
    d.preview.style.transform = 'translate3d('+left+'px,'+top+'px,0)';
    d.drop = { containerId:state.scene.root.id, index:state.scene.root.children.length, pw,
      rec:{ x:left, y:top, w, z:d.insertZ } };
  }

  function updateDropTarget(x, y) {
    const d = state.drag;
    if (!d || d.mode === 'free') return;
    const scene = state.scene;
    if (d.kind === 'new' && state.placeMode === 'free') return previewInsert(d,x,y);
    const els = document.elementsFromPoint(x, y);
    let hitEl = null;
    for (const e of els) {
      if (!mount.contains(e)) continue;
      const ne = e.closest ? e.closest('[data-node-id]') : null;
      if (ne && mount.contains(ne)) { hitEl = ne; break; }
    }
    if (!hitEl) { d.drop = null; clearDropUI(); return; }

    const hitId = hitEl.getAttribute('data-node-id');
    let dragInfo = null;
    if (d.kind === 'move') {
      if (hitId === d.id) { d.drop = null; clearDropUI(); return; }
      dragInfo = LB.findNode(scene, d.id);
      if (!dragInfo) { d.drop = null; clearDropUI(); return; }
      if (LB.isDescendantOf(dragInfo.node, hitId)) { d.drop = null; clearDropUI(); return; }
    }

    let containerId = null;

    // 1) 拖动已有元素时：指针落在同级兄弟（或其后代）上 → 优先在父容器内重排
    if (d.kind === 'move' && dragInfo && dragInfo.parent) {
      const parentId = dragInfo.parent.id;
      let cur = LB.findNode(scene, hitId);
      while (cur) {
        if (cur.parent && cur.parent.id === parentId) { containerId = parentId; break; }
        cur = cur.parent ? LB.findNode(scene, cur.parent.id) : null;
      }
    }

    // 2) 否则取指针下方最近的可放容器（跳过被拖动节点及其子树）
    if (!containerId) {
      let cEl = hitEl.closest ? hitEl.closest('[data-container-id]') : null;
      while (cEl && mount.contains(cEl)) {
        const cid = cEl.getAttribute('data-container-id');
        let bad = false;
        if (d.kind === 'move' && dragInfo) {
          bad = cid === d.id || LB.isDescendantOf(dragInfo.node, cid);
        }
        if (!bad) {
          const cInfo = LB.findNode(scene, cid);
          if (cInfo && LB.isContainer(cInfo.node)) { containerId = cid; break; }
        }
        cEl = cEl.parentElement ? cEl.parentElement.closest('[data-container-id]') : null;
      }
    }

    if (!containerId) { d.drop = null; clearDropUI(); return; }

    const cInfo = LB.findNode(scene, containerId);
    const cEl = containerDom(containerId);
    if (!cInfo || !LB.isContainer(cInfo.node) || !cEl) { d.drop = null; clearDropUI(); return; }

    const cNode = cInfo.node;
    const excludeId = d.kind === 'move' ? d.id : null;
    const kids = Array.from(cEl.children).filter((elc) => {
      const id = elc.getAttribute('data-node-id');
      return id && id !== excludeId;
    });
    const isGrid = cNode.type === 'Grid';
    const isRow = cNode.type === 'Stack' && (cNode.props.direction || 'col') === 'row';

    let index = kids.length;
    if (kids.length) {
      if (isGrid) {
        const rows = [];
        for (const k of kids) {
          const r = k.getBoundingClientRect();
          let row = rows.find((rw) => Math.abs(rw.top - r.top) < 12);
          if (!row) { row = { top: r.top, bottom: r.bottom, kids: [] }; rows.push(row); }
          row.kids.push(k);
          row.bottom = Math.max(row.bottom, r.bottom);
        }
        rows.sort((a, b) => a.top - b.top);
        for (const rw of rows) {
          if (y < rw.top) { index = kids.indexOf(rw.kids[0]); break; }
          if (y <= rw.bottom) {
            let idxInRow = rw.kids.length;
            for (let j = 0; j < rw.kids.length; j++) {
              const kr = rw.kids[j].getBoundingClientRect();
              if (x < kr.left + kr.width / 2) { idxInRow = j; break; }
            }
            index = kids.indexOf(rw.kids[0]) + idxInRow;
            break;
          }
        }
      } else if (isRow) {
        for (let j = 0; j < kids.length; j++) {
          const r = kids[j].getBoundingClientRect();
          if (x < r.left + r.width / 2) { index = j; break; }
        }
      } else {
        for (let j = 0; j < kids.length; j++) {
          const r = kids[j].getBoundingClientRect();
          if (y < r.top + r.height / 2) { index = j; break; }
        }
      }
    }

    // 隐藏节点不在 DOM 中，插入位必须映射回场景树的完整子节点顺序。
    const full = (cNode.children || []).filter((n) => n.id !== excludeId);
    const targetIndex = index < kids.length ? full.findIndex((n) => n.id === kids[index].dataset.nodeId) : full.length;
    d.drop = { containerId: containerId, index: targetIndex };
    drawDropIndicator(cEl, kids, index, isGrid, isRow);
  }

  function drawDropIndicator(cEl, kids, index, isGrid, isRow) {
    overlay.replaceChildren();
    $$('.is-drop-target', mount).forEach((n) => n.classList.remove('is-drop-target'));
    cEl.classList.add('is-drop-target');

    const frameRect = frame.getBoundingClientRect();
    const cRect = cEl.getBoundingClientRect();

    if (!kids.length) {
      const box = el('div', { class: 'drop-box', style: {
        left: (cRect.left - frameRect.left + 4) + 'px',
        top: (cRect.top - frameRect.top + 4) + 'px',
        width: Math.max(0, cRect.width - 8) + 'px',
        height: Math.max(0, cRect.height - 8) + 'px',
      } });
      overlay.appendChild(box);
      return;
    }

    const vertical = isRow || isGrid;
    let left, top, width, height;
    if (vertical) {
      let r;
      if (index < kids.length) { r = kids[index].getBoundingClientRect(); left = r.left - 3; }
      else { r = kids[kids.length - 1].getBoundingClientRect(); left = r.right + 3; }
      top = r.top; height = r.height; width = 3;
    } else {
      let r;
      if (index < kids.length) { r = kids[index].getBoundingClientRect(); top = r.top - 3; }
      else { r = kids[kids.length - 1].getBoundingClientRect(); top = r.bottom + 3; }
      left = r.left; width = r.width; height = 3;
    }
    const line = el('div', {
      class: 'drop-line ' + (vertical ? 'v' : 'h'),
      style: {
        left: (left - frameRect.left) + 'px',
        top: (top - frameRect.top) + 'px',
        width: Math.max(2, width) + 'px',
        height: Math.max(2, height) + 'px',
      },
    });
    overlay.appendChild(line);
  }

  /* ---- 指针输入：鼠标/触控笔按住即拖；触摸轻点选中、长按拖动、滑动滚屏（带惯性） ---- */
  function cancelInertia() {
    if (inertiaRaf) { cancelAnimationFrame(inertiaRaf); inertiaRaf = 0; }
  }
  function startInertia(v) {
    cancelInertia();
    if (!isFinite(v)) return;
    v = Math.max(-2.6, Math.min(2.6, v));
    if (Math.abs(v) < 0.08) return;
    let last = performance.now();
    const step = (now) => {
      const dt = Math.min(34, Math.max(1, now - last));
      last = now;
      const before = viewport.scrollTop;
      viewport.scrollTop = before - v * dt;
      const moved = before - viewport.scrollTop;
      if (Math.abs(moved) < 0.3) { inertiaRaf = 0; return; }
      v *= Math.pow(0.945, dt / 16);
      if (Math.abs(v) < 0.03) { inertiaRaf = 0; return; }
      inertiaRaf = requestAnimationFrame(step);
    };
    inertiaRaf = requestAnimationFrame(step);
  }

  function beginLongPress(p) {
    if (ptr !== p || p.moved || !p.nodeId) return;
    const id = p.dragId || p.nodeId;
    if (id === state.scene.root.id) { select(p.nodeId); return; }
    p.dragging = true;
    if (state.multi.length && selectionIds().includes(p.nodeId) && state.placeMode === 'free' && startGroupDrag(p)) return;
    if (id !== p.nodeId) {
      const selInfo = LB.findNode(state.scene, id);
      if (selInfo) toast('整块拖动「' + nodeLabel(selInfo.node) + '」', 'info');
    }
    startDrag({ id: id, x: p.lastX, y: p.lastY, startX: p.startX, startY: p.startY });
    if (state.drag && navigator.vibrate) { try { navigator.vibrate(12); } catch (e) { /* ignore */ } }
  }

  function onPointerDown(e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    let target = e.target;
    // 鼠标按下会阻止浏览器默认聚焦，切换选区前先提交属性输入框的编辑。
    if (propsBody.contains(document.activeElement) || document.activeElement === cmdInput) document.activeElement.blur();
    if (state.editing) {
      if (target && target.closest && target.closest('[contenteditable="true"]')) return; // 正在原位改字：把光标放进去
      const ed = state.editing;
      ed.commit(); // 点到别处：先提交改字（会重绘画布）
      target = document.elementFromPoint(e.clientX, e.clientY) || target;
    }
    if (target && target.closest && target.closest('.resize-handles')) return; // 宽度缩放手柄自己处理
    const isTouch = e.pointerType === 'touch';
    if (isTouch) {
      // 双指：缩放画布（放弃单指拖动 / 滚屏）
      if (pinchTouches.has(e.pointerId)) pinchTouches.delete(e.pointerId);
      pinchTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinchTouches.size >= 2) {
        if (ptr) { if (ptr.timer) clearTimeout(ptr.timer); ptr = null; }
        if (state.drag) cancelDrag();
        const pts = Array.from(pinchTouches.values());
        if (pinchTouches.size === 2) state.pinch = { d0: Math.max(1, Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y)), z0: state.zoom };
        return;
      }
    }
    if (state.drag || ptr || state.sheet) return;
    if (isModalOpen()) return;
    const handleHit = target && target.closest ? target.closest('.drag-handle') : null;
    const nodeEl = handleHit ? null : findNodeEl(target);
    if (handleHit) {
      const info = LB.findNode(state.scene, state.selectedId);
      if (!info || info.isRoot) return;
    }
    if (!handleHit && !nodeEl) {
      // 空白处：触摸可以从这里开始滑动滚屏；鼠标点空白则退出多选回到页面
      if (isTouch) {
        cancelInertia();
        ptr = {
          pointerId: e.pointerId, type: 'touch', nodeId: null, handle: false,
          startX: e.clientX, startY: e.clientY, lastX: e.clientX, lastY: e.clientY,
          startTop: viewport.scrollTop, startLeft: viewport.scrollLeft, moved: false, dragging: false, timer: 0,
          samples: [{ t: performance.now(), y: e.clientY }],
        };
      } else if (state.selectedId !== state.scene.root.id) {
        select(state.scene.root.id);
      }
      return;
    }
    e.preventDefault();
    cancelInertia();
    clearHover();
    const nodeId = handleHit ? state.selectedId : nodeEl.getAttribute('data-node-id');
    const dragId = handleHit ? nodeId : dragTargetFor(nodeId);
    let keepMulti = false;
    if (!isTouch && !handleHit) {
      if (e.shiftKey) { toggleMultiSelect(nodeId); return; } // Shift+点击：多选开关
      const sel = selectionIds();
      keepMulti = sel.length > 1 && sel.indexOf(nodeId) >= 0;
      if (!keepMulti) select(nodeId); // 鼠标按下即选中（桌面习惯）
    }

    const p = {
      pointerId: e.pointerId,
      type: e.pointerType || 'mouse',
      nodeId: nodeId,
      handle: !!handleHit,
      keepMulti: keepMulti, dragId,
      startX: e.clientX, startY: e.clientY,
      lastX: e.clientX, lastY: e.clientY,
      startTop: viewport.scrollTop, startLeft: viewport.scrollLeft,
      moved: false, dragging: false, timer: 0,
      samples: [{ t: performance.now(), y: e.clientY }],
    };
    if (isTouch && !p.handle && p.nodeId && p.nodeId !== state.scene.root.id) {
      p.timer = setTimeout(() => {
        p.timer = 0;
        if (ptr === p && !p.moved) beginLongPress(p);
      }, LONG_PRESS_MS);
    }
    ptr = p;
  }

  function onPointerMove(e) {
    if (e.pointerType === 'touch' && pinchTouches.has(e.pointerId)) {
      pinchTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (state.pinch && pinchTouches.size >= 2) {
        const pts = Array.from(pinchTouches.values());
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        setZoom(state.pinch.z0 * dist / state.pinch.d0);
        if (e.cancelable) e.preventDefault();
        return;
      }
    }
    const p = ptr;
    if (!p || e.pointerId !== p.pointerId) { onHoverMove(e); return; }
    p.lastX = e.clientX;
    p.lastY = e.clientY;
    p.altKey = !!e.altKey;
    const dx = e.clientX - p.startX;
    const dy = e.clientY - p.startY;

    if (p.dragging) {
      if (e.cancelable) e.preventDefault();
      const d = state.drag;
      if (!d) return;
      d.altKey = !!e.altKey;
      d.pointerX = e.clientX;
      d.pointerY = e.clientY;
      if (d.mode === 'free') {
        d.pending = true;
      } else {
        positionGhost(e.clientX, e.clientY);
        updateDropTarget(e.clientX, e.clientY);
      }
      kickAutoScroll();
      return;
    }

    if (p.type === 'touch') {
      const dist2 = dx * dx + dy * dy;
      if (p.handle) {
        if (dist2 <= 4) return;
        const info = LB.findNode(state.scene, state.selectedId);
        if (!info || info.isRoot) { ptr = null; return; }
        p.moved = true;
        p.dragging = true;
        if (e.cancelable) e.preventDefault();
        startDrag({ id: state.selectedId, x: e.clientX, y: e.clientY, startX: p.startX, startY: p.startY });
        if (state.drag && navigator.vibrate) { try { navigator.vibrate(12); } catch (err) { /* ignore */ } }
        return;
      }
      if (!p.moved) {
        if (dist2 <= DRAG_SLOP * DRAG_SLOP) return;
        p.moved = true;
        if (p.timer) { clearTimeout(p.timer); p.timer = 0; }
      }
      if (e.cancelable) e.preventDefault();
      viewport.scrollTop = p.startTop - dy;
      viewport.scrollLeft = p.startLeft - dx;
      p.samples.push({ t: performance.now(), y: e.clientY });
      while (p.samples.length > 6) p.samples.shift();
      return;
    }

    // 鼠标 / 触控笔
    if (dx * dx + dy * dy < (p.handle ? 4 : 25)) return;
    p.moved = true;
    p.dragging = true;
    const sel = selectionIds();
    if (!p.handle && sel.length > 1 && sel.indexOf(p.nodeId) >= 0 && state.placeMode === 'free') {
      if (startGroupDrag(p)) return; // 多选整组拖动（保持相对位置）
    }
    const targetId = p.dragId || p.nodeId;
    if (targetId === state.scene.root.id) return;
    startDrag({ id: targetId, altKey: e.altKey, x: e.clientX, y: e.clientY, startX: p.startX, startY: p.startY });
  }

  function onPointerUp(e) {
    if (e.pointerType === 'touch') {
      pinchTouches.delete(e.pointerId);
      if (pinchTouches.size < 2) state.pinch = null;
    }
    const p = ptr;
    if (!p || e.pointerId !== p.pointerId) return;
    if (p.timer) { clearTimeout(p.timer); p.timer = 0; }
    ptr = null;
    if (p.dragging) {
      if (state.drag?.mode === 'free') {
        state.drag.pointerX = e.clientX;
        state.drag.pointerY = e.clientY;
        state.drag.pending = true;
      }
      finishDrag();
      return;
    }
    if (p.type === 'touch') {
      if (!p.moved) {
        if (!p.handle && p.nodeId) {
          const now = performance.now();
          const last = state.lastTap;
          select(p.nodeId);
          if (last && last.id === p.nodeId && now - last.t < 360 && p.nodeId !== state.scene.root.id) {
            state.lastTap = null;
            startInlineEdit(p.nodeId);
            return;
          }
          state.lastTap = { id: p.nodeId, t: now };
        }
        return;
      }
      const s = p.samples;
      if (s.length >= 2) {
        const a = s[0], b = s[s.length - 1];
        const dt = b.t - a.t;
        if (dt > 0 && dt < 220) startInertia((b.y - a.y) / dt);
      }
      return;
    }
    // 鼠标：在多选集合里单击（未拖动）→ 收拢为只选中它
    if (!p.moved && p.keepMulti && p.nodeId) select(p.nodeId);
  }

  function onPointerCancel(e) {
    if (e && e.pointerType === 'touch') {
      pinchTouches.delete(e.pointerId);
      if (pinchTouches.size < 2) state.pinch = null;
    }
    const p = ptr;
    if (!p || (e && e.pointerId !== p.pointerId)) return;
    if (p.timer) clearTimeout(p.timer);
    ptr = null;
    if (p.dragging || state.drag) cancelDrag();
  }

  /* ---- 拖动宽度手柄：只改宽度（左柄同时改 x），松手合并成一条历史 ---- */
  function startResize(e, dir) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (state.drag || state.resize || isModalOpen() || protectedBy(state.selectedId)) return;
    const info = LB.findNode(state.scene, state.selectedId);
    if (!info || info.isRoot || !(info.node.props && info.node.props.free)) return;
    const elx = mount.querySelector('[data-node-id="' + info.node.id + '"]');
    const parentEl = elx && elx.parentElement;
    if (!elx || !parentEl) return;
    e.preventDefault();
    e.stopPropagation();
    const z = zoomFactor();
    const pw = parentEl.clientWidth;
    const rec = LB.resolveFree(info.node, state.breakpoint, pw) || { x: 0, y: 0, w: Math.round(elx.getBoundingClientRect().width / z), z: 1 };
    state.resize = {
      id: info.node.id, dir: dir, pointerId: e.pointerId, el: elx, parentEl: parentEl, pw: pw, zoom: z,
      startX: e.clientX, x0: rec.x, y0: rec.y, w0: rec.w || Math.round(elx.getBoundingClientRect().width / z),
      z0: rec.z || info.node.props.z || 1, fx: rec.x, fw: rec.w || Math.round(elx.getBoundingClientRect().width / z),
    };
    updateHandle();
    updateResizeHandles();
    const rs = state.resize;
    const move = (ev) => {
      if (ev.pointerId !== rs.pointerId) return;
      if (ev.cancelable) ev.preventDefault();
      const dx = (ev.clientX - rs.startX) / rs.zoom;
      let x = rs.x0, w = rs.w0;
      if (rs.dir === 'e') {
        w = Math.max(40, Math.min(rs.w0 + dx, Math.max(40, rs.pw - rs.x0)));
      } else {
        const maxX = rs.x0 + rs.w0 - 40;
        x = Math.max(0, Math.min(maxX, rs.x0 + dx));
        w = rs.w0 - (x - rs.x0);
        if (w > rs.pw - x) w = rs.pw - x;
      }
      rs.fx = Math.round(x);
      rs.fw = Math.max(40, Math.round(w));
      rs.el.style.left = rs.fx + 'px';
      rs.el.style.width = rs.fw + 'px';
      scheduleResizeHandles();
    };
    const cleanup = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancel);
      window.removeEventListener('blur', cancel);
      state.resize = null;
    };
    const up = (ev) => {
      if (ev.pointerId !== rs.pointerId) return;
      cleanup();
      const cur = LB.findNode(state.scene, rs.id);
      if (!cur) { renderCanvas(); return; }
      if (rs.fx === rs.x0 && rs.fw === rs.w0) { renderCanvas(); scheduleHandle(); return; }
      const patch = LB.freePatch(cur.node, state.breakpoint, { x: rs.fx, y: rs.y0, w: rs.fw, z: rs.z0 }, rs.pw);
      if (commitOps([{ op: 'update_props', id: rs.id, patch: patch }], '调整宽度')) {
        toast('已把' + nodeLabel(cur.node) + '宽度调整为 ' + rs.fw + 'px');
      } else {
        renderCanvas();
      }
    };
    const cancel = (ev) => {
      if (ev && ev.pointerId != null && ev.pointerId !== rs.pointerId) return;
      cleanup();
      renderCanvas();
    };
    window.addEventListener('pointermove', move, { passive: false });
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel);
    window.addEventListener('blur', cancel);
  }

  /* ---- 从组件栏拖入画布（点击则添加到选中容器） ---- */
  function onPalettePointerDown(e, item) {
    if (e.button !== 0 || state.drag || isModalOpen()) return;
    e.preventDefault();
    const pd = { pointerId: e.pointerId, item: item, startX: e.clientX, startY: e.clientY, active: false };

    const move = (ev) => {
      if (ev.pointerId !== pd.pointerId) return;
      if (!pd.active) {
        const dx = ev.clientX - pd.startX, dy = ev.clientY - pd.startY;
        if (dx * dx + dy * dy < 36) return;
        pd.active = true;
        cancelInertia();
        if (isNarrow()) closePanels();
        state.drag = {
          kind: 'new', kindName: item.kind, label: item.label, icon: item.icon,
          mode: 'flow', drop: null, ghostEl: null,
          pointerX: ev.clientX, pointerY: ev.clientY,
        };
        makeGhost(state.drag);
        positionGhost(ev.clientX, ev.clientY);
      }
      if (ev.cancelable) ev.preventDefault();
      const d = state.drag;
      if (!d) return;
      d.altKey = ev.altKey;
      d.pointerX = ev.clientX;
      d.pointerY = ev.clientY;
      positionGhost(ev.clientX, ev.clientY);
      updateDropTarget(ev.clientX, ev.clientY);
    };
    const cleanupPalette = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancel);
    };
    const up = (ev) => {
      if (ev.pointerId !== pd.pointerId) return;
      cleanupPalette();
      if (!pd.active) {
        if (isNarrow()) closePanels();
        addNodeFromPalette(item.kind, item.label);
        return;
      }
      updateDropTarget(ev.clientX,ev.clientY);
      finishDrag();
    };
    const cancel = (ev) => {
      if (ev.pointerId !== pd.pointerId) return;
      cleanupPalette();
      if (state.drag) cancelDrag();
    };
    window.addEventListener('pointermove', move, { passive: false });
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel);
  }

  function addNodeFromPalette(kind, label) {
    const scene = state.scene;
    const sel = LB.findNode(scene, state.selectedId) || LB.findNode(scene, scene.root.id);
    let parentId;
    let index;
    if (sel.isRoot) {
      parentId = sel.node.id;
      index = (sel.node.children || []).length;
    } else if (LB.isContainer(sel.node)) {
      parentId = sel.node.id;
      index = (sel.node.children || []).length;
    } else {
      parentId = sel.parent.id;
      index = sel.index + 1;
    }
    let node;
    try { node = LB.createNode(kind, {}); } catch (err) { toast(err.message, 'error'); return; }
    if (commitOps([{ op: 'add_node', parentId: parentId, index: index, node: node }], '添加' + label)) {
      select(node.id);
      revealSelection(node.id);
      toast('已添加' + label);
    }
  }

  /* ====================================================================== *
   * 6. 左侧：组件栏 / 模板 / 主题 / API 入口
   * ====================================================================== */
  function buildPalette() {
    paletteWrap.replaceChildren();
    for (const item of PALETTE) {
      const b = el('div', {
        class: 'palette-item', role: 'button', tabindex: 0,
        onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); addNodeFromPalette(item.kind, item.label); closePanels(); } },
        title: '点击添加到选中容器，或直接拖进画布',
        html: '<span class="pi-icon">' + svgIcon(item.icon, 17) + '</span><span class="pi-label">' + esc(item.label) + '</span>',
      });
      b.addEventListener('pointerdown', (e) => onPalettePointerDown(e, item));
      paletteWrap.appendChild(b);
    }
  }

  function buildTemplates() {
    templatesWrap.replaceChildren();
    for (const t of LB.TEMPLATES) {
      const b = el('button', {
        type: 'button',
        class: 'tpl-item',
        html: '<span class="tpl-prev">' + (TEMPLATE_PREVIEWS[t.id] || '<img alt="" src="' + LB.artwork(t.id) + '">') + '</span>' +
          '<span class="tpl-text"><span class="tpl-name">' + esc(t.name) + '</span><span class="tpl-desc">' + esc(t.desc) + '</span></span>',
      });
      b.addEventListener('click', () => loadTemplate(t.id));
      templatesWrap.appendChild(b);
    }
  }

  function buildSuggestions() {
    const wrap = $('#cmdSuggest');
    wrap.replaceChildren();
    for (const s of SUGGESTIONS) {
      const b = el('button', { type: 'button', class: 'sug-chip', text: s });
      b.addEventListener('click', async () => {
        cmdInput.value = s;
        const ok = await runCommand(s);
        finishCommand(ok,s);
      });
      wrap.appendChild(b);
    }
  }

  function loadTemplate(id) {
    const tpl = LB.TEMPLATES.find((t) => t.id === id);
    let next;
    try { next = LB.buildTemplate(id); } catch (err) { toast(err.message, 'error'); return; }
    state.selectedId = next.root.id;
    commitScene(next, '载入模板：' + (tpl ? tpl.name : id));
    if (isNarrow()) closePanels();
    try { viewport.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { viewport.scrollTop = 0; }
    toast('已载入「' + (tpl ? tpl.name : id) + '」');
  }

  function renderThemePanel() {
    themeWrap.replaceChildren();
    const theme = state.scene.theme;
    const setTheme = (patch, label) => { commitOps([{ op: 'set_theme', patch: patch }], label); };

    const swatches = el('div', { class: 'swatches' });
    for (const key of Object.keys(LB.ACCENTS)) {
      const b = el('button', { type: 'button', class: 'swatch' + (theme.accent === key ? ' is-active' : ''), title: '主题色 · ' + LB.ACCENTS[key].label });
      b.style.background = LB.ACCENTS[key].light.accent;
      b.addEventListener('click', () => {
        if (state.scene.theme.accent !== key) setTheme({ accent: key }, '切换主题色');
      });
      swatches.appendChild(b);
    }
    themeWrap.appendChild(el('div', { class: 'theme-row' }, el('span', { class: 'theme-label', text: '主题色' }), swatches));
    themeWrap.appendChild(el('div', { class: 'theme-row' },
      el('span', { class: 'theme-label', text: '明暗' }),
      segmented(theme.mode, [{ value: 'light', label: '浅色' }, { value: 'dark', label: '深色' }], (v) => setTheme({ mode: v }, '切换明暗'))
    ));
    themeWrap.appendChild(el('div', { class: 'theme-row' },
      el('span', { class: 'theme-label', text: '圆角' }),
      segmented(theme.radius, [{ value: 'sm', label: '小' }, { value: 'md', label: '中' }, { value: 'lg', label: '大' }], (v) => setTheme({ radius: v }, '调整圆角'))
    ));
    themeWrap.appendChild(el('div', { class: 'theme-row' },
      el('span', { class: 'theme-label', text: '字体' }),
      segmented(theme.font, [{ value: 'sans', label: '现代' }, { value: 'serif', label: '衬线' }], (v) => setTheme({ font: v }, '切换字体'))
    ));
  }

  /* ====================================================================== *
   * 6.5 画布缩放 / 断点面板 / 吸附与长按偏好 / 草稿 / 导入 / 原位改字
   * ====================================================================== */
  const BP_NAMES = { desktop: '桌面', tablet: '平板', mobile: '手机' };

  function setSnapMode(mode) {
    if (['element', 'grid', 'off'].indexOf(mode) < 0) return;
    state.snapMode = mode;
    try { localStorage.setItem(SNAP_KEY, mode); } catch (e) { /* ignore */ }
    toast({ element: '吸附方式：靠近元素或容器边缘时自动对齐', grid: '吸附方式：按 8px 网格对齐', off: '吸附方式：已关闭（拖动时仍可按住 Alt）' }[mode]);
    renderProps();
  }

  function setGrabMode(mode) {
    if (['block', 'inner'].indexOf(mode) < 0) return;
    state.grabMode = mode;
    try { localStorage.setItem(GRAB_KEY, mode); } catch (e) { /* ignore */ }
    toast(mode === 'block' ? '长按选中容器内部：拖的是整块容器' : '长按选中容器内部：只拖按到的那个元素');
    renderProps();
  }

  /* 缩放用 transform: scale 实现（不改变布局宽度，自由坐标保持等比）；放大且会超出可视区时从左上生长便于横向滚动，其余情况居中缩放 */
  function applyZoomFrame() {
    const cs = getComputedStyle(viewport);
    const avail = viewport.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    state.fit = fitDevice(frame, Math.max(0, avail), state.breakpoint);
    const z = state.zoom;
    frame.style.transform = 'scale(' + z + ')';
    frame.style.transformOrigin = z > 1 && frame.offsetWidth * zoomFactor() > avail + 2 ? '0 0' : '50% 0';
    if (zoomLabel) {
      zoomLabel.textContent = Math.round(zoomFactor() * 100) + '%';
      zoomLabel.title = state.fit < 1 ? '点击恢复为适合窗口的大小' : '点击重置为 100%';
    }
  }

  function setZoom(z) {
    if (state.drag || state.resize) return;
    z = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, Math.round((Number(z) || 1) * 100) / 100));
    state.zoom = z;
    frame.style.minHeight='';
    applyZoomFrame();
    updateWidthLabel();
    applyFreeLayout();
    updateFreeContainers();
    scheduleHandle();
  }
  function zoomBy(delta) { setZoom((state.zoom || 1) + delta); }
  function resetZoom() { setZoom(1); }

  /* 按住 Ctrl/⌘ 滚轮缩放；拖动中滚轮照常滚动视口，并在滚动后同步更新落点 */
  function onCanvasWheel(e) {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      if (state.drag || state.resize) return;
      zoomBy(e.deltaY < 0 ? 0.1 : -0.1);
      return;
    }
    const d = state.drag;
    if (d && d.mode === 'free') {
      d.pending = true;
      kickAutoScroll();
    }
  }

  function renderBpPanel() {
    if (!bpPanel) return;
    bpPanel.replaceChildren();
    const seg = segmented(state.breakpoint, [
      { value: 'desktop', label: '桌面' }, { value: 'tablet', label: '平板 768' }, { value: 'mobile', label: '手机 390' },
    ], setBreakpoint);
    seg.classList.add('bp-panel-seg');
    bpPanel.append(seg, el('div', { class: 'panel-tip', text: '每种设备独立保存位置。可以拖出原容器，也可以取消自由定位恢复排版。' }));
  }

  /* ---- 草稿（本机保存点，最多 10 份） ---- */
  function countNodes(node) {
    let n = 1;
    const kids = (node && node.children) || [];
    for (const c of kids) n += countNodes(c);
    return n;
  }
  function fmtDraftTime(ts) {
    const d = new Date(ts || Date.now());
    const p = (n) => (n < 10 ? '0' + n : String(n));
    return p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }
  function loadDrafts() {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (!raw) return [];
      const list = JSON.parse(raw);
      if (!Array.isArray(list)) return [];
      return list.filter((d) => d && typeof d.id === 'string' && d.scene && LB.validateScene(d.scene).length === 0);
    } catch (e) { return []; }
  }
  function persistDrafts(list) {
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify(list)); return true; } catch (e) {
      toast('保存草稿失败：本地存储空间不足或被浏览器禁用', 'error');
      return false;
    }
  }
  function renderDraftList() {
    if (!draftList) return;
    draftList.replaceChildren();
    draftList.appendChild(el('div', { class: 'draft-item is-auto' },
      el('div', { class: 'draft-meta' },
        el('span', { class: 'draft-name', text: '当前自动保存' }),
        el('span', { class: 'draft-time', text: '每次修改自动存 · ' + countNodes(state.scene.root) + ' 个元素' })
      )
    ));
    const list = loadDrafts();
    if (!list.length) {
      draftList.appendChild(el('div', { class: 'draft-empty', text: '还没有草稿：点上面按钮把当前布局存一份，之后可随时切回。' }));
      return;
    }
    for (const d of list) {
      const loadBtn = el('button', { type: 'button', class: 'draft-btn is-primary', text: '载入' });
      loadBtn.addEventListener('click', () => loadDraft(d.id));
      const delBtn = el('button', { type: 'button', class: 'draft-btn is-del', text: '删除' });
      delBtn.addEventListener('click', () => deleteDraft(d.id));
      draftList.appendChild(el('div', { class: 'draft-item', 'data-draft-id': d.id },
        el('div', { class: 'draft-meta' },
          el('span', { class: 'draft-name', text: d.name || '草稿' }),
          el('span', { class: 'draft-time', text: fmtDraftTime(d.time) + ' · ' + (d.count || countNodes(d.scene.root)) + ' 个元素' })
        ),
        el('div', { class: 'draft-btns' }, loadBtn, delBtn)
      ));
    }
  }
  function saveDraft() {
    const list = loadDrafts();
    const ts = Date.now();
    const item = {
      id: 'd' + ts.toString(36) + Math.floor(Math.random() * 1296).toString(36),
      name: '草稿 ' + fmtDraftTime(ts), time: ts, count: countNodes(state.scene.root), scene: cloneScene(state.scene),
    };
    list.unshift(item);
    let dropped = 0;
    while (list.length > MAX_DRAFTS) { list.pop(); dropped++; }
    if (!persistDrafts(list)) return;
    renderDraftList();
    toast(dropped ? '已保存草稿（最多保留 ' + MAX_DRAFTS + ' 份，最旧的一份已移除）' : '已保存草稿「' + item.name + '」，可在下方列表随时载入');
  }
  function loadDraft(id) {
    const list = loadDrafts();
    const item = list.filter((d) => d.id === id)[0];
    if (!item) { toast('这份草稿已不存在', 'warn'); renderDraftList(); return; }
    const next = cloneScene(item.scene);
    const errs = LB.validateScene(next);
    if (errs.length) { toast('草稿内容无法通过校验：' + errs[0], 'error'); return; }
    state.multi = [];
    state.selectedId = next.root.id;
    commitScene(next, '载入草稿');
    try { viewport.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { viewport.scrollTop = 0; }
    if (isNarrow()) closePanels();
    toast('已载入「' + (item.name || '草稿') + '」，可撤销回载入前的状态');
  }
  function deleteDraft(id) {
    const list = loadDrafts();
    const next = list.filter((d) => d.id !== id);
    if (next.length === list.length) return;
    if (!persistDrafts(next)) return;
    renderDraftList();
    toast('已删除草稿');
  }

  /* ---- 恢复默认 / 清空 / 导入 scene.json ---- */
  function resetToDefault() {
    let next;
    try { next = LB.buildTemplate('portfolio'); } catch (err) { toast('恢复失败：' + err.message, 'error'); return; }
    state.multi = [];
    state.selectedId = next.root.id;
    commitScene(next, '恢复默认模板');
    try { viewport.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { viewport.scrollTop = 0; }
    if (isNarrow()) closePanels();
    toast('已恢复默认的作品集模板（可撤销）');
  }
  function clearCanvas() {
    let next;
    try { next = LB.buildTemplate('landing'); } catch (err) { toast('清空失败：' + err.message, 'error'); return; }
    next.root.children = [];
    const errs = LB.validateScene(next);
    if (errs.length) { toast('清空失败：' + errs[0], 'error'); return; }
    state.multi = [];
    state.selectedId = next.root.id;
    commitScene(next, '清空画布');
    try { viewport.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { viewport.scrollTop = 0; }
    if (isNarrow()) closePanels();
    toast('已清空画布，可从左侧添加组件或说一句话（可撤销）');
  }
  function importSceneText(text) {
    const raw = String(text == null ? '' : text).trim();
    if (!raw) { toast('请先粘贴 scene.json 内容，或选择一个 JSON 文件', 'warn'); return false; }
    let obj;
    try { obj = JSON.parse(raw); } catch (err) { toast('导入失败：不是合法的 JSON（' + err.message + '）', 'error'); return false; }
    if (obj && !obj.root && obj.scene && obj.scene.root) obj = obj.scene;
    let errs;
    try { errs = LB.validateScene(obj); } catch (err) { errs = [err.message]; }
    if (!errs.length && (!obj || !obj.root)) errs = ['缺少 root 节点'];
    if (errs.length) { toast('导入失败：' + errs[0], 'error'); return false; }
    const next = cloneScene(obj);
    state.multi = [];
    state.selectedId = next.root.id;
    commitScene(next, '导入 scene.json');
    try { viewport.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { viewport.scrollTop = 0; }
    closeModal();
    if (isNarrow()) closePanels();
    toast('已导入场景（可撤销）');
    return true;
  }
  function importSceneFile(file) {
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) { toast('文件太大（超过 4 MB），这不像是 scene.json', 'warn'); return; }
    const reader = new FileReader();
    reader.onload = () => importSceneText(String(reader.result || ''));
    reader.onerror = () => toast('读取文件失败，请重试', 'error');
    reader.readAsText(file);
  }

  /* ---- 双击（触屏双击）文字元素：原地 contenteditable 改字 ---- */
  const INLINE_TEXT_MAX = { Heading: 300, Text: 600, Button: 80, Badge: 60 };
  function onCanvasDblClick(e) {
    if (state.editing) return;
    const ne = e.target && e.target.closest ? e.target.closest('[data-node-id]') : null;
    if (!ne || !mount.contains(ne)) return;
    const id = ne.getAttribute('data-node-id');
    if (!id || id === state.scene.root.id) return;
    const info = LB.findNode(state.scene, id);
    if (!info || info.isRoot) return;
    e.preventDefault();
    if (info.node.type==='Logo') { startInlineEdit(id); return; }
    if (!INLINE_TEXT_MAX[info.node.type]) { toast('文字类元素（标题 / 正文 / 按钮 / 徽章）可双击原位改字', 'info'); return; }
    startInlineEdit(id);
  }
  function startInlineEdit(id) {
    if (state.editing || state.drag || state.resize || isModalOpen() || protectedBy(id)) return;
    const info = LB.findNode(state.scene, id);
    if (!info || info.isRoot) return;
    const node = info.node;
    if (node.type==='Logo') {
      select(id);
      if (isNarrow()) openPanel('props');
      const name=$('#brandText',propsBody);
      name?.focus(); name?.select(); return;
    }
    const max = INLINE_TEXT_MAX[node.type];
    if (!max || typeof (node.props || {}).text !== 'string') return;
    if (state.multi.length) { state.multi = []; applySelectionClasses(); }
    if (state.selectedId !== id) select(id);
    const elx = mount.querySelector('[data-node-id="' + id + '"]');
    if (!elx) return;
    const oldText = node.props.text;
    const label = nodeLabel(node);
    let done = false;
    const cleanup = (restore) => {
      elx.removeEventListener('keydown', onEditKey);
      elx.removeEventListener('blur', onBlur);
      elx.removeAttribute('contenteditable');
      elx.classList.remove('is-inline-edit');
      if (restore) elx.textContent = oldText;
      state.editing = null;
      scheduleHandle();
    };
    const commit = () => {
      if (done) return;
      done = true;
      const raw = String(elx.innerText == null ? elx.textContent : elx.innerText)
        .replace(/\u00a0/g, ' ').replace(/[\r\n]+/g, ' ').replace(/[ \t]+/g, ' ').trim();
      cleanup(false);
      if (!raw) { elx.textContent = oldText; toast('文字不能为空，已恢复原内容', 'warn'); return; }
      if (raw.length > max) { elx.textContent = oldText; toast('文字太长（最多 ' + max + ' 字），已恢复原内容', 'warn'); return; }
      if (raw === oldText) { elx.textContent = oldText; return; }
      elx.textContent = raw;
      if (commitOps([{ op: 'update_props', id: id, patch: { text: raw } }], '原位改字 · ' + label)) {
        toast('已把' + label + '改成「' + truncate(raw, 14) + '」');
      } else renderCanvas();
    };
    const cancel = () => {
      if (done) return;
      done = true;
      cleanup(true);
    };
    const onBlur = () => commit();
    const onEditKey = (ev) => {
      if (ev.isComposing) return;
      if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); ev.stopPropagation(); commit(); return; }
      if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); cancel(); return; }
      if (ev.key === 'Tab') { ev.preventDefault(); ev.stopPropagation(); commit(); return; }
      if (ev.key && ev.key.length === 1 && !ev.ctrlKey && !ev.metaKey && !ev.altKey && String(elx.innerText || '').replace(/\s+/g, '').length >= max) {
        ev.preventDefault();
        toast('最多 ' + max + ' 字', 'warn');
      }
    };
    state.editing = { id: id, el: elx, commit: commit, cancel: cancel };
    elx.setAttribute('contenteditable', 'true');
    elx.classList.add('is-inline-edit');
    elx.addEventListener('keydown', onEditKey);
    elx.addEventListener('blur', onBlur);
    elx.focus();
    try {
      const range = document.createRange();
      range.selectNodeContents(elx);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
    } catch (e) { /* ignore */ }
    toast('直接输入新文字：Enter 确认 · Esc 取消', 'info');
  }

  /* ====================================================================== *
   * 7. 属性面板控件
   * ====================================================================== */
  function segmented(value, options, onChange) {
    const wrap = el('div', { class: 'seg control-seg' });
    for (const opt of options) {
      const active = String(value) === String(opt.value);
      const b = el('button', { type: 'button', class: 'seg-btn' + (active ? ' is-active' : ''), text: opt.label, title: opt.label });
      b.addEventListener('click', () => { if (String(value) !== String(opt.value)) onChange(opt.value); });
      wrap.appendChild(b);
    }
    return wrap;
  }

  function rangeControl(value, min, max, format, onChange) {
    const wrap = el('div', { class: 'range-wrap' });
    const input = el('input', { type: 'range', class: 'range', min: String(min), max: String(max), step: '1' });
    input.value = String(value);
    const val = el('span', { class: 'range-val', text: format(value) });
    input.addEventListener('input', () => { val.textContent = format(Number(input.value)); });
    input.addEventListener('change', () => onChange(Number(input.value)));
    wrap.append(input, val);
    return wrap;
  }

  function textControl(value, opts) {
    opts = opts || {};
    const tag = opts.multiline ? 'textarea' : 'input';
    const input = el(tag, { class: 'txt', placeholder: opts.placeholder || '', spellcheck: 'false' });
    if (!opts.multiline) input.setAttribute('type', 'text');
    if (opts.multiline) input.setAttribute('rows', '3');
    input.value = value == null ? '' : String(value);
    const max = opts.max || 300;
    let before = null;

    input.addEventListener('focus', () => { before = cloneScene(state.scene); });
    input.addEventListener('input', () => {
      if (!before) before = cloneScene(state.scene);
      if (input.value.length > max) input.value = input.value.slice(0, max);
      if (opts.onLive) opts.onLive(input.value);
    });
    input.addEventListener('blur', () => {
      if (!before) return;
      if (JSON.stringify(before) !== JSON.stringify(state.scene)) {
        pushHistoryEntry(before, opts.label || '修改文案');
        saveScene();
        updateTopbar();
        renderLayers();
      }
      before = null;
    });
    return input;
  }

  function field(label, control) {
    return el('div', { class: 'field' }, el('div', { class: 'field-label' }, el('span', { text: label })), control);
  }

  function propGroup(title, ...controls) {
    return el('div', { class: 'prop-group' }, el('div', { class: 'prop-title', text: title }), controls);
  }

  function wideButton(text, onClick) {
    const b = el('button', { type: 'button', class: 'wide-btn', text: text });
    b.addEventListener('click', onClick);
    return b;
  }

  function miniAct(text, fn, title) {
    const b = el('button', { type: 'button', class: 'mini-act', text: text, title: title || text });
    b.addEventListener('click', fn);
    return b;
  }

  function renderProps() {
    let info = LB.findNode(state.scene, state.selectedId);
    if (!info) {
      state.selectedId = state.scene.root.id;
      info = LB.findNode(state.scene, state.selectedId);
    }
    const scene = state.scene;
    const node = info.node;
    const keepScroll = propsBody.scrollTop;
    const restoreScroll = () => { propsBody.scrollTop = keepScroll; };
    propsBody.replaceChildren();
    const selIds = selectionIds();
    const isMulti = selIds.length > 1;
    const headLabel = isMulti ? '已选 ' + selIds.length + ' 个' : nodeLabel(node);
    selChip.textContent = headLabel;
    selChip.title = isMulti ? selIds.join(', ') : node.id;
    if (dockLabel) dockLabel.textContent = headLabel;
    renderLayers();

    /* ---------- 多选：整组对齐 / 层级 / 批量自由定位 / 批量删除 ---------- */
    if (isMulti) {
      const names = selIds.map((sid) => { const i = LB.findNode(scene, sid); return i ? nodeLabel(i.node) : ''; }).filter(Boolean);
      const delBtn = el('button', { type: 'button', class: 'wide-btn', style: 'color:#b91c1c;border-color:#f3c6c6;background:#fff7f7', text: '删除所选（' + selIds.length + ' 个，Delete）' });
      delBtn.addEventListener('click', deleteSelected);
      propsBody.appendChild(propGroup('已选 ' + selIds.length + ' 个元素',
        el('div', { class: 'multi-tip', text: truncate(names.join('、'), 48) }),
        el('div', { class: 'align-grid' },
          miniAct('左对齐', () => alignSelected('left')),
          miniAct('水平居中', () => alignSelected('hcenter')),
          miniAct('右对齐', () => alignSelected('right')),
          miniAct('顶对齐', () => alignSelected('top')),
          miniAct('垂直居中', () => alignSelected('vmiddle')),
          miniAct('底对齐', () => alignSelected('bottom'))
        ),
        selIds.length >= 3 ? el('div', { class: 'free-actions' },
          miniAct('水平等距', () => alignSelected('spaceX')),
          miniAct('垂直等距', () => alignSelected('spaceY'))
        ) : el('div', { class: 'multi-tip', text: '选中至少 3 个元素，可等距分布。' }),
        el('div', { class: 'free-actions' },
          miniAct('置顶', () => restackSelected('top'), '把所选元素放到最上层'),
          miniAct('上移一层', () => restackSelected('up'), '上移一层（快捷键 ]）'),
          miniAct('下移一层', () => restackSelected('down'), '下移一层（快捷键 [）'),
          miniAct('置底', () => restackSelected('bottom'), '把所选元素放到最底层')
        ),
        wideButton('全部设为自由定位', freeSelected),
        el('div', { class: 'multi-tip', text: '对齐与等距分布会将元素转为自由定位。按 Esc 退出多选。' }),
        delBtn
      ));
      restoreScroll();
      return;
    }

    // 面包屑
    const path = LB.findPath(scene, node.id);
    const crumb = el('div', { class: 'crumb' });
    path.forEach((n, i) => {
      if (i > 0) crumb.appendChild(el('span', { class: 'crumb-sep', text: '›' }));
      const isLast = i === path.length - 1;
      const b = el('button', { type: 'button', class: 'crumb-item' + (isLast ? ' is-current' : ''), text: nodeLabel(n) });
      if (!isLast) b.addEventListener('click', () => select(n.id));
      crumb.appendChild(b);
    });
    if (!info.isRoot) propsBody.appendChild(crumb);

    const blocked = protectedBy(node.id);
    if (blocked) {
      const locked = blocked.props.locked;
      const what = blocked === node ? '当前图层' : '上级图层「' + nodeLabel(blocked) + '」';
      propsBody.appendChild(propGroup(what + (locked ? '已锁定' : '已隐藏'),
        wideButton(locked ? '解锁图层' : '显示图层', () => toggleFlag(blocked.id, locked ? 'locked' : 'hidden')),
        el('div', { class: 'panel-tip', text: locked ? '解锁后即可移动和编辑。' : '隐藏内容保存在场景文件中，不会导出到页面。' })
      ));
      return;
    }

    // 操作按钮
    if (!info.isRoot) {
      const atFirst = info.index === 0;
      const atLast = info.index >= info.parent.children.length - 1;
      const mkAction = (icon, title, fn, danger) => {
        const b = el('button', { type: 'button', class: 'act-btn' + (danger ? ' is-danger' : ''), title: title, html: svgIcon(icon, 15) });
        b.addEventListener('click', fn);
        return b;
      };
      const upBtn = mkAction('moveUp', '上移一位', () => moveSelected(-1));
      const downBtn = mkAction('moveDown', '下移一位', () => moveSelected(1));
      if (atFirst) upBtn.disabled = true;
      if (atLast) downBtn.disabled = true;
      const actions = el('div', { class: 'node-actions' },
        upBtn, downBtn,
        mkAction('unlock', '锁定图层 (L)', () => toggleFlag(node.id, 'locked')),
        mkAction('eye', '隐藏图层 (H)', () => toggleFlag(node.id, 'hidden')),
        mkAction('copy', '复制一份 (Ctrl/⌘+D)', duplicateSelected),
        mkAction('trash', '删除 (Delete)', deleteSelected, true)
      );
      propsBody.appendChild(actions);
    }

    const id = node.id;
    const P = (k) => LB.prop(node, k);
    const live = (key) => (v) => liveProp(id, key, v);
    const fontControl = () => {
      const sizes = LB.fontSizes(node);
      const mobile = frame.clientWidth <= 640;
      const current = mobile ? sizes.mobile : sizes.desktop;
      const key = mobile ? 'mobileFontSize' : 'fontSize';
      return field(mobile ? '手机字号' : '字号', liveRange(id, key, current, LB.FONT_MIN, LB.FONT_MAX,
        v => v+'px', '调整'+LB.TYPE_LABELS[node.type]+'字号', {
          numeric:true, unit:'px', live:v=>{
            if (!mobile && node.props.mobileFontSize==null) node.props.mobileFontSize=sizes.mobile;
            liveProp(id,key,v);
          }
        }));
    };

    // 页面根
    if (info.isRoot) {
      propsBody.appendChild(propGroup('页面布局',
        field('内容宽度', segmented(P('maxW'), [
          { value: 'page', label: '标准' }, { value: 'narrow', label: '窄版' }, { value: 'full', label: '全宽' },
        ], (v) => patchNode(id, { maxW: v }, '修改页面宽度'))),
        field('内容对齐', segmented(P('align'), [
          { value: 'start', label: '左' }, { value: 'center', label: '中' }, { value: 'end', label: '右' }, { value: 'stretch', label: '拉伸' },
        ], (v) => patchNode(id, { align: v }, '修改页面对齐'))),
        field('区块间距', liveRange(id, 'gap', P('gap'), 0, 10, (v) => LB.SPACE[v] + 'px', '修改页面间距')),
        field('内边距', liveRange(id, 'pad', P('pad'), 0, 10, (v) => LB.SPACE[v] + 'px', '修改页面内边距'))
      ));
      propsBody.appendChild(propGroup('页面主题', themeWrap));
      propsBody.appendChild(propGroup('拖动与吸附',
        field('长按容器内部', segmented(state.grabMode, [
          { value: 'block', label: '拖整块' }, { value: 'inner', label: '只拖按到的' },
        ], setGrabMode)),
        field('拖动吸附', segmented(state.snapMode, [
          { value: 'element', label: '吸附元素' }, { value: 'grid', label: '8px 网格' }, { value: 'off', label: '关闭' },
        ], setSnapMode)),
        el('div', { class: 'panel-tip', text: '拖动时显示间距，按住 Alt 可暂停吸附。' })
      ));
      propsBody.appendChild(el('button', { type: 'button', class: 'help-link', onclick: openHelp,
        html: svgIcon('keyboard', 17) + ' 快捷键与手势 <kbd>?</kbd>' }));
      restoreScroll();
      return;
    }

    /* ---------- 自由位置（绝对坐标，按断点保存） ---------- */
    if (P('free')) {
      const pw = parentWidthOf(id) || 480;
      const eff = LB.resolveFree(node, state.breakpoint, pw) || { x: 0, y: 0, w: 0, z: 1 };
      const maxX = Math.max(800, pw + 200);
      const maxW = Math.max(480, pw);
      const curW = Math.max(40, eff.w || 40);
      const bpName = BP_NAMES[state.breakpoint] || state.breakpoint;
      const numOpts = (fn) => ({ numeric: true, unit: 'px', live: fn });
      propsBody.appendChild(propGroup('自由位置',
        el('div', { class: 'free-note', text: bpName + (LB.onCanvas(node, state.breakpoint) ? ' · 相对画布' : ' · 相对父容器') + '左上角 · 层级 ' + (eff.z || P('z') || 1) }),
        field('水平 X', liveRange(id, 'x', eff.x, -maxW, maxX, (v) => v + 'px', '调整水平位置', numOpts((v) => liveFreeProp(id, 'x', v)))),
        field('垂直 Y', liveRange(id, 'y', eff.y, -100, 1500, (v) => v + 'px', '调整垂直位置', numOpts((v) => liveFreeProp(id, 'y', v)))),
        field('宽度', liveRange(id, 'w', curW, 40, maxW, (v) => v + 'px', '调整元素宽度', numOpts((v) => liveFreeProp(id, 'w', v)))),
        field('拖动吸附', segmented(state.snapMode, [
          { value: 'element', label: '吸附元素' }, { value: 'grid', label: '8px 网格' }, { value: 'off', label: '关闭' },
        ], setSnapMode)),
        el('div', { class: 'free-actions' },
          miniAct('置顶', () => restackSelected('top'), '把选中元素放到最上层'),
          miniAct('上移一层', () => restackSelected('up'), '上移一层（快捷键 ]）'),
          miniAct('下移一层', () => restackSelected('down'), '下移一层（快捷键 [）'),
          miniAct('置底', () => restackSelected('bottom'), '把选中元素放到最底层')
        ),
        wideButton('取消自由定位，回到正常排版', toggleFreePosition)
      ));
    }

    if (!info.isRoot && node.type !== 'Divider') {
      const bordered = P('border') ?? (P('variant') === 'secondary' || P('surface') === 'card');
      propsBody.appendChild(field('边框', segmented(bordered, [
        { value: false, label: '无' }, { value: true, label: '描边' }
      ], (v) => patchNode(id, { border: v }, '修改边框'))));
    }
    /* ---------- 内容属性 ---------- */
    if (node.type === 'Heading') {
      propsBody.appendChild(propGroup('文案',
        field('标题文字', textControl(P('text'), { multiline: true, max: 300, onLive: live('text'), label: '修改标题文案' })),
        field('级别', segmented(P('level'), [
          { value: 1, label: 'H1' }, { value: 2, label: 'H2' }, { value: 3, label: 'H3' }, { value: 4, label: 'H4' },
        ], (v) => patchNode(id, { level: Number(v),fontSize:null,mobileFontSize:null }, '修改标题级别'))),
        fontControl(),
        field('色调', segmented(P('tone') || 'default', [
          { value: 'default', label: '默认' }, { value: 'muted', label: '弱化' }, { value: 'accent', label: '强调' },
        ], (v) => patchNode(id, { tone: v }, '修改标题色调'))),
        field('字重', segmented(P('weight') || 'medium', [
          { value: 'normal', label: '常规' }, { value: 'medium', label: '中等' }, { value: 'bold', label: '加粗' },
        ], (v) => patchNode(id, { weight: v }, '修改标题字重'))),
        field('对齐', segmented(P('align'), [
          { value: 'left', label: '左对齐' }, { value: 'center', label: '居中' },
        ], (v) => patchNode(id, { align: v }, '修改标题对齐')))
      ));
    } else if (node.type === 'Text') {
      propsBody.appendChild(propGroup('文案',
        field('正文内容', textControl(P('text'), { multiline: true, max: 600, onLive: live('text'), label: '修改正文文案' })),
        field('字号预设', segmented(P('fontSize')!=null || P('mobileFontSize')!=null ? null : P('size'), [
          { value: 'sm', label: '小' }, { value: 'base', label: '常规' }, { value: 'lg', label: '大' },
        ], (v) => patchNode(id, { size: v,fontSize:null,mobileFontSize:null }, '修改正文字号'))),
        fontControl(),
        field('色调', segmented(P('tone') || 'default', [
          { value: 'default', label: '默认' }, { value: 'muted', label: '弱化' }, { value: 'accent', label: '强调' },
        ], (v) => patchNode(id, { tone: v }, '修改正文色调'))),
        field('字重', segmented(P('weight') || 'normal', [
          { value: 'normal', label: '常规' }, { value: 'medium', label: '中等' }, { value: 'bold', label: '加粗' },
        ], (v) => patchNode(id, { weight: v }, '修改正文字重'))),
        field('对齐', segmented(P('align'), [
          { value: 'left', label: '左对齐' }, { value: 'center', label: '居中' },
        ], (v) => patchNode(id, { align: v }, '修改正文对齐')))
      ));
    } else if (node.type==='Logo') {
      const name=textControl(P('text'),{max:40,onLive:live('text'),placeholder:'留空仅显示图形',label:'修改品牌名'});
      name.id='brandText'; name.setAttribute('aria-label','品牌名称');
      const choices = el('div',{class:'mark-options'});
      for (const [motif,item] of Object.entries(LB.MARKS)) {
        const button=el('button',{type:'button',title:item.name,'aria-label':item.name,'aria-pressed':String(P('motif')===motif),
          onclick:()=>patchNode(id,{motif},'更换商标图形')},
          el('img',{src:LB.logoSource({motif,text:'',size:26,fill:P('fill')}),alt:''}),item.name);
        choices.appendChild(button);
      }
      const colors=el('div',{class:'mark-fill'});
      const names={indigo:'靛蓝',ink:'墨黑',blue:'蓝色',violet:'紫色',emerald:'绿色',amber:'橙色',rose:'玫红',white:'白色'};
      for (const [fill,color] of Object.entries(LB.MARK_COLORS)) colors.appendChild(el('button',{type:'button',
        'aria-label':names[fill],title:names[fill],'aria-pressed':String(P('fill')===fill),style:{backgroundColor:color},
        onclick:()=>patchNode(id,{fill},'修改商标颜色')}));
      propsBody.appendChild(propGroup('商标设计',field('品牌名称',name),field('图形',choices),field('颜色',colors),
        field('图形尺寸',liveRange(id,'size',P('size'),18,128,v=>v+' px','调整商标尺寸')),
        wideButton('下载 SVG 商标',()=>downloadFile('brand.svg',LB.logoSvg(node.props),'image/svg+xml'))));
    } else if (node.type === 'Button') {
      propsBody.appendChild(propGroup('按钮',
        field('按钮文字', textControl(P('text'), { max: 80, onLive: live('text'), label: '修改按钮文字' })),
        field('样式', el('select', { class: 'txt variant-select', onchange: e => patchNode(id, { variant: e.target.value, ...(['danger','black'].includes(e.target.value)?{fill:'auto'}:{}) }, '修改按钮样式') },
          ...Object.entries({primary:'主按钮',secondary:'描边',ghost:'幽灵',gradient:'渐变',pill:'胶囊',soft:'柔和',black:'黑色',danger:'危险红'})
            .map(([value, text]) => el('option', { value, text, ...(P('variant') === value ? { selected: true } : {}) })))),
        field('按钮颜色', el('select', {class:'txt', onchange:e=>patchNode(id, {fill:e.target.value,
          ...(['danger','black'].includes(P('variant'))?{variant:'primary'}:{})}, '修改按钮颜色')},
          ...Object.entries(LB.BUTTON_COLORS).map(([value,text])=>el('option',{value,text,selected:(P('fill')||'auto')===value})))),
        field('宽度', segmented(P('width'), [
          { value: 'hug', label: '自适应' }, { value: 'full', label: '撑满容器' },
        ], (v) => patchNode(id, { width: v }, '修改按钮宽度')))
      ));
    } else if (node.type === 'Input') {
      propsBody.appendChild(propGroup('输入框',
        field('标签', textControl(P('label'), { max: 120, onLive: live('label'), label: '修改输入框标签' })),
        field('占位提示', textControl(P('placeholder'), { max: 160, onLive: live('placeholder'), label: '修改占位提示' }))
      ));
    } else if (node.type === 'Image') {
      const curSrc = P('src') || '';
      const isData = /^data:/i.test(curSrc);
      const fileIn = el('input', { type: 'file', accept: 'image/*' });
      fileIn.addEventListener('change', () => {
        const f = fileIn.files && fileIn.files[0];
        if (!f) return;
        if (!/^image\//.test(f.type || '')) { toast('请选择图片文件', 'warn'); fileIn.value = ''; return; }
        if (f.size > 1.5 * 1024 * 1024) { toast('图片太大（超过 1.5 MB），请压缩后再上传或改用图片地址', 'warn'); fileIn.value = ''; return; }
        const reader = new FileReader();
        reader.onload = () => {
          const dataUrl = String(reader.result || '');
          if (!/^data:image\//i.test(dataUrl)) { toast('只支持图片文件', 'warn'); return; }
          if (dataUrl.length > 400000) { toast('图片编码后太大（超过约 300 KB），请压缩或改用图片地址', 'warn'); return; }
          if (patchNode(id, { src: dataUrl }, '上传图片')) toast('已上传本地图片并内嵌到场景');
        };
        reader.onerror = () => toast('读取图片失败，请重试', 'error');
        reader.readAsDataURL(f);
      });
      const uploadLabel = el('label', { class: 'mini-btn file-btn', title: '从本机选择图片，转为 dataURL 内嵌进场景（建议 1.5 MB 以内）' });
      uploadLabel.innerHTML = svgIcon('upload', 14) + '<span>上传本地图片</span>';
      uploadLabel.appendChild(fileIn);
      let removeBtn = null;
      if (isData) {
        removeBtn = el('button', { type: 'button', class: 'mini-btn', text: '移除本地图片' });
        removeBtn.addEventListener('click', () => patchNode(id, { src: '' }, '移除本地图片'));
      }
      propsBody.appendChild(propGroup('图片',
        isData
          ? field('图片地址', el('div', { class: 'free-note', text: '当前使用本地上传的内嵌图片（dataURL，约 ' + Math.max(1, Math.round(curSrc.length / 1024)) + ' KB）。重新上传可替换，或点下方移除。' }))
          : field('图片地址', textControl(curSrc, { max: 800, placeholder: '粘贴图片 URL，或点下方上传本地图片', onLive: live('src'), label: '修改图片地址' })),
        el('div', { class: 'free-upload-row' }, uploadLabel, removeBtn),
        el('div', { class: 'free-note', text: '上传的图片会转为 dataURL 内嵌在场景里，可随导出带走；大图建议压缩后上传或使用图床 URL。' }),
        field('比例', segmented(P('ratio'), [
          { value: '16:9', label: '16 : 9' }, { value: '4:3', label: '4 : 3' }, { value: '1:1', label: '1 : 1' },
        ], (v) => patchNode(id, { ratio: v }, '修改图片比例'))),
        field('图片说明', textControl(P('alt'), { max: 160, onLive: live('alt'), label: '修改图片说明' }))
      ));
    } else if (node.type === 'Badge') {
      propsBody.appendChild(propGroup('徽章',
        field('徽章文字', textControl(P('text'), { max: 60, onLive: live('text'), label: '修改徽章文字' })),
        field('色调', segmented(P('tone'), [
          { value: 'accent', label: '强调色' }, { value: 'neutral', label: '中性' },
        ], (v) => patchNode(id, { tone: v }, '修改徽章色调')))
      ));
    } else if (node.type === 'Divider') {
      propsBody.appendChild(el('div', { class: 'panel-tip', text: '分隔线没有可调属性，可以用上方按钮移动、复制或删除它。' }));
    }

    /* ---------- 布局属性 ---------- */
    const surfaces = [
      { value: 'none', label: '无' }, { value: 'card', label: '卡片' }, { value: 'muted', label: '柔和' }, { value: 'accentSoft', label: '强调' },
    ];
    const widths = [
      { value: 'full', label: '撑满' }, { value: 'xs', label: '420' }, { value: 'sm', label: '640' }, { value: 'md', label: '880' },
    ];
    if (node.type === 'Stack') {
      propsBody.appendChild(propGroup('布局',
        field('方向', segmented(P('direction'), [
          { value: 'col', label: '纵向' }, { value: 'row', label: '横向' },
        ], (v) => patchNode(id, { direction: v }, '修改排列方向'))),
        field('对齐', segmented(P('align'), [
          { value: 'start', label: '左' }, { value: 'center', label: '中' }, { value: 'end', label: '右' }, { value: 'stretch', label: '拉伸' },
        ], (v) => patchNode(id, { align: v }, '修改对齐方式'))),
        P('direction') === 'row' ? field('分布', segmented(P('justify'), [
          { value: 'start', label: '起始' }, { value: 'center', label: '居中' }, { value: 'between', label: '两端' }, { value: 'end', label: '末尾' },
        ], (v) => patchNode(id, { justify: v }, '修改分布方式'))) : null,
        field('间距', liveRange(id, 'gap', P('gap'), 0, 10, (v) => LB.SPACE[v] + 'px', '修改元素间距')),
        field('内边距', liveRange(id, 'pad', P('pad'), 0, 10, (v) => LB.SPACE[v] + 'px', '修改内边距')),
        field('表面', segmented(P('surface'), surfaces, (v) => patchNode(id, { surface: v }, '修改容器表面'))),
        field('最大宽度', segmented(P('maxW'), widths, (v) => patchNode(id, { maxW: v }, '修改区块宽度'))),
        field('长按内部', segmented(state.grabMode, [
          { value: 'block', label: '拖整块' }, { value: 'inner', label: '只拖按到的' },
        ], setGrabMode))
      ));
    } else if (node.type === 'Grid') {
      propsBody.appendChild(propGroup('网格布局',
        field('列数', segmented(P('cols'), [
          { value: 1, label: '1 列' }, { value: 2, label: '2 列' }, { value: 3, label: '3 列' }, { value: 4, label: '4 列' },
        ], (v) => patchNode(id, { cols: Number(v) }, '修改网格列数'))),
        field('间距', liveRange(id, 'gap', P('gap'), 0, 10, (v) => LB.SPACE[v] + 'px', '修改网格间距')),
        field('内边距', liveRange(id, 'pad', P('pad'), 0, 10, (v) => LB.SPACE[v] + 'px', '修改内边距')),
        field('表面', segmented(P('surface'), surfaces, (v) => patchNode(id, { surface: v }, '修改网格表面'))),
        field('最大宽度', segmented(P('maxW'), widths, (v) => patchNode(id, { maxW: v }, '修改区块宽度'))),
        field('长按内部', segmented(state.grabMode, [
          { value: 'block', label: '拖整块' }, { value: 'inner', label: '只拖按到的' },
        ], setGrabMode))
      ));
    }

    if (!P('free')) {
      propsBody.appendChild(el('div', { class: 'free-toggle-wrap' },
        wideButton('设为自由定位', toggleFreePosition)
      ));
    }
    restoreScroll();
  }

  function renderAll() {
    renderCanvas();
    renderProps();
    renderThemePanel();
    if (state.pane === 'drafts') renderDraftList();
    updateModeUI();
    updateTopbar();
  }

  /* ====================================================================== *
   * 8. 自然语言指令（本地规则 + 可选远程 API 接口）
   * ====================================================================== */
  const LOCAL_AI = { provider: 'lora', base: 'http://127.0.0.1:8765/v1', model: 'layout-studio-frontend' };
  const DEEPSEEK = { provider: 'deepseek', base: 'https://api.deepseek.com', model: 'deepseek-flash' };
  const designSkill = /* EMBED_FRONTEND_DESIGN */ null;
  const usesDeepSeek = cfg => cfg?.provider==='deepseek' || cfg?.provider==='hybrid';
  const sessionMeta = $('meta[name="studio-session"]');
  const localOrigin = ['http://127.0.0.1:8765','http://localhost:8765'].includes(location.origin);
  const systemKey = localOrigin && sessionMeta?.dataset.deepseek==='yes';
  function checkConfig(cfg) {
    if (!cfg) return null;
    if (cfg.provider === 'lora') return { ...LOCAL_AI };
    let url;
    try { url = new URL(cfg.base); } catch { throw new Error('请填写有效的 API 地址'); }
    const loopback = ['localhost','127.0.0.1','[::1]'].includes(url.hostname);
    if (url.username || url.password || url.search || url.hash ||
        (url.protocol !== 'https:' && !(loopback && url.protocol === 'http:')))
      throw new Error('云端接口需要 HTTPS，地址中不能包含凭据或参数');
    const official = url.origin===DEEPSEEK.base;
    if (!cfg.key && !loopback && !(official && systemKey)) throw new Error('请填写 API Key');
    if (!cfg.model) throw new Error('请填写模型名称');
    const base = url.href.replace(/\/+$/, '').replace(/\/chat\/completions$/i, '');
    return { provider: official ? (cfg.provider==='hybrid'?'hybrid':'deepseek') : 'custom', base:official?DEEPSEEK.base:base, model:cfg.model,key:cfg.key||'' };
  }

  function getAiConfig() {
    try {
      const raw = sessionStorage.getItem(AI_KEY) || localStorage.getItem(AI_KEY);
      if (raw) return checkConfig(JSON.parse(raw));
    } catch { return null; }
    return systemKey ? DEEPSEEK : localOrigin && sessionMeta?.dataset.local!=='no' ? LOCAL_AI : null;
  }

  function updateCmdMode() {
    const cfg = getAiConfig();
    if (cfg) {
      cmdMode.classList.add('is-ai');
      const hybrid = cfg.provider==='hybrid', direct = cfg.provider==='deepseek';
      cmdMode.innerHTML = '<span class="dot"></span>' + (direct ? 'DeepSeek · 设计' : hybrid ? 'DeepSeek → LoRA' : cfg.provider==='lora' ? '前端 LoRA' : esc(truncate(cfg.model, 14)));
      cmdMode.title = direct ? 'DeepSeek 直连 · 前端设计 Skill 已启用。每次生成调用一次云端 API，可能产生费用。' :
        hybrid ? 'DeepSeek 规划 → 本机 LoRA 解析 → 画布校验。每次生成调用一次云端 API，可能产生费用。' :
        '当前由模型解析指令。点此修改 API 设置';
      cmdMode.classList.toggle('is-hybrid',usesDeepSeek(cfg));
    } else {
      cmdMode.classList.remove('is-ai','is-hybrid');
      cmdMode.innerHTML = '<span class="dot"></span>本地模式';
      cmdMode.title = '未配置 API 接口，指令由内置规则解析（不填也能用）。点击设置';
    }
  }

  function parseJsonLoose(text) {
    let s = String(text == null ? '' : text).trim();
    s = s.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
    try { return JSON.parse(s); } catch (e) { /* try slice */ }
    const start = s.indexOf('{');
    const end = s.lastIndexOf('}');
    if (start >= 0 && end > start) return JSON.parse(s.slice(start, end + 1));
    throw new Error('返回内容不是合法 JSON');
  }

  let pendingAI;
  async function chatCompletion(cfg, messages, signal, test = false) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 45000);
    const cancel = () => controller.abort();
    signal?.addEventListener('abort', cancel, {once:true});
    try {
      if (signal?.aborted) throw new Error('已取消');
      const body = { model: cfg.model, temperature: 0.1, messages, stream: false };
      if (usesDeepSeek(cfg)) throw new Error('请使用 DeepSeek 设计接口');
      if (test && cfg.provider !== 'lora') body.max_tokens = 8;
      const headers = { 'Content-Type': 'application/json' };
      if (cfg.key) headers.Authorization = 'Bearer ' + cfg.key;
      const resp = await fetch(cfg.base + '/chat/completions', {
        method:'POST', headers, body: JSON.stringify(body), signal:controller.signal, redirect:'error', credentials:'omit'
      });
      if (!resp.ok) {
        const hint = {400:'请检查模型名称和请求格式',401:'请检查 API Key',402:'账户余额不足',403:'没有访问权限',
          404:'请检查地址和模型名称',429:'模型繁忙，请稍后重试'}[resp.status] || '服务暂不可用';
        throw new Error('HTTP ' + resp.status + ' · ' + hint);
      }
      const content = (await resp.json())?.choices?.[0]?.message?.content;
      if (typeof content !== 'string' || !content.trim()) throw new Error('模型未返回有效内容');
      return content;
    } catch (err) {
      if (err.name === 'AbortError') throw new Error(signal?.aborted ? '已取消' : '请求超时');
      if (err instanceof TypeError) throw new Error(cfg.provider==='lora' ? '请先启动本机 LoRA 服务' : '网络不可达或接口未允许跨域访问');
      throw err;
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort',cancel);
    }
  }

  async function askModel(cfg, userCmd, signal) {
    const scene = state.scene;
    const messages = [
      { role: 'system', content: LB.buildSystemPrompt(scene, state.selectedId) },
      { role: 'user', content: userCmd },
    ];
    let lastErr = '模型多次返回无效操作';
    for (let attempt = 0; attempt < 3; attempt++) {
      const content = await chatCompletion(cfg, messages, signal);
      let parsed;
      try {
        parsed = parseJsonLoose(content);
      } catch (e) {
        lastErr = '返回的不是合法 JSON';
        messages.push({ role: 'assistant', content: String(content).slice(0, 1800) });
        messages.push({ role: 'user', content: '上面的输出无法解析为 JSON。请只输出一个 JSON 对象：{"ops":[...],"reply":"一句中文说明"}，不要任何多余文字。' });
        continue;
      }
      if (!parsed || !Array.isArray(parsed.ops) || parsed.ops.length === 0) {
        lastErr = '返回中缺少非空 ops 数组';
        messages.push({ role: 'assistant', content: String(content).slice(0, 1800) });
        messages.push({ role: 'user', content: '上面的 ops 为空或缺失。请基于当前场景重新输出合法 JSON，包含完成用户指令所需的 ops。' });
        continue;
      }
      const check = LB.applyOps(scene, parsed.ops);
      if (check.ok) return parsed;
      lastErr = check.errors[0];
      messages.push({ role: 'assistant', content: String(content).slice(0, 1800) });
      messages.push({ role: 'user', content: '刚才的 ops 校验失败：' + check.errors[0] + '。请修正后只输出修正后的完整 JSON。' });
    }
    throw new Error(lastErr);
  }

  function offsetCommand(cmd) {
    const m = cmd.match(/(?:向|往|朝)?([左右上下])(?:平移|移(?:动)?|挪(?:动)?)?\s*(\d{1,4})\s*(?:px|像素)[。！!]?$/i);
    if (!m) return null;
    const id = state.selectedId, scene = state.scene;
    const info = LB.findNode(scene,id);
    const target = $('[data-node-id="'+id+'"]', mount);
    if (!info || info.isRoot || !target) return {ok:false,reply:'请先选中要移动的元素'};
    const type = /按钮/.test(cmd) ? 'Button' : /标题/.test(cmd) ? 'Heading' : /图片/.test(cmd) ? 'Image' : null;
    if (type && type !== info.node.type) return {ok:false,reply:'请选中对应元素再移动'};
    const page = $('.lb-root-inner',mount);
    const origin = page.getBoundingClientRect(), r = target.getBoundingClientRect(), zoom = zoomFactor();
    const amount = Number(m[2]), w = Math.round(r.width/zoom);
    const x = Math.round((r.left-origin.left)/zoom) + ({左:-amount,右:amount}[m[1]] || 0);
    const y = Math.round((r.top-origin.top)/zoom) + ({上:-amount,下:amount}[m[1]] || 0);
    const rec = {x:clampRecX(x,w,page.clientWidth), y:Math.max(0,Math.min(8000,y)), w, canvas: !info.parent || info.parent.id!==scene.root.id};
    const patch = LB.freePatch(info.node,state.breakpoint,rec,page.clientWidth);
    return {ok:true,ops:[{op:'update_props',id,patch}],reply:'已移动所选元素'};
  }

  // 允许连续改稿，先在副本逐步校验，最终只产生一次可撤销的提交。
  function commandParts(text) {
    const parts = [];
    let part = '', closing = '';
    const quotes = {'「':'」','“':'”','"':'"','『':'』'};
    for (let i=0; i<text.length; i++) {
      const ch = text[i];
      if (closing) { if (ch===closing) closing=''; }
      else if (quotes[ch]) closing = quotes[ch];
      else if (/[；;\n]/.test(ch) || (/[，,。]/.test(ch) &&
        /^\s*(?:再|然后|接着|并且|(?:给它)?(?:加上|添加|增加|去掉|移除).{0,12}边框|主色|主题|标题改|把标题|把主标题|页面间距|页面内边距|切换到|新增|添加|插入|生成|改成深色)/.test(text.slice(i+1)))) {
        if (part.trim()) parts.push(part.trim());
        part = '';
        continue;
      }
      part += ch;
    }
    if (part.trim()) parts.push(part.trim());
    return parts;
  }

  function pageSummary(scene, selectedId, direct=false) {
    const layers=[];
    // 在较长的页面中优先保留选区及其子图层，让新表单的每个字段都能继续单独修改。
    const focus=new Set();
    if (direct && selectedId!==scene.root.id) {
      LB.walk(LB.findNode(scene,selectedId)?.node,n=>{if (focus.size<24) focus.add(n.id);});
    }
    LB.walk(scene.root,(node,parent)=>{
      if (!focus.delete(node.id) && layers.length>=48-focus.size && node.id!==selectedId) return;
      if (node.props.hidden || LB.findPath(scene,node.id).some(n=>n.props.hidden)) return;
      const row = {id:node.id,type:node.type,parent:parent?.id};
      if (typeof node.props.text==='string') row.text=node.props.text.slice(0,42);
      if (node.id===selectedId && ['Heading','Text'].includes(node.type)) {
        row.fontSize=LB.fontSizes(node).desktop;
        if (node.type==='Heading') row.level=LB.prop(node,'level');
      }
      if (node.props.locked) row.locked=true;
      if (node.type==='Logo') Object.assign(row,{motif:node.props.motif,fill:node.props.fill});
      if (direct) {
        if (node.type==='Input') row.label=LB.prop(node,'label').slice(0,42);
        if (LB.findPath(scene,node.id).some(n=>n.props.locked)) row.locked=true;
        if (node.type==='Heading') row.level=LB.prop(node,'level');
        if (node.id===selectedId || node===scene.root) {
          for (const k of ['direction','align','cols','surface','weight','variant','fill','border','borderWidth','borderColor','maxW','tone']) {
            const v=LB.prop(node,k);
            if (v!=null) row[k]=v;
          }
          for (const k of ['gap','pad']) if (LB.prop(node,k)!=null) row[k]=LB.SPACE[LB.prop(node,k)];
          if (['Heading','Text'].includes(node.type)) row.mobileFontSize=LB.fontSizes(node).mobile;
        }
      }
      layers.push(row);
    });
    return {theme:scene.theme,selectedId,layers,...(direct?{breakpoint:state.breakpoint}:{})};
  }

  async function loadDesignSkill(signal) {
    if (designSkill) return designSkill;
    const r = await fetch('./.agents/skills/frontend-design/SKILL.md',{signal,credentials:'omit',redirect:'error'});
    const text=await r.text();
    if (!r.ok || !/^---\r?\nname: frontend-design/.test(text)) throw new Error('前端设计 Skill 缺失，请打开新版单文件');
    return text.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/,'').trim();
  }

  async function deepSeekRequest(cfg,command,context,signal) {
    const direct=cfg.provider==='deepseek';
    // Standalone HTML with a user-entered key can call the official API without Python.
    const browserDirect=direct && !localOrigin;
    if (!/^deepseek-[A-Za-z0-9._-]{1,60}$/.test(cfg.model)) throw new Error('请检查 DeepSeek 模型名称');
    if (command.length>1500) throw new Error('指令最多 1500 个字符');
    const controller=new AbortController();
    const cancel=()=>controller.abort();
    signal.addEventListener('abort',cancel,{once:true});
    const timeout=setTimeout(cancel,90000);
    try {
      const headers={'Content-Type':'application/json'};
      if (cfg.key) headers.Authorization='Bearer '+cfg.key;
      else if (systemKey) headers['X-Studio-Session']=sessionMeta.content;
      else throw new Error('请在本机编辑器中使用环境变量，或在前端助手里填写 API Key');
      let url=(localOrigin?location.origin:'http://127.0.0.1:8765')+(direct?'/v1/studio/design':'/v1/studio/edit');
      let body={command,context,model:cfg.model};
      if (browserDirect) {
        url=DEEPSEEK.base+'/chat/completions';
        body={model:cfg.model,stream:false,temperature:0.25,max_tokens:1400,thinking:{type:'disabled'},
          response_format:{type:'json_object'},messages:[
            {role:'system',content:await loadDesignSkill(controller.signal)},
            {role:'user',content:JSON.stringify({command,context})}
          ]};
      }
      const response=await fetch(url,{method:'POST',redirect:'error',credentials:'omit',headers,
        body:JSON.stringify(body),signal:controller.signal});
      let data=await response.json().catch(()=>null);
      if (!browserDirect && response.status===404) throw new Error('请重启新版 start-ai.cmd 后刷新编辑器');
      if (!response.ok) {
        const msg={401:'请检查 API Key',402:'余额不足',429:'请求频率过高'}[response.status];
        throw new Error(!browserDirect && typeof data?.error==='string' ? data.error : 'DeepSeek HTTP '+response.status+' · '+(msg||'服务暂不可用'));
      }
      if (browserDirect) data=parseJsonLoose(data?.choices?.[0]?.message?.content);
      if (direct && !browserDirect && data?.skill!=='frontend-design') throw new Error('前端设计 Skill 未加载');
      if (!direct && data?.adapter!=='layout-studio-frontend') throw new Error('本机 LoRA 未返回有效方案');
      if (!Array.isArray(data?.steps) || !data.steps.length || data.steps.length>8)
        throw new Error(typeof data?.reason==='string' ? data.reason.slice(0,120) : 'DeepSeek 未返回可用的设计步骤，画布未改动');
      return data;
    } catch (e) {
      if (e.name==='AbortError') throw new Error(signal.aborted?'已取消':'生成超时，请检查服务后重试');
      if (e instanceof TypeError) throw new Error(browserDirect?'浏览器无法连接 DeepSeek，可用 start-ai.cmd 启动本机网关':'无法连接本机服务，请运行 start-ai.cmd');
      throw e;
    } finally {
      clearTimeout(timeout);
      signal.removeEventListener('abort',cancel);
    }
  }

  async function localPlan(cfg, scene, cmd, selectedId, signal) {
    const parse = () => LB.parseCommand(scene,cmd,selectedId);
    if (!cfg || /^(帮助|解锁|锁定|隐藏|显示|删除|复制|撤销|导出)|取消自由定位|正常排版|第[一二三四五六七八九\d]+[列栏]|改成[二三四两234][列栏]/.test(cmd)) return parse();
    const content = await chatCompletion(cfg,[{role:'user',content:cmd}],signal);
    const plan = parseJsonLoose(content);
    const rule = LB.frontendRule(scene,cmd,selectedId);
    if (rule?.fontEdit) return rule;
    if (rule && (rule.ops?.[0]?.node?.type==='Logo' || (rule.selectId && LB.findNode(scene,rule.selectId)?.node.type==='Logo'))) return rule;
    // 精确文案、数量、边框和相对位置不能由模型猜测。
    if (rule && (rule.ops?.length>1 || rule.ok===false || rule.ops?.[0]?.node?.props?.fill || rule.ops?.[0]?.patch?.fill || /登录按钮|注册按钮|搜索按钮|提交按钮|订阅按钮/.test(cmd) || /边框|边线|[「“"『]|叫|写着|文字为/.test(cmd))) return rule;
    if (plan?.layout && !/页面|整页|全站|整站|全页|布局|主页|作品集|页|官网|模板|网站/.test(cmd)) return rule || parse();
    if (plan?.add && /改成|改为|换成|移除|删除/.test(cmd) && !/插入|生成|创建|新增/.test(cmd)) return rule || parse();
    if (plan?.add==='button' && rule && rule.ops?.[0]?.node?.type==='Button') {
      const style = rule.ops[0].node.props.variant;
      if (style !== 'primary') plan.variant = style;
    }
    for (const value of [plan?.label,plan?.heading?.text,plan?.text?.text,plan?.button?.text])
      if (value && (typeof value!=='string' || !cmd.includes(value))) return rule || parse();
    if (plan?.add==='button' && !plan.label) plan.label='立即开始';
    const result = LB.frontendOps(scene,plan,selectedId,cmd);
    if (result || rule) return result || rule;
    const offline=parse();
    if (!offline.ok && !offline.help) throw new Error('LoRA 没能识别此指令。可在指令栏切换到 DeepSeek 直连，或指定具体图层和修改要求。');
    return offline;
  }

  async function prepareEdits(cfg, cmd, signal) {
    let scene = state.scene, selectedId = state.selectedId;
    const offset = offsetCommand(cmd);
    const cloud = cfg?.provider==='custom';
    const direct = cfg?.provider==='deepseek';
    const proposal = !offset && usesDeepSeek(cfg) ? await deepSeekRequest(cfg,cmd,pageSummary(scene,selectedId,direct),signal) : null;
    const parts = proposal ? proposal.steps : offset || cloud ? [cmd] : commandParts(cmd);
    if (!parts.length || parts.length>8) throw new Error('请每次输入 1 到 8 个修改要求');
    let confirm = '', reply = '';
    for (let i=0;i<parts.length;i++) {
      let r=offset;
      if (proposal) {
        const step=parts[i];
        r=direct ? LB.designStep(scene,step,selectedId) : LB.hybridStep(scene,step,selectedId,parts.length===1 ? cmd : '');
        // 仅修复单个明确的预设新增请求，绝不降级多步修改、指定容器或自定义子树。
        if (direct && !r.ok && parts.length===1 && typeof step?.add==='string' &&
            step.props?.parentId===undefined && step.props?.children===undefined) {
          const kind=LB.quickBlockKind(cmd);
          if (kind) {
            r=LB.frontendOps(scene,{add:kind},selectedId);
            r.reply='已采用内置表单，可拖动或编辑';
          }
        }
      }
      else if (!offset) {
        const part=parts[i].replace(/^(?:然后|接着|并且|再)(?=.)/,'').trim();
        r=cloud ? await askModel(cfg,part,signal) : await localPlan(cfg,scene,part,selectedId,signal);
      }
      if (signal.aborted) throw new Error('已取消');
      if (!r || r.ok===false) throw new Error((proposal?'第 '+(i+1)+' 步 · ':'')+(r?.reply || '请换一种说法'));
      if (r.loadTemplate) {
        if (i) throw new Error('整页布局请放在第一条指令中');
        scene = LB.buildTemplate(r.loadTemplate);
        selectedId = scene.root.id;
        confirm = '将当前页面换成「'+LB.TEMPLATES.find(t=>t.id===r.loadTemplate).name+'」？';
      } else {
        if (cloud && (r.ops.length>6 || r.ops.some(o=>o.op==='remove_node'))) confirm='模型建议执行 '+r.ops.length+' 项修改，其中可能包含删除。确认应用？';
        const res = LB.applyOps(scene,r.ops);
        if (!res.ok) throw new Error((proposal?'第 '+(i+1)+' 步校验失败 · ':'')+res.errors[0]);
        scene = res.scene;
        const id = r.selectId || r.ops.find(o=>o.op==='add_node')?.node?.id;
        if (id && LB.findNode(scene,id)) selectedId = id;
      }
      reply = r.reply;
    }
    const message=parts.length>1?'已完成 '+parts.length+' 项修改，可一次撤销':reply;
    return {scene,selectedId,confirm,reply:proposal?(direct?'DeepSeek · ':'DeepSeek → LoRA · ')+message:message};
  }

  function finishCommand(ok,value) {
    const focused=document.activeElement;
    if (value!==cmdInput.value || !focused.closest('.command-wrap')) return;
    if (!ok) { cmdInput.focus(); return; }
    cmdInput.value='';
    focused.blur();
    requestAnimationFrame(()=>revealSelection(state.selectedId));
  }

  async function runCommand(text, useLocalOnce=false) {
    const cmd = String(text ?? '').trim();
    if (!cmd) { cmdInput.focus(); return false; }
    if (state.aiBusy) return false;
    const cfg = useLocalOnce ? LOCAL_AI : getAiConfig();
    const snapshot = state.scene, selection = state.selectedId, bp = state.breakpoint, savedRevision=revision;
    const controller = new AbortController();
    const stale = () => controller.signal.aborted || savedRevision!==revision || state.scene!==snapshot || state.selectedId!==selection ||
      bp!==state.breakpoint || state.drag || state.resize || state.editing;
    state.aiBusy = true;
    pendingAI = controller;
    cmdRun.textContent = '取消';
    try {
      let edit, fallback='';
      try {
        edit = await prepareEdits(cfg,cmd,controller.signal);
      } catch (e) {
        if (!cfg || stale() || usesDeepSeek(cfg)) throw e;
        fallback = e.message;
        try { edit = await prepareEdits(null,cmd,controller.signal); }
        catch { throw e; }
      }
      if (stale()) throw new Error('画布或选区已变化，请重新执行');
      if (edit.confirm && !window.confirm(edit.confirm+' 可通过撤销恢复。')) return false;
      state.selectedId = edit.selectedId;
      state.multi = [];
      commitScene(edit.scene, (cfg && !fallback ? 'AI · ' : '') + truncate(cmd,16));
      if (edit.selectedId!==selection) revealSelection(edit.selectedId);
      toast(fallback ? truncate(fallback,40)+'，已用离线规则完成' : edit.reply || '已按指令修改', fallback?'warn':undefined);
      return true;
    } catch (e) {
      const retry = cfg?.provider==='hybrid' && !stale() ? async()=>{
        if (stale() || state.aiBusy || cmdInput.value.trim()!==cmd) {
          toast('选区或指令已变化，请重新执行','info'); return;
        }
        if (await runCommand(cmd,true)) {
          if (cmdInput.value.trim()===cmd) cmdInput.value='';
          revealSelection(state.selectedId);
        }
      } : null;
      toast(controller.signal.aborted ? '已取消，没有改动画布' : e.message,'warn',retry);
      return false;
    } finally {
      state.aiBusy = false;
      pendingAI = null;
      cmdRun.textContent = '执行';
    }
  }

  /* ====================================================================== *
   * 9. 弹窗：导出代码 / API 接口设置
   * ====================================================================== */
  function openDialog(title, className, ...children) {
    closePanels();
    closeModal();
    const dialog = el('dialog', { class: className, 'aria-label': title }, children);
    dialog.addEventListener('cancel', (e) => { e.preventDefault(); closeModal(); });
    dialog.addEventListener('click', (e) => { if (e.target === dialog && className !== 'preview') closeModal(); });
    modalRoot.append(dialog);
    dialog.showModal();
    return dialog;
  }

  function openHelp() {
    const shortcuts = [
      ['多选元素', 'Shift + 点击'], ['原位改字', '双击文字'],
      ['临时关闭吸附', 'Alt + 拖动'], ['微调 1 / 10 px', '方向键 / Shift + 方向键'],
      ['上移 / 下移一层', '] / ['], ['复制所选元素', 'Ctrl / ⌘ + D'],
      ['删除所选元素', 'Delete / Backspace'], ['锁定 / 解锁', 'L'],
      ['隐藏 / 显示', 'H'], ['撤销', 'Ctrl / ⌘ + Z'], ['重做', 'Ctrl / ⌘ + Shift + Z'],
      ['缩放画布', 'Ctrl / ⌘ + 滚轮'], ['聚焦指令栏', '/'],
      ['全屏预览', 'P'], ['退出 / 取消', 'Esc'], ['快捷键帮助', '?'],
    ];
    const close = el('button', { type: 'button', class: 'modal-close', 'aria-label': '关闭', html: svgIcon('close'), onclick: closeModal });
    openDialog('快捷键与手势', 'studio-dialog',
      el('div', { class: 'modal-head' }, el('h2', { class: 'modal-title', text: '快捷键与手势' }), close),
      el('div', { class: 'key-list' },
        el('p', { text: '轻点选择，长按拖动，双击改字，双指缩放。在「图层」里可恢复隐藏的元素。多选 3 个或更多元素，就能等距分布。' }),
        shortcuts.map(([label, keys]) => el('div', {}, label, el('kbd', { text: keys })))
      )
    );
  }

  function openPreview() {
    if (state.drag || state.resize) return;
    if (state.editing) state.editing.commit();
    cancelInertia();
    const copy = mount.firstElementChild.cloneNode(true);
    $$('.is-selected, .is-hover, .is-locked', copy).forEach((n) => n.classList.remove('is-selected', 'is-hover', 'is-locked'));
    $$('input', copy).forEach((input) => { input.readOnly = false; input.tabIndex = 0; });
    const exit = el('button', { type: 'button', class: 'exit-preview', html: svgIcon('close', 16) + '退出预览', onclick: closeModal });
    const dialog = openDialog('全屏预览', 'preview', exit, copy);
    dialog.dataset.bp = state.breakpoint;
    const layout = () => {
      fitDevice(copy, dialog.clientWidth, dialog.dataset.bp);
      applyFreeLayout(copy);
      updateFreeContainers(copy);
    };
    layout();
    const ro = new ResizeObserver(layout);
    ro.observe(copy);
    ro.observe(dialog);
    const fullscreenChanged = () => {
      if (!document.fullscreenElement && dialog.open) closeModal();
    };
    // 在内嵌页面或移动浏览器禁止原生全屏时，保留占满视口的预览。
    const request = document.fullscreenEnabled && !document.fullscreenElement && document.documentElement.requestFullscreen;
    if (request) {
      document.addEventListener('fullscreenchange', fullscreenChanged);
      document.documentElement.requestFullscreen().catch(() => {});
    }
    dialog.addEventListener('close', () => {
      ro.disconnect();
      document.removeEventListener('fullscreenchange', fullscreenChanged);
      if (request && document.fullscreenElement === document.documentElement) document.exitFullscreen().catch(() => {});
    }, { once: true });
  }

  function openDevicePicker() {
    const dlg = openDialog('画布断点', 'studio-dialog',
      el('div', { class: 'modal-head' }, el('h2', { class: 'modal-title', text: '画布断点' }),
        el('button', { class: 'modal-close', 'aria-label': '关闭', html: svgIcon('close'), onclick: closeModal })),
      bpPanel);
    dlg.addEventListener('click', (e) => { if (e.target.closest('.seg-btn')) closeModal(); });
  }

  function closeModal() {
    const dialog = $('dialog', modalRoot);
    if (dialog && dialog.open) dialog.close();
    modalRoot.replaceChildren();
  }
  function isModalOpen() {
    return modalRoot.firstChild != null;
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (e) {
      try {
        const ta = el('textarea', { style: 'position:fixed;left:-9999px;top:0;opacity:0' });
        ta.value = text;
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        const ok = document.execCommand('copy');
        ta.remove();
        return ok;
      } catch (e2) {
        return false;
      }
    }
  }

  function downloadFile(filename, content, mime) {
    try {
      const blob = new Blob([content], { type: (mime || 'text/plain') + ';charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = el('a', { href: url, download: filename });
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1200);
    } catch (e) {
      toast('下载失败：' + e.message, 'error');
    }
  }

  function openExportModal() {
    closeModal();
    toastLayer.replaceChildren();
    let tabs;
    try {
      tabs = [
        { label: 'Page.tsx', file: 'Page.tsx', code: LB.toReact(state.scene), mime: 'text/plain' },
        { label: 'theme.css', file: 'theme.css', code: LB.toThemeCss(state.scene), mime: 'text/css' },
        { label: 'scene.json', file: 'scene.json', code: LB.toSceneJson(state.scene), mime: 'application/json' },
      ];
    } catch (err) {
      toast('生成代码失败：' + err.message, 'error');
      return;
    }
    let active = 0;
    const tabWrap = el('div', { class: 'tabs' });
    const codeView = el('pre', { class: 'code-view' });
    const copyBtn = el('button', { type: 'button', class: 'mini-btn', html: svgIcon('copy', 14) + '<span>复制</span>' });
    const dlBtn = el('button', { type: 'button', class: 'mini-btn', html: svgIcon('download', 14) + '<span>下载</span>' });

    // 导入 scene.json：选文件 / 粘贴文本（校验通过后整份替换当前画布，可撤销）
    const importBtn = el('label', { class: 'mini-btn file-btn', title: '从导出的 scene.json 恢复整个画布（会先校验，可撤销）' });
    importBtn.innerHTML = svgIcon('importIcon', 14) + '<span>导入 scene.json</span>';
    const importIn = el('input', { type: 'file', accept: '.json,application/json' });
    importIn.addEventListener('change', () => {
      const f = importIn.files && importIn.files[0];
      importIn.value = '';
      if (f) importSceneFile(f);
    });
    importBtn.appendChild(importIn);
    const pasteToggle = el('button', { type: 'button', class: 'mini-btn', html: svgIcon('upload', 14) + '<span>粘贴 JSON</span>' });
    const pasteArea = el('textarea', { class: 'txt', rows: '4', placeholder: '把 scene.json 的内容粘贴到这里，再点右侧「导入」', spellcheck: 'false', 'aria-label': '粘贴 scene.json' });
    pasteArea.style.cssText = 'flex:1;min-height:74px;resize:vertical;font-family:ui-monospace,Consolas,monospace;font-size:12px;line-height:1.5';
    const pasteGo = el('button', { type: 'button', class: 'primary-btn', text: '导入' });
    pasteGo.addEventListener('click', () => { if (importSceneText(pasteArea.value)) pasteArea.value = ''; });
    const pasteWrap = el('div', { class: 'export-import' });
    pasteWrap.style.cssText = 'display:none;gap:8px;align-items:stretch;margin:0 16px 10px';
    pasteWrap.append(pasteArea, pasteGo);
    pasteToggle.addEventListener('click', () => {
      const open = pasteWrap.style.display === 'none' || !pasteWrap.style.display;
      pasteWrap.style.display = open ? 'flex' : 'none';
      if (open) pasteArea.focus();
    });

    function renderTabs() {
      $$('.tab-btn', tabWrap).forEach((b, i) => b.classList.toggle('is-active', i === active));
      codeView.textContent = tabs[active].code;
      codeView.scrollTop = 0;
    }
    tabs.forEach((t, i) => {
      const b = el('button', { type: 'button', class: 'tab-btn', text: t.label });
      b.addEventListener('click', () => { active = i; renderTabs(); });
      tabWrap.appendChild(b);
    });

    copyBtn.addEventListener('click', async () => {
      const ok = await copyText(tabs[active].code);
      toast(ok ? '已复制 ' + tabs[active].file : '复制失败，请手动选中代码复制', ok ? '' : 'warn');
    });
    dlBtn.addEventListener('click', () => downloadFile(tabs[active].file, tabs[active].code, tabs[active].mime));

    const closeBtn = el('button', { type: 'button', class: 'modal-close', title: '关闭', html: svgIcon('close', 16) });
    closeBtn.addEventListener('click', closeModal);

    const card = el('div', { class: 'modal-card' },
      el('div', { class: 'modal-head' },
        el('div', {},
          el('h2', { class: 'modal-title', text: '导出代码' }),
          el('p', { class: 'modal-sub', text: '隐藏的图层只保留在 scene.json 中' })
        ),
        closeBtn
      ),
      el('div', { class: 'export-bar' }, tabWrap, el('div', { class: 'export-actions' }, copyBtn, dlBtn, importBtn, pasteToggle)),
      pasteWrap,
      codeView,
      el('div', { class: 'modal-foot', text: 'Page.tsx 使用 Tailwind 工具类 + CSS 变量；将 theme.css 一并引入即可还原配色、圆角与字体。scene.json 是唯一数据源：可下载备份，也可用右上角「导入 scene.json」恢复或交给模型继续修改。' })
    );
    const mask = el('div', { class: 'modal-overlay' }, card);
    mask.addEventListener('mousedown', (e) => { if (e.target === mask) closeModal(); });
    modalRoot.replaceChildren(mask);
    closePanels();
    renderTabs();
  }

  function openAiModal() {
    const current = getAiConfig();
    const provider = el('select', { id:'aiProvider', class:'txt' },
      ...[['deepseek','DeepSeek 直连 · 前端设计 Skill'],['rules','离线规则'],['lora','本机前端 LoRA'],['hybrid','DeepSeek → 本机前端 LoRA'],['custom','其他 OpenAI 兼容接口']]
        .map(([value,text])=>el('option',{value,text})));
    provider.value = current?.provider || 'rules';
    const field = (name, control) => el('div',{class:'ai-field'}, el('label',{for:control.id,text:name}),control);
    const base = el('input',{id:'aiBase',class:'txt',type:'url',spellcheck:'false',autocomplete:'off'});
    const model = el('input',{id:'aiModel',class:'txt',spellcheck:'false',autocomplete:'off'});
    const key = el('input',{id:'aiKey',class:'txt',type:'password',autocomplete:'off',placeholder:'仅在这里输入密钥'});
    const remember = el('input',{type:'checkbox',id:'aiRemember'});
    const saveKey = el('label',{class:'remember-key'},remember,'在此浏览器长期保存密钥（明文）');
    const note = el('p',{class:'ai-note'});
    const result = el('span',{class:'ai-test-result',role:'status'});
    const test = el('button',{type:'button',class:'ai-test-btn',text:'测试连接'});
    const testRow = el('div',{class:'ai-test-row'},test,result);
    const fields = el('div',{},field('API Base URL',base),field('模型名称',model),field('API Key',key),saveKey);
    const save = el('button',{type:'button',class:'primary-btn',text:'保存配置'});
    let testing;
    const report = (text='',cls='')=>{ result.textContent=text; result.className='ai-test-result '+cls; };
    const reset = () => { testing?.abort(); testing=null; test.disabled=false; report(); };
    function change() {
      reset();
      const mode = provider.value;
      const official = mode==='deepseek' || mode==='hybrid';
      const cloud = official || mode==='custom';
      fields.hidden = !cloud;
      testRow.hidden = mode==='rules';
      const cfg = mode===current?.provider ? current : official ? DEEPSEEK : {base:'https://api.openai.com/v1',model:'gpt-4o-mini'};
      base.value=cloud?cfg.base:'';
      model.value=cloud?cfg.model:'';
      key.value=cloud?cfg.key||'':'';
      remember.checked=false;
      base.readOnly=official;
      key.placeholder=official && systemKey?'留空使用本机 DEEPSEEK_API_KEY':'仅在这里输入密钥';
      note.textContent = mode==='rules' ? '不联网，直接在浏览器中执行。试试“生成三个不同风格的按钮”或“给它加上边框”。' :
        mode==='deepseek' ? '已启用前端设计 Skill。DeepSeek 直接生成可编辑组件和布局，无需本机模型。每次生成发送指令与可见图层摘要，每次测试仅发送示例。均会调用一次云端 API，可能产生费用。' :
        mode==='hybrid' ? 'DeepSeek 规划设计，本机 LoRA 解析每一步，编辑器校验后应用。每次执行或测试会调用一次云端 API，可能产生费用。仅发送指令与简短页面摘要。密钥由本机服务转交 DeepSeek。' :
        mode==='lora' ? '先启动项目里的 start-ai.cmd。仅向本机发送中文指令，无需密钥。支持修改选区、创建组件和整页换版。' :
        '指令和页面结构将发往下方接口。密钥默认只保留在当前标签页。测试会发送一次短请求，执行指令最多尝试三次，可能产生费用。';
      if (official) report(systemKey?'已检测到本机环境变量，无需填写密钥':mode==='deepseek'?'请输入 DeepSeek API Key':'需启动 start-ai.cmd 和配置密钥');
      if (mode==='lora') report('127.0.0.1:8765 · layout-studio-frontend');
    }
    function config() {
      if (provider.value==='rules') return null;
      if (provider.value==='lora') return LOCAL_AI;
      return checkConfig({provider:provider.value,base:base.value.trim(),key:key.value.trim(),model:model.value.trim()});
    }
    provider.addEventListener('change',change);
    base.addEventListener('input',()=>{key.value='';});
    fields.addEventListener('input',reset);
    test.addEventListener('click',async()=>{
      testing = new AbortController();
      const signal=testing.signal;
      test.disabled=true;
      report('正在测试…','is-busy');
      try {
        const cfg=config();
        if (usesDeepSeek(cfg)) {
          const data=await deepSeekRequest(cfg,'给我生成一个商标',{},signal);
          if (cfg.provider==='deepseek') {
            const sample=LB.buildTemplate('portfolio');
            const edit=LB.designStep(sample,data.steps[0],sample.root.id);
            if (edit?.ops?.[0]?.node?.type!=='Logo' || !LB.applyOps(sample,edit.ops).ok) throw new Error('返回的商标未通过画布校验');
            report('DeepSeek 直连与前端设计 Skill 测试通过','is-ok');
            return;
          }
          if (data.steps[0]?.plan?.add!=='logo') throw new Error('LoRA 未识别为新增商标，请检查适配器版本');
          report('DeepSeek 和本机 LoRA 均已通过商标测试','is-ok');
          return;
        }
        const local=cfg.provider==='lora';
        const reply=await chatCompletion(cfg,[{role:'user',content:local?'生成一个按钮':'Only reply OK.'}],signal,true);
        if (signal.aborted) return;
        if (local && parseJsonLoose(reply)?.add!=='button') throw new Error('本机模型未返回预期的按钮操作');
        report(local?'已连接，按钮生成测试通过':'接口已连接','is-ok');
      } catch(e) {
        if (!signal.aborted) report(e.message,'is-err');
      } finally { if(!signal.aborted) test.disabled=false; }
    });
    function persist(cfg) {
      const store = cfg?.key && !remember.checked ? sessionStorage : localStorage;
      store.setItem(AI_KEY,JSON.stringify(cfg));
      (store===localStorage ? sessionStorage : localStorage).removeItem(AI_KEY);
      pendingAI?.abort();
      updateCmdMode();
      closeModal();
      toast(!cfg?'已启用离线规则':cfg.provider==='lora'?'已启用本机前端 LoRA':cfg.provider==='deepseek'?'已启用 DeepSeek 直连与前端设计 Skill':cfg.provider==='hybrid'?'已启用 DeepSeek → 本机 LoRA':'已切换至 '+truncate(cfg.model,24));
    }
    save.addEventListener('click',()=>{
      try {persist(config());} catch(e) {report(e.message,'is-err');}
    });
    const cancel = el('button',{type:'button',class:'ghost-btn',text:'取消',onclick:closeModal});
    const clear = el('button',{type:'button',class:'link-btn',text:'清除配置',onclick:()=>persist(null)});
    change();
    const card=el('div',{class:'modal-card ai-card'},
      el('div',{class:'modal-head'},
        el('div',{},el('h2',{class:'modal-title',text:'前端助手'}),el('p',{class:'modal-sub',text:'用中文生成组件、修改样式或调整布局'})),
        el('button',{type:'button',class:'modal-close',title:'关闭',html:svgIcon('close',16),onclick:closeModal})),
      el('div',{class:'ai-body'},field('指令处理方式',provider),note,fields,testRow),
      el('div',{class:'modal-foot-row'},clear,cancel,save));
    const dialog=openDialog('前端助手','ai-dialog',card);
    dialog.addEventListener('close',reset,{once:true});
  }

  /* ====================================================================== *
   * 10. 窄屏面板（把左侧「添加与风格」、右侧「属性」当底部抽屉用）
   * ====================================================================== */
  function openPanel(which) {
    if (!isNarrow()) return;
    if (state.drag) cancelDrag();
    if (ptr) onPointerCancel();
    toastLayer.replaceChildren();
    const panel = which === 'add' ? leftPanel : rightPanel;
    if (which === 'add') renderLayers();
    const other = which === 'add' ? rightPanel : leftPanel;
    other.classList.remove('is-open');
    panel.classList.add('is-open');
    sheetMask.classList.add('is-open');
    state.sheet = which;
    if (which === 'props') {
      propsBody.scrollTop = 0;
      renderProps();
    }
    scheduleHandle();
  }

  function closePanels() {
    if (!state.sheet) return;
    state.multiMode = false;
    leftPanel.classList.remove('is-open');
    rightPanel.classList.remove('is-open');
    sheetMask.classList.remove('is-open');
    state.sheet = null;
    scheduleHandle();
  }

  /* ====================================================================== *
   * 11. 模式 / 断点 / 初始化 / 事件绑定
   * ====================================================================== */
  function updateModeUI() {
    $$('#modeSeg .seg-btn').forEach((b) => b.classList.toggle('is-active', b.getAttribute('data-mode') === state.placeMode));
    if (canvasTip) {
      canvasTip.textContent = state.placeMode === 'free'
        ? '拖动摆放 · 双击改字 · Shift 多选'
        : '拖动排序 · 支持跨容器移动';
    }
  }

  function setPlaceMode(mode) {
    mode = mode === 'flow' ? 'flow' : 'free';
    if (state.placeMode === mode) { updateModeUI(); return; }
    state.placeMode = mode;
    try { localStorage.setItem(MODE_KEY, mode); } catch (e) { /* ignore */ }
    updateModeUI();
    toast(mode === 'free' ? '自由摆放：拖动可放到任意位置' : '排序：拖动可插入到列表中的任意位置');
  }

  function updateWidthLabel() {
    const w = Math.round(frame.getBoundingClientRect().width / zoomFactor());
    const label = $('#widthLabel');
    if (label && w > 0) label.textContent = w + ' px';
    scheduleHandle();
  }

  function setBreakpoint(bp, persist = true) {
    if (BPS.indexOf(bp) < 0) return;
    if (state.drag) cancelDrag();
    if (state.editing) state.editing.commit();
    const changed = state.breakpoint !== bp;
    state.breakpoint = bp;
    if (changed) frame.style.minHeight='';
    if (persist) { try { localStorage.setItem(BP_KEY, bp); } catch (e) { /* ignore */ } }
    updateBreakpointUI();
    renderBpPanel();
    renderCanvas();
    updateWidthLabel();
    scheduleHandle();
    renderProps();
    if (changed && persist) toast('已切换到' + BP_NAMES[bp] + '画布');
  }

  function updateBreakpointUI() {
    frame.setAttribute('data-bp', state.breakpoint);
    applyZoomFrame();
    $$('#bpSeg .seg-btn').forEach((b) => b.classList.toggle('is-active', b.getAttribute('data-bp') === state.breakpoint));
    const lbl = $('#bpLabel');
    if (lbl) lbl.textContent = BP_NAMES[state.breakpoint] + '画布';
    $('#bpIcon').innerHTML = svgIcon(state.breakpoint, 15);
    $('#dockDevice').innerHTML = svgIcon(state.breakpoint, 17);
    requestAnimationFrame(updateWidthLabel);
    setTimeout(updateWidthLabel, 320);
  }

  function onGlobalKeydown(e) {
    if (e.key === 'Escape') {
      if (isModalOpen()) { e.preventDefault(); closeModal(); return; }
      if (state.editing) { state.editing.cancel(); return; }
      if (state.sheet) { closePanels(); return; }
      if (state.drag) { cancelDrag(); return; }
      const ae = document.activeElement;
      if (ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA')) { ae.blur(); return; }
      if (state.multi.length) { select(state.selectedId); return; }
      if (state.selectedId !== state.scene.root.id) select(state.scene.root.id);
      return;
    }
    const t = e.target;
    const typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
    if (typing || state.sheet || state.drag || state.resize || e.isComposing) return;
    if (isModalOpen()) return;
    const mod = e.ctrlKey || e.metaKey;
    const key = String(e.key || '').toLowerCase();
    if (mod && key === 'z') { e.preventDefault(); if (e.shiftKey) redo(); else undo(); return; }
    if (mod && key === 'y') { e.preventDefault(); redo(); return; }
    if (mod && key === 'd') { e.preventDefault(); duplicateSelected(); return; }
    if (mod || e.altKey) return;
    if (e.key === '?') { e.preventDefault(); openHelp(); return; }
    if (key === 'p') { e.preventDefault(); openPreview(); return; }
    if (key === '/') { e.preventDefault(); cmdInput.focus(); return; }
    if (key === 'l' || key === 'h') {
      e.preventDefault();
      if (e.repeat) return;
      if (state.multi.length) { toast('请在图层面板逐个操作'); return; }
      toggleFlag(state.selectedId, key === 'l' ? 'locked' : 'hidden');
      return;
    }
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); deleteSelected(); return; }
    if (e.key === ']' || e.key === '}') { e.preventDefault(); restackSelected('up'); return; }
    if (e.key === '[' || e.key === '{') { e.preventDefault(); restackSelected('down'); return; }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      const anyFree = selectionIds().some((id) => {
        const i = LB.findNode(state.scene, id);
        return i && !i.isRoot && i.node.props && i.node.props.free;
      });
      if (!anyFree) return;
      e.preventDefault();
      const step = e.shiftKey ? 10 : 1;
      if (e.key === 'ArrowLeft') nudgeSelected(-step, 0);
      else if (e.key === 'ArrowRight') nudgeSelected(step, 0);
      else if (e.key === 'ArrowUp') nudgeSelected(0, -step);
      else nudgeSelected(0, step);
    }
  }

  function bindEvents() {
    $('#btnPreview').addEventListener('click', openPreview);
    $('#btnHelp').addEventListener('click', openHelp);
    $('#panelHelp').addEventListener('click', openHelp);
    $$('[data-pane]').forEach((b) => b.addEventListener('click', () => switchPane(b.dataset.pane)));
    $('#multiMode').addEventListener('click', () => {
      state.multiMode = !state.multiMode;
      renderLayers();
      if (isNarrow() && !state.multiMode) openPanel('props');
    });
    $('#dockDevice').addEventListener('click', openDevicePicker);
    $('#dockLayers').addEventListener('click', () => { switchPane('layers'); openPanel('add'); });
    $('#btnUndo').addEventListener('click', undo);
    $('#btnRedo').addEventListener('click', redo);

    $('#modeSeg').addEventListener('click', (e) => {
      const b = e.target.closest('.seg-btn');
      if (b && b.getAttribute('data-mode')) setPlaceMode(b.getAttribute('data-mode'));
    });

    $('#bpSeg').addEventListener('click', (e) => {
      const b = e.target.closest('.seg-btn');
      if (b && b.getAttribute('data-bp')) setBreakpoint(b.getAttribute('data-bp'));
    });

    // 画布缩放控件 / Ctrl+滚轮 / 双指捏合
    const zoomOutBtn = $('#zoomOut'), zoomInBtn = $('#zoomIn'), zoomLabelBtn = $('#zoomLabel');
    if (zoomOutBtn) zoomOutBtn.addEventListener('click', () => zoomBy(-0.1));
    if (zoomInBtn) zoomInBtn.addEventListener('click', () => zoomBy(0.1));
    if (zoomLabelBtn) zoomLabelBtn.addEventListener('click', resetZoom);
    viewport.addEventListener('wheel', onCanvasWheel, { passive: false });

    // 双击文字元素：原位改字
    mount.addEventListener('dblclick', onCanvasDblClick);

    // 宽度缩放手柄（只改宽度）
    if (resizeEl) {
      resizeEl.addEventListener('pointerdown', (e) => {
        const h = e.target && e.target.closest ? e.target.closest('.rh') : null;
        if (!h) return;
        const pos = h.getAttribute('data-pos') || 'e';
        startResize(e, (pos === 'w' || pos === 'nw' || pos === 'sw') ? 'w' : 'e');
      });
    }

    // 左栏：恢复默认 / 清空 / 保存草稿
    const btnReset = $('#btnReset'); if (btnReset) btnReset.addEventListener('click', resetToDefault);
    const btnClear = $('#btnClear'); if (btnClear) btnClear.addEventListener('click', clearCanvas);
    const btnSaveDraft = $('#btnSaveDraft'); if (btnSaveDraft) btnSaveDraft.addEventListener('click', saveDraft);

    $('#btnExport').addEventListener('click', openExportModal);
    $('#btnAi').addEventListener('click', openAiModal);
    cmdMode.addEventListener('click', openAiModal);

    cmdRun.addEventListener('click', async () => {
      if (pendingAI) { pendingAI.abort(); return; }
      const value = cmdInput.value;
      const ok = await runCommand(value);
      finishCommand(ok,value);
    });
    cmdInput.addEventListener('keydown', async (e) => {
      if (e.key === 'Enter' && !e.isComposing) {
        e.preventDefault();
        const value = cmdInput.value;
        const ok = await runCommand(value);
        finishCommand(ok,value);
      }
    });

    // 窄屏底部抽屉
    $('#dockProps').addEventListener('click', () => { if (state.sheet === 'props') closePanels(); else openPanel('props'); });
    $('#dockAdd').addEventListener('click', () => { switchPane('insert'); openPanel('add'); });
    $$('[data-close-sheet]').forEach((b) => b.addEventListener('click', closePanels));
    sheetMask.addEventListener('pointerdown', (e) => { e.preventDefault(); closePanels(); });

    // 画布：统一用 Pointer Events（鼠标 + 触摸）
    viewport.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove, { passive: false });
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerCancel);
    mount.addEventListener('pointermove', onHoverMove);
    mount.addEventListener('pointerleave', clearHover);
    viewport.addEventListener('scroll', () => {
      if (!state.drag && viewport.scrollTop<=0) frame.style.minHeight='';
      scheduleHandle();
    }, { passive: true });
    viewport.addEventListener('contextmenu', (e) => e.preventDefault());
    viewport.addEventListener('gesturestart', (e) => e.preventDefault());
    viewport.addEventListener('dragstart', (e) => e.preventDefault());
    handleEl.addEventListener('click', (e) => e.preventDefault());

    // 介绍页内嵌演示随外框切换设备，独立编辑器继续沿用用户选择。
    if (window.self !== window.top) {
      const syncDevice = () => {
        const bp = window.innerWidth <= 480 ? 'mobile' : isNarrow() ? 'tablet' : 'desktop';
        if (state.breakpoint !== bp) setBreakpoint(bp, false);
      };
      [480, 820].forEach((w) => window.matchMedia('(max-width: ' + w + 'px)').addEventListener('change', syncDevice));
      syncDevice();
    }
    window.addEventListener('resize', () => {
      if (state.sheet && !isNarrow()) closePanels();
      if (state.drag) cancelDrag();
      applyZoomFrame();
      updateWidthLabel();
    });
    window.addEventListener('blur', () => {
      if (ptr && ptr.timer) clearTimeout(ptr.timer);
      ptr = null;
      if (state.drag) cancelDrag();
    });
    window.addEventListener('keydown', onGlobalKeydown);
  }

  function init() {
    $('#btnPreview').insertAdjacentHTML('afterbegin', svgIcon('play', 16));
    $('#btnExport').insertAdjacentHTML('afterbegin', svgIcon('code', 17));
    $('#btnHelp').innerHTML = svgIcon('keyboard', 19);
    $('#panelHelp').innerHTML = svgIcon('help', 17);
    $('#btnAi').innerHTML = svgIcon('settings', 17);
    $$('.topbar-center button').forEach((b) => {
      b.setAttribute('aria-label', b.textContent);
      if (!b.title) b.title = b.textContent;
      b.innerHTML = svgIcon(b.dataset.bp || b.dataset.mode, 16) + '<span>' + b.textContent + '</span>';
    });
    $$('[data-pane]').forEach((b) => {
      const icon = { insert: 'add', layers: 'layers', drafts: 'folder' }[b.dataset.pane];
      b.insertAdjacentHTML('afterbegin', svgIcon(icon, 15));
    });
    if (isNarrow()) cmdInput.placeholder = '说一句话修改布局…';
    $('#btnUndo').innerHTML = svgIcon('undo', 18);
    $('#btnRedo').innerHTML = svgIcon('redo', 18);
    $('#cmdIcon').innerHTML = svgIcon('spark', 17);
    handleEl.innerHTML = svgIcon('grip', 14) + '<span>拖动</span>';
    $$('[data-close-sheet]').forEach((b) => { b.innerHTML = svgIcon('close', 16); });
    if (resizeEl) {
      resizeEl.innerHTML = ['w', 'e', 'nw', 'ne', 'sw', 'se'].map((p) => '<button type="button" class="rh" data-pos="' + p + '" tabindex="-1" aria-label="拖动调整宽度"></button>').join('');
    }

    buildPalette();
    buildTemplates();
    buildSuggestions();

    try {
      const savedMode = localStorage.getItem(MODE_KEY);
      if (savedMode === 'free' || savedMode === 'flow') state.placeMode = savedMode;
      const savedSnap = localStorage.getItem(SNAP_KEY);
      if (savedSnap === 'element' || savedSnap === 'grid' || savedSnap === 'off') state.snapMode = savedSnap;
      const savedGrab = localStorage.getItem(GRAB_KEY);
      if (savedGrab === 'block' || savedGrab === 'inner') state.grabMode = savedGrab;
    } catch (e) { /* ignore */ }
    try {
      const savedBp = localStorage.getItem(BP_KEY);
      if (savedBp && BPS.indexOf(savedBp) >= 0) state.breakpoint = savedBp;
      else if (isNarrow()) state.breakpoint = window.innerWidth <= 480 ? 'mobile' : 'tablet';
    } catch (e2) {
      if (isNarrow()) state.breakpoint = window.innerWidth <= 480 ? 'mobile' : 'tablet';
    }

    state.scene = loadSavedScene() || LB.buildTemplate('portfolio');
    state.selectedId = state.scene.root.id;
    state.history = { past: [], future: [] };

    bindEvents();
    renderBpPanel();
    renderDraftList();
    updateBreakpointUI();
    updateCmdMode();
    renderAll();

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(() => {
        const w = frame.clientWidth;
        if (w === state.frameW) return;
        state.frameW = w;
        updateWidthLabel();
        applyFreeLayout();
        updateFreeContainers();
        scheduleResizeHandles();
        scheduleHandle();
      });
      ro.observe(frame);
    }
    updateWidthLabel();
  }

  /* 调试 / 自动化测试入口（不影响正常使用） */
  window.__layoutStudio = {
    state: state, LB: LB, select: select, renderAll: renderAll, renderProps: renderProps,
    runCommand: runCommand, undo: undo, redo: redo, addNodeFromPalette: addNodeFromPalette,
    setPlaceMode: setPlaceMode, toggleFreePosition: toggleFreePosition,
    openPanel: openPanel, closePanels: closePanels, openExportModal: openExportModal, openAiModal: openAiModal,
    setZoom: setZoom, zoomBy: zoomBy, resetZoom: resetZoom, setBreakpoint: setBreakpoint,
    setSnapMode: setSnapMode, setGrabMode: setGrabMode,
    alignSelected: alignSelected, restackSelected: restackSelected, nudgeSelected: nudgeSelected, freeSelected: freeSelected,
    resetToDefault: resetToDefault, clearCanvas: clearCanvas, saveDraft: saveDraft, renderDraftList: renderDraftList,
    importSceneText: importSceneText, startInlineEdit: startInlineEdit,
    deleteSelected: deleteSelected, duplicateSelected: duplicateSelected, patchNode: patchNode,
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
