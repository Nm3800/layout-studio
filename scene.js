/* Layout Studio — 场景核心（纯逻辑，无 DOM 依赖）
 * Token 体系 / Scene Schema 校验 / Ops 执行器 / 模板 / 确定性代码生成 / 本地自然语言解析
 * 浏览器挂到 window.LB，Node 下可 require 做测试。
 */
(function (root) {
  'use strict';

  /* ------------------------------------------------------------------ *
   * 1. Token 体系
   * ------------------------------------------------------------------ */

  // 间距刻度（下标 0..10），4px 步进直到 64
  const SPACE = [0, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64];
  const SPACE_TW = { 0: '0', 4: '1', 8: '2', 12: '3', 16: '4', 20: '5', 24: '6', 32: '8', 40: '10', 48: '12', 64: '16' };

  const HEADING_TOKENS = {
    1: { base: 28, md: 40, line: 1.15, track: '-0.02em' },
    2: { base: 24, md: 32, line: 1.2, track: '-0.015em' },
    3: { base: 20, md: 24, line: 1.25, track: '-0.01em' },
    4: { base: 18, md: 20, line: 1.35, track: '-0.01em' },
  };
  const TEXT_SIZES = { sm: { px: 14, md: 14, line: 1.6 }, base: { px: 16, md: 16, line: 1.65 }, lg: { px: 16, md: 18, line: 1.6 } };

  // 字号独立于 H1–H4。旧场景沿用默认值，调大/调小在两个断点各自的字号上增减。
  const FONT_MIN = 8, FONT_MAX = 160;
  function fontSizes(node) {
    const token = node.type === 'Heading' ? HEADING_TOKENS[prop(node,'level')] : TEXT_SIZES[prop(node,'size')];
    const { fontSize, mobileFontSize } = node.props;
    return { desktop: fontSize ?? token.md, mobile: mobileFontSize ?? fontSize ?? token.base ?? token.px };
  }

  const ACCENTS = {
    blue: { label: '蓝', light: { accent: '#2563eb', fg: '#ffffff' }, dark: { accent: '#60a5fa', fg: '#0b1220' } },
    violet: { label: '紫', light: { accent: '#7c3aed', fg: '#ffffff' }, dark: { accent: '#a78bfa', fg: '#1a1033' } },
    emerald: { label: '绿', light: { accent: '#059669', fg: '#ffffff' }, dark: { accent: '#34d399', fg: '#06281e' } },
    amber: { label: '橙', light: { accent: '#b45309', fg: '#ffffff' }, dark: { accent: '#fbbf24', fg: '#2a1a00' } },
    rose: { label: '玫', light: { accent: '#e11d48', fg: '#ffffff' }, dark: { accent: '#fb7185', fg: '#2b0712' } },
  };

  const MODES = {
    light: { label: '浅色', bg: '#f8fafc', surface: '#ffffff', surface2: '#f1f5f9', text: '#0f172a', muted: '#5f6c80', border: '#e2e8f0' },
    dark: { label: '深色', bg: '#0b1220', surface: '#121c2e', surface2: '#1b2740', text: '#f1f5f9', muted: '#94a3b8', border: '#243149' },
  };

  const RADII = {
    sm: { label: '小', px: 6 },
    md: { label: '中', px: 12 },
    lg: { label: '大', px: 18 },
  };

  const FONTS = {
    sans: { label: '现代', stack: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif' },
    serif: { label: '衬线', stack: 'Georgia, "Times New Roman", "Noto Serif SC", "Songti SC", "SimSun", serif' },
  };

  const MAX_WIDTHS = { full: null, xs: 420, sm: 640, md: 880, page: 1120, narrow: 720 };

  const DEFAULT_THEME = { accent: 'blue', mode: 'light', radius: 'md', font: 'sans' };
  const ROOT_DEFAULTS = { gap: 8, pad: 8, maxW: 'page', align: 'stretch' };
  const NODE_DEFAULTS = {
    Stack: { direction: 'col', gap: 4, pad: 0, align: 'stretch', justify: 'start', surface: 'none', maxW: 'full' },
    Grid: { cols: 3, gap: 4, pad: 0, surface: 'none', maxW: 'full' },
    Heading: { text: '标题文字', level: 2, align: 'left', tone: 'default', weight: 'medium' },
    Text: { text: '这里是一段说明文字。', size: 'base', tone: 'default', align: 'left', weight: 'normal' },
    Logo: { text:'叠光', motif:'fold', fill:'indigo', size:48 },
    Button: { text: '按钮', variant: 'primary', width: 'hug' },
    Input: { label: '字段标签', placeholder: '请输入' },
    Image: { src: '', alt: '图片', ratio: '16:9' },
    Badge: { text: '标签', tone: 'accent' },
    Divider: {},
  };

  const TYPE_LABELS = { Stack: '堆叠容器', Grid: '网格', Heading: '标题', Text: '正文', Button: '按钮', Logo:'商标', Input: '输入框', Image: '图片', Badge: '徽章', Divider: '分隔线' };
  const CONTAINERS = { Stack: true, Grid: true };

  function resolveTheme(theme) {
    const t = Object.assign({}, DEFAULT_THEME, theme || {});
    const accentDef = ACCENTS[t.accent] || ACCENTS.blue;
    const modeDef = MODES[t.mode] || MODES.light;
    const ac = (modeDef === MODES.dark ? accentDef.dark : accentDef.light);
    return {
      bg: modeDef.bg,
      surface: modeDef.surface,
      surface2: modeDef.surface2,
      text: modeDef.text,
      muted: modeDef.muted,
      border: modeDef.border,
      accent: ac.accent,
      accentFg: ac.fg,
      accentSoft: 'color-mix(in srgb, ' + ac.accent + ' 12%, ' + modeDef.bg + ')',
      radius: (RADII[t.radius] || RADII.md).px + 'px',
      font: (FONTS[t.font] || FONTS.sans).stack,
    };
  }

  function cssVars(theme) {
    const r = resolveTheme(theme);
    return {
      '--bg': r.bg,
      '--surface': r.surface,
      '--surface-2': r.surface2,
      '--text': r.text,
      '--muted': r.muted,
      '--border': r.border,
      '--accent': r.accent,
      '--accent-fg': r.accentFg,
      '--accent-soft': r.accentSoft,
      '--radius': r.radius,
      '--font': r.font,
    };
  }

  /* ------------------------------------------------------------------ *
   * 2. ID / 场景基础工具
   * ------------------------------------------------------------------ */

  let seq = Math.floor(Math.random() * 4096);
  function newId(prefix) {
    seq += 1;
    return (prefix || 'n') + '_' + seq.toString(36) + Math.floor(Math.random() * 1296).toString(36);
  }
  function clone(obj) { return JSON.parse(JSON.stringify(obj)); }
  function isObj(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }
  function isContainer(node) { return !!node && CONTAINERS[node.type] === true; }

  function createNode(kind, opts) {
    opts = opts || {};
    const n = (type, props, children) => {
      const p = Object.assign({}, NODE_DEFAULTS[type], props || {});
      const out = { id: newId('n'), type: type, props: p };
      if (children) out.children = children;
      return out;
    };
    switch (kind) {
      case 'Block':
      case 'Stack':
        return n('Stack', { pad: 6, gap: 4 }, [
          n('Heading', { text: opts.text || '区块标题', level: 3 }),
          n('Text', { text: '在这里补充说明这个区块的内容，保持简短清晰。', size: 'base', tone: 'muted' }),
        ]);
      case 'Card':
        return n('Stack', { surface: 'card', pad: 6, gap: 3 }, [
          n('Heading', { text: opts.text || '卡片标题', level: 4 }),
          n('Text', { text: '补充一句简短说明，让信息更清楚。', size: 'base', tone: 'muted' }),
        ]);
      case 'Grid3': {
        const titles = ['清晰的结构', '顺手的细节', '可靠的交付'];
        const descs = ['用一致的结构组织信息，让读者一眼看清重点。', '恰到好处的留白与层级，降低理解成本。', '从第一稿到上线，每一步都保持可控与可预期。'];
        const cards = titles.map((title, i) => n('Stack', { surface: 'card', pad: 6, gap: 2 }, [
          n('Badge', { text: '0' + (i + 1), tone: 'neutral' }),
          n('Heading', { text: title, level: 4 }),
          n('Text', { text: descs[i], size: 'base', tone: 'muted' }),
        ]));
        return n('Grid', { cols: 3, gap: 5 }, cards);
      }
      case 'Heading':
        return n('Heading', { text: opts.text || '新的标题', level: opts.level || 2, align: 'left' });
      case 'Text':
        return n('Text', { text: opts.text || '这里是一段新的正文内容，用来补充说明。', size: 'base', tone: 'default', align: 'left' });
      case 'Row': {
        return n('Stack', { direction: 'row', pad: 4, gap: 4, align: 'center', justify: 'between' }, [
          n('Heading', { text: opts.text || '横向容器', level: 4 }),
          n('Text', { text: '左右并排的两块内容', size: 'sm', tone: 'muted' }),
        ]);
      }
      case 'Grid2':
      case 'Grid4': {
        const cols = kind === 'Grid2' ? 2 : 4;
        const cards = [];
        for (let i = 0; i < cols; i++) {
          cards.push(n('Stack', { surface: 'card', pad: 5, gap: 2 }, [
            n('Badge', { text: '0' + (i + 1), tone: 'neutral' }),
            n('Heading', { text: (cols === 2 ? '双列卡片 ' : '四列卡片 ') + (i + 1), level: 4 }),
            n('Text', { text: '简短说明这一列的内容。', size: 'sm', tone: 'muted' }),
          ]));
        }
        return n('Grid', { cols: cols, gap: 4 }, cards);
      }
      case 'Button':
        return n('Button', { text: opts.text || '按钮', variant: opts.variant || 'primary', width: 'hug' });
      case 'Input':
        return n('Input', { label: opts.label || '字段标签', placeholder: opts.placeholder || '请输入' });
      case 'Logo': return n('Logo', {text:opts.text ?? '叠光'});
      case 'Image':
        return n('Image', { src: opts.src || '', alt: opts.alt || '图片', ratio: opts.ratio || '16:9' });
      case 'Badge':
        return n('Badge', { text: opts.text || '新标签', tone: opts.tone || 'accent' });
      case 'Divider':
        return n('Divider', {});
      case 'Login':
      case 'Signup':
      case 'Search':
        return frontendBlock(kind.toLowerCase());
      default:
        throw new Error('未知组件类型：' + kind);
    }
  }

  function walk(node, fn, parent, index) {
    if (!node) return;
    fn(node, parent, index);
    if (Array.isArray(node.children)) {
      node.children.forEach((c, i) => walk(c, fn, node, i));
    }
  }

  function findNode(scene, id) {
    if (!scene || !scene.root || !id) return null;
    let result = null;
    walk(scene.root, (node, parent, index) => {
      if (!result && node.id === id) result = { node: node, parent: parent || null, index: index == null ? -1 : index, isRoot: parent == null };
    });
    return result;
  }

  function findPath(scene, id) {
    const path = [];
    function dfs(node, trail) {
      const next = trail.concat(node);
      if (node.id === id) { path.push.apply(path, next); return true; }
      if (Array.isArray(node.children)) {
        for (const c of node.children) if (dfs(c, next)) return true;
      }
      return false;
    }
    if (scene && scene.root) dfs(scene.root, []);
    return path;
  }

  function collectNodes(node, pred) {
    const out = [];
    walk(node, (n) => { if (pred(n)) out.push(n); });
    return out;
  }

  function isDescendantOf(node, id) {
    let found = false;
    walk(node, (n) => { if (n.id === id) found = true; });
    return found;
  }

  function reId(node) {
    const copy = clone(node);
    walk(copy, (n) => { n.id = newId('n'); });
    return copy;
  }

  function prop(node, key) {
    if (!node) return undefined;
    const isRoot = node.__root === true;
    const defaults = isRoot ? ROOT_DEFAULTS : (NODE_DEFAULTS[node.type] || {});
    if (node.props && Object.prototype.hasOwnProperty.call(node.props, key)) return node.props[key];
    return defaults[key];
  }

  /* ---- 自由定位：按断点解析实际摆放位置 / 生成写入补丁 ---- */
  const BP_ORDER = ['desktop', 'tablet', 'mobile'];
  const BP_DEFAULT_PW = { desktop: 1120, tablet: 768, mobile: 390 };

  // 把一条摆放记录钳制在父容器宽度内（至少保留 48px 在容器内；pullIn=true 时尽量完整拉回容器内）
  function fitFreeRec(rec, parentW, pullIn) {
    const pw = parentW > 0 ? parentW : 0;
    let w = rec.w > 0 ? Math.round(rec.w) : 0;
    let x = Math.round(rec.x || 0);
    if (pw > 0 && w > 0) {
      if (w > pw) w = pw;
      if (pullIn && x > 0 && x + w > pw) x = Math.max(0, pw - w);
      const minX = w > 48 ? -(w - 48) : 0;
      const maxX = Math.max(minX, pw - Math.min(48, w));
      x = Math.max(minX, Math.min(maxX, x));
    }
    return { x: x, y: Math.round(rec.y || 0), w: w, z: rec.z || 0 };
  }

  // 解析某节点在指定断点下的自由位置：有该断点记录直接用；否则从已有记录（或旧版单套 x/y/w）等比缩放
  function resolveFree(node, bp, parentW) {
    const p = (node && node.props) || {};
    if (!p.free) return null;
    const fb = isObj(p.freeBy) ? p.freeBy : null;
    const own = fb && isObj(fb[bp]) ? fb[bp] : null;
    if (own) return fitFreeRec({ x: own.x, y: own.y, w: own.w || 0, z: own.z != null ? own.z : (p.z || 0) }, parentW);
    let base = null, baseBp = null;
    if (fb) {
      for (const k of BP_ORDER) {
        if (isObj(fb[k]) && fb[k].x != null) { base = fb[k]; baseBp = k; break; }
      }
    }
    if (!base) { base = { x: p.x || 0, y: p.y || 0, w: p.w || 0, z: p.z || 0, pw: 0 }; baseBp = bp; }
    const srcPw = base.pw > 0 ? base.pw : (BP_DEFAULT_PW[baseBp] || 1120);
    const f = parentW > 0 ? Math.max(0.3, Math.min(1.6, parentW / srcPw)) : 1;
    return fitFreeRec({
      x: Math.round((base.x || 0) * f), y: base.y || 0, w: Math.round((base.w || 0) * f),
      z: base.z != null ? base.z : (p.z || 0),
    }, parentW, true);
  }

  // 跨出原容器时仅切换渲染坐标系，保留原图层树，取消自由定位即可复位。
  function onCanvas(node, bp) {
    const p = node.props || {};
    if (!p.free) return false;
    const fb = p.freeBy || {};
    const rec = bp && (fb[bp] || BP_ORDER.map(k => fb[k]).find(Boolean));
    return rec ? !!rec.canvas : !!p.canvas;
  }

  function renderRoot(scene, bp) {
    const detached = [];
    function project(node) {
      if (!node.children) return node;
      const children = [];
      for (const child of node.children) {
        if (child.props.hidden) continue;
        const dest = node !== scene.root && onCanvas(child, bp) ? detached : children;
        dest.push(project(child));
      }
      return { ...node, children };
    }
    const root = scene.root.children ? project(scene.root) : {...scene.root, children:[]};
    root.children.push(...detached);
    return root;
  }

  // 生成写入某断点摆放记录的 update_props 补丁（同时镜像到顶层 x/y/w/z 作为主记录）
  function freePatch(node, bp, rec, parentW) {
    const p = (node && node.props) || {};
    const fb = Object.assign({}, isObj(p.freeBy) ? p.freeBy : {});
    const own = isObj(fb[bp]) ? fb[bp] : null;
    const z = rec.z != null ? rec.z : (own && own.z != null ? own.z : (p.z || 1));
    const r = { x: Math.round(rec.x || 0), y: Math.round(rec.y || 0), w: Math.max(0, Math.round(rec.w || 0)) };
    if (parentW > 0) r.pw = Math.round(parentW);
    if (z) r.z = z;
    const canvas = rec.canvas ?? onCanvas(node, bp);
    if (canvas) r.canvas = true;
    fb[bp] = r;
    return { free: true, x: r.x, y: r.y, w: r.w, z: z || 1, freeBy: fb, ...(canvas || p.canvas ? { canvas } : {}) };
  }

  /* ------------------------------------------------------------------ *
   * 3. Schema 校验
   * ------------------------------------------------------------------ */

  const vEnum = (values) => (v, path) => (values.indexOf(v) >= 0 ? null : path + ' 必须是 ' + values.join(' / ') + ' 之一');
  const vInt = (min, max) => (v, path) => (Number.isInteger(v) && v >= min && v <= max ? null : path + ' 必须是 ' + min + '–' + max + ' 的整数');
  const vStr = (max, allowEmpty) => (v, path) => (typeof v === 'string' && (allowEmpty || v.length > 0) && v.length <= max ? null : path + ' 必须是' + (allowEmpty ? '' : '非空') + '字符串且不超过 ' + max + ' 字');

  const vBool = (v, path) => (typeof v === 'boolean' ? null : path + ' 必须是 true 或 false');

  // 任意非根节点都可带自由定位字段：free=true 时脱离正常排版，x/y 相对父容器左上角（px），w 为宽度（0=自适应）
  // z 控制叠放层级（大在上）；freeBy 按断点分别保存摆放记录 {desktop|tablet|mobile:{x,y,w,pw,z?}}，由编辑器自动维护
  const vFreeRec = (v, path) => {
    if (!isObj(v)) return path + ' 必须是对象';
    const checks = { canvas: vBool, x: vInt(-4000, 8000), y: vInt(-4000, 8000), w: vInt(0, 4000), z: vInt(0, 9999), pw: vInt(0, 4000) };
    for (const k of Object.keys(v)) {
      if (!Object.hasOwn(checks,k)) return path + ' 不支持字段 ' + k;
      const e = checks[k](v[k], path + '.' + k);
      if (e) return e;
    }
    if (!Number.isInteger(v.x) || !Number.isInteger(v.y)) return path + ' 需要整数 x 与 y';
    return null;
  };
  const vFreeBy = (v, path) => {
    if (!isObj(v)) return path + ' 必须是对象';
    for (const k of Object.keys(v)) {
      if (['desktop', 'tablet', 'mobile'].indexOf(k) < 0) return path + ' 只支持 desktop / tablet / mobile';
      const e = vFreeRec(v[k], path + '.' + k);
      if (e) return e;
    }
    return null;
  };
  const BORDER_COLORS = { 蓝:'#2563eb', 绿:'#059669', 紫:'#7c3aed', 橙:'#ea580c', 红:'#dc2626', 黑:'#17181c', 白:'#ffffff', 灰:'#94a3b8', 黄:'#eab308' };
  const BUTTON_COLORS = { auto:'跟随主题', blue:'蓝色', violet:'紫色', emerald:'绿色', rose:'玫红', amber:'橙色' };
  function buttonStyle(p) {
    if (!p.fill || p.fill==='auto' || !Object.hasOwn(ACCENTS,p.fill)) return {};
    const fill = ACCENTS[p.fill].light.accent;
    if (p.variant==='secondary') return {color:fill, borderColor:fill};
    if (p.variant==='ghost') return {color:fill};
    if (p.variant==='soft') return {color:fill,background:fill+'14'};
    if (p.variant==='gradient') return {background:'linear-gradient(115deg,'+fill+',#182339)',color:'#fff'};
    return {background:fill,color:'#fff'};
  }
  function borderStyle(p) {
    return p.border ? (p.borderWidth || 1) + 'px solid ' + (p.borderColor || 'var(--text)') : '0';
  }
  // 只从内置几何图案和经过校验的设计参数生成 SVG。模型不能注入 SVG 标记。
  const MARKS = {
    fold: { name:'折纸', shape:'<path d="M4 17 33 2l26 14-29 15Z"/><path opacity=".64" d="M4 17v29l26 16V31Z"/><path d="m34 35 25-13v23L34 59Z"/><path fill="#fff" opacity=".22" d="m4 17 26 14v16Z"/>' },
    bloom: { name:'花瓣', shape:Array.from({length:8},(_,i)=>'<path transform="rotate('+45*i+' 32 32)" opacity="'+(i%2?'.72':'1')+'" d="M31 27C16 17 25 3 38 2c6 9 5 20-7 25Z"/>').join('') },
    orbit: { name:'星环', shape:'<g transform="rotate(-36 32 32)"><ellipse cx="32" cy="32" rx="32" ry="11" fill="none" stroke="currentColor" stroke-width="5"/><ellipse cx="32" cy="32" rx="11" ry="29" fill="none" stroke="currentColor" stroke-width="5" opacity=".62"/><circle cx="32" cy="32" r="6"/></g><circle cx="53" cy="13" r="6"/>' },
    peak: { name:'山峰', shape:'<path d="m1 55 27-48 9 16-18 32Z"/><path d="m24 55 19-34 20 34H50l-7-13-7 13Z" opacity=".72"/><circle cx="51" cy="12" r="6"/>' },
    spark: { name:'星芒', shape:'<path d="M27 4C31 23 35 28 54 34 35 39 31 44 27 63 22 44 18 39 0 34 18 28 22 23 27 4Z"/><path opacity=".6" d="M51 0Q53 11 64 13 53 15 51 26 49 15 38 13 49 11 51 0"/>' },
    wave: { name:'水波', shape:[0,14,28].map((y,i)=>'<path opacity="'+(1-i*.2)+'" transform="translate(0 '+y+')" d="M2 17Q15 2 32 13T62 9V20Q49 33 32 23T2 28Z"/>').join('') }
  };
  const MARK_COLORS = {indigo:'#514adb', ink:'#171b2a', blue:'#2563eb', violet:'#783ce2', emerald:'#00866b', amber:'#df6500', rose:'#db3255', white:'#ffffff'};
  function logoSvg(props) {
    const p = {...NODE_DEFAULTS.Logo,...props};
    const mark = Object.hasOwn(MARKS,p.motif) ? MARKS[p.motif] : MARKS.fold;
    const fill = Object.hasOwn(MARK_COLORS,p.fill) ? MARK_COLORS[p.fill] : MARK_COLORS.indigo;
    const label = String(p.text || '').trim().slice(0,40);
    const units = Array.from(label).reduce((sum,c)=>sum+(/[^\x00-\xff]/.test(c)?1:/[ilI .1]/.test(c)?.32:/[MW@]/.test(c)?.97:.62),0);
    const width = label ? 83+Math.ceil(units*37) : 64;
    const size = Math.max(18,Math.min(128,Number(p.size)||48));
    const text = label.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replace(/[\x00-\x1f]/g,' ');
    return '<svg xmlns="http://www.w3.org/2000/svg" width="'+Math.round(width*size/64)+'" height="'+size+'" viewBox="0 0 '+width+' 64" fill="'+fill+'" color="'+fill+'">'+
      '<g transform="translate(2 2) scale(.9375)">'+mark.shape+'</g>'+
      (text?'<text x="77" y="45" font-family="Inter,Segoe UI,Microsoft YaHei,sans-serif" font-size="37" font-weight="700" letter-spacing="-.8" textLength="'+Math.round(units*37)+'" lengthAdjust="spacingAndGlyphs">'+text+'</text>':'')+'</svg>';
  }
  function logoSource(props) {
    return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(logoSvg(props));
  }
  function brandName(scene,selectedId) {
    const selection = findNode(scene,selectedId)?.node;
    for (const n of [selection,...collectNodes(scene.root,n=>n.type==='Heading'||n.type==='Logo')]) {
      if (!n || !['Heading','Logo'].includes(n.type)) continue;
      const text = n.props.text?.replace(/[®™©]/g,'').trim();
      if (text && text.length<=16 && !/[。！？、，]/.test(text) && !/^(卡片标题|新的标题|区块标题|横向容器)$/.test(text)) return text;
    }
    return '叠光';
  }
  function logoRule(scene, cmd, selectedId) {
    const selected = findNode(scene,selectedId)?.node;
    const named = /商标|徽标|品牌标[志识记]|标志|字标|图标|logo/i.test(cmd);
    if ((!named && selected?.type!=='Logo') || /注册商标|商标注册|申请|查询|什么是|删除|锁定|隐藏|复制|边框|上移|下移/.test(cmd)) return null;
    const create = named && /生成|做|创建|设计|来[一几两三]?个|加|插入|画|新建|需要|想要|制作|新增|放|补|^(?:请)?给我一?个/.test(cmd) &&
      !/放大|加大|改成|改为|换成|换为/.test(cmd);
    const symbol = /图标|纯图形|不要文字|不带文字|去掉文字|只要图形/.test(cmd);
    const quoted = cmd.match(/[「“"『](.+?)[」”"』]/);
    const title = quoted?.[1] || cmd.match(/(?:商标|标志|logo|品牌|字标)(?:的)?(?:名称|文字|名字|名|文案)(?:为|是|改成|改为|换成|换为|叫)\s*(.+)$/i)?.[1]
      || cmd.match(/(?:叫做?|名为|为|用|给)([^，。]{1,24}?)(?:的(?:品牌)?(?:商标|logo|标志)|做一个商标|设计一个商标)$/i)?.[1];
    const patch = {};
    if (symbol) patch.text='';
    else if (title && !/生成|做一|设计|画一个|^我一?个/.test(title)) patch.text=title.trim();
    const motif = [['花朵|花瓣|植物','bloom'],['星环|轨道|行星','orbit'],['折纸|几何|立方','fold'],['山峰|山形|雪山|高山','peak'],['星芒|星形|星星','spark'],['波浪|水波|海浪','wave']].find(([re])=>new RegExp(re).test(cmd));
    if (motif) patch.motif=motif[1];
    const fill = [['蓝色|蓝调','blue'],['紫色','violet'],['绿色|青绿','emerald'],['橙色','amber'],['玫红|红色','rose'],['黑色|墨色','ink'],['白色','white']].find(([re])=>new RegExp(re).test(cmd));
    if (fill) patch.fill=fill[1];
    const size = cmd.match(/(\d{1,3})\s*(?:px|像素)/i);
    if (size) patch.size=Number(size[1]);
    if (!create && selected?.type==='Logo' && /放大|大一点|缩小|小一点/.test(cmd)) patch.size=Math.max(18,Math.min(128,prop(selected,'size')+(/缩小|小一点/.test(cmd)?-8:8)));
    if (create || /^(?:一个)?(?:商标|图标|logo|品牌标志)$/i.test(cmd)) {
      const count = cmd.match(/([两二三四五六2-6])[枚种款个]/)?.[1];
      const n = Number(count)||('一二三四五六'.indexOf(count==='两'?'二':count)+1)||(/几个|几种|几款|多款/.test(cmd)?3:1);
      const ops = [];
      for (let i=0; i<n; i++) {
        const r=frontendOps(scene,{add:symbol?'icon':'logo',label:patch.text, ...patch,
          motif:patch.motif || Object.keys(MARKS)[(i+(symbol?4:0))%6]},selectedId);
        r.ops[0].index+=i;
        ops.push(r.ops[0]);
      }
      return done(ops,'已生成 '+n+' 个'+(symbol?'图标':'商标')+'，可拖动或在属性面板修改',{selectId:ops[0].node.id});
    }
    if (Object.keys(patch).length && (named || selected?.type==='Logo') && !/按钮|标题|页面|主题|正文|输入框|卡片/.test(cmd))
      return frontendOps(scene,{logo:patch},selectedId,cmd);
    return null;
  }

  const FREE_SPEC = { canvas: vBool, border: vBool, borderWidth: vInt(1,12),
    borderColor: (v,path) => typeof v==='string' && /^#[a-f0-9]{6}$/i.test(v) ? null : path+' 需要六位十六进制颜色',
    free: vBool, x: vInt(-4000, 8000), y: vInt(-4000, 8000), w: vInt(0, 4000), z: vInt(0, 9999), freeBy: vFreeBy };

  const SPECS = {
    Stack: {
      direction: vEnum(['col', 'row']),
      gap: vInt(0, 10),
      pad: vInt(0, 10),
      align: vEnum(['start', 'center', 'end', 'stretch']),
      justify: vEnum(['start', 'center', 'end', 'between']),
      surface: vEnum(['none', 'card', 'muted', 'accentSoft']),
      maxW: vEnum(['full', 'xs', 'sm', 'md']),
    },
    Grid: {
      cols: vInt(1, 4),
      gap: vInt(0, 10),
      pad: vInt(0, 10),
      surface: vEnum(['none', 'card', 'muted', 'accentSoft']),
      maxW: vEnum(['full', 'xs', 'sm', 'md']),
    },
    Heading: {
      text: vStr(300, true),
      level: vInt(1, 4),
      fontSize: vInt(FONT_MIN, FONT_MAX),
      mobileFontSize: vInt(FONT_MIN, FONT_MAX),
      align: vEnum(['left', 'center']),
      tone: vEnum(['default', 'muted', 'accent']),
      weight: vEnum(['normal', 'medium', 'bold']),
    },
    Text: {
      text: vStr(600, true),
      size: vEnum(['sm', 'base', 'lg']),
      fontSize: vInt(FONT_MIN, FONT_MAX),
      mobileFontSize: vInt(FONT_MIN, FONT_MAX),
      tone: vEnum(['default', 'muted', 'accent']),
      align: vEnum(['left', 'center']),
      weight: vEnum(['normal', 'medium', 'bold']),
    },
    Logo: { text:vStr(40,true), motif:vEnum(Object.keys(MARKS)), fill:vEnum(Object.keys(MARK_COLORS)), size:vInt(18,128) },
    Button: {
      text: vStr(80, true),
      fill: vEnum(Object.keys(BUTTON_COLORS)),
      variant: vEnum(['primary', 'secondary', 'ghost', 'gradient', 'pill', 'soft', 'black', 'danger']),
      width: vEnum(['hug', 'full']),
    },
    Input: {
      label: vStr(120, true),
      placeholder: vStr(160, true),
    },
    Image: {
      src: vStr(400000, true), // 支持长 URL 或本地上传后的 dataURL
      alt: vStr(160, true),
      ratio: vEnum(['16:9', '4:3', '1:1']),
    },
    Badge: {
      text: vStr(60, true),
      tone: vEnum(['accent', 'neutral']),
    },
    Divider: {},
  };
  // 两个标记都是可选字段。旧版 v1 场景没有这些字段时，正常显示且可编辑。
  for (const k of Object.keys(SPECS)) Object.assign(SPECS[k], FREE_SPEC, { locked: vBool, hidden: vBool });

  const ROOT_SPEC = {
    gap: vInt(0, 10),
    pad: vInt(0, 10),
    maxW: vEnum(['page', 'narrow', 'full']),
    align: vEnum(['start', 'center', 'end', 'stretch']),
  };

  function specFor(node, isRoot) {
    return isRoot ? ROOT_SPEC : (SPECS[node.type] || null);
  }

  function validateProps(props, spec, ctx) {
    const errors = [];
    if (!isObj(props)) { errors.push(ctx + ' 的 props 必须是对象'); return errors; }
    for (const key of Object.keys(props)) {
      if (!Object.hasOwn(spec,key)) { errors.push(ctx + ' 不支持属性 ' + key); continue; }
      const err = spec[key](props[key], ctx + '.' + key);
      if (err) errors.push(err);
    }
    return errors;
  }

  function validateNode(node, isRoot, ctx, seen, counter, depth) {
    const errors = [];
    if (!isObj(node)) { errors.push(ctx + ' 必须是节点对象'); return errors; }
    if (typeof node.id !== 'string' || !node.id) errors.push(ctx + ' 缺少合法 id');
    else if (seen.has(node.id)) errors.push('存在重复 id：' + node.id);
    else seen.add(node.id);

    if (isRoot) {
      if (node.type !== 'Stack') errors.push('根节点必须是 Stack');
    } else if (!SPECS[node.type]) {
      errors.push(ctx + ' 使用了未知类型 ' + node.type);
      return errors;
    }
    if (isRoot) {
      errors.push.apply(errors, validateProps(node.props, ROOT_SPEC, ctx + '(根)'));
      if (Array.isArray(node.children)) {
        for (const c of node.children) {
          counter.count += 1;
          errors.push.apply(errors, validateNode(c, false, ctx + ' > ' + (c && c.type ? c.type : '?'), seen, counter, depth + 1));
        }
      }
    } else {
      errors.push.apply(errors, validateProps(node.props, SPECS[node.type], ctx));
      if (isContainer(node)) {
        if (node.children != null && !Array.isArray(node.children)) errors.push(ctx + '.children 必须是数组');
        else if (Array.isArray(node.children)) {
          for (const c of node.children) {
            if (depth >= 14) { errors.push('嵌套层级超过 14 层'); break; }
            counter.count += 1;
            errors.push.apply(errors, validateNode(c, false, ctx + ' > ' + (c && c.type ? c.type : '?'), seen, counter, depth + 1));
          }
        }
      } else if (Array.isArray(node.children) && node.children.length > 0) {
        errors.push(ctx + ' 是叶子组件，不能包含子节点');
      }
      if (counter.count > 400) errors.push('节点数量超过 400 上限');
    }
    return errors;
  }

  function validateNodeOnly(node, isRoot) {
    const seen = new Set();
    return validateNode(node, !!isRoot, (node && node.type) || 'node', seen, { count: 1 }, 0);
  }

  function validateScene(scene) {
    const errors = [];
    if (!isObj(scene)) return ['场景必须是对象'];
    if (scene.version !== 1) errors.push('version 必须为 1');
    if (!isObj(scene.theme)) errors.push('缺少 theme');
    else {
      const t = scene.theme;
      if (!ACCENTS[t.accent]) errors.push('theme.accent 不合法');
      if (!MODES[t.mode]) errors.push('theme.mode 不合法');
      if (!RADII[t.radius]) errors.push('theme.radius 不合法');
      if (!FONTS[t.font]) errors.push('theme.font 不合法');
      for (const k of Object.keys(t)) if (['accent', 'mode', 'radius', 'font'].indexOf(k) < 0) errors.push('theme 不支持字段 ' + k);
    }
    if (!isObj(scene.root)) { errors.push('缺少 root'); return errors; }
    errors.push.apply(errors, validateNode(scene.root, true, 'root', new Set(), { count: 1 }, 0));
    return errors;
  }

  /* ------------------------------------------------------------------ *
   * 4. Ops 执行器
   * ------------------------------------------------------------------ */

  const OPS_GUIDE = [
    '可用操作（op）只有以下 6 种，所有修改都必须表达为它们的数组：',
    '1. {"op":"add_node","parentId":"父容器id","index":0,"node":{...完整新节点...}}  // index 为插入到 children 的下标（0..length）；node 可带子树',
    '2. {"op":"remove_node","id":"要删除的节点id"}  // 不能删根节点',
    '3. {"op":"move_node","id":"节点id","parentId":"新父容器id","index":0}  // index 按“先移除该节点后”的 children 下标计算；不能移入自身子树',
    '4. {"op":"update_props","id":"节点id","patch":{"属性名":新值}}  // 只写要改的属性',
    '5. {"op":"convert_node","id":"容器id","type":"Grid","props":{"cols":3}}  // 只能在 Stack 与 Grid 之间转换，保留 id 与 children；自动保留通用属性(gap/pad/surface/maxW)，props 写要覆盖/新增的合法属性',
    '6. {"op":"set_theme","patch":{"mode":"dark"}}  // accent/mode/radius/font 任选',
    '补充：任意非根节点的 props 都可以带自由定位字段 {"free":true,"x":40,"y":120,"w":160,"z":2}：free=true 表示脱离正常排版、可放在父容器内任意位置（x/y 为相对父容器左上角的像素，w 为宽度像素，z 为叠放层级 0–9999，越大越靠上）；{"free":false} 即回到正常排版。freeBy 为编辑器按断点保存的摆放记录，模型无需填写。',
    '补充：Image.src 可为图片 URL 或 dataURL；Heading/Text 的 tone 取 default|muted|accent，weight 取 normal|medium|bold。',
  ].join('\n');

  function applyOps(scene, ops) {
    if (!Array.isArray(ops) || ops.length === 0) return { ok: false, errors: ['ops 必须是非空数组'] };
    if (ops.length > 200) return { ok: false, errors: ['单次最多 200 个 op'] };
    const draft = clone(scene);
    try {
      for (let i = 0; i < ops.length; i++) {
        applyOne(draft, ops[i], i);
      }
      const errs = validateScene(draft);
      if (errs.length) throw new Error(errs[0]);
      return { ok: true, scene: draft };
    } catch (e) {
      return { ok: false, errors: [String((e && e.message) || e)] };
    }
  }

  function applyOne(draft, raw, idx) {
    const tag = '第 ' + (idx + 1) + ' 个 op：';
    if (!isObj(raw) || typeof raw.op !== 'string') throw new Error(tag + '必须是带 op 字段的对象');
    // 锁定保护整个子树，包含键盘、本地指令与模型生成的操作。
    const checkLock = (id) => {
      const locked = findPath(draft, id).find((n) => n.props.locked);
      if (!locked) return;
      const unlock = raw.op === 'update_props' && locked.id === raw.id &&
        isObj(raw.patch) && Object.keys(raw.patch).length === 1 && raw.patch.locked === false;
      if (!unlock) throw new Error(tag + '图层已锁定，请先解锁');
    };
    if (raw.op === 'move_node' || raw.op === 'add_node') checkLock(raw.parentId);
    if (['remove_node', 'move_node', 'update_props', 'convert_node'].includes(raw.op)) checkLock(raw.id);
    if (raw.op === 'remove_node' || raw.op === 'move_node') {
      const info = findNode(draft, raw.id);
      if (info && collectNodes(info.node, (n) => n.props.locked).length) {
        throw new Error(tag + '容器内有锁定的图层，请先解锁');
      }
    }
    switch (raw.op) {
      case 'add_node': {
        const parentInfo = findNode(draft, raw.parentId);
        if (!parentInfo) throw new Error(tag + '找不到 parentId ' + raw.parentId);
        if (!isContainer(parentInfo.node)) throw new Error(tag + '父节点不是容器，不能添加子节点');
        if (!parentInfo.node.children) parentInfo.node.children = [];
        const children = parentInfo.node.children;
        if (!Number.isInteger(raw.index) || raw.index < 0 || raw.index > children.length) throw new Error(tag + 'index 需为 0–' + children.length + ' 的整数');
        if (!isObj(raw.node)) throw new Error(tag + '缺少 node');
        if (!SPECS[raw.node.type]) throw new Error(tag + '未知节点类型 ' + raw.node.type);
        if (isContainer(raw.node) && raw.node.children == null) raw.node.children = [];
        const existing = new Set();
        walk(draft.root, (n) => existing.add(n.id));
        const errs = validateNode(raw.node, false, '新节点', existing, { count: 0 }, 0);
        if (errs.length) throw new Error(tag + errs[0]);
        children.splice(raw.index, 0, clone(raw.node));
        break;
      }
      case 'remove_node': {
        if (raw.id === draft.root.id) throw new Error(tag + '不能删除根页面');
        const info = findNode(draft, raw.id);
        if (!info) throw new Error(tag + '找不到节点 ' + raw.id);
        if (!info.parent) throw new Error(tag + '不能删除根页面');
        info.parent.children.splice(info.index, 1);
        break;
      }
      case 'move_node': {
        if (raw.id === draft.root.id) throw new Error(tag + '不能移动根页面');
        const src = findNode(draft, raw.id);
        if (!src) throw new Error(tag + '找不到节点 ' + raw.id);
        if (src.isRoot) throw new Error(tag + '不能移动根页面');
        if (raw.parentId === raw.id || (src.node && isDescendantOf(src.node, raw.parentId))) throw new Error(tag + '不能把节点移动到它自己内部');
        const targetParentInfo = findNode(draft, raw.parentId);
        if (!targetParentInfo) throw new Error(tag + '找不到目标父容器 ' + raw.parentId);
        if (!isContainer(targetParentInfo.node)) throw new Error(tag + '目标父节点不是容器');
        if (!targetParentInfo.node.children) targetParentInfo.node.children = [];
        src.parent.children.splice(src.index, 1);
        const dest = findNode(draft, raw.parentId).node;
        if (!Number.isInteger(raw.index) || raw.index < 0 || raw.index > dest.children.length) throw new Error(tag + 'index 需为 0–' + dest.children.length + ' 的整数');
        dest.children.splice(raw.index, 0, src.node);
        break;
      }
      case 'update_props': {
        const info = findNode(draft, raw.id);
        if (!info) throw new Error(tag + '找不到节点 ' + raw.id);
        if (!isObj(raw.patch) || Object.keys(raw.patch).length === 0) throw new Error(tag + 'patch 必须是非空对象');
        const spec = specFor(info.node, info.isRoot);
        if (!spec) throw new Error(tag + '该节点没有可更新属性');
        const merged = Object.assign({}, info.node.props, raw.patch);
        if (info.node.type === 'Heading' || info.node.type === 'Text') {
          // 选择预设或重置字号时清除覆盖值，保存的场景仍只包含整数。
          for (const key of ['fontSize','mobileFontSize']) if (raw.patch[key] === null) delete merged[key];
        }
        const errs = validateProps(merged, spec, (info.isRoot ? '根页面' : info.node.type));
        if (errs.length) throw new Error(tag + errs[0]);
        info.node.props = merged;
        break;
      }
      case 'convert_node': {
        if (raw.type !== 'Stack' && raw.type !== 'Grid') throw new Error(tag + 'convert_node 的 type 只能是 Stack 或 Grid');
        const info = findNode(draft, raw.id);
        if (!info) throw new Error(tag + '找不到节点 ' + raw.id);
        if (info.isRoot) throw new Error(tag + '不能把根页面转换成网格，请选中页面内部的区块');
        if (!isContainer(info.node)) throw new Error(tag + '只能转换容器节点（Stack / Grid）');
        const nextSpec = SPECS[raw.type];
        const merged = Object.assign({}, NODE_DEFAULTS[raw.type]);
        const oldProps = info.node.props || {};
        for (const k of Object.keys(oldProps)) {
          if (nextSpec[k]) {
            const err = nextSpec[k](oldProps[k], '旧属性 ' + k);
            if (!err) merged[k] = oldProps[k];
          }
        }
        if (raw.props != null) {
          if (!isObj(raw.props)) throw new Error(tag + 'props 必须是对象');
          for (const k of Object.keys(raw.props)) {
            if (!nextSpec[k]) throw new Error(tag + raw.type + ' 不支持属性 ' + k);
            const err = nextSpec[k](raw.props[k], raw.type + '.' + k);
            if (err) throw new Error(tag + err);
            merged[k] = raw.props[k];
          }
        }
        info.node.type = raw.type;
        info.node.props = merged;
        if (!info.node.children) info.node.children = [];
        break;
      }
      case 'set_theme': {
        if (!isObj(raw.patch)) throw new Error(tag + 'set_theme 需要 patch 对象');
        const allowed = { accent: ACCENTS, mode: MODES, radius: RADII, font: FONTS };
        for (const k of Object.keys(raw.patch)) {
          if (!Object.hasOwn(allowed,k)) throw new Error(tag + '主题不支持字段 ' + k);
          if (!Object.hasOwn(allowed[k],raw.patch[k])) throw new Error(tag + '主题字段 ' + k + ' 的值不合法');
        }
        draft.theme = Object.assign({}, draft.theme, raw.patch);
        break;
      }
      default:
        throw new Error(tag + '未知操作 ' + raw.op);
    }
  }

  /* ------------------------------------------------------------------ *
   * 5. 模板
   * ------------------------------------------------------------------ */

  function buildScene(theme, rootNode) {
    const scene = { version: 1, theme: Object.assign({}, DEFAULT_THEME, theme || {}), root: rootNode };
    const errs = validateScene(scene);
    if (errs.length) throw new Error('模板不合法：' + errs.join('; '));
    return scene;
  }

  let tplSeq = 0;
  function mk(theme, factory) {
    tplSeq += 1;
    const old = seq;
    seq = 9000 + tplSeq * 500;
    const rootNode = factory();
    seq = old;
    return buildScene(theme, rootNode);
  }
  function h(type, props, children) {
    const out = { id: newId('n'), type: type, props: Object.assign({}, NODE_DEFAULTS[type], props || {}) };
    if (children) out.children = children;
    return out;
  }
  function rootNode(props, children) {
    return { id: 'root', type: 'Stack', props: Object.assign({}, ROOT_DEFAULTS, props || {}), children: children || [] };
  }

  function templateLanding() {
    return mk({ accent: 'blue', mode: 'light', radius: 'md', font: 'sans' }, () => {
      const nav = h('Stack', { direction: 'row', justify: 'between', align: 'center', gap: 4 }, [
        h('Heading', { text: 'Lumen', level: 4, align: 'left' }),
        h('Stack', { direction: 'row', gap: 6, align: 'center' }, [
          h('Text', { text: '产品', size: 'base', tone: 'muted' }),
          h('Text', { text: '方案', size: 'base', tone: 'muted' }),
          h('Text', { text: '定价', size: 'base', tone: 'muted' }),
          h('Text', { text: '文档', size: 'base', tone: 'muted' }),
        ]),
        h('Stack', { direction: 'row', gap: 4, align: 'center' }, [
          h('Text', { text: '支持', size: 'base', tone: 'muted' }),
          h('Button', { text: '免费试用', variant: 'primary' }),
        ]),
      ]);
      const hero = h('Stack', { direction: 'col', align: 'center', gap: 6, pad: 8, maxW: 'md' }, [
        h('Badge', { text: '全新 · AI 协作工作台', tone: 'accent' }),
        h('Heading', { text: '把团队的想法，\n更快变成产品', level: 1, align: 'center' }),
        h('Text', { text: '把文档、任务与讨论放进同一个空间，让每个人看清下一步。', size: 'lg', tone: 'muted', align: 'center' }),
        h('Stack', { direction: 'row', gap: 3, justify: 'center', align: 'center' }, [
          h('Button', { text: '免费开始使用', variant: 'primary' }),
          h('Button', { text: '观看演示', variant: 'secondary' }),
        ]),
      ]);
      const features = [
        ['01', '一处看清全局', '项目、目标与进度集中呈现，团队始终在同一张地图上。'],
        ['02', '异步也不掉队', '评论、审批与版本记录自动归档，跨时区也能顺畅接力。'],
        ['03', '把重复交给系统', '模板与自动化处理琐碎动作，把注意力留给真正重要的事。'],
      ].map((f) => h('Stack', { surface: 'card', pad: 6, gap: 3 }, [
        h('Badge', { text: f[0], tone: 'neutral' }),
        h('Heading', { text: f[1], level: 3 }),
        h('Text', { text: f[2], size: 'base', tone: 'muted' }),
      ]));
      const grid = h('Grid', { cols: 3, gap: 5 }, features);
      const cta = h('Stack', { direction: 'col', align: 'center', gap: 4, pad: 8, surface: 'accentSoft', maxW: 'sm' }, [
        h('Heading', { text: '准备好开始了吗？', level: 2, align: 'center' }),
        h('Text', { text: '免费创建团队，5 分钟完成第一个项目。', size: 'base', tone: 'muted', align: 'center' }),
        h('Button', { text: '创建工作台', variant: 'primary' }),
      ]);
      const footer = h('Text', { text: '© 2026 Lumen Labs · 隐私政策 · 服务条款', size: 'sm', tone: 'muted', align: 'center' });
      return rootNode({ gap: 9, pad: 9, maxW: 'page', align: 'stretch' }, [nav, h('Divider', {}), hero, grid, cta, footer]);
    });
  }

  function templatePricing() {
    return mk({ accent: 'blue', mode: 'light', radius: 'md', font: 'sans' }, () => {
      const header = h('Stack', { direction: 'col', align: 'center', gap: 4 }, [
        h('Badge', { text: '定价', tone: 'accent' }),
        h('Heading', { text: '简单透明的价格', level: 1, align: 'center' }),
        h('Text', { text: '按团队规模选择，随时升级或取消，没有隐藏费用。', size: 'lg', tone: 'muted', align: 'center' }),
      ]);
      function card(name, price, desc, feats, badge, surface, popular, btnVariant, btnText) {
        return h('Stack', { surface: surface, pad: 7, gap: 4, align: 'stretch' }, [
          h('Badge', { text: badge, tone: popular ? 'accent' : 'neutral' }),
          h('Heading', { text: name, level: 3 }),
          h('Stack', { direction: 'row', align: 'center', gap: 1 }, [
            h('Heading', { text: price, level: 2 }),
            h('Text', { text: '/ 月', size: 'base', tone: 'muted' }),
          ]),
          h('Text', { text: desc, size: 'base', tone: 'muted' }),
          h('Divider', {}),
          h('Stack', { direction: 'col', gap: 2 }, feats.map((f) => h('Text', { text: '· ' + f, size: 'base' }))),
          h('Button', { text: btnText, variant: btnVariant, width: 'full' }),
        ]);
      }
      const grid = h('Grid', { cols: 3, gap: 5 }, [
        card('Starter', '¥0', '适合个人与小型项目，把想法先跑起来。', ['3 个项目', '基础协作', '7 天版本历史', '社区支持'], '入门', 'card', false, 'secondary', '免费开始'),
        card('Pro', '¥49', '适合成长中的团队，需要更多协作与权限。', ['无限项目', '高级权限', '90 天版本历史', '优先工单支持'], '最受欢迎', 'accentSoft', true, 'primary', '开始 14 天试用'),
        card('Enterprise', '¥199', '面向多团队协作与合规要求。', ['SSO 单点接入', '审计日志', '专属客户成功', '99.9% SLA'], '企业', 'card', false, 'secondary', '联系销售'),
      ]);
      const note = h('Text', { text: '所有方案均包含 14 天免费试用 · 随时可导出数据', size: 'sm', tone: 'muted', align: 'center' });
      return rootNode({ gap: 9, pad: 10, maxW: 'page', align: 'stretch' }, [header, grid, note]);
    });
  }

  // 用简单的几何图形生成模板插画。图片与用户上传的图片使用同一种数据格式，可替换、可离线导出。
  function artwork(id) {
    const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
    let svg;
    if (id === 'portfolio') {
      // 一组沿环形轨迹扭转的薄片
      const fins = repeat(96, (i) => {
        const a = i * Math.PI / 48;
        const x = (400 + Math.cos(a) * 203).toFixed(1);
        const y = (300 + Math.sin(a) * 125).toFixed(1);
        return '<ellipse cx="' + x + '" cy="' + y + '" rx="76" ry="151" transform="rotate(' +
          (i * 5.625 - 62) + ' ' + x + ' ' + y + ')" />';
      });
      svg = `<defs>
        <linearGradient id="sky" x2=".7" y2="1"><stop stop-color="#c6d4ff"/><stop offset="1" stop-color="#eef2ff"/></linearGradient>
        <linearGradient id="blue" x2="1" y2=".18"><stop stop-color="#04054b"/><stop offset=".31" stop-color="#0d15c8"/><stop offset=".74" stop-color="#274fff"/><stop offset=".96" stop-color="#749aff"/><stop offset="1" stop-color="#c2d6ff"/></linearGradient>
        <radialGradient id="shadow"><stop stop-color="#192283" stop-opacity=".48"/><stop offset="1" stop-color="#3145d3" stop-opacity="0"/></radialGradient>
      </defs><rect width="800" height="600" fill="url(#sky)"/>
      <ellipse cx="409" cy="516" rx="305" ry="52" fill="url(#shadow)"/>
      <g transform="rotate(-27 400 300) translate(32 20) scale(.92)" fill="url(#blue)" stroke="#b7caff" stroke-width="1.4">${fins}</g>`;
    } else if (id === 'print') {
      svg = `<defs>
        <linearGradient id="studio" x2="1" y2="1"><stop stop-color="#faf7ef"/><stop offset="1" stop-color="#c2b9a9"/></linearGradient>
        <linearGradient id="paper" x2="1" y2=".6"><stop stop-color="#ff763b"/><stop offset=".55" stop-color="#ff4c13"/><stop offset="1" stop-color="#ec330d"/></linearGradient>
        <linearGradient id="spine"><stop stop-color="#6c190e" stop-opacity=".55"/><stop offset=".25" stop-color="#fff" stop-opacity=".28"/><stop offset=".7" stop-opacity=".08"/><stop offset="1" stop-opacity="0"/></linearGradient>
        <filter id="blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="16"/></filter>
      </defs><rect width="800" height="600" fill="url(#studio)"/>
      <g transform="translate(399 293) rotate(-14) skewX(-5) scale(.90 .82) translate(-196 -265)">
      <rect x="22" y="32" width="404" height="544" fill="#372013" opacity=".54" filter="url(#blur)"/>
      <path d="M0 0H392L405 21V549H12L0 530Z" fill="#832310"/>
      <path d="M392 2L403 21V548L392 530ZM3 531H392L403 548H15Z" fill="#fff1da"/>
      <rect width="392" height="530" fill="url(#paper)"/><rect width="23" height="530" fill="url(#spine)"/>
      <g fill="#221c17" font-family="Arial,sans-serif">
      <text x="24" y="114" font-weight="bold" font-size="132" letter-spacing="-10">Offset</text>
      <path d="M28 140H372M28 479H372" stroke="#221c17" stroke-width="2"/>
      <g transform="translate(201 309)">${repeat(28, (i) => '<ellipse cy="-82" rx="12" ry="72" transform="rotate(' + (i * 360 / 28).toFixed(2) + ')"/>')}</g>
      <text x="28" y="509" font-size="16">Forms in Motion</text><text x="306" y="509" font-size="16">Vol. 04</text></g></g>`;
    } else if (id === 'event') {
      svg = `<rect width="800" height="600" fill="#20194c"/><g stroke="#b4ffad" fill="none" stroke-width="4" transform="translate(400 300)">${repeat(50, (i) => '<rect x="-300" y="-190" width="600" height="380" rx="110" transform="rotate(' + (i * 3) + ') scale(' + (1.3 - i * .018).toFixed(3) + ')"/>')}</g>`;
    } else {
      svg = `<defs><linearGradient id="sunset" x2="0" y2="1"><stop stop-color="#9ab9d2"/><stop offset="1" stop-color="#ffe6c3"/></linearGradient></defs>
        <rect width="800" height="600" fill="url(#sunset)"/><circle fill="#fff1ca" cx="523" cy="230" r="77"/>
        <path fill="#94ad9c" d="M0 333Q100 144 390 297Q600 396 800 215V600H0Z"/>
        <path fill="#487b70" d="M0 392Q176 429 491 304Q681 233 800 315V600H0Z"/>
        <path fill="#173e3e" d="M0 338Q190 245 487 398Q670 491 800 353V600H0Z"/>`;
    }
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600">' + svg + '</svg>');
  }

  function templatePortfolio() {
    return mk({ accent: 'blue', mode: 'light', radius: 'md', font: 'sans' }, () => {
      const navigation = h('Stack', { direction: 'row', justify: 'between', align: 'center', gap: 2 }, [
        h('Heading', { text: 'Forma®', level: 3, weight: 'bold' }),
        h('Stack', { direction: 'row', align: 'center', gap: 4 }, [
          h('Text', { text: '作品', size: 'sm' }), h('Text', { text: '关于', size: 'sm' }),
          h('Button', { text: '联系 ↗', variant: 'secondary' }),
        ]),
      ]);
      const intro = h('Stack', { gap: 4 }, [
        h('Heading', { text: '用设计，赋予品牌生命力。', level: 1, weight: 'bold' }),
        h('Text', { text: '我是林知，专注于品牌识别、数字体验与艺术指导的独立设计师。', tone: 'muted' }),
      ]);
      const work = (id, name, category) => h('Stack', { gap: 3 }, [
        h('Image', { src: artwork(id), alt: name, ratio: '4:3' }),
        h('Stack', { direction: 'row', justify: 'between', align: 'center', gap: 1 }, [
          h('Heading', { level: 4, text: name }), h('Text', { text: category, size: 'sm', tone: 'muted' }),
        ]),
      ]);
      const projects = h('Grid', { cols: 2, gap: 5 }, [
        work('portfolio', 'Orbit', '数字艺术 · 2026'), work('print', 'Offset', '书籍设计 · 2025'),
      ]);
      return rootNode({ gap: 8, pad: 8 }, [navigation, intro, projects, h('Divider'), h('Stack', { direction: 'row', justify: 'between', align: 'center' }, [
        h('Heading', { level: 3, text: '一起做点有趣的事。' }), h('Button', { text: '聊聊项目 ↗' }),
      ])]);
    });
  }

  function templateEvent() {
    return mk({ accent: 'emerald', mode: 'dark', radius: 'sm', font: 'sans' }, () =>
      rootNode({ gap: 7, pad: 8 }, [
        h('Stack', { direction: 'row', align: 'center', justify: 'between' }, [
          h('Heading', { level: 4, text: 'OFFGRID / 26' }), h('Badge', { text: '杭州 · 10 月 17 日' }),
        ]),
        h('Grid', { cols: 2, gap: 6 }, [
          h('Stack', { gap: 5, justify: 'center', align: 'start' }, [
            h('Heading', { level: 1, text: '走出网格\n设计与技术大会' }),
            h('Text', { tone: 'muted', text: '与独立开发者和设计师一起，探索代码、声音与动态影像的交汇。' }),
            h('Button', { text: '预订席位 ↗' }),
          ]),
          h('Image', { src: artwork('event'), ratio: '4:3', alt: '流动的绿色网格' }),
        ]),
        h('Divider'), h('Heading', { level: 3, text: '当日议程' }),
        h('Grid', { cols: 3, gap: 3 }, ['10:00  生成式海报', '13:30  图形与声音', '16:00  开放工作坊'].map((text) =>
          h('Stack', { surface: 'card', pad: 4 }, [h('Text', { text })]))),
      ]));
  }

  function templateNewsletter() {
    return mk({ accent: 'emerald', mode: 'light', radius: 'lg', font: 'serif' }, () =>
      rootNode({ maxW: 'narrow', gap: 5, pad: 8, align: 'center' }, [
        h('Badge', { text: 'FIELD NOTES   /   双周刊' }),
        h('Heading', { level: 1, text: '山野来信', align: 'center' }),
        h('Text', { text: '隔周周日，寄给你一篇手记和一条徒步路线。', tone: 'muted', align: 'center' }),
        h('Image', { src: artwork('newsletter'), alt: '暮色中的远山', ratio: '16:9' }),
        h('Stack', { maxW: 'xs', gap: 3 }, [
          h('Input', { label: '电子邮箱', placeholder: 'hello@example.com' }),
          h('Button', { text: '订阅下一封来信', width: 'full' }),
        ]),
      ]));
  }

  const TEMPLATES = [
    { id: 'portfolio', name: '设计师作品集', desc: '精选项目与个人简介' },
    { id: 'event', name: '创意大会', desc: '活动报名与日程' },
    { id: 'newsletter', name: '山野来信', desc: '电子刊物订阅' },
    { id: 'landing', name: 'SaaS 落地页', desc: '产品介绍与行动按钮' },
    { id: 'pricing', name: '定价页', desc: '三档方案与权益对比' },
  ];

  function buildTemplate(id) {
    if (id === 'portfolio') return templatePortfolio();
    if (id === 'event') return templateEvent();
    if (id === 'newsletter') return templateNewsletter();
    if (id === 'pricing') return templatePricing();
    return templateLanding();
  }

  /* ------------------------------------------------------------------ *
   * 6. 确定性代码生成
   * ------------------------------------------------------------------ */

  function spClass(prefix, tokenIdx) {
    const px = SPACE[tokenIdx] != null ? SPACE[tokenIdx] : 0;
    const tw = SPACE_TW[px];
    return prefix + '-' + (tw != null ? tw : '[' + px + 'px]');
  }
  function maxWClass(v) {
    const px = MAX_WIDTHS[v];
    if (px == null) return '';
    return 'mx-auto max-w-[' + px + 'px]';
  }
  function surfaceClass(surface) {
    if (surface === 'card') return 'rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)]';
    if (surface === 'muted') return 'rounded-[var(--radius)] bg-[var(--surface-2)]';
    if (surface === 'accentSoft') return 'rounded-[var(--radius)] bg-[var(--accent-soft)]';
    return '';
  }
  function alignItemsClass(a) {
    return { start: 'items-start', center: 'items-center', end: 'items-end', stretch: '' }[a] || '';
  }
  function justifyClass(j) {
    return { start: '', center: 'justify-center', end: 'justify-end', between: 'justify-between' }[j] || '';
  }
  function textAlignClass(a) { return a === 'center' ? 'text-center' : ''; }
  function toneClass(t) { return t === 'muted' ? 'text-[var(--muted)]' : (t === 'accent' ? 'text-[var(--accent)]' : ''); }
  function weightClass(w, kind) {
    // 标题默认中等字重，正文默认常规字重；输出显式 Tailwind 类（Preflight 会重置标题字重）
    const m = { normal: 'font-normal', medium: kind === 'heading' ? 'font-semibold' : 'font-medium', bold: 'font-bold' };
    const v = w || (kind === 'heading' ? 'medium' : 'normal');
    return m[v] || m.normal;
  }
  function cls() { return Array.prototype.filter.call(arguments, Boolean).join(' '); }

  function jsxAttr(name, value) {
    const s = String(value);
    if (/["{}<>&\n\r]/.test(s)) return name + '={' + JSON.stringify(s) + '}';
    return name + '="' + s + '"';
  }
  function jsxText(s) {
    const str = String(s == null ? '' : s);
    if (str === '') return '';
    if (/[{}<>&\n\r]/.test(str)) return '{' + JSON.stringify(str) + '}';
    return str;
  }

  // 自由定位节点：绝对定位内联样式（相对最近的 relative 父容器）
  function freeAttr(node) {
    const p = node.props || {};
    const appearance = p.border === true ? ["border: '" + borderStyle(p) + "'"] :
      p.border === false ? ['border: 0'] : [];
    if (node.type==='Button') for (const [k,v] of Object.entries(buttonStyle(p))) {
      if (k==='borderColor' && p.border!=null) continue;
      appearance.push(k+": '"+v+"'");
    }
    if (!p.free) return appearance.length ? ' style={{ ' + appearance.join(', ') + ' }}' : '';
    const parts = ["position: 'absolute'", 'left: ' + Math.round(p.x || 0), 'top: ' + Math.round(p.y || 0)];
    parts.push(...appearance);
    if (p.w > 0) parts.push('width: ' + Math.round(p.w));
    if (p.z > 1) parts.push('zIndex: ' + Math.round(p.z));
    return ' style={{ ' + parts.join(', ') + ' }}';
  }

  function toReact(scene) {
    const rootOuter = 'min-h-screen bg-[var(--bg)] text-[var(--text)]';
    const rp = scene.root.props || {};
    const rootMax = maxWClass(rp.maxW);
    const rootGap = spClass('gap', rp.gap != null ? rp.gap : ROOT_DEFAULTS.gap);
    const rootPadPx = SPACE[rp.pad != null ? rp.pad : ROOT_DEFAULTS.pad] || 0;
    const rootPad = rootPadPx >= 40 ? cls('px-5', 'py-10', 'md:' + spClass('p', rp.pad)) : spClass('p', rp.pad != null ? rp.pad : ROOT_DEFAULTS.pad);
    const rootAlign = alignItemsClass(rp.align || 'stretch');
    const inner = cls('relative flex w-full flex-col', rootMax, rootGap, rootPad, rootAlign);

    const L = [];
    L.push('// 由 Layout Studio 场景 JSON 确定性生成（React + Tailwind）');
    L.push('// 请与 theme.css 一起使用');
    L.push('');
    L.push('export default function Page() {');
    L.push('  return (');
    L.push('    <div className="' + rootOuter + '">');
    L.push('      <div className="' + inner + '">');
    for (const child of renderRoot(scene).children) {
      L.push.apply(L, nodeLines(child, 4, true));
    }
    L.push('      </div>');
    L.push('    </div>');
    L.push('  );');
    L.push('}');
    return L.join('\n');
  }

  function nodeLines(node, indent, forceFull) {
    if (node.props && node.props.hidden) return [];
    const ind = '  '.repeat(indent);
    const p = (k) => {
      const defaults = NODE_DEFAULTS[node.type] || {};
      return node.props && node.props[k] !== undefined ? node.props[k] : defaults[k];
    };
    const inner = indent + 1;
    const indIn = '  '.repeat(inner);

    switch (node.type) {
      case 'Stack': {
        const isRow = p('direction') === 'row';
        const classes = cls(
          'relative', 'flex', isRow ? 'flex-row flex-wrap md:flex-nowrap' : 'flex-col',
          forceFull ? 'w-full' : '',
          spClass('gap', p('gap')), p('pad') ? spClass('p', p('pad')) : '',
          alignItemsClass(p('align')), justifyClass(p('justify')),
          surfaceClass(p('surface')), maxWClass(p('maxW'))
        );
        const lines = [ind + '<div className="' + classes + '"' + freeAttr(node) + '>'];
        for (const c of node.children || []) lines.push.apply(lines, nodeLines(c, inner, false));
        lines.push(ind + '</div>');
        return lines;
      }
      case 'Grid': {
        const cols = p('cols');
        const classes = cls(
          'relative', 'grid', 'grid-cols-1', cols > 1 ? 'md:grid-cols-' + cols : '',
          forceFull ? 'w-full' : '',
          spClass('gap', p('gap')), p('pad') ? spClass('p', p('pad')) : '',
          surfaceClass(p('surface')), maxWClass(p('maxW'))
        );
        const lines = [ind + '<div className="' + classes + '"' + freeAttr(node) + '>'];
        for (const c of node.children || []) lines.push.apply(lines, nodeLines(c, inner, false));
        lines.push(ind + '</div>');
        return lines;
      }
      case 'Heading': {
        const lv = p('level');
        const tok = HEADING_TOKENS[lv] || HEADING_TOKENS[2];
        const {desktop, mobile} = fontSizes(node);
        const classes = cls(
          'text-[' + mobile + 'px]', 'leading-[' + tok.line + ']', 'md:text-[' + desktop + 'px]',
          weightClass(p('weight'), 'heading'), 'text-balance', 'tracking-[' + tok.track + ']',
          toneClass(p('tone')),
          textAlignClass(p('align')), /\n/.test(p('text')) ? 'whitespace-pre-line' : ''
        );
        return [ind + '<h' + lv + ' className="' + classes + '"' + freeAttr(node) + '>' + jsxText(p('text')) + '</h' + lv + '>'];
      }
      case 'Text': {
        const tok = TEXT_SIZES[p('size')] || TEXT_SIZES.base;
        const {desktop, mobile} = fontSizes(node);
        const classes = cls(
          'text-[' + mobile + 'px]', 'leading-[' + tok.line + ']',
          desktop !== mobile ? 'md:text-[' + desktop + 'px]' : '',
          weightClass(p('weight'), 'text'),
          toneClass(p('tone')),
          textAlignClass(p('align')), /\n/.test(p('text')) ? 'whitespace-pre-line' : ''
        );
        return [ind + '<p className="' + classes + '"' + freeAttr(node) + '>' + jsxText(p('text')) + '</p>'];
      }
      case 'Logo':
        return [ind+'<img className="h-auto max-w-full self-start" '+jsxAttr('alt',p('text')||'品牌图标')+' '+jsxAttr('src',logoSource(node.props))+freeAttr(node)+' />'];
      case 'Button': {
        const classes = cls(
          'inline-flex', 'h-10', 'items-center', 'justify-center', p('variant') === 'pill' ? 'rounded-full' : 'rounded-[var(--radius)]',
          'px-5', 'text-sm', 'font-medium', 'transition-opacity',
          p('width') === 'full' ? 'w-full' : 'w-fit',
          ({
            primary: 'bg-[var(--accent)] text-[var(--accent-fg)]',
            pill: 'bg-[var(--accent)] text-[var(--accent-fg)]',
            secondary: 'border border-[var(--border)] bg-[var(--surface)] text-[var(--text)]',
            gradient: 'bg-[linear-gradient(115deg,#7550ed,#2463ec)] text-white',
            soft: 'bg-[var(--accent-soft)] text-[var(--accent)]',
            black: 'bg-[#17181c] text-white', danger: 'bg-[#cb3545] text-white',
            ghost: 'bg-transparent text-[var(--text)]'
          })[p('variant')]
        );
        return [ind + '<button type="button" className="' + classes + '"' + freeAttr(node) + '>' + jsxText(p('text')) + '</button>'];
      }
      case 'Input': {
        const label = String(p('label') || '');
        const ph = String(p('placeholder') || '');
        const type = /密码|password/i.test(label + ph) ? 'password' : (/邮箱|email/i.test(label + ph) ? 'email' : 'text');
        const lines = [];
        lines.push(ind + '<label className="flex w-full flex-col gap-1.5 text-left"' + freeAttr(node) + '>');
        lines.push(indIn + (label ? '<span className="text-sm font-medium text-[var(--text)]">' + jsxText(label) + '</span>' : ''));
        if (!label) lines.pop();
        lines.push(indIn + '<input type="' + type + '" ' + jsxAttr('placeholder', ph) + ' className="h-10 w-full rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--text)] outline-none placeholder:text-[var(--muted)]" />');
        lines.push(ind + '</label>');
        return lines;
      }
      case 'Image': {
        const ratio = (p('ratio') || '16:9').replace(':', '/');
        const src = String(p('src') || '');
        if (src) {
          return [ind + '<img ' + jsxAttr('src', src) + ' ' + jsxAttr('alt', p('alt') || '') + ' className="aspect-[' + ratio + '] w-full rounded-[var(--radius)] object-cover"' + freeAttr(node) + ' />'];
        }
        return [ind + '<div className="flex aspect-[' + ratio + '] w-full items-center justify-center rounded-[var(--radius)] border border-dashed border-[var(--border)] bg-[var(--surface-2)] text-sm text-[var(--muted)]"' + freeAttr(node) + '>图片占位</div>'];
      }
      case 'Badge': {
        const classes = cls(
          'inline-flex', 'w-fit', 'items-center', 'rounded-full', 'px-3', 'py-1', 'text-xs', 'font-medium',
          p('tone') === 'accent' ? 'bg-[var(--accent-soft)] text-[var(--accent)]' : 'bg-[var(--surface-2)] text-[var(--muted)]'
        );
        return [ind + '<span className="' + classes + '"' + freeAttr(node) + '>' + jsxText(p('text')) + '</span>'];
      }
      case 'Divider':
        return [ind + '<hr className="w-full border-t border-[var(--border)]"' + freeAttr(node) + ' />'];
      default:
        return [ind + '{/* 未知节点：' + node.type + ' */}'];
    }
  }

  function toThemeCss(scene) {
    const vars = cssVars(scene.theme || DEFAULT_THEME);
    const L = [];
    L.push('/* 由 Layout Studio 主题 token 生成 */');
    L.push(':root {');
    L.push('  --bg: ' + vars['--bg'] + ';');
    L.push('  --surface: ' + vars['--surface'] + ';');
    L.push('  --surface-2: ' + vars['--surface-2'] + ';');
    L.push('  --text: ' + vars['--text'] + ';');
    L.push('  --muted: ' + vars['--muted'] + ';');
    L.push('  --border: ' + vars['--border'] + ';');
    L.push('  --accent: ' + vars['--accent'] + ';');
    L.push('  --accent-fg: ' + vars['--accent-fg'] + ';');
    L.push('  --accent-soft: ' + vars['--accent-soft'] + ';');
    L.push('  --radius: ' + vars['--radius'] + ';');
    L.push('  --font: ' + vars['--font'] + ';');
    L.push('}');
    L.push('');
    L.push('html, body { margin: 0; }');
    L.push('body {');
    L.push('  background: var(--bg);');
    L.push('  color: var(--text);');
    L.push('  font-family: var(--font);');
    L.push('  -webkit-font-smoothing: antialiased;');
    L.push('}');
    return L.join('\n');
  }

  function toSceneJson(scene) { return JSON.stringify(scene, null, 2); }

  /* ------------------------------------------------------------------ *
   * 7. 本地自然语言解析（无模型时的规则引擎）
   * ------------------------------------------------------------------ */

  const CN_NUM = { '一': 1, '二': 2, '两': 2, '三': 3, '四': 4, '五': 5, '六': 6, '七': 7, '八': 8 };
  const KEYWORDS = [
    { re: /卡片/, type: 'Card' },
    { re: /网格|栅格/, type: 'Grid' },
    { re: /标题|大标题/, type: 'Heading' },
    { re: /按钮/, type: 'Button' },
    { re: /输入框|输入项|表单/, type: 'Input' },
    { re: /徽章|角标|标签/, type: 'Badge' },
    { re: /图片|配图|图像/, type: 'Image' },
    { re: /分隔线|分割线/, type: 'Divider' },
    { re: /正文|段落|描述文字/, type: 'Text' },
    { re: /文本|文字/, type: 'Text' },
  ];
  const TYPE_NAMES = { Stack: '容器', Grid: '网格', Heading: '标题', Text: '正文', Button: '按钮', Logo:'商标', Input: '输入框', Image: '图片', Badge: '徽章', Divider: '分隔线', Card: '卡片' };

  function isCard(node) { return node && node.type === 'Stack' && node.props && node.props.surface && node.props.surface !== 'none'; }
  function typeMatches(kind, node) {
    if (kind === 'Card') return isCard(node);
    if (kind === 'Container') return isContainer(node);
    return node.type === kind;
  }
  function kindLabel(kind) { return TYPE_NAMES[kind] || kind; }

  function subtreeIds(node) {
    const set = new Set();
    walk(node, (n) => set.add(n.id));
    return set;
  }

  function parseOrdinal(cmd) {
    const m = cmd.match(/第\s*([一二三四五六七八1-8])\s*(?:个|张|栏|列|块|条|段)?/);
    if (m) return CN_NUM[m[1]] || Number(m[1]);
    return null;
  }

  function targetList(scene, kind) {
    let list = collectNodes(scene.root, (n) => typeMatches(kind, n));
    if (kind === 'Heading') {
      const order = new Map();
      walk(scene.root, (n, _p, idx) => { order.set(n.id, order.size); });
      list = list.slice().sort((a, b) => {
        const la = (a.props && a.props.level) || 2;
        const lb = (b.props && b.props.level) || 2;
        if (la !== lb) return la - lb;
        return (order.get(a.id) || 0) - (order.get(b.id) || 0);
      });
    }
    return list;
  }

  function resolveKeywordTargets(cmd) {
    let best = null;
    for (const k of KEYWORDS) {
      const m = cmd.match(k.re);
      if (m && (!best || m.index < best.index)) best = { index: m.index, kind: k.type };
    }
    return best ? best.kind : null;
  }

  function resolveByKind(scene, cmd, selectedId, kind) {
    const all = targetList(scene, kind);
    const ord = parseOrdinal(cmd);
    if (ord != null) {
      if (all[ord - 1]) return { info: findNode(scene, all[ord - 1].id), kind: kind };
      return { notFound: kind, ordinal: ord };
    }
    const sel = findNode(scene, selectedId) || findNode(scene, scene.root.id);
    if (sel && typeMatches(kind, sel.node)) return { info: sel, kind: kind };
    const selIds = sel ? subtreeIds(sel.node) : new Set();
    const within = all.find((n) => selIds.has(n.id) && n.id !== (sel && sel.node.id));
    if (within) return { info: findNode(scene, within.id), kind: kind };
    // 向上找：先靠近选区的祖先，再全局
    if (sel) {
      let cur = sel.parent;
      while (cur) {
        const ids = subtreeIds(cur);
        const hit = all.find((n) => ids.has(n.id));
        if (hit) return { info: findNode(scene, hit.id), kind: kind };
        const curInfo = findNode(scene, cur.id);
        cur = curInfo ? curInfo.parent : null;
      }
    }
    if (all[0]) return { info: findNode(scene, all[0].id), kind: kind };
    return { notFound: kind };
  }

  function findCardOrdinal(scene, n) {
    const cards = targetList(scene, 'Card');
    return cards[n - 1] ? findNode(scene, cards[n - 1].id) : null;
  }

  function nearestContainer(scene, selectedId) {
    const sel = findNode(scene, selectedId) || findNode(scene, scene.root.id);
    if (!sel) return null;
    if (isContainer(sel.node)) return sel;
    let cur = sel;
    while (cur && cur.parent) {
      if (isContainer(cur.parent)) return findNode(scene, cur.parent.id);
      cur = findNode(scene, cur.parent.id);
    }
    return findNode(scene, scene.root.id);
  }

  function resolveLayoutScope(scene, selectedId) {
    const sel = findNode(scene, selectedId) || findNode(scene, scene.root.id);
    if (!sel) return null;
    if (sel.isRoot) return sel;
    // 选中的是一张卡片：优先把“改成 N 栏”理解成排列它所在的卡片组
    if (isCard(sel.node) && sel.parent && sel.parent.id !== scene.root.id && isContainer(sel.parent)) {
      return findNode(scene, sel.parent.id);
    }
    let cur = sel;
    if (isContainer(cur.node) && (cur.node.children || []).length >= 2) return cur;
    while (cur && cur.parent) {
      const p = findNode(scene, cur.parent.id);
      if (p && isContainer(p.node)) {
        if (isContainer(cur.node) && (cur.node.children || []).length >= 2) return cur;
        return p;
      }
      cur = p;
    }
    return findNode(scene, scene.root.id);
  }

  function fail(reply, extra) { return Object.assign({ ok: false, reply: reply }, extra || {}); }
  function done(ops, reply, extra) { return Object.assign({ ok: true, ops: ops, reply: reply }, extra || {}); }

  // LoRA 只返回语义动作。组件树、目标 id 和像素换算由编辑器确定。
  function frontendBlock(kind) {
    if (kind==='stack' || kind==='row') return h('Stack',kind==='row' ? {direction:'row',align:'center'} : {},[]);
    if (kind==='grid') return h('Grid',{cols:2},[]);
    const base = { nav:0, hero:2, features:3 }[kind];
    if (Number.isInteger(base)) return reId(templateLanding().root.children[base]);
    if (kind === 'pricing') return reId(templatePricing().root.children[1]);
    const forms = {
      login: ['欢迎回来', '登录', '电子邮箱', '密码'],
      signup: ['创建账户', '注册', '姓名', '电子邮箱', '密码'],
      subscribe: ['订阅每周精选', '订阅', '电子邮箱'],
      contact: ['联系我们', '发送留言', '姓名', '电子邮箱', '留言'],
      search: ['站内搜索', '搜索', '关键词']
    };
    if (Object.hasOwn(forms,kind)) {
      const [title, action, ...fields] = forms[kind];
      return h('Stack',{surface:'card',maxW:'xs',gap:4,pad:6},[
        h('Heading',{level:3,text:title}),
        ...fields.map(label=>h('Input',{label,placeholder:'请输入'+label})),
        h('Button',{text:action,width:'full'})
      ]);
    }
    if (kind === 'stats') return h('Grid',{cols:3,gap:4},
      [['总访问量','12,480'],['新增用户','1,286'],['转化率','10.3%']].map(([text,n])=>
        h('Stack',{surface:'card',pad:5,gap:2},[h('Text',{text,tone:'muted'}),h('Heading',{text:n,level:2})])));
    if (kind === 'faq') return h('Stack',{gap:4,pad:6,surface:'muted'},[
      h('Heading',{level:3,text:'常见问题'}),
      h('Heading',{level:4,text:'如何开始使用？'}),h('Text',{text:'选择模板，替换示例内容，即可预览页面。'}),
      h('Heading',{level:4,text:'可以导出源码吗？'}),h('Text',{text:'支持导出 React 组件和 Tailwind 样式。'})
    ]);
    if (kind === 'footer') return h('Stack',{gap:4},[h('Divider'),h('Text',{text:'© 2026 Studio · 保留所有权利',size:'sm',tone:'muted',align:'center'})]);
    if (/^grid[24]$/.test(kind)) {
      const cols = Number(kind[4]);
      return h('Grid',{cols,gap:4},Array.from({length:cols},(_,i)=>createNode('Card',{text:'栏目 0'+(i+1)})));
    }
    if (['button','image','input','divider','card','grid3','heading','text','badge'].includes(kind))
      return createNode(kind[0].toUpperCase()+kind.slice(1));
    return null;
  }

  function frontendOps(scene, plan, selectedId, cmd = '', sizeHint) {
    if (!isObj(plan)) return null;
    const keys = Object.keys(plan);
    const scope = keys[0];
    if (plan.add==='logo' || plan.add==='icon') {
      if (keys.some(k=>!['add','label','text','motif','fill','size'].includes(k))) return null;
      const n = createNode('Logo',{text:plan.add==='icon'?'':(plan.label ?? plan.text ?? brandName(scene,selectedId))});
      if (plan.add==='icon') n.props.motif='spark';
      for (const k of ['motif','fill','size']) if (plan[k]!=null) n.props[k]=plan[k];
      return done([{op:'add_node',parentId:scene.root.id,index:scene.root.children.length,node:n}],
        '已生成'+(n.props.text?'商标「'+n.props.text+'」':'图标')+'，可拖动或导出 SVG',{selectId:n.id});
    }
    if (keys.includes('add')) {
      if (keys.some(k=>!['add','label','variant','fill','border','borderColor','borderWidth'].includes(k)) || typeof plan.add !== 'string') return null;
      const node = frontendBlock(plan.add);
      if (!node || (node.type !== 'Button' && keys.length > 1)) return null;
      if (node.type === 'Button') {
        if (plan.variant != null) node.props.variant = plan.variant;
        if (plan.label != null) node.props.text = plan.label;
        for (const k of ['border','borderWidth','borderColor','fill']) if (plan[k]!=null) node.props[k]=plan[k];
      }
      const parent = scene.root;
      const index = plan.add === 'nav' ? 0 : parent.children.length;
      return done([{op:'add_node',parentId:parent.id,index,node}], '已添加，可直接拖动或修改', {selectId:node.id});
    }
    if (keys.length !== 1) return null;
    if (scope === 'layout') {
      const tpl = TEMPLATES.find(t=>t.id===plan.layout);
      return tpl ? {ok:true, loadTemplate:tpl.id, reply:'已载入「'+tpl.name+'」'} : null;
    }
    const allowed = {
      logo:['text','motif','fill','size'], page:['maxW','align','pad','gap'], theme:['accent','mode','radius','font'],
      selected:['gap','pad','border','borderWidth','borderColor','size','fontSize'], button:['border','borderWidth','borderColor','fill','width','variant','text'],
      heading:['text','align','weight','tone','size','fontSize'], text:['text','align','weight','tone','size','fontSize']
    };
    const params = plan[scope];
    if (!Object.hasOwn(allowed,scope) || !isObj(params) || !Object.keys(params).length ||
        Object.keys(params).some(k=>!allowed[scope].includes(k))) return null;
    const patch = {...params};
    const sizeRequest = ['heading','text','selected'].includes(scope) && fontRequest(cmd);
    if (sizeRequest) return tryFontSize(scene, cmd, selectedId, sizeRequest);
    if (['heading','text','selected'].includes(scope) && ('size' in patch || 'fontSize' in patch || sizeHint != null)) {
      const size = sizeHint ?? patch.fontSize ?? patch.size;
      delete patch.size;
      delete patch.fontSize;
      const request = modelFontRequest(scope, size);
      if (!request) return fail('请用明确的字号，例如「标题字号 48px」');
      return tryFontSize(scene, cmd, selectedId, request, patch);
    }
    for (const k of ['pad','gap']) if (k in patch) {
      if (!Number.isInteger(patch[k]) || patch[k]<0 || patch[k]>64) return null;
      patch[k] = findSpaceIndex(patch[k]);
    }
    if (scope === 'theme') return done([{op:'set_theme',patch}],'已更新主题');
    let id = scene.root.id;
    if (scope === 'selected') {
      id = selectedId;
      if (patch.border != null && (!id || id===scene.root.id)) return fail('请先选中要改边框的元素');
    } else if (scope !== 'page') {
      const kind = {heading:'Heading',button:'Button',text:'Text',logo:'Logo'}[scope];
      const target = resolveByKind(scene,cmd,selectedId,kind);
      if (!target?.info) return fail('没有找到要修改的'+TYPE_LABELS[kind]);
      id = target.info.node.id;
    }
    return done([{op:'update_props',id,patch}],'已更新'+(id===scene.root.id?'页面布局':TYPE_LABELS[findNode(scene,id).node.type]),{selectId:id});
  }

  // 完整匹配简单插入请求，避免把“标题改成登录栏”或“登录按钮”当成表单。
  function quickBlockKind(cmd) {
    const name=cmd.replace(/\s+/g,'').replace(/[。！!？?]+$/,'')
      .replace(/^(?:请)?(?:再)?(?:帮我|给我|为我|我想要|我需要|我要)?(?:生成|创建|设计|制作|来|做|新增|添加|增加|插入|加|放|新建)?(?:一个|一组|一块|个)?/,'');
    if (/^(?:用户|账号密码|邮箱密码)?登[录陆](?:栏|框|表单|模块|区块|卡片|组件)?$/.test(name)) return 'login';
    if (/^(?:用户)?注册(?:栏|框|表单|模块|区块|卡片|组件)?$/.test(name)) return 'signup';
    if (/^(?:站内)?搜索(?:栏|框|条|表单|组件)$/.test(name)) return 'search';
    if (/^(?:邮件|邮箱)?订阅(?:栏|框|表单|区块)$/.test(name)) return 'subscribe';
    if (/^(?:联系(?:我们)?|留言)(?:栏|框|表单|区块)$/.test(name)) return 'contact';
    return null;
  }

  // 精确识别按钮的文案、样式和数量，避免模型改写引号内的文字或误把“去掉边框”当成删除。
  function frontendRule(scene, cmd, selectedId) {
    const blockKind=quickBlockKind(cmd);
    if (blockKind) return frontendOps(scene,{add:blockKind},selectedId);
    const font = tryFontSize(scene, cmd, selectedId);
    if (font) return font;
    const brand=logoRule(scene,cmd,selectedId);
    if (brand) return brand;
    const title = cmd.match(/(?:写着|写上|叫做?|文字(?:为|是|改为|改成|写)|文案(?:为|是|改成|写)|内容(?:为|是))\s*[:：]?\s*(.+)$/);
    const quoted = cmd.match(/[「“"『](.+?)[」”"』]/);
    const label = (quoted?.[1] || title?.[1] || '').trim();
    const desc = cmd.split(/[「“"『]|写着|叫做?|文字(?:为|是)|文案(?:为|是)/)[0];
    const add = /生成|创建|新增|添加|插入|新建|^(?:请)?(?:给我|我想要|我需要|我要)一?个|做[一二两三四五六七八几1-8]?[个枚款种]|来一?个|加(?:一|两|二|三|四|五|六|七|八|\d|几)?[个枚种款]|设计一?个|画一?个/.test(desc);
    const button = /按钮|button/i.test(cmd);
    const border = /边框|边线/.test(desc) ? !/去掉|去除|移除|取消|不要|清除|隐藏|删除|无边框/.test(desc) : null;
    const borderProps = {};
    if (border != null) {
      borderProps.border = border;
      const px = desc.match(/(\d{1,3})\s*(?:px|像素)/i);
      const hex = desc.match(/#[a-f0-9]{6}\b/i);
      const color = desc.match(/([蓝绿紫橙红黑白灰黄])色?(?:的|\s|\d|px|像素)*(?:边框|边线)/i);
      if (px && (+px[1]<1 || +px[1]>12)) return fail('边框宽度支持 1 到 12 像素');
      if (px) borderProps.borderWidth = Number(px[1]);
      if (hex || color) borderProps.borderColor = hex ? hex[0] : BORDER_COLORS[color[1]];
    }
    const styles = [['渐变','gradient'],['胶囊|全圆角','pill'],['描边|线框|空心','secondary'],['幽灵|透明','ghost'],
      ['柔和|浅色','soft'],['黑色|黑底','black'],['红色|危险','danger'],['主色|实心|主要','primary'],['次要','secondary']];
    const variant = styles.find(([re])=>new RegExp(re).test(desc.replace(/[红黑]色的?边框/,'边框')))?.[1];
    const fill = border==null && !/主题|全站|文字|文案/.test(desc)
      ? Object.keys(BUTTON_COLORS).find(k=>k!=='auto' && desc.includes(BUTTON_COLORS[k])) : null;
    const addingButton = button && add && !/^(?:给|为)?(?:这个|选中的?)?按钮.*边框/.test(desc) && !/按钮.*(?:添加|加一?个|增加).*边框/.test(desc) &&
      !/表单|首屏|导航栏|搜索栏|整页|着陆页|落地页|卡片|网站/.test(desc);
    if (addingButton) {
      const count = desc.match(/([两二三四五六七八2-8])[个枚种款]/)?.[1];
      const num = Number(count) || ('一二三四五六七八'.indexOf(count==='两'?'二':count)+1) ||
        (/不同风格|几种|多个|几个|多款|不同样式/.test(desc) ? 4 : 1);
      const ops = [];
      let selectId;
      for(let i=0;i<num;i++) {
        const result = frontendOps(scene,{add:'button',variant:variant || (num===1?'primary':styles[i][1]),label:label || desc.replace('登陆','登录').match(/(登录|注册|提交|搜索|下载|订阅)按钮/)?.[1] || '立即开始',fill,...borderProps},selectedId);
        result.ops[0].index += i;
        ops.push(result.ops[0]);
        if (!i) selectId = result.selectId;
      }
      return done(ops,'已生成 '+num+' 个按钮，拖动即可摆放',{selectId});
    }
    if (border != null && !/文字|文案|标题改/.test(desc)) {
      const scope = button ? 'button' : 'selected';
      return frontendOps(scene,{[scope]:borderProps},selectedId,cmd);
    }
    if (button && (variant || fill) && !/文字|文案|删除|复制|移除|加粗/.test(cmd)) {
      const patch = variant ? {variant} : {};
      if (fill || ['danger','black'].includes(variant)) patch.fill = fill || 'auto';
      if (fill && !variant) {
        const existing = resolveByKind(scene,cmd,selectedId,'Button')?.info?.node;
        if (['danger','black'].includes(existing?.props.variant)) patch.variant = 'primary';
      }
      return frontendOps(scene,{button:patch},selectedId,cmd);
    }
    if (add && !/整页|全页|首页|官网/.test(desc)) {
      const block = [['登[录陆]','login'],['注册','signup'],['联系.*表单|留言','contact'],['订阅.*(表单|框|区)','subscribe'],
        ['导航','nav'],['数据统计|指标|数据概览','stats'],['搜索','search'],['常见问题|FAQ','faq'],['页脚','footer'],
        ['定价卡片|价格对比|套餐对比','pricing'],['首屏|Hero','hero'],['功能特性|功能介绍','features']].find(([re])=>new RegExp(re,'i').test(desc));
      if (block) return frontendOps(scene,{add:block[1]},selectedId);
    }
    return null;
  }

  // copy 只作用于新节点。旧数组按标题、正文、按钮等排序，完整表单数组也可指定输入框标签。
  function applyBlockCopy(node, copy) {
    const fields=collectNodes(node,n=>['Heading','Text','Button','Badge','Input'].includes(n.type));
    const inputs=fields.filter(n=>n.type==='Input');
    const texts=fields.filter(n=>n.type!=='Input');
    const put=(target,value,key=target?.type==='Input'?'label':'text')=>{
      if (value===null) return true;
      if (!target || typeof value!=='string' || SPECS[target.type][key](value,key)) return false;
      if (key==='label' && target.props.placeholder==='请输入'+target.props.label) target.props.placeholder='请输入'+value;
      target.props[key]=value;
      return true;
    };
    if (typeof copy==='string') return put(fields[0],copy);
    if (Array.isArray(copy)) {
      const items=copy.length>texts.length || !texts.length ? fields : texts;
      return copy.length<=items.length && copy.every((value,i)=>put(items[i],value));
    }
    if (!isObj(copy)) return false;
    const email=inputs.find(n=>/邮箱|email/i.test(n.props.label));
    const password=inputs.find(n=>/密码|password/i.test(n.props.label));
    for (const [key,value] of Object.entries(copy)) {
      if (['fields','inputs','labels','placeholders'].includes(key)) {
        if (!Array.isArray(value) || value.length>inputs.length ||
            !value.every((v,i)=>put(inputs[i],v,key==='placeholders'?'placeholder':'label'))) return false;
      } else if (['title','heading'].includes(key)) {
        if (!put(fields.find(n=>n.type==='Heading'),value)) return false;
      } else if (['button','buttonText','submit','submitText','cta'].includes(key)) {
        if (!put(fields.find(n=>n.type==='Button'),value)) return false;
      } else if (/^(email|account|username|password)(Label|Placeholder)?$/.test(key)) {
        const target=key.startsWith('password') ? password : key.startsWith('email') ? email : inputs[0];
        if (!put(target,value,key.endsWith('Placeholder')?'placeholder':'label')) return false;
      } else return false;
    }
    return true;
  }

  function designKind(name) {
    const kind=name.trim().toLowerCase().replace(/[-_ ]/g,'');
    const aliases={loginbar:'login',loginform:'login',signin:'login',signupform:'signup',register:'signup',
      searchbar:'search',searchbox:'search',group:'stack',column:'stack',container:'stack',form:'stack'};
    return Object.hasOwn(aliases,kind) ? aliases[kind] : quickBlockKind(kind) || kind;
  }

  // 每个子组件走同一套白名单，只生成新节点。整棵树校验后经一个 add_node 提交。
  function designStep(scene, step, selectedId, depth=0, budget={left:400}) {
    if (!isObj(step)) return fail('设计步骤格式错误');
    const actions = ['add','update','page','layout','theme'].filter(k=>Object.hasOwn(step,k));
    if (actions.length!==1) return fail('每一步需要一个明确的设计动作');
    const action = actions[0], value = step[action];
    if (depth && action!=='add') return fail('子组件只能使用新增动作');
    if (depth>=14 || --budget.left<0) return fail('组件过多或嵌套太深，请分开添加');
    const fields = action==='add' ? ['add','props','copy'] : action==='update' ? ['update','props'] : [action];
    if (Object.keys(step).some(k=>!fields.includes(k))) return fail('方案包含不支持的设计字段');
    if (action==='layout') return frontendOps(scene,step,selectedId) || fail('找不到指定模板');
    if (action==='theme' || action==='page') {
      if (!isObj(value) || !Object.keys(value).length) return fail('请指定要调整的页面属性');
      return frontendOps(scene,step,selectedId) || fail('页面属性或间距不符合要求');
    }
    if (typeof value!=='string' || !value || (step.props!==undefined && !isObj(step.props))) return fail('组件或属性格式错误');
    const patch = {...step.props};
    let node, added, kind;
    if (action==='add') {
      kind=designKind(value);
      added=frontendOps(scene,{add:kind},selectedId);
      node=added?.ops?.[0]?.node;
      if (!node) return fail('请说明这个区块内需要哪些内容，例如标题、输入框和按钮');
      if (kind==='icon') patch.text='';
      if (Object.hasOwn(patch,'parentId')) {
        const id=patch.parentId==='selected' ? selectedId : patch.parentId;
        const parent=findNode(scene,id)?.node;
        if (depth || !isContainer(parent)) return fail('请指定要放入的容器');
        if (findPath(scene,id).some(n=>n.props.hidden || n.props.locked)) return fail('目标容器已隐藏或锁定');
        Object.assign(added.ops[0],{parentId:id,index:parent.children?.length || 0});
        delete patch.parentId;
      }
      if (Object.hasOwn(patch,'children')) {
        if (!isContainer(node) || !Array.isArray(patch.children) || !patch.children.length) return fail('请在容器里指定需要添加的子组件');
        node.children=[];
        for (const child of patch.children) {
          const result=designStep(scene,child,selectedId,depth+1,budget);
          if (!result.ok) return fail('第 '+(node.children.length+1)+' 个子组件 · '+result.reply);
          node.children.push(result.ops[0].node);
        }
        delete patch.children;
      }
      const copy=step.copy ?? patch.copy;
      delete patch.copy;
      if (copy!=null && !applyBlockCopy(node,copy)) return fail('请检查区块文案的数量和内容');
    } else {
      const kinds = {heading:'Heading',text:'Text',button:'Button',logo:'Logo'};
      node = Object.hasOwn(kinds,value) ? resolveByKind(scene,'',selectedId,kinds[value])?.info?.node :
        findNode(scene,value==='selected'?selectedId:value)?.node;
      if (!node || node===scene.root) return fail('请选中需要修改的图层');
      if (findPath(scene,node.id).some(n=>n.props.hidden || n.props.locked)) return fail('目标图层已隐藏或锁定');
      if (!Object.keys(patch).length) return fail('请指定需要修改的属性');
    }
    const type = isContainer(node) ? ('cols' in patch ? 'Grid' : 'direction' in patch ? 'Stack' : node.type) : node.type;
    if ('fontDelta' in patch) {
      const delta=patch.fontDelta;
      if (!['Heading','Text'].includes(type) || !Number.isInteger(delta) || !delta || Math.abs(delta)>FONT_MAX ||
          'fontSize' in patch || 'mobileFontSize' in patch) return fail('字号增量需为非零整数，不能同时指定绝对字号');
      delete patch.fontDelta;
      if (added) return fail('新增文字时请直接指定字号');
      const edit=tryFontSize(scene,'',node.id,{direction:Math.sign(delta),amount:Math.abs(delta)});
      if (!edit?.ok) return edit || fail('无法调整字号');
      Object.assign(patch,edit.ops[0].patch);
    }
    for (const [key,v] of Object.entries(patch)) {
      if (!Object.hasOwn(SPECS[type],key) || ['locked','hidden','src','free','canvas','x','y','z','w','freeBy'].includes(key))
        return fail('不支持修改「'+key.slice(0,30)+'」');
      if (key==='gap' || key==='pad') {
        if (!Number.isInteger(v) || v<0 || v>64) return fail('间距须为 0 到 64 像素');
        patch[key]=findSpaceIndex(v);
      }
    }
    const errors=validateProps(patch,SPECS[type],TYPE_LABELS[type]);
    if (errors.length) return fail(errors[0]);
    if (added) {
      if (node.type!==type) return fail('新容器的排列方式与组件类型不匹配');
      Object.assign(node.props,patch);
      const names={login:'登录栏',signup:'注册表单',search:'搜索栏',contact:'联系表单',subscribe:'订阅栏',stack:'自定义区块',row:'横向区块'};
      return done(added.ops,'已生成'+(names[kind] || TYPE_LABELS[type])+'，可直接拖动',{selectId:node.id});
    }
    const op=type===node.type ? {op:'update_props',id:node.id,patch} : {op:'convert_node',id:node.id,type,props:patch};
    return done([op],'已更新'+TYPE_LABELS[type],{selectId:node.id});
  }

  // 可选联合模式仍由本机模型决定动作类型和目标。
  function hybridStep(scene, step, selectedId, original = '') {
    if (!isObj(step) || !isObj(step.plan) || typeof step.command!=='string' || !isObj(step.params)) return fail('联合方案结构无效');
    const target = step.target || selectedId;
    if (!findNode(scene,target)) return fail('找不到指定图层，请重新选择后执行');
    const {command,plan,params} = step;
    // “变大一点”依赖当前选区。云端改写和 LoRA 的 lg/sm 不能覆盖原句中的方向、像素或选中的文字。
    const source = fontRequest(original);
    const isFontPlan = isObj(plan.heading) || isObj(plan.text) || isObj(plan.selected);
    const sizeHint = isFontPlan ? params.fontSize ?? params.size : undefined;
    const selected = findNode(scene,selectedId)?.node;
    const useSelection = source && !source.kind && ['Heading','Text'].includes(selected?.type);
    const sizeCmd = (source?.kind || useSelection) && isFontPlan ? original : command;
    const editId = useSelection && isFontPlan ? selectedId : target;
    let result = frontendOps(scene,plan,editId,sizeCmd,sizeHint);
    if (!result && (plan.unknown === true || Object.hasOwn(plan,'zoom'))) {
      result = tryFontSize(scene, source?.kind || useSelection ? original : command, useSelection ? selectedId : target);
    }
    if (!result && /改成[二两三四234][栏列]|横排|竖排|左对齐|右对齐|居中|[上下左右]移\d+/.test(command)) {
      const layout = tryLayout(scene,command,target) || tryAlign(scene,command,target);
      if (layout?.ops?.every(o=>['update_props','convert_node'].includes(o.op))) result=layout;
    }
    if (!result) return fail('本机 LoRA 无法解析「'+command.slice(0,38)+'」，请拆成更短的要求');
    if (!result.ok || result.loadTemplate) return result;
    const op = result.ops[0];
    const item = op.node || findNode(scene,op.id)?.node;
    const isNew = op.op==='add_node';
    if (op.op==='set_theme') return result;
    if (!item) return fail('找不到需要修改的图层');
    const choices = {
      Logo:['text','motif','fill','size'], Button:['text','variant','width','fill'],
      Heading:['text','level','align','weight','tone'],Text:['text','align','weight','tone','size'],
      Badge:['text','tone'],Input:['label','placeholder'],Image:['alt','ratio'],
      Grid:['cols','surface','maxW'],Stack:['direction','align','justify','surface','maxW']
    };
    const editable = new Set([...(choices[item.type]||[]),'border','borderWidth','borderColor']);
    const props = isNew ? item.props : op.patch;
    if (!props) return result;
    for (let [key,value] of Object.entries(params)) {
      if (result.fontEdit && (key==='size' || key==='fontSize' || key==='level')) continue;
      if (result.fontEdit && source && key==='text') continue;
      if (key==='copy' && isNew && isContainer(item)) {
        if (!applyBlockCopy(item,value)) return fail('请检查区块文案的数量和内容');
        continue;
      }
      if (key==='label' && ['Logo','Button'].includes(item.type)) key='text';
      if (!editable.has(key)) return fail('该元素不支持参数「'+key.slice(0,25)+'」');
      if (item.type==='Logo' && key==='text' && plan.add==='icon') continue;
      props[key]=value;
    }
    if (item.type==='Logo' && isNew) result.reply=item.props.text?'已生成商标「'+item.props.text+'」':'已生成图标';
    return result;
  }

  function parseCommand(scene, rawCmd, selectedId) {
    const cmd = String(rawCmd == null ? '' : rawCmd).trim();
    if (!cmd) return fail('先说一句话吧。');
    const clean = cmd.replace(/[。！!？?]+$/g, '').trim();
    const rootId = scene.root.id;

    // 0. 帮助
    if (/^(帮助|help|你能做什么|怎么用|示例)/i.test(clean)) {
      return fail('可以这样说：把标题改成 让协作更简单 / 把卡片改成三栏 / 整体居中 / 第二栏突出显示 / 加一个按钮叫 立即体验 / 间距大一点 / 换成深色主题 / 生成定价页。', { help: true });
    }

    const precise = frontendRule(scene, clean, selectedId);
    if (precise) return precise;

    // 1. 模板 / 生成整页
    const tplHit = clean.match(/(定价|价格|套餐|作品集|设计工作室|活动|大会|订阅|通讯|落地页|官网|首页|主页|产品页|saas)/i);
    if (/(生成|做一?个|来个|来一版|新建|换一版|重新设计|模板)/.test(clean) && tplHit) {
      const w = tplHit[1].toLowerCase();
      const id = /定价|价格|套餐/.test(w) ? 'pricing' : /作品集|设计工作室/.test(w) ? 'portfolio'
        : /活动|大会/.test(w) ? 'event' : /订阅|通讯/.test(w) ? 'newsletter' : 'landing';
      const tpl = TEMPLATES.find((t) => t.id === id);
      return { ok: true, loadTemplate: id, reply: '已载入「' + tpl.name + '」模板，继续拖拽或输入指令微调吧。' };
    }

    const flag = clean.match(/^(锁定|解锁|隐藏|显示)(?:选中|当前|这个|该)?(?:的)?(?:元素|图层|组件)?$/);
    if (flag) {
      if (!selectedId || selectedId === rootId) return fail('请先选中一个图层。');
      const key = /锁/.test(flag[1]) ? 'locked' : 'hidden';
      return done([{ op: 'update_props', id: selectedId, patch: { [key]: /锁定|隐藏/.test(flag[1]) } }], '已' + flag[1] + '所选图层');
    }

    // 2. 主题（颜色/明暗/圆角/字体）
    const themeRes = tryTheme(scene, clean);
    if (themeRes) return themeRes;

    // 2.5 自由定位：取消自由定位 / 回到正常排版
    const freeRes = tryFree(scene, clean, selectedId);
    if (freeRes) return freeRes;

    // 3. 卡片/容器表面样式（含“第N栏/中间栏”）
    const surfRes = trySurface(scene, clean, selectedId);
    if (surfRes) return surfRes;

    // 4. 删除
    if (/删除|删掉|去掉|移除|不要了/.test(clean)) {
      const res = tryDelete(scene, clean, selectedId);
      if (res) return res;
    }

    // 5. 复制
    if (/复制|克隆/.test(clean)) {
      const res = tryDuplicate(scene, clean, selectedId);
      if (res) return res;
    }

    // 6. 上移 / 下移
    if (/上移|前移|往前|移到前面/.test(clean) || /下移|后移|往后|移到后面/.test(clean)) {
      const res = tryReorder(scene, clean, selectedId);
      if (res) return res;
    }

    // 7. 添加组件
    if (/(添加|新增|增加|插入|加一?个|加一?块|加一?张|加一?段|加一?行|加一?组|再加|来个|来一?个|来一?张|^(?:请)?(?:给我|我想要|我需要|我要|生成|创建)一?[个张块段行组])/.test(clean) && !/改成|改为|换成|变成/.test(clean)) {
      const res = tryAdd(scene, clean, selectedId);
      if (res) return res;
    }

    // 8. 布局：栏数 / 横竖排 / 页面宽度
    const layoutRes = tryLayout(scene, clean, selectedId);
    if (layoutRes) return layoutRes;

    // 9. 间距 / 内边距
    const spaceRes = trySpacing(scene, clean, selectedId);
    if (spaceRes) return spaceRes;

    // 10. 对齐
    const alignRes = tryAlign(scene, clean, selectedId);
    if (alignRes) return alignRes;

    // 11. 改文案
    const textRes = tryText(scene, clean, selectedId);
    if (textRes) return textRes;

    return fail('没有匹配到可执行的修改。请说明要改哪个元素，以及改成什么样。');
  }

  /* ---- 自由定位：取消 ---- */
  function tryFree(scene, cmd, selectedId) {
    if (!/取消自由|取消定位|回到正常排版|恢复排版|取消摆放|归位/.test(cmd)) return null;
    let info = findNode(scene, selectedId);
    if (!info || info.isRoot) {
      const kw = resolveKeywordTargets(cmd);
      if (kw) {
        const r = resolveByKind(scene, cmd, selectedId, kw);
        if (r && r.info) info = r.info;
      }
    }
    if (!info || info.isRoot) return fail('先选中一个元素，再说“取消自由定位”。');
    if (!(info.node.props && info.node.props.free)) return fail('选中的元素本来就在正常排版里。');
    return done([{ op: 'update_props', id: info.node.id, patch: { free: false, canvas: false, x: 0, y: 0, w: 0, z: 0, freeBy: {} } }],
      '已取消该元素的自由定位，回到正常排版。', { selectId: info.node.id });
  }

  /* ---- 主题 ---- */
  function tryTheme(scene, cmd) {
    const nodeWords = /(卡片|按钮|标题|区块|正文|文字|输入框|图片|徽章|选中的|这个|它)/.test(cmd);
    const scopeWords = /(主题|配色|模式|风格|页面|整体|夜间|暗黑)/.test(cmd);
    const patch = {};
    const notes = [];

    if (scopeWords || !nodeWords) {
      if (/深色|暗色|暗黑|夜间|变暗|黑色(主题|模式)?|dark/i.test(cmd)) { patch.mode = 'dark'; notes.push('深色模式'); }
      else if (/浅色|亮色|变亮|light/i.test(cmd)) { patch.mode = 'light'; notes.push('浅色模式'); }
    }

    if (!nodeWords && /(主题色|强调色|主色|配色|主题|accent)/i.test(cmd) || (!nodeWords && /(颜色|换成|换个|切换)/.test(cmd))) {
      const map = [[/蓝|blue/i, 'blue'], [/紫|violet|purple/i, 'violet'], [/绿|翠|emerald|green/i, 'emerald'], [/橙|琥珀|黄|amber|orange/i, 'amber'], [/玫红|玫瑰|红|粉|rose|red/i, 'rose']];
      for (const [re, v] of map) {
        if (re.test(cmd)) {
          // 避免把“加一个蓝色的按钮”当成主题：需要主题/配词语境或只是“换成X色”
          if (/主题|配色|主色|强调色|风格/.test(cmd) || /^(换成|换个|切换|改成).*(色|主题)/.test(cmd)) {
            patch.accent = v; notes.push('主题色 ' + ACCENTS[v].label); break;
          }
        }
      }
    }

    if (/圆角/.test(cmd) || /直角|胶囊/.test(cmd)) {
      const order = ['sm', 'md', 'lg'];
      let cur = order.indexOf(scene.theme.radius);
      if (cur < 0) cur = 1;
      let next = cur;
      if (/大一点|大点|大些|更大|更圆|圆润|胶囊/.test(cmd)) next = Math.min(2, cur + 1);
      else if (/小一点|小点|小些|更小|更方|直角/.test(cmd)) next = Math.max(0, cur - 1);
      else if (/大|胶囊/.test(cmd)) next = 2;
      else if (/小|方|直角/.test(cmd)) next = 0;
      if (next !== cur) { patch.radius = order[next]; notes.push('圆角 ' + RADII[order[next]].label); }
    }

    if (/字体|衬线|宋体|黑体/.test(cmd)) {
      if (/衬线|宋体|优雅/.test(cmd)) { patch.font = 'serif'; notes.push('衬线字体'); }
      else if (/无衬线|现代|黑体|简洁/.test(cmd)) { patch.font = 'sans'; notes.push('现代字体'); }
    }

    if (Object.keys(patch).length === 0) return null;
    if (notes.length === 1 && patch.mode) {
      return { ok: true, ops: [{ op: 'set_theme', patch: patch }], reply: '已把页面切换为' + (patch.mode === 'dark' ? '深色' : '浅色') + '主题。' };
    }
    return { ok: true, ops: [{ op: 'set_theme', patch: patch }], reply: '已更新主题：' + notes.join('、') + '。' };
  }

  /* ---- 表面样式 ---- */
  function trySurface(scene, cmd, selectedId) {
    const ord = parseOrdinal(cmd);
    const cardByOrd = /[一二三四五六78两1-8]栏|中间栏|中间.*卡片|卡片.*中间|第.*(卡片|卡)/.test(cmd);
    let info = null;
    let isCardTarget = false;

    if (ord != null && (cardByOrd || /中间/.test(cmd))) {
      info = findCardOrdinal(scene, ord);
      if (!info) return fail('页面里找不到第 ' + ord + ' 张卡片。');
      isCardTarget = true;
    }
    if (!info && /中间.*(卡片|栏)|突出.*中间|高亮.*中间/.test(cmd)) {
      const cards = targetList(scene, 'Card');
      if (cards.length >= 3) { info = findNode(scene, cards[1].id); isCardTarget = true; }
      else if (cards.length) { info = findNode(scene, cards[0].id); isCardTarget = true; }
    }

    const surfaceWords = /突出|高亮|强调显示|重点|主推|深色卡片|彩色背景|强调色背景|主色背景|灰色背景|浅灰背景|柔和背景|弱化背景|白底|白色背景|卡片样式|做成卡片|卡片化|变成卡片|去掉背景|去掉底色|去掉边框|取消背景|透明背景|不要背景|无背景|变透明|背景(突出|高亮|去掉|换成|改成)|做成(高亮|强调|灰色|卡片)|换成(高亮|强调|灰色|卡片|白底)|改成(高亮|强调|灰色|卡片|白底|深色)/;
    if (!surfaceWords.test(cmd)) return null;

    if (!info) {
      const kw = resolveKeywordTargets(cmd);
      if (kw) {
        const res = resolveByKind(scene, cmd, selectedId, kw);
        if (res && res.info) { info = res.info; isCardTarget = kw === 'Card' || isCard(info.node); }
      } else {
        info = nearestContainer(scene, selectedId);
        isCardTarget = !!info && isCard(info.node);
      }
    }
    if (!info || info.isRoot || !isContainer(info.node)) return null;

    let surface = null;
    let label = '';
    if (/去掉|取消|不要|无背景|透明/.test(cmd)) { surface = 'none'; label = '无背景'; }
    else if (/灰色|浅灰|柔和|弱化/.test(cmd)) { surface = 'muted'; label = '柔和背景'; }
    else if (/突出|高亮|强调|重点|主推|深色|彩色|主色|白底|白色|卡片|高亮显示/.test(cmd)) {
      surface = isCardTarget ? 'accentSoft' : 'card'; label = surface === 'accentSoft' ? '强调底色' : '卡片样式';
    }
    if (!surface) return null;
    return done([{ op: 'update_props', id: info.node.id, patch: { surface: surface } }], '已把该' + (isCardTarget ? '卡片' : '区块') + '设为' + label + '。', { selectId: info.node.id });
  }

  /* ---- 删除 ---- */
  function tryDelete(scene, cmd, selectedId) {
    const sel = findNode(scene, selectedId) || findNode(scene, rootIdOf(scene));
    let target = null;
    const kw = resolveKeywordTargets(cmd);
    const ord = parseOrdinal(cmd);
    if (ord != null && /(卡片|栏|卡)/.test(cmd)) {
      target = findCardOrdinal(scene, ord);
    } else if (kw) {
      const res = resolveByKind(scene, cmd, selectedId, kw);
      if (res && res.info) target = res.info;
      else return fail('页面里没有找到可删除的' + kindLabel(kw) + '。');
    } else if (/这个|选中|它|这一?块|这一?栏/.test(cmd)) {
      target = sel;
    } else {
      return fail('要删除哪个？可以先点选它，再说“删除这个”。');
    }
    if (!target) return fail('没找到要删除的元素。');
    if (target.isRoot) return fail('不能删除整个页面，可选中小块再删除。');
    const label = target.node.type === 'Stack' && target.node.props.surface !== 'none' ? '卡片' : (TYPE_NAMES[target.node.type] || target.node.type);
    const parentId = target.parent ? target.parent.id : rootIdOf(scene);
    return done([{ op: 'remove_node', id: target.node.id }], '已删除这个' + label + '。', { selectId: parentId });
  }
  function rootIdOf(scene) { return scene.root.id; }

  /* ---- 复制 ---- */
  function tryDuplicate(scene, cmd, selectedId) {
    const sel = findNode(scene, selectedId) || findNode(scene, scene.root.id);
    const kw = resolveKeywordTargets(cmd);
    let target = null;
    if (kw) {
      const res = resolveByKind(scene, cmd, selectedId, kw);
      if (res && res.info) target = res.info;
    }
    if (!target) target = sel;
    if (!target) return fail('先选中要复制的元素。');
    if (target.isRoot) return fail('整页不能复制，先选中里面的卡片或按钮。');
    const copy = reId(target.node);
    const parentId = target.parent.id;
    const index = target.index + 1;
    return done([{ op: 'add_node', parentId: parentId, index: index, node: copy }], '已复制一份，放在原元素后面。', { selectId: copy.id });
  }

  /* ---- 上移下移 ---- */
  function tryReorder(scene, cmd, selectedId) {
    const sel = findNode(scene, selectedId) || findNode(scene, scene.root.id);
    const kw = resolveKeywordTargets(cmd);
    let target = null;
    if (kw) {
      const res = resolveByKind(scene, cmd, selectedId, kw);
      if (res && res.info) target = res.info;
    }
    if (!target) target = sel;
    if (!target || target.isRoot) return fail('先选中一个区块或卡片，再说上移/下移。');
    const parent = target.parent;
    const up = /上移|前移|往前|移到前面/.test(cmd);
    if (up) {
      if (target.index <= 0) return fail('已经在最前面了。');
      return done([{ op: 'move_node', id: target.node.id, parentId: parent.id, index: target.index - 1 }], '已上移一位。', { selectId: target.node.id });
    }
    if (target.index >= parent.children.length - 1) return fail('已经在最后面了。');
    return done([{ op: 'move_node', id: target.node.id, parentId: parent.id, index: target.index + 1 }], '已下移一位。', { selectId: target.node.id });
  }

  /* ---- 添加 ---- */
  function tryAdd(scene, cmd, selectedId) {
    const sel = findNode(scene, selectedId) || findNode(scene, scene.root.id);
    const opts = {};
    let kind = null;

    if (/三栏|三列|3列|3栏|网格/.test(cmd)) kind = 'Grid3';
    else if (/卡片组|三张卡|三张卡片|三个卡片/.test(cmd)) kind = 'Grid3';
    else if (/卡片/.test(cmd)) kind = 'Card';
    else if (/区块|容器|板块|section/i.test(cmd)) kind = 'Block';
    else if (/标题|大标题/.test(cmd)) kind = 'Heading';
    else if (/按钮/.test(cmd)) kind = 'Button';
    else if (/输入框|输入项|表单/.test(cmd)) kind = 'Input';
    else if (/图片|配图|图像/.test(cmd)) kind = 'Image';
    else if (/徽章|角标|标签/.test(cmd)) kind = 'Badge';
    else if (/分隔线|分割线/.test(cmd)) kind = 'Divider';
    else if (/正文|文本|文字|段落|一段话|说明/.test(cmd)) kind = 'Text';
    if (!kind) return fail('想加什么？可以说：加一个按钮 / 卡片 / 标题 / 输入框 / 三栏网格。');

    // 提取文案
    const textM = cmd.match(/(?:叫|写着|文字是|文案是|内容是|标题是|标题为|文字为|文案为|文本为|内容为|为|是)\s*(.+)$/);
    if (textM) {
      let t = textM[1].trim().replace(/^[「“"『']|[」”"』']$/g, '').trim();
      if (t) {
        if (kind === 'Input') {
          if (/占位|提示/.test(cmd)) opts.placeholder = t;
          else opts.label = t;
        } else {
          opts.text = t;
        }
      }
    }

    // 插入位置：选中的是容器→追加到末尾；选中叶子→插到它后面
    let parentId = rootIdOf(scene);
    let index = null;
    if (sel && isContainer(sel.node)) {
      parentId = sel.node.id;
      index = (sel.node.children || []).length;
    } else if (sel && sel.parent) {
      parentId = sel.parent.id;
      index = sel.index + 1;
    } else {
      index = (scene.root.children || []).length;
    }

    const node = createNode(kind, opts);
    // 新插入的标题/正文若没有指定文字，用默认通用文案
    return done([{ op: 'add_node', parentId: parentId, index: index, node: node }], '已添加' + addLabel(kind) + '。', { selectId: node.id });
  }
  function addLabel(kind) {
    return { Grid3: '三栏网格', Card: '卡片', Block: '区块', Heading: '标题', Button: '按钮', Logo:'商标', Input: '输入框', Image: '图片', Badge: '徽章', Divider: '分隔线', Text: '正文' }[kind] || '组件';
  }

  /* ---- 布局 ---- */
  function extractCols(cmd) {
    const re = /([两二三四1-4])\s*(?:栏|列)/g;
    let m;
    while ((m = re.exec(cmd))) {
      // 跳过“第三栏 / 第2列”这类序数
      if (/第\s*$/.test(cmd.slice(0, m.index))) continue;
      return CN_NUM[m[1]] || Number(m[1]);
    }
    return null;
  }

  function tryLayout(scene, cmd, selectedId) {
    const colsVal = extractCols(cmd);
    const isRow = /横排|横着排|横着放|横向|并排|排成一行|放一行|水平排/.test(cmd);
    const isCol = /竖排|竖着排|纵向|竖着放|排成一列|放一列|垂直排/.test(cmd);
    const pageNarrow = /(页面|整体|内容|画布).*(窄|收紧|变窄)|变窄一点|窄版/.test(cmd);
    const pageWide = /(页面|整体|内容|画布).*(全宽|最宽|变宽|铺满)|全宽显示/.test(cmd);
    const pageStd = /(页面|整体|内容|画布).*(标准宽度|标准|恢复默认宽度)|标准宽度/.test(cmd);

    if (colsVal == null && !isRow && !isCol && !pageNarrow && !pageWide && !pageStd) return null;

    if (pageNarrow || pageWide || pageStd) {
      const maxW = pageNarrow ? 'narrow' : (pageWide ? 'full' : 'page');
      return done([{ op: 'update_props', id: scene.root.id, patch: { maxW: maxW } }], '已调整页面内容宽度为' + (pageNarrow ? '窄版' : (pageWide ? '全宽' : '标准')) + '。');
    }

    const scope = resolveLayoutScope(scene, selectedId);
    if (!scope) return fail('没有找到可排版的容器。');
    if (scope.isRoot) {
      return fail('根页面不能直接变成网格或横排；先选中里面的某个区块或卡片，或者用“整体居中 / 页面变窄”。');
    }

    if (isRow || isCol) {
      const dir = isRow ? 'row' : 'col';
      const patch = { direction: dir };
      if (scope.node.type === 'Stack') {
        const cur = scope.node.props.direction || 'col';
        if (cur === dir) return fail('这里已经是' + (dir === 'row' ? '横排' : '竖排') + '了。');
        return done([{ op: 'update_props', id: scope.node.id, patch: patch }], '已改为' + (dir === 'row' ? '横排' : '竖排') + '。', { selectId: scope.node.id });
      }
      return done([{ op: 'convert_node', id: scope.node.id, type: 'Stack', props: { direction: dir } }], '已改为' + (dir === 'row' ? '横排' : '竖排') + '。', { selectId: scope.node.id });
    }

    if (colsVal != null) {
      const n = colsVal;
      const cols = Math.max(1, Math.min(4, n));
      if (scope.node.type === 'Grid') {
        const cur = scope.node.props.cols || 3;
        if (cur === cols) return fail('这里已经是 ' + cols + ' 栏了。');
        return done([{ op: 'update_props', id: scope.node.id, patch: { cols: cols } }], '已改为 ' + cols + ' 栏。', { selectId: scope.node.id });
      }
      return done([{ op: 'convert_node', id: scope.node.id, type: 'Grid', props: { cols: cols } }], '已把该区块排成 ' + cols + ' 栏网格。', { selectId: scope.node.id });
    }
    return null;
  }

  /* ---- 间距 ---- */
  function findSpaceIndex(px) {
    let best = 0;
    let diff = Infinity;
    SPACE.forEach((v, i) => { const d = Math.abs(v - px); if (d < diff) { diff = d; best = i; } });
    return best;
  }
  function trySpacing(scene, cmd, selectedId) {
    const c = nearestContainer(scene, selectedId) || findNode(scene, scene.root.id);
    if (!c) return null;

    const bothGrow = /紧凑|挤一点|更挤|拥挤/.test(cmd);
    const bothLoose = /宽松|松一点|大气|疏朗|透气/.test(cmd);
    const numeric = cmd.match(/(间距|间隔|空隙|gap|内边距|留白|padding)\s*(?:改成|改为|调成|调为|设为|设置为|设成|变成)?\s*(\d{1,2})\s*(?:px)?/i);
    const gapMention = /间距|间隔|空隙|gap/i.test(cmd);
    const padMention = /内边距|留白|padding/i.test(cmd);
    const grow = /大一点|大点|大些|更大|增大|加大|调大|宽一点|多一些|多一点|多些|加一点/.test(cmd);
    const shrink = /小一点|小点|小些|更小|减小|缩小|调小|窄一点|少一些|少一点|少些|减一点/.test(cmd);

    let ops = [];
    let parts = [];

    function adjust(key, delta) {
      const cur = (c.node.props && c.node.props[key] != null) ? c.node.props[key] : (key === 'gap' ? 4 : 0);
      const next = Math.max(0, Math.min(10, cur + delta));
      if (next === cur) return false;
      ops.push({ op: 'update_props', id: c.node.id, patch: { [key]: next } });
      parts.push((key === 'gap' ? '间距' : '内边距') + ' ' + SPACE[cur] + '→' + SPACE[next] + 'px');
      return true;
    }

    if (numeric) {
      const idx = findSpaceIndex(Number(numeric[2]));
      const wantGap = gapMention && !padMention ? true : (padMention && !gapMention ? false : true);
      if (gapMention) { ops.push({ op: 'update_props', id: c.node.id, patch: { gap: idx } }); parts.push('间距 ' + SPACE[idx] + 'px'); }
      if (padMention) { ops.push({ op: 'update_props', id: c.node.id, patch: { pad: idx } }); parts.push('内边距 ' + SPACE[idx] + 'px'); }
      void wantGap;
    } else if (bothGrow || bothLoose || (gapMention && (grow || shrink)) || (padMention && (grow || shrink))) {
      const dir = bothGrow || (grow && !shrink) ? 2 : -2;
      const doGap = gapMention || bothGrow || bothLoose || (!gapMention && !padMention);
      const doPad = padMention || bothGrow || bothLoose || (!gapMention && !padMention);
      if (doGap) adjust('gap', dir);
      if (doPad) adjust('pad', dir);
      if (ops.length === 0) return fail(dir > 0 ? '留白已经到最大档了。' : '已经是最紧凑的档位了。');
      return done(ops, '已调整' + (c.isRoot ? '页面' : '这个区块') + '：' + parts.join('，') + '。');
    } else {
      return null;
    }

    if (!ops.length) return null;
    return done(ops, '已调整' + (c.isRoot ? '页面' : '这个区块') + '：' + parts.join('，') + '。');
  }

  /* ---- 对齐 ---- */
  function tryAlign(scene, cmd, selectedId) {
    if (!/居中|左对齐|右对齐|靠左|靠右|居左|居右|中间对齐/.test(cmd)) return null;
    let mode = null;
    if (/居中|中间对齐/.test(cmd)) mode = 'center';
    else if (/左对齐|靠左|居左/.test(cmd)) mode = 'start';
    else if (/右对齐|靠右|居右/.test(cmd)) mode = 'end';

    const whole = /整体|全部|页面|所有/.test(cmd);
    const sel = findNode(scene, selectedId) || findNode(scene, scene.root.id);
    const kw = resolveKeywordTargets(cmd);

    let info = null;
    if (whole) info = findNode(scene, scene.root.id);
    else if (kw === 'Heading' || kw === 'Text') {
      const res = resolveByKind(scene, cmd, selectedId, kw);
      info = res && res.info;
    } else if (kw === 'Card') {
      // 卡片居中 → 放到最近的容器并按容器对齐
      const res = resolveByKind(scene, cmd, selectedId, 'Card');
      if (res && res.info) {
        const container = res.info.parent ? findNode(scene, res.info.parent.id) : null;
        if (container && isContainer(container.node)) {
          info = container;
          const alignVal = mode === 'end' ? 'end' : mode === 'start' ? 'start' : 'center';
          return done([{ op: 'update_props', id: info.node.id, patch: { align: alignVal } }], '已让卡片在容器内' + (mode === 'center' ? '居中' : (mode === 'start' ? '靠左' : '靠右')) + '。');
        }
      }
    } else {
      info = sel;
      if (info && !info.isRoot && !isContainer(info.node) && !(info.node.type === 'Heading' || info.node.type === 'Text')) {
        info = nearestContainer(scene, selectedId);
      }
    }
    if (!info) return fail('找不到要对齐的元素。');

    if (info.isRoot) {
      if (mode === 'end') return fail('根页面暂不支持右对齐，试试居中或左对齐。');
      return done([{ op: 'update_props', id: info.node.id, patch: { align: mode } }], '已让页面内容' + (mode === 'center' ? '整体居中' : '整体靠左') + '。');
    }
    const node = info.node;
    if (node.type === 'Heading' || node.type === 'Text') {
      const alignVal = mode === 'center' ? 'center' : 'left';
      return done([{ op: 'update_props', id: node.id, patch: { align: alignVal } }], '已把' + (node.type === 'Heading' ? '标题' : '正文') + (alignVal === 'center' ? '居中' : '靠左') + '。');
    }
    if (isContainer(node)) {
      const alignVal = mode === 'center' ? 'center' : (mode === 'end' ? 'end' : 'start');
      return done([{ op: 'update_props', id: node.id, patch: { align: alignVal } }], '已把该区块内的元素设为' + (alignVal === 'center' ? '居中' : (alignVal === 'start' ? '靠左' : '靠右')) + '。');
    }
    return fail('这个元素不支持对齐调整；选中容器、标题或正文再试。');
  }

  /* ---- 字号：只匹配完整的缩放动作，保留引号中的文案、间距和其他组件的尺寸指令 ---- */
  function fontRequest(cmd) {
    const text = cmd.replace(/\s+/g,'').replace(/[。！!]+$/, '');
    const kind = /标题/.test(text) ? 'Heading' : /正文|段落|描述文字/.test(text) ? 'Text' : null;
    const action = text.replace(/^(?:请)?(?:帮我|给我)?(?:把|将|让|给)?/, '')
      .replace(/(?:当前)?(?:选中|这个|这段|这行|该|它)的?/, '')
      .replace(/^[大小]标题/, '标题')
      .replace(/(?:第[一二三四五六七八1-8]个?)?(?:主?标题|正文|段落|描述文字)的?/, '')
      .replace(/(?:文字|文本|字体|字)?的?(?:字号|字体大小|大小)|文字|文本|字体|字/, '')
      .replace(/^(?:再|稍微|稍稍|稍|更)/, '');
    const absolute = action.match(/^(?:(?:设置|调整|改|设|调|变|换)?(?:成|为|到|至)?|(?:调大|放大|缩小|调小|增大|减小|加大)(?:到|至))(-?\d+(?:\.\d+)?)(px|像素)?$/i);
    if (absolute && (absolute[2] || /字号|字体大小|字体/.test(text))) {
      if (!kind && !/字|文本/.test(text)) return null;
      return {kind, px:Number(absolute[1])};
    }
    const relative = action.match(/^(放大|加大|增加|增大|调大|变大|大|缩小|减小|减少|调小|变小|小)(?:一些|一点点?|点|些|一号|一级|一档|(\d+)(?:px|像素)?)?$/i);
    if (!relative) return null;
    return {kind, direction:/小|减/.test(relative[1]) ? -1 : 1, amount:relative[2] && Number(relative[2])};
  }

  function modelFontRequest(scope, value) {
    const kind = {heading:'Heading',text:'Text'}[scope] || null;
    if (typeof value === 'number' || (typeof value === 'string' && /^\d+\s*(px|像素)?$/i.test(value)))
      return {kind, px:parseFloat(value)};
    if (['lg','large','larger','xl'].includes(value)) return {kind, direction:1};
    if (['sm','small','smaller','xs'].includes(value)) return {kind, direction:-1};
    if (['m','md','base','medium'].includes(value)) return {kind, reset:true};
    return null;
  }

  function tryFontSize(scene, cmd, selectedId, request = fontRequest(cmd), patch = {}) {
    if (!request) return null;
    const selected = findNode(scene,selectedId)?.node;
    const kind = request.kind || selected?.type;
    if (!['Heading','Text'].includes(kind)) {
      return /字号|字体/.test(cmd) ? fail('请先选中要调整字号的标题或正文',{fontEdit:true}) : null;
    }
    const node = request.kind ? resolveByKind(scene,cmd,selectedId,kind)?.info?.node : selected;
    if (!node) return fail('没有找到对应的'+TYPE_LABELS[kind],{fontEdit:true});
    const {desktop,mobile} = fontSizes(node);
    if (request.reset) {
      patch.fontSize = patch.mobileFontSize = null;
      if (kind==='Text') patch.size = 'base';
    } else if (request.px != null) {
      if (!Number.isInteger(request.px) || request.px<FONT_MIN || request.px>FONT_MAX)
        return fail('字号支持 '+FONT_MIN+' 到 '+FONT_MAX+' 的整数像素',{fontEdit:true});
      patch.fontSize = request.px;
      patch.mobileFontSize = null;
    } else {
      const delta = request.direction * (request.amount ?? (kind==='Heading' ? 4 : 2));
      const resize = px => Math.min(FONT_MAX, Math.max(FONT_MIN, px + delta));
      patch.fontSize = resize(desktop);
      patch.mobileFontSize = resize(mobile);
      if (patch.fontSize===desktop && patch.mobileFontSize===mobile) return fail('字号已到可调整的边界',{fontEdit:true});
    }
    const label = TYPE_LABELS[kind]+'字号';
    const reply = request.reset ? '已恢复默认'+label : label+'已调整为 '+patch.fontSize+' px'+
      (patch.mobileFontSize && patch.mobileFontSize!==patch.fontSize ? '，手机 '+patch.mobileFontSize+' px' : '');
    return done([{op:'update_props',id:node.id,patch}],reply,{selectId:node.id,fontEdit:true});
  }

  /* ---- 改文案 ---- */
  function tryText(scene, cmd, selectedId) {
    const m = cmd.match(/^(.*?)(改成|改为|换成|变成|写成|设为|设置为|改回成|改回|变回|叫|内容为|文案为|是)\s*([\s\S]+)$/);
    if (!m) return null;
    const left = (m[1] || '').trim();
    let value = m[3].trim();
    if (!value) return null;
    value = value.replace(/^[：:]\s*/, '');
    const q = value.match(/^[「『“"']([\s\S]*)[」』”"']$/);
    if (q) value = q[1];

    const sel = findNode(scene, selectedId) || findNode(scene, scene.root.id);
    // 只在连接词左侧找指代对象，避免新文案里的“按钮/标题”被误当成目标
    const kw = resolveKeywordTargets(left);
    let target = null;

    if (kw) {
      // Input 支持 标签/占位
      if (kw === 'Input') {
        const res = resolveByKind(scene, left, selectedId, 'Input');
        if (!res || !res.info) return fail('页面里没有输入框。');
        const patch = {};
        if (/占位|提示|placeholder/i.test(left)) patch.placeholder = value.slice(0, 160);
        else patch.label = value.slice(0, 120);
        return done([{ op: 'update_props', id: res.info.node.id, patch: patch }], '已修改输入框的' + (patch.label != null ? '标签' : '占位提示') + '。', { selectId: res.info.node.id });
      }
      if (kw === 'Card' || kw === 'Grid' || kw === 'Divider' || kw === 'Image') {
        if (kw === 'Image' && /(说明|描述|alt)/i.test(left)) {
          const res = resolveByKind(scene, left, selectedId, 'Image');
          if (res && res.info) return done([{ op: 'update_props', id: res.info.node.id, patch: { alt: value.slice(0, 160) } }], '已更新图片说明。');
        }
        return fail('这个元素没有可改的文案。');
      }
      const res = resolveByKind(scene, left, selectedId, kw);
      if (!res || !res.info) return fail('没找到对应的' + kindLabel(kw) + '。');
      target = res.info;
    } else {
      if (sel && ['Heading', 'Text', 'Button', 'Badge', 'Input'].indexOf(sel.node.type) >= 0) target = sel;
      else if (sel) {
        // 选中容器时，找它里面第一个可改文案的元素
        const first = collectNodes(sel.node, (n) => ['Heading', 'Text', 'Button', 'Badge'].indexOf(n.type) >= 0)[0];
        if (first) target = findNode(scene, first.id);
      }
    }
    if (!target) return fail('要改哪个元素的文案？先选中它，或说“把标题改成 …”。');
    const node = target.node;
    if (['Heading', 'Text', 'Button', 'Badge'].indexOf(node.type) < 0) return fail(kindLabel(node.type) + '没有可修改的文案。');

    const limits = { Heading: 300, Text: 600, Button: 80, Badge: 60 };
    if (value.length > limits[node.type]) return fail('文案太长了，请控制在 ' + limits[node.type] + ' 字以内。');
    return done([{ op: 'update_props', id: node.id, patch: { text: value } }], '已把' + ({ Heading: '标题', Text: '正文', Button: '按钮', Badge: '徽章' })[node.type] + '文案改成“' + (value.length > 18 ? value.slice(0, 18) + '…' : value) + '”。', { selectId: node.id });
  }

  /* ------------------------------------------------------------------ *
   * 8. 给远程模型的提示词
   * ------------------------------------------------------------------ */

  function buildSystemPrompt(scene, selectedId) {
    const lines = [];
    lines.push('你是「Layout Studio」的页面布局助手。用户用中文给你一句修改指令，你必须把它翻译成对场景 JSON 的 ops 数组。');
    lines.push('硬性规则：');
    lines.push('- 只能输出 JSON：{"ops":[...],"reply":"一句简短中文说明"}，不要输出 Markdown、代码块或任何额外文字。');
    lines.push('- 只能通过 ops 修改场景，不要自己重写整棵树，不要输出 HTML/CSS。');
    lines.push('- 只能使用下方列出的属性与合法取值；间距/内边距用 token 下标（0–10，对应 ' + SPACE.map((v, i) => i + '=' + v + 'px').join('，') + '）。');
    lines.push('- 默认操作“选中的元素”（selectedId）或根据用户提到的“第N栏/卡片/标题/按钮”等指代定位；改文案类优先 update_props。');
    lines.push('- 用户说“换成深色/浅色/主题色/圆角/字体”用 set_theme；"改成三栏/两列/横排/竖排" 对合适的容器用 convert_node 或 update_props。');
    lines.push(OPS_GUIDE);
    lines.push('- 非根图层支持布尔属性 locked 和 hidden。不得修改已锁定图层或其子节点，除非用户明确要求解锁。');
    lines.push('- 当前场景的内嵌图片地址已省略。保持原图时不要改写 src。');
    lines.push('节点类型与属性：');
    lines.push('- Stack（根节点也用 Stack）：根属性仅 gap(0-10), pad(0-10), maxW(page|narrow|full), align(start|center|end|stretch)；非根 Stack: direction(col|row), gap, pad, align, justify(start|center|end|between), surface(none|card|muted|accentSoft), maxW(full|xs|sm|md)。');
    lines.push('- Grid: cols(1-4), gap, pad, surface, maxW(full|xs|sm|md)。');
    lines.push('- Heading: text(≤300), level(1-4), align(left|center), tone(default|muted|accent), weight(normal|medium|bold)。');
    lines.push('- Heading/Text 调字号使用 fontSize、mobileFontSize（8–160 整数像素），保留原文和标题级别。');
    lines.push('- Text: text(≤600), size(sm|base|lg), tone(default|muted|accent), align(left|center), weight(normal|medium|bold)。');
    lines.push('- 所有非根节点都可以用 border: true 或 false 开关边框。可选 borderWidth (1-12 像素)、borderColor (六位十六进制，如 #2563eb)。只改用户指定的内容，新增按钮默认插入到页面末尾，返回 selectId。');
    lines.push('- Button: text(≤80), variant(primary|secondary|ghost|gradient|pill|soft|black|danger), fill(auto|blue|violet|emerald|rose|amber), width(hug|full)。');
    lines.push('- Logo: 商标或图标，text(品牌名称或空串), motif(fold|bloom|orbit|peak|spark|wave), fill(indigo|ink|blue|violet|emerald|amber|rose|white), size(18-128)。');
    lines.push('- Input: label(≤120), placeholder(≤160)。');
    lines.push('- Image: src(图片 URL 或 dataURL), alt(≤160), ratio(16:9|4:3|1:1)。');
    lines.push('- Badge: text(≤60), tone(accent|neutral)。Divider: 无属性。');
    lines.push('- theme: accent(blue|violet|emerald|amber|rose), mode(light|dark), radius(sm|md|lg), font(sans|serif)。');
    lines.push('节点结构：{id,type,props,children?}（只有 Stack/Grid 有 children）。');
    lines.push('');
    lines.push('当前场景 JSON：');
    lines.push(JSON.stringify(scene, (key, value) =>
      key === 'src' && typeof value === 'string' && value.startsWith('data:image/') ? '' : value));
    lines.push('');
    const selInfo = findNode(scene, selectedId);
    lines.push('当前选中：' + (selInfo ? selInfo.node.type + '，id=' + selInfo.node.id : '无'));
    const path = findPath(scene, selectedId).map((n) => n.type + '(' + n.id + ')').join(' > ');
    lines.push('选中路径：' + (path || '无'));
    return lines.join('\n');
  }

  /* ------------------------------------------------------------------ *
   * 导出
   * ------------------------------------------------------------------ */

  const LB = {
    SPACE, SPACE_TW, HEADING_TOKENS, TEXT_SIZES, FONT_MIN, FONT_MAX, fontSizes, ACCENTS, MODES, RADII, FONTS, MAX_WIDTHS,
    DEFAULT_THEME, ROOT_DEFAULTS, NODE_DEFAULTS, TYPE_LABELS, CONTAINERS,
    SPECS, ROOT_SPEC, TEMPLATES, artwork, OPS_GUIDE,
    resolveTheme, cssVars, newId, clone, isContainer, createNode, walk, findNode, findPath, collectNodes, isDescendantOf, reId, prop,
    validateScene, validateNodeOnly, applyOps, buildTemplate, buildScene, toReact, toThemeCss, toSceneJson, parseCommand, buildSystemPrompt,
    designStep, hybridStep, quickBlockKind, MARKS, MARK_COLORS, logoSvg, logoSource, logoRule, brandName, BUTTON_COLORS, buttonStyle, borderStyle, frontendOps, frontendRule, resolveFree, freePatch, BP_ORDER, renderRoot, onCanvas,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = LB;
  root.LB = LB;
})(typeof window !== 'undefined' ? window : globalThis);
