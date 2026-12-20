'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const LB = require('../scene.js');

function example() {
  return LB.buildScene({}, {
    id: 'root', type: 'Stack', props: {}, children: [
      { id: 'group', type: 'Stack', props: {}, children: [
        { id: 'label', type: 'Text', props: { text: '旧场景文字', free: true, x: 10, y: 12, w: 103 } },
      ] },
      { id: 'action', type: 'Button', props: { text: '原有按钮' } },
    ],
  });
}

function patch(id, props) { return { op: 'update_props', id, patch: props }; }

test('DeepSeek 直连按选区放大标题并生成独立按钮、边框与商标',()=>{
  let scene=LB.buildTemplate('portfolio');
  const title=LB.collectNodes(scene.root,n=>n.props.level===1)[0];
  let selected=title.id;
  const execute=step=>{
    const r=LB.designStep(scene,step,selected);
    assert.ok(r.ok,r.reply);
    const result=LB.applyOps(scene,r.ops);
    assert.ok(result.ok,JSON.stringify(result.errors));
    scene=result.scene;
    selected=r.selectId||selected;
    return LB.findNode(scene,selected).node;
  };
  const resized=execute({update:'selected',props:{fontDelta:4}});
  assert.deepEqual(LB.fontSizes(resized),{desktop:44,mobile:32});
  assert.equal(resized.props.level,1);
  assert.equal(resized.props.text,title.props.text);
  const original=execute({add:'button',props:{text:'立即预约',variant:'pill',fill:'emerald'}});
  const button=execute({update:'selected',props:{border:true,borderColor:'#2563eb',borderWidth:2}});
  assert.equal(original.id,button.id);
  assert.equal(button.props.text,'立即预约');
  assert.equal(button.props.variant,'pill');
  const brand=execute({add:'logo',props:{motif:'wave',fill:'violet',text:'海湾'}});
  assert.equal(brand.type,'Logo');
  assert.equal(brand.props.motif,'wave');
  assert.match(LB.toReact(scene),/2px solid #2563eb/);
  assert.match(LB.toReact(scene),/alt="海湾"/);
  const block=execute({add:'grid3',copy:['01','项目一','说明一']});
  const grid=execute({update:block.id,props:{cols:2,gap:24}});
  assert.equal(grid.props.cols,2);
  assert.equal(LB.SPACE[grid.props.gap],24);
  assert.equal(execute({update:grid.id,props:{direction:'row'}}).type,'Stack');
  const page=LB.designStep(scene,{layout:'landing'},selected);
  scene=LB.buildTemplate(page.loadTemplate);selected=scene.root.id;
  execute({page:{pad:24,gap:16}});
  execute({theme:{mode:'dark',accent:'violet'}});
  assert.equal(execute({update:'heading',props:{text:'联结创意'}}).props.level,1);
  assert.equal(scene.theme.mode,'dark');
  assert.deepEqual(LB.validateScene(scene),[]);
});

test('直连动作只能修改可见未锁定的设计属性，拒绝原始操作和资源地址',()=>{
  const scene=example();
  for(const step of [
    {op:'remove_node',id:'label'}, {add:'button',theme:{mode:'dark'}}, {add:'script'},
    {update:'label',props:{free:true}}, {update:'label',props:{locked:false}},
    {update:'label',props:{fontDelta:'12'}}, {update:'label',props:{fontSize:999}},
    {update:'label',props:{hidden:true}}, {add:'image',props:{src:'https://example.invalid'}},
    {update:'missing',props:{text:'a'}}, {update:'selected',props:{onclick:'x'}}
  ]) assert.equal(LB.designStep(scene,step,'label').ok,false,JSON.stringify(step));
  for(const flag of ['hidden','locked']) {
    const protectedScene=LB.applyOps(scene,[patch('group',{[flag]:true})]).scene;
    assert.equal(LB.designStep(protectedScene,{update:'label',props:{text:'test'}},'action').ok,false);
  }
});

test('截图指令和同义词添加完整登录区，登录按钮和改文案仍保持原意',()=>{
  const scene=example();
  for (const command of ['给我一个登陆栏','帮我做个登录框','来个登陆表单','请给我一个用户登录模块！','登录栏']) {
    const edit=LB.parseCommand(scene,command,'action');
    assert.equal(edit.ok,true,command);
    const form=edit.ops[0].node;
    assert.deepEqual(form.children.map(n=>n.type),['Heading','Input','Input','Button']);
    assert.equal(form.id,edit.selectId);
    assert.ok(LB.applyOps(scene,edit.ops).ok);
  }
  assert.equal(LB.parseCommand(scene,'给我一个登陆按钮','root').ops[0].node.props.text,'登录');
  for (const cmd of ['标题改成登陆栏','不要登录栏','删除登录框','给我一个登录按钮','给我一个登录栏，改成深色']) {
    assert.equal(LB.quickBlockKind(cmd),null,cmd);
  }
  assert.equal(LB.parseCommand(scene,'把按钮文字改成登陆栏','action').ops[0].op,'update_props');
  for (const kind of ['Login','Search','Signup']) {
    const node=LB.createNode(kind);
    assert.equal(LB.applyOps(scene,[{op:'add_node',node,parentId:'root',index:0}]).ok,true);
  }
});

test('DeepSeek 新增兼容顶层 copy 和 props.copy，字段标签、提示及按钮可以分别编辑',()=>{
  const scene=example();
  const copy=['欢迎登录','邮箱地址','访问密码','进入工作台'];
  for (const step of [
    {add:'login',copy}, {add:'login_form',props:{copy,gap:12}},
    {add:'登陆栏',props:{copy:{title:copy[0],labels:copy.slice(1,3),buttonText:copy[3]}}},
    {add:'loginBar',props:{copy:{heading:copy[0],emailLabel:copy[1],passwordLabel:copy[2],cta:copy[3]}}}
  ]) {
    const edit=LB.designStep(scene,step,'root');
    assert.ok(edit.ok,edit.reply);
    const next=LB.applyOps(scene,edit.ops).scene;
    const form=LB.findNode(next,edit.selectId).node;
    assert.deepEqual(form.children.map(n=>n.props.text ?? n.props.label),copy);
    assert.equal(form.children[1].props.placeholder,'请输入邮箱地址');
    assert.ok(!Object.hasOwn(form.props,'copy'));
    assert.match(LB.toReact(next),/type="password"/);
    assert.match(LB.toReact(next),/进入工作台/);
  }
  const legacy=LB.designStep(scene,{add:'login',props:{copy:[null,'继续']}},'root');
  assert.equal(legacy.ops[0].node.children[1].props.label,'电子邮箱');
  assert.equal(legacy.ops[0].node.children.at(-1).props.text,'继续');
  const button=LB.designStep(scene,{add:'button',props:{copy:'预约'}},'root');
  assert.equal(button.ops[0].node.props.text,'预约');
});

test('自定义组合可放进选中容器，保留独立图层、编辑和导出',()=>{
  const scene=example();
  const step={add:'stack',props:{surface:'card',pad:16,parentId:'selected',children:[
    {add:'heading',props:{text:'预约演示'}},
    {add:'grid',props:{cols:2,children:[
      {add:'input',props:{label:'姓名'}},{add:'input',props:{label:'邮箱'}}
    ]}},
    {add:'row',props:{gap:12,children:[
      {add:'button',props:{text:'取消',variant:'ghost'}},{add:'button',props:{text:'预约'}}
    ]}}
  ]}};
  const edit=LB.designStep(scene,step,'group');
  assert.equal(edit.ok,true,edit.reply);
  assert.equal(edit.ops.length,1);
  const next=LB.applyOps(scene,edit.ops).scene;
  const info=LB.findNode(next,edit.selectId);
  assert.equal(info.parent.id,'group');
  assert.equal(info.node.children[1].type,'Grid');
  assert.equal(info.node.children[2].props.direction,'row');
  const button=info.node.children[2].children[1];
  const change=LB.designStep(next,{update:button.id,props:{text:'现在预约',border:true}},'root');
  const after=LB.applyOps(next,change.ops).scene;
  assert.match(LB.toReact(after),/现在预约/);
  assert.deepEqual(LB.validateScene(JSON.parse(LB.toSceneJson(after))),[]);
  assert.equal(button.props.text,'预约');
  assert.equal(scene.root.children[0].children.length,1);
});

test('自定义区块拒绝无效子树、超限文案和隐藏或锁定的目标，保留原场景',()=>{
  const scene=example(), before=LB.toSceneJson(scene);
  const group=child=>({add:'stack',props:{children:[{add:'text'},child]}});
  let deep={add:'button'};
  for(let i=0;i<16;i++) deep=group(deep);
  for (const step of [
    deep, group({update:'action',props:{text:'不可覆盖'}}), group({layout:'portfolio'}),
    group({add:'script'}), group({add:'image',props:{src:'https://example.invalid'}}),
    group({add:'button',props:{parentId:'root'}}), group({add:'button',props:{locked:true}}),
    {add:'card',props:{children:[]}}, {add:'button',props:{children:[{add:'text'}]}},
    {add:'login',props:{copy:['标题','x'.repeat(121),'密码','登录']}},
    {add:'login',props:{copy:{html:'unsafe'}}}, {add:'stack',props:{parentId:'action'}},
    {add:'grid',props:{children:Array(401).fill({add:'text'})}}
  ]) assert.equal(LB.designStep(scene,step,'group').ok,false);
  for (const flag of ['hidden','locked']) {
    const protectedScene=LB.applyOps(scene,[patch('group',{[flag]:true})]).scene;
    assert.equal(LB.designStep(protectedScene,{add:'login',props:{parentId:'selected'}},'group').ok,false);
  }
  assert.equal(LB.toSceneJson(scene),before);
});

test('前端设计 Skill 中的完整示例均可执行',()=>{
  const sk=require('node:fs').readFileSync(require('node:path').join(__dirname,'../.agents/skills/frontend-design/SKILL.md'),'utf8');
  const samples=[...sk.matchAll(/返回 (\{"steps":\[.+\]\})。/g)];
  assert.ok(samples.length>=4);
  for(const [,json] of samples) {
    let scene=example(), selected='label';
    for(const step of JSON.parse(json).steps) {
      const r=LB.designStep(scene,step,selected);
      assert.ok(r.ok,r.reply);
      scene=r.loadTemplate ? LB.buildTemplate(r.loadTemplate) : LB.applyOps(scene,r.ops).scene;
      selected=r.selectId||scene.root.id;
    }
    assert.deepEqual(LB.validateScene(scene),[]);
  }
});

test('自由摆放的 H1 选中后说“变大一点”，三种模式都只放大该图层', () => {
  const s = LB.buildTemplate('portfolio');
  const h1 = LB.collectNodes(s.root, n => n.type==='Heading' && n.props.level===1)[0];
  const body = LB.collectNodes(s.root, n => n.type==='Text')[0];
  Object.assign(h1.props, LB.freePatch(h1,'desktop',{x:170,y:743,w:1040,canvas:true},1120));
  const before = LB.toSceneJson(s);
  const cmd = '变大一点';
  const step = {command:'标题字号调大', plan:{heading:{size:'lg'}}, params:{}, target:h1.id};
  for (const r of [
    LB.parseCommand(s,cmd,h1.id),
    LB.frontendOps(s,{text:{size:'lg'}},h1.id,cmd),
    LB.hybridStep(s,step,h1.id,cmd),
    LB.hybridStep(s,step,h1.id),
    LB.hybridStep(s,{...step,target:body.id,plan:{text:{size:'lg'}},params:{level:2,text:'改写'}},h1.id,cmd),
    LB.hybridStep(s,{...step,plan:{unknown:true}},h1.id,cmd)
  ]) {
    assert.ok(r.ok, r.reply);
    assert.equal(r.selectId,h1.id);
    assert.deepEqual(r.ops,[patch(h1.id,{fontSize:44,mobileFontSize:32})]);
    const next = LB.applyOps(s,r.ops);
    assert.ok(next.ok);
    const page = JSON.parse(LB.toSceneJson(next.scene));
    assert.deepEqual(LB.validateScene(page),[]);
    assert.deepEqual(LB.findNode(page,h1.id).node.props,{...h1.props,fontSize:44,mobileFontSize:32});
    assert.deepEqual(LB.findNode(page,body.id).node,body);
    assert.match(LB.toReact(page),/<h1 className="text-\[32px\].*md:text-\[44px\]/);
  }
  assert.equal(LB.toSceneJson(s),before);
});

test('字号支持连续微调、绝对像素、数字字符串和不同设备的默认值', () => {
  let s = LB.buildTemplate('portfolio');
  const id = LB.collectNodes(s.root,n=>n.props.level===1)[0].id;
  for (const [command,desktop,mobile] of [
    ['加大标题字号',44,32],['再大一点',48,36],['标题字号调小',44,32],
    ['标题调大 6px',50,38],['缩小标题',46,34],['把标题的字号调到48px',48,48],
    ['字号减少2像素',46,46],['标题字号调大到 54px',54,54]
  ]) {
    const edit = LB.parseCommand(s,command,id);
    assert.ok(edit.ok, command+' '+edit.reply);
    s=LB.applyOps(s,edit.ops).scene;
    assert.deepEqual(LB.fontSizes(LB.findNode(s,id).node),{desktop,mobile});
  }
  const small = LB.hybridStep(s,{command:'标题字号调小',plan:{heading:{size:'m'}},params:{}},id);
  assert.equal(small.ops[0].patch.fontSize,50);
  const h = LB.hybridStep(s,{command:'调整标题字号',plan:{heading:{size:'lg'}},params:{fontSize:'42px'}},id);
  assert.equal(h.ops[0].patch.fontSize,42);
  const p = example();
  for (const [r,expected] of [
    [LB.parseCommand(p,'变大一点','label'),18],
    [LB.frontendOps(p,{text:{size:'20'}},'label','把正文的字体调到20px'),20],
    [LB.parseCommand(p,'正文设为 18px','root'),18],
    [LB.parseCommand(p,'再小点','label'),14]
  ]) {
    const next = LB.applyOps(p,r.ops).scene;
    assert.equal(LB.fontSizes(LB.findNode(next,'label').node).desktop,expected);
  }
});

test('字号不误改文案、间距、锁定图层或越界值，失败时整组回滚', () => {
  const s = LB.buildTemplate('portfolio');
  const h = LB.collectNodes(s.root,n=>n.props.level===1)[0];
  for (const copy of ['「变大一点」','2026']) {
    const edit=LB.parseCommand(s,'标题改为'+copy,h.id);
    assert.deepEqual(edit.ops,[patch(h.id,{text:copy.replace(/[「」]/g,'')})]);
  }
  assert.ok('gap' in LB.parseCommand(s,'间距大一点',h.id).ops[0].patch);
  for (const c of ['标题字号设为7px','标题字号调到161px','标题字号设为12.5px'])
    assert.equal(LB.parseCommand(s,c,h.id).ok,false);
  for (const fontSize of [0,-1,161,9.5,'28px']) assert.equal(LB.applyOps(s,[patch(h.id,{fontSize})]).ok,false);
  h.props.locked = true;
  const r = LB.parseCommand(s,'变大一点',h.id);
  const before = LB.toSceneJson(s);
  assert.equal(LB.applyOps(s,[patch(s.root.id,{gap:2}),...r.ops]).ok,false);
  assert.equal(LB.toSceneJson(s),before);
});

test('v1 场景无须添加字段即可载入，旧坐标及三个断点独立保留', () => {
  const s = example();
  const old = LB.findNode(s, 'label').node;
  assert.deepEqual(LB.resolveFree(old, 'desktop', 1120), { x: 10, y: 12, w: 103, z: 0 });
  for (const [i, bp] of LB.BP_ORDER.entries()) {
    Object.assign(old.props, LB.freePatch(old, bp, { x: i * 7, y: i, w: 104 }, 300));
  }
  const result = LB.applyOps(s, [patch('label', { hidden: true }), patch('label', { hidden: false })]);
  for (const [i, bp] of LB.BP_ORDER.entries()) {
    assert.equal(LB.resolveFree(LB.findNode(result.scene, 'label').node, bp, 300).x, i * 7);
  }
  assert.equal(LB.applyOps(s, [patch('group', { locked: 1 })]).ok, false);
  assert.equal(LB.applyOps(s, [patch('root', { hidden: true })]).ok, false);
});

test('锁定保护子树，失败的批量操作不污染原始场景', () => {
  const s = LB.applyOps(example(), [patch('group', { locked: true })]).scene;
  const before = LB.toSceneJson(s);
  for (const op of [
    patch('label', { x: 45 }), patch('group', { locked: false, pad: 2 }),
    { op: 'remove_node', id: 'label' },
    { op: 'convert_node', id: 'group', type: 'Grid' },
    { op: 'move_node', id: 'action', parentId: 'group', index: 0 },
    { op: 'add_node', node: LB.createNode('Button'), parentId: 'group', index: 0 },
  ]) {
    const result = LB.applyOps(s, [patch('action', { text: '修改' }), op]);
    assert.equal(result.ok, false);
    assert.match(result.errors[0], /锁定/);
    assert.equal(LB.toSceneJson(s), before);
  }
  const unlocked = LB.applyOps(s, [patch('group', { locked: false }), patch('label', { locked: true })]);
  assert.ok(unlocked.ok);
  assert.equal(LB.applyOps(unlocked.scene, [{ op: 'remove_node', id: 'group' }]).ok, false);
  assert.match(LB.toReact(s), /旧场景文字/);
});

test('隐藏容器及其内容不出现在 React 中，JSON 往返恢复', () => {
  const hidden = LB.applyOps(example(), [patch('group', { hidden: true })]).scene;
  assert.doesNotMatch(LB.toReact(hidden), /旧场景文字/);
  assert.match(LB.toReact(hidden), /原有按钮/);
  const restored = JSON.parse(LB.toSceneJson(hidden));
  assert.deepEqual(LB.validateScene(restored), []);
  const visible = LB.applyOps(restored, [patch('group', { hidden: false })]);
  assert.match(LB.toReact(visible.scene), /旧场景文字/);
});

test('本地指令可隐藏、恢复、锁定和解锁选中图层', () => {
  let s = example();
  for (const [cmd, key, value] of [['隐藏选中元素', 'hidden', true], ['显示', 'hidden', false], ['锁定', 'locked', true], ['解锁', 'locked', false]]) {
    const r = LB.parseCommand(s, cmd, 'action');
    assert.ok(r.ok);
    s = LB.applyOps(s, r.ops).scene;
    assert.equal(LB.findNode(s, 'action').node.props[key], value);
  }
});

test('五套模板均可通过指令生成、校验、离线导出与恢复', () => {
  for (const [cmd, id] of Object.entries({ 作品集: 'portfolio', 大会: 'event', 订阅页: 'newsletter', 定价页: 'pricing', 官网: 'landing' })) {
    assert.equal(LB.parseCommand(example(), '生成' + cmd, 'root').loadTemplate, id);
    const s = LB.buildTemplate(id);
    assert.deepEqual(LB.validateScene(s), []);
    assert.doesNotMatch(LB.toReact(s), /src="https?:/);
    assert.match(LB.toThemeCss(s), /--accent/);
    assert.equal(LB.toReact(s), LB.toReact(JSON.parse(LB.toSceneJson(s))));
  }
});

test('跨容器拖动保留逻辑父子关系，各断点独立，隐藏原容器会隐藏浮动内容', () => {
  const s = example(), node = LB.findNode(s,'label').node;
  Object.assign(node.props, LB.freePatch(node,'mobile',{x:4,y:30,w:80},120));
  Object.assign(node.props, LB.freePatch(node,'desktop',{x:410,y:120,w:28,canvas:true},500));
  assert.deepEqual(LB.validateScene(s),[]);
  assert.equal(LB.findNode(s,'label').parent.id,'group');
  assert.equal(LB.findNode({root:LB.renderRoot(s,'desktop')},'label').parent.id,'root');
  assert.equal(LB.findNode({root:LB.renderRoot(s,'mobile')},'label').parent.id,'group');
  assert.equal(LB.resolveFree(node,'desktop',430).x,402);
  assert.equal(LB.freePatch(node,'desktop',{x:90,y:25,w:28},500).freeBy.desktop.canvas,true);
  assert.equal((LB.toReact(s).match(/旧场景文字/g)||[]).length,1);
  LB.findNode(s,'group').node.props.hidden=true;
  assert.doesNotMatch(LB.toReact(s),/旧场景文字/);
});

test('多风格按钮、精确文案、指定边框、去掉边框和 React 导出', () => {
  let s = example();
  const a = LB.parseCommand(s,'给我做三个不同风格的按钮，文字为「立即体验」','root');
  assert.equal(a.ops.length,3);
  assert.equal(new Set(a.ops.map(op=>op.node.props.variant)).size,3);
  s = LB.applyOps(s,a.ops).scene;
  assert.equal(LB.findNode(s,a.selectId).node.props.text,'立即体验');
  for (const c of ['加上 2px 红色边框','去掉边框']) {
    const result = LB.parseCommand(s,c,a.selectId);
    assert.equal(result.ops[0].op,'update_props');
    s=LB.applyOps(s,result.ops).scene;
    assert.ok(LB.findNode(s,a.selectId));
    if (c.startsWith('加')) assert.match(LB.toReact(s),/2px solid #dc2626/);
    else assert.equal(LB.findNode(s,a.selectId).node.props.border,false);
  }
  assert.match(LB.toReact(s),/linear-gradient/);
});

test('只修改选中的按钮颜色，保留形状和全局主题',()=>{
  const initial=example();
  const r=LB.parseCommand(initial,'生成一个蓝色胶囊按钮','root');
  const s=LB.applyOps(initial,r.ops).scene;
  const next=LB.applyOps(s,LB.parseCommand(s,'这个按钮改成绿色',r.selectId).ops).scene;
  assert.deepEqual(next.theme,s.theme);
  assert.equal(LB.findNode(next,r.selectId).node.props.variant,'pill');
  assert.equal(LB.findNode(next,r.selectId).node.props.fill,'emerald');
  assert.match(LB.toReact(next),/background: '#059669'/);
});

test('模型的 20 种新增区块均可重复添加、导出和恢复，节点 ID 不冲突',()=>{
  for(const block of 'nav login signup subscribe contact hero stats pricing features faq footer search button card input image divider grid2 grid3 grid4'.split(' ')){
    let s = example();
    for(let i=0;i<2;i++){
      const r=LB.frontendOps(s,{add:block},'root');
      const next=LB.applyOps(s,r.ops);
      assert.ok(next.ok,block+JSON.stringify(next.errors));
      s=next.scene;
      assert.ok(LB.findNode(s,r.selectId));
    }
    assert.equal(LB.toReact(JSON.parse(LB.toSceneJson(s))),LB.toReact(s));
  }
});

test('结构化动作只允许约定字段，锁定元素不被模型改写',()=>{
  const s=example();
  for(const plan of [{button:{locked:false}},{add:'script'},{add:'button',html:'foo'},{unknown:true},{layout:'missing'},{page:{gap:999}},{theme:{mode:'dark'},add:'button'}]){
    assert.equal(LB.frontendOps(s,plan,'action'),null);
  }
  LB.findNode(s,'action').node.props.locked=true;
  assert.equal(LB.applyOps(s,LB.frontendOps(s,{button:{variant:'danger'}},'action').ops).ok,false);
  assert.equal(LB.applyOps(s,LB.frontendOps(s,{add:'button',variant:'unsafe'},'root').ops).ok,false);
  assert.equal(LB.applyOps(s,LB.frontendOps(s,{page:{gap:24}},'root').ops).scene.root.props.gap,6);
});

test('留出集的每种期望动作都可以提交到真实示例场景',()=>{
  const report=require('../frontend-ai/adapter/evaluation.json');
  const s=LB.buildTemplate('landing');
  s.root.children.push(LB.createNode('Logo'));
  const id=LB.collectNodes(s.root,n=>n.type==='Button')[0].id;
  for(const row of report.results){
    const r=LB.frontendOps(s,row.expected,id,row.command);
    assert.ok(r?.ok,row.command);
    if (!r.loadTemplate) assert.ok(LB.applyOps(s,r.ops).ok,row.command);
  }
});

test('截图原句生成可编辑的商标，颜色和文案修改保留原有页面主题',()=>{
  const original=LB.buildTemplate('portfolio');
  const cmd='给我生成一个商标';
  const sample=require('../frontend-ai/adapter/evaluation.json').results.find(row=>row.command===cmd);
  assert.deepEqual(sample.response,{add:'logo'});
  for (const r of [LB.parseCommand(original,cmd,'root'),LB.hybridStep(original,{command:'生成一个商标',plan:sample.response,params:{motif:'bloom'}},'root')]) {
    let scene=LB.applyOps(original,r.ops).scene;
    assert.equal(LB.findNode(scene,r.selectId).node.props.text,'Forma');
    for (const text of ['商标文字改成林间书屋','商标换成波浪造型','标志改成绿色']) {
      const edit=LB.parseCommand(scene,text,r.selectId);
      scene=LB.applyOps(scene,edit.ops).scene;
    }
    const mark=LB.findNode(scene,r.selectId).node;
    assert.equal(mark.props.text,'林间书屋');
    assert.equal(mark.props.fill,'emerald');
    assert.equal(mark.props.motif,'wave');
    assert.deepEqual(scene.theme,original.theme);
    assert.match(LB.toReact(scene),/alt="林间书屋"/);
    assert.deepEqual(LB.validateScene(JSON.parse(LB.toSceneJson(scene))),[]);
    assert.doesNotMatch(LB.logoSvg({...mark.props,text:'<script>alert(1)</script>'}),/<script/);
  }
});

test('DeepSeek 只能补充设计参数，不能绕开 LoRA 或覆盖受保护的图层',()=>{
  const s=example();
  for (const step of [
    {plan:{unknown:true},params:{text:'不应生效'}},
    {plan:{add:'logo'},params:{html:'<script>'}},
    {plan:{button:{text:'改动'}},target:'missing',params:{}},
    {plan:{add:'button'},params:{locked:true}},
  ]) assert.equal(LB.hybridStep(s,{command:'测试',...step},'action').ok,false);
  const result=LB.hybridStep(s,{command:'生成一个按钮',plan:{add:'button'},params:{variant:'pill',text:'立即预约'}},'root');
  assert.equal(result.ops[0].node.props.variant,'pill');
  assert.equal(result.ops[0].node.props.text,'立即预约');
  const invalid=LB.hybridStep(s,{command:'生成一个商标',plan:{add:'logo'},params:{motif:'<svg>'}},'action');
  assert.equal(LB.applyOps(s,invalid.ops).ok,false);
});

// 实际接口返回的匿名示例。离线回放，不消耗 API 额度。
test('联合生成回放覆盖商标、按钮与边框、整页换版',()=>{
  const samples=require('./hybrid.samples.json');
  const pages=samples.map(sample=>{
    let page=example(), selected=page.root.id;
    for(const step of sample.steps) {
      const edit=LB.hybridStep(page,step,selected);
      assert.ok(edit.ok,edit.reply);
      if (edit.loadTemplate) {
        page=LB.buildTemplate(edit.loadTemplate);
        selected=page.root.id;
      } else {
        const next=LB.applyOps(page,edit.ops);
        assert.ok(next.ok,JSON.stringify(next.errors));
        page=next.scene;
        selected=edit.selectId||selected;
      }
    }
    assert.deepEqual(LB.validateScene(page),[]);
    return page;
  });
  assert.equal(pages[0].root.children.at(-1).type,'Logo');
  assert.equal(pages[0].root.children.at(-1).props.text,'Forma');
  const button=pages[1].root.children.at(-1).props;
  assert.deepEqual([button.variant,button.fill,button.borderWidth,button.borderColor],['pill','emerald',2,'#2563eb']);
  assert.equal(pages[2].theme.accent,'violet');
  assert.match(LB.toReact(pages[2]),/星河协作/);
});
