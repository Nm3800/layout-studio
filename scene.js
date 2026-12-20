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
    Button: { text: '按钮', variant: 'primary', width: 'hug' },
    Input: { label: '字段标签', placeholder: '请输入' },
    Image: { src: '', alt: '图片', ratio: '16:9' },
    Badge: { text: '标签', tone: 'accent' },
    Divider: {},
  };

  const TYPE_LABELS = { Stack: '堆叠容器', Grid: '网格', Heading: '标题', Text: '正文', Button: '按钮', Input: '输入框', Image: '图片', Badge: '徽章', Divider: '分隔线' };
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
      case 'Image':
        return n('Image', { src: opts.src || '', alt: opts.alt || '图片', ratio: opts.ratio || '16:9' });
      case 'Badge':
        return n('Badge', { text: opts.text || '新标签', tone: opts.tone || 'accent' });
      case 'Divider':
        return n('Divider', {});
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
      const maxX = Math.max(minX, pw - 48);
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

  // 生成写入某断点摆放记录的 update_props 补丁（同时镜像到顶层 x/y/w/z 作为主记录）
  function freePatch(node, bp, rec, parentW) {
    const p = (node && node.props) || {};
    const fb = Object.assign({}, isObj(p.freeBy) ? p.freeBy : {});
    const own = isObj(fb[bp]) ? fb[bp] : null;
    const z = rec.z != null ? rec.z : (own && own.z != null ? own.z : (p.z || 1));
    const r = { x: Math.round(rec.x || 0), y: Math.round(rec.y || 0), w: Math.max(0, Math.round(rec.w || 0)) };
    if (parentW > 0) r.pw = Math.round(parentW);
    if (z) r.z = z;
    fb[bp] = r;
    return { free: true, x: r.x, y: r.y, w: r.w, z: z || 1, freeBy: fb };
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
    const checks = { x: vInt(-4000, 8000), y: vInt(-4000, 8000), w: vInt(0, 4000), z: vInt(0, 9999), pw: vInt(0, 4000) };
    for (const k of Object.keys(v)) {
      if (!checks[k]) return path + ' 不支持字段 ' + k;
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
  const FREE_SPEC = { free: vBool, x: vInt(-4000, 8000), y: vInt(-4000, 8000), w: vInt(0, 4000), z: vInt(0, 9999), freeBy: vFreeBy };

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
      align: vEnum(['left', 'center']),
      tone: vEnum(['default', 'muted', 'accent']),
      weight: vEnum(['normal', 'medium', 'bold']),
    },
    Text: {
      text: vStr(600, true),
      size: vEnum(['sm', 'base', 'lg']),
      tone: vEnum(['default', 'muted', 'accent']),
      align: vEnum(['left', 'center']),
      weight: vEnum(['normal', 'medium', 'bold']),
    },
    Button: {
      text: vStr(80, true),
      variant: vEnum(['primary', 'secondary', 'ghost']),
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
  for (const k of Object.keys(SPECS)) Object.assign(SPECS[k], FREE_SPEC);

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
      if (!spec[key]) { errors.push(ctx + ' 不支持属性 ' + key); continue; }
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
          if (!allowed[k]) throw new Error(tag + '主题不支持字段 ' + k);
          if (!allowed[k][raw.patch[k]]) throw new Error(tag + '主题字段 ' + k + ' 的值不合法');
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

  const TEMPLATES = [
    { id: 'landing', name: 'SaaS 落地页', desc: '导航 + 首屏 + 三栏特性 + CTA' },
    { id: 'pricing', name: '定价页', desc: '三档价格卡，中间栏高亮' },
  ];

  function buildTemplate(id) {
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
    if (!p.free) return '';
    const parts = ["position: 'absolute'", 'left: ' + Math.round(p.x || 0), 'top: ' + Math.round(p.y || 0)];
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
    for (const child of scene.root.children || []) {
      L.push.apply(L, nodeLines(child, 4, true));
    }
    L.push('      </div>');
    L.push('    </div>');
    L.push('  );');
    L.push('}');
    return L.join('\n');
  }

  function nodeLines(node, indent, forceFull) {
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
        const classes = cls(
          'text-[' + tok.base + 'px]', 'leading-[' + tok.line + ']', 'md:text-[' + tok.md + 'px]',
          weightClass(p('weight'), 'heading'), 'tracking-[' + tok.track + ']',
          toneClass(p('tone')),
          textAlignClass(p('align')), /\n/.test(p('text')) ? 'whitespace-pre-line' : ''
        );
        return [ind + '<h' + lv + ' className="' + classes + '"' + freeAttr(node) + '>' + jsxText(p('text')) + '</h' + lv + '>'];
      }
      case 'Text': {
        const tok = TEXT_SIZES[p('size')] || TEXT_SIZES.base;
        const classes = cls(
          'text-[' + tok.px + 'px]', 'leading-[' + tok.line + ']',
          tok.md !== tok.px ? 'md:text-[' + tok.md + 'px]' : '',
          weightClass(p('weight'), 'text'),
          toneClass(p('tone')),
          textAlignClass(p('align')), /\n/.test(p('text')) ? 'whitespace-pre-line' : ''
        );
        return [ind + '<p className="' + classes + '"' + freeAttr(node) + '>' + jsxText(p('text')) + '</p>'];
      }
      case 'Button': {
        const classes = cls(
          'inline-flex', 'h-10', 'items-center', 'justify-center', 'rounded-[var(--radius)]',
          'px-5', 'text-sm', 'font-medium', 'transition-opacity',
          p('width') === 'full' ? 'w-full' : 'w-fit',
          p('variant') === 'primary' ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
            : p('variant') === 'secondary' ? 'border border-[var(--border)] bg-[var(--surface)] text-[var(--text)]'
              : 'bg-transparent text-[var(--text)]'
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
  const TYPE_NAMES = { Stack: '容器', Grid: '网格', Heading: '标题', Text: '正文', Button: '按钮', Input: '输入框', Image: '图片', Badge: '徽章', Divider: '分隔线', Card: '卡片' };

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

  function parseCommand(scene, rawCmd, selectedId) {
    const cmd = String(rawCmd == null ? '' : rawCmd).trim();
    if (!cmd) return fail('先说一句话吧。');
    const clean = cmd.replace(/[。！!？?]+$/g, '').trim();
    const rootId = scene.root.id;

    // 0. 帮助
    if (/^(帮助|help|你能做什么|怎么用|示例)/i.test(clean)) {
      return fail('可以这样说：把标题改成 让协作更简单 / 把卡片改成三栏 / 整体居中 / 第二栏突出显示 / 加一个按钮叫 立即体验 / 间距大一点 / 换成深色主题 / 生成定价页。', { help: true });
    }

    // 1. 模板 / 生成整页
    const tplHit = clean.match(/(定价|价格|套餐|落地页|官网|首页|主页|产品页|saas)/i);
    if (/(生成|做一?个|来个|来一版|新建|换一版|重新设计|模板)/.test(clean) && tplHit) {
      const w = tplHit[1].toLowerCase();
      const id = /定价|价格|套餐/.test(w) ? 'pricing' : 'landing';
      const tpl = TEMPLATES.find((t) => t.id === id);
      return { ok: true, loadTemplate: id, reply: '已载入「' + tpl.name + '」模板，继续拖拽或输入指令微调吧。' };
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
    if (/(添加|新增|增加|插入|加一?个|加一?块|加一?张|加一?段|加一?行|加一?组|再加|来个|来一?个|来一?张)/.test(clean) && !/改成|改为|换成|变成/.test(clean)) {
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

    // 11. 字号 / 标题级别
    const sizeRes = tryFontSize(scene, clean, selectedId);
    if (sizeRes) return sizeRes;

    // 12. 改文案
    const textRes = tryText(scene, clean, selectedId);
    if (textRes) return textRes;

    return fail('没太听懂这句。可以试试：把标题改成 … / 整体居中 / 把卡片改成三栏 / 第二栏突出显示 / 加一个按钮叫 … / 间距大一点 / 换成深色主题。');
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
    return done([{ op: 'update_props', id: info.node.id, patch: { free: false, x: 0, y: 0, w: 0, z: 0, freeBy: {} } }],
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
    return { Grid3: '三栏网格', Card: '卡片', Block: '区块', Heading: '标题', Button: '按钮', Input: '输入框', Image: '图片', Badge: '徽章', Divider: '分隔线', Text: '正文' }[kind] || '组件';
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

  /* ---- 字号 / 标题级别 ---- */
  function tryFontSize(scene, cmd, selectedId) {
    if (!/大一点|大点|大些|更大|小一点|小点|小些|更小|调大|调小/.test(cmd)) return null;
    if (!/字号|字体大小|字|标题|正文|文字/.test(cmd) && !/标题|正文/.test(cmd)) return null;
    const grow = /大一点|大点|大些|更大|调大/.test(cmd);
    const shrink = /小一点|小点|小些|更小|调小/.test(cmd);
    if (!grow && !shrink) return null;
    // 明确指“字”才触发（避免和间距的“大一点”冲突；间距已在前一步处理）
    const kw = resolveKeywordTargets(cmd);
    if (!kw && !/字号|字/.test(cmd)) return null;
    const kind = (kw === 'Heading' || kw === 'Text') ? kw : null;
    if (!kind) return null;
    const res = resolveByKind(scene, cmd, selectedId, kind);
    if (!res || !res.info) return fail('没找到对应的文字元素。');
    const node = res.info.node;
    if (node.type === 'Heading') {
      const cur = node.props.level || 2;
      const next = Math.max(1, Math.min(4, cur + (grow ? -1 : 1)));
      if (next === cur) return fail(grow ? '已经是一级标题了。' : '已经是最小号标题了。');
      return done([{ op: 'update_props', id: node.id, patch: { level: next } }], '已把标题调整为 H' + next + '。');
    }
    const sizes = ['sm', 'base', 'lg'];
    const cur = sizes.indexOf(node.props.size || 'base');
    const next = Math.max(0, Math.min(2, cur + (grow ? 1 : -1)));
    if (next === cur) return fail(grow ? '正文已经是最大号了。' : '正文已经是最小号了。');
    return done([{ op: 'update_props', id: node.id, patch: { size: sizes[next] } }], '已把正文调整为' + ({ sm: '小号', base: '常规', lg: '大号' })[sizes[next]] + '。');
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
    lines.push('节点类型与属性：');
    lines.push('- Stack（根节点也用 Stack）：根属性仅 gap(0-10), pad(0-10), maxW(page|narrow|full), align(start|center|end|stretch)；非根 Stack: direction(col|row), gap, pad, align, justify(start|center|end|between), surface(none|card|muted|accentSoft), maxW(full|xs|sm|md)。');
    lines.push('- Grid: cols(1-4), gap, pad, surface, maxW(full|xs|sm|md)。');
    lines.push('- Heading: text(≤300), level(1-4), align(left|center), tone(default|muted|accent), weight(normal|medium|bold)。');
    lines.push('- Text: text(≤600), size(sm|base|lg), tone(default|muted|accent), align(left|center), weight(normal|medium|bold)。');
    lines.push('- Button: text(≤80), variant(primary|secondary|ghost), width(hug|full)。');
    lines.push('- Input: label(≤120), placeholder(≤160)。');
    lines.push('- Image: src(图片 URL 或 dataURL), alt(≤160), ratio(16:9|4:3|1:1)。');
    lines.push('- Badge: text(≤60), tone(accent|neutral)。Divider: 无属性。');
    lines.push('- theme: accent(blue|violet|emerald|amber|rose), mode(light|dark), radius(sm|md|lg), font(sans|serif)。');
    lines.push('节点结构：{id,type,props,children?}（只有 Stack/Grid 有 children）。');
    lines.push('');
    lines.push('当前场景 JSON：');
    lines.push(JSON.stringify(scene));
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
    SPACE, SPACE_TW, HEADING_TOKENS, TEXT_SIZES, ACCENTS, MODES, RADII, FONTS, MAX_WIDTHS,
    DEFAULT_THEME, ROOT_DEFAULTS, NODE_DEFAULTS, TYPE_LABELS, CONTAINERS,
    SPECS, ROOT_SPEC, TEMPLATES, OPS_GUIDE,
    resolveTheme, cssVars, newId, clone, isContainer, createNode, walk, findNode, findPath, collectNodes, isDescendantOf, reId, prop,
    validateScene, validateNodeOnly, applyOps, buildTemplate, buildScene, toReact, toThemeCss, toSceneJson, parseCommand, buildSystemPrompt,
    resolveFree, freePatch, BP_ORDER,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = LB;
  root.LB = LB;
})(typeof window !== 'undefined' ? window : globalThis);
