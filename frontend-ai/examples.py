"""Layout Studio 前端指令微调集。仅含自行编写的示例，不读取项目草稿或用户配置。"""
import json
import random

SYSTEM = '你是 Layout Studio 的前端编辑助手。将中文改稿要求转换成一个 JSON 布局动作。不要解释。'
BASE = 'Qwen/Qwen2.5-Coder-1.5B-Instruct'
REV = '2e1fd397ee46e1388853d2af2c993145b0f1098a'


def encode(plan):
    return json.dumps(plan, ensure_ascii=False, separators=(',', ':'))


def examples():
    data = {}
    def add(cmd, plan):
        target = encode(plan)
        assert cmd not in data or data[cmd] == target
        data[cmd] = target

    blocks = {
        'nav': ['顶部导航栏', '网站导航菜单', '带品牌和入口的页头'],
        'login': ['登录表单', '账号登录卡片', '邮箱密码登录框', '用户登录界面'],
        'signup': ['注册表单', '新用户注册区域', '创建账户卡片'],
        'contact': ['联系我们表单', '留言板', '联系表单', '客户咨询表单'],
        'subscribe': ['邮件订阅框', '订阅电子报的表单', 'Newsletter 区块', '邮箱订阅区域'],
        'hero': ['首屏大标题区', '产品介绍首屏', '带行动按钮的 Hero', '首页主视觉文案和按钮'],
        'pricing': ['定价卡片', '三档价格表', '付费套餐对比', '价格方案区域'],
        'features': ['三栏功能介绍', '产品优势板块', '功能特性区'],
        'stats': ['数据统计区', '指标卡片组', '仪表盘数据概览', '关键数据面板'],
        'faq': ['常见问题', '问答列表', 'FAQ 区块'],
        'footer': ['带版权的页脚', '网页底部信息栏', '网站页尾'],
        'search': ['搜索栏', '搜索框和查询按钮', '检索区'],
        'grid2': ['双栏网格', '两列卡片', '左右两栏布局'],
        'grid3': ['三列网格', '三栏卡片', '三列布局'],
        'grid4': ['四列网格', '四栏卡片', '四列布局'],
        'card': ['普通卡片', '信息卡', '内容卡片'],
        'input': ['文本输入框', '输入字段'],
        'button': ['按钮', '操作按钮'],
        'image': ['图片占位', '配图', '图片'],
        'divider': ['分割线', '水平分隔线'],
    }
    for key, names in blocks.items():
        for name in names:
            for prefix in ['插入', '帮我加一个', '请设计一个', '做个', '在页面底部放一个', '新增', '生成一个']:
                add(prefix + name, {'add': key})
    for name, key in [('蓝','blue'), ('紫','violet'), ('绿','emerald'), ('橙','amber'), ('玫红','rose')]:
        for cmd in ['全站改为{}色', '主色换成{}色', '把页面的强调色改成{}色', '用{}色系', '切换到{}色主题', '主题色选{}色']:
            add(cmd.format(name), {'theme': {'accent': key}})
        for label, mode in [('深色','dark'), ('浅色','light')]:
            for cmd in [f'{label}模式，主色用{name}色', f'改成{label}主题，搭配{name}色', f'页面用{label}，强调色为{name}色']:
                add(cmd, {'theme': {'mode': mode, 'accent': key}})
    styles = {
        'theme': [('夜间模式|暗黑主题|深色模式|黑色背景', {'mode':'dark'}),
                  ('浅色模式|白天模式|亮色主题', {'mode':'light'}),
                  ('大圆角|更圆润的边角', {'radius':'lg'}), ('小圆角|紧凑圆角', {'radius':'sm'}),
                  ('衬线字体|宋体风格', {'font':'serif'}), ('无衬线字体|现代字体', {'font':'sans'})],
        'heading': [('主标题居中|标题水平居中', {'align':'center'}),
                    ('标题左对齐|大标题靠左', {'align':'left'}),
                    ('加粗标题|主标题更粗', {'weight':'bold'}),
                    ('标题加粗并居中|居中加粗主标题', {'weight':'bold','align':'center'}),
                    ('标题用强调色|主标题突出显示', {'tone':'accent'})],
        'text': [('正文用浅灰色|弱化正文|描述文字淡一点',{'tone':'muted'}),
                 ('正文居中|描述居中显示',{'align':'center'}),
                 ('正文加粗|加粗段落',{'weight':'bold'}),
                 ('正文大字号|放大正文',{'size':'lg'})],
        'page': [('全宽布局|页面占满宽度',{'maxW':'full'}), ('窄版布局|缩窄页面',{'maxW':'narrow'}),
                 ('标准页面宽度|页面恢复标准宽度',{'maxW':'page'}), ('整体居中|页面内容居中',{'align':'center'})],
        'button': [('按钮铺满容器|按钮宽度撑满|全宽按钮', {'width':'full'}),
                   ('按钮改为次要样式|按钮描边样式',{'variant':'secondary'}),
                   ('按钮改为主要样式|主按钮样式',{'variant':'primary'}),
                   ('按钮设为幽灵样式|透明按钮',{'variant':'ghost'})],
    }
    for scope, choices in styles.items():
        for phrases, params in choices:
            for phrase in phrases.split('|'):
                for prefix in ['', '请帮我设置', '改成', '调整为']:
                    add(prefix + phrase, {scope:params})
    for px in [0,4,8,12,16,20,24,32,40,48,64]:
        for prop, words in [('pad',['页面内边距','页面留白']), ('gap',['区块间距','页面间距'])]:
            for name in words:
                for cmd in [f'把{name}改成{px}px', f'{name}设为 {px} 像素', f'{name} {px}px']:
                    add(cmd, {'page':{prop:px}})
        for prop, name in [('gap','间距'),('pad','内边距')]:
            add(f'当前容器{name}调到{px}px', {'selected':{prop:px}})
            add(f'选中区块的{name}为 {px}px', {'selected':{prop:px}})
    strings = ['欢迎回来','立即体验','一起探索星空','开源工具箱','联系我们','开始使用','免费试用','关于团队','Hello World','订阅更新','2026 创意周','探索未知','查看案例','加入我们','澄光工作室','发现更多','产品中心','新的一天']
    for i, label in enumerate(strings):
        for target, name in [('heading','主标题'),('button','按钮文字'),('text','正文')]:
            for cmd in [f'把{name}改成{label}', f'{name}换成「{label}」', f'修改{name}为 {label}']:
                add(cmd, {target:{'text':label}})
        add('标题改为' + label, {'heading':{'text': label}})
        add('添加一个按钮叫' + label, {'add':'button', 'label': label})
    for name, variant in [('渐变','gradient'),('渐变色','gradient'),('胶囊','pill'),('全圆角','pill'),('描边','secondary'),('线框','secondary'),('空心','secondary'),('透明','ghost'),('幽灵','ghost'),('实心','primary'),('主色','primary'),('黑色','black'),('黑底白字','black'),('危险','danger'),('红色','danger'),('柔和','soft'),('浅色','soft')]:
        for prefix in ['给我生成一个','请加个','画个','做一个','插入','新增']:
            add(prefix + name + '按钮', {'add':'button','variant':variant})
        for label in strings[::4]:
            add(f'加一个{name}按钮，文字为{label}', {'add':'button','variant':variant,'label':label})
        for cmd in [f'按钮换成{name}风格',f'让按钮变成{name}的',f'把这个按钮改成{name}按钮']:
            add(cmd, {'button':{'variant':variant}})
    for value, actions in [(True,['加上','增加','画个','添加','加一圈','加一个','显示']), (False,['移除','去掉','取消','不要','清除','隐藏'])]:
        for action in actions:
            for name in ['','给它','选中元素','给这个','给选中的卡片']:
                add(name + action + '边框', {'selected':{'border':value}})
            add('给按钮' + action + '边框', {'button':{'border':value}})
    for key, names in [('landing',['产品落地页','SaaS 首页','产品官网']),('pricing',['定价页','收费方案页面']),('portfolio',['个人作品集','作品集','设计师主页']),('event',['活动页','大会报名页']),('newsletter',['订阅页面','电子报首页'])]:
        for name in names:
            for prefix in ['重新设计成','生成','给我搭一个','全页换成','改成','把整个布局换成','请制作一个']:
                add(prefix + name, {'layout':key})
    for cmd in ['帮我写首诗','今天天气怎样','删除全部数据','删除页面','取消修改','买张车票','添加一个数据库','帮我部署服务器','打开浏览器','播放歌曲','撤销','导出代码','隐藏所选图层','锁定选中元素','加一个完全不存在的东西']:
        add(cmd, {'unknown': True})
    for kind, names in [('logo',['商标','品牌标志','品牌标识','品牌 Logo','logo','企业标志','公司徽标','网站标志','图形商标','品牌标记','字标','店铺 LOGO']),
                        ('icon',['图标','小图标','星形图标','功能图标','图标符号','装饰图标','应用图标'])]:
        for name in names:
            for prefix in ['插入','请做一枚','新建一个','帮我设计一个','新增','我想要一个','在页头加个','画一个','生成一个','做一款简约的']:
                add(prefix+name, {'add':kind})
    for label in ['澄光','弧线','远方','羽迹','白塔','云雾','晴山','蓝谷','Mira','Arco','North','Studio 34','Xinghe','Field','日日设计']:
        for cmd in [f'设计一个叫{label}的商标',f'给「{label}」生成品牌标识',f'制作{label}的 Logo',f'生成商标，名称为{label}',f'用{label}做一个商标']:
            add(cmd, {'add':'logo','label':label})
        for cmd in [f'商标文字改成{label}',f'把 Logo 名字换成「{label}」',f'品牌名称改为{label}']:
            add(cmd, {'logo':{'text':label}})
    for motif, names in [('bloom',['花朵','花瓣']),('orbit',['轨道','星环']),('fold',['折纸','几何']),('peak',['山峰','山形']),('spark',['星芒','星星']),('wave',['波浪','水波'])]:
        for name in names:
            for cmd in [f'画一个{name}商标',f'设计一个{name}风格的logo',f'加一个{name}标志']:
                add(cmd, {'add':'logo','motif':motif})
            for cmd in [f'商标换成{name}造型',f'把这个标志改成{name}图案',f'Logo 改成{name}风格']:
                add(cmd, {'logo':{'motif':motif}})
    for name, key in [('蓝','blue'),('紫','violet'),('绿','emerald'),('橙','amber'),('红','rose')]:
        for cmd in [f'商标改成{name}色',f'将logo变为{name}色',f'把标志调成{name}色',f'图标用{name}色']:
            add(cmd, {'logo':{'fill':key}})
        for cmd in [f'来一个{name}色商标',f'生成一个{name}色的品牌标志',f'做一枚{name}色logo']:
            add(cmd, {'add':'logo','fill':key})
    for cmd in ['什么是商标','查询商标注册','注册商标需要多久','打开设置','给我做个视频','我想看电影','修改数据库','删除 logo','商标怎么注册','生成商标申请书']:
        add(cmd, {'unknown':True})
    rows = [(SYSTEM, x, y) for x, y in data.items()]
    random.Random(8531).shuffle(rows)
    return rows


# 留出题使用独立措辞及未出现在训练集的文本。
HOLDOUT = [
    ('给网站加个顶部导航', {'add':'nav'}),
    ('我想要一个邮箱加密码的登录表单', {'add':'login'}),
    ('加一组展示关键指标的统计卡片', {'add':'stats'}),
    ('插入一个常见问题列表', {'add':'faq'}),
    ('请在末尾放置一个邮件订阅表单', {'add':'subscribe'}),
    ('给页面补一个版权页脚', {'add':'footer'}),
    ('添加一个三列的价格对比区', {'add':'pricing'}),
    ('设计一个联系我们的表单', {'add':'contact'}),
    ('我需要一个四栏网格', {'add':'grid4'}),
    ('把主色调设成紫色', {'theme':{'accent':'violet'}}),
    ('请开启深色模式', {'theme':{'mode':'dark'}}),
    ('标题居中并加粗', {'heading':{'weight':'bold','align':'center'}}),
    ('主标题改为春日花园', {'heading':{'text':'春日花园'}}),
    ('把按钮文字换成查看作品', {'button':{'text':'查看作品'}}),
    ('页面内边距改为 32px', {'page':{'pad':32}}),
    ('让按钮占满整行', {'button':{'width':'full'}}),
    ('把区块间距调整成 24 像素', {'page':{'gap':24}}),
    ('把正文改成每周一次精选推荐', {'text':{'text':'每周一次精选推荐'}}),
    ('切换成无衬线字体', {'theme':{'font':'sans'}}),
    ('给我做个搜索条', {'add':'search'}),
    ('能帮我做一枚渐变按钮吗', {'add':'button','variant':'gradient'}),
    ('新建个胶囊按钮', {'add':'button','variant':'pill'}),
    ('加上一个描边按钮', {'add':'button','variant':'secondary'}),
    ('把这个按钮改为红色', {'button':{'variant':'danger'}}),
    ('给它加圈边框', {'selected':{'border':True}}),
    ('去除这个元素的边框', {'selected':{'border':False}}),
    ('把整页变成个人作品集', {'layout':'portfolio'}),
    ('我想重新做个产品落地页', {'layout':'landing'}),
    ('给我生成一个商标', {'add':'logo'}),
    ('请帮我的品牌创作一枚标志', {'add':'logo'}),
    ('给页头来个 Logo', {'add':'logo'}),
    ('帮我做一枚小图标', {'add':'icon'}),
    ('用极光科技做一个商标', {'add':'logo','label':'极光科技'}),
    ('把商标文字换成林间书屋', {'logo':{'text':'林间书屋'}}),
    ('标志改成波浪造型', {'logo':{'motif':'wave'}}),
    ('Logo 换为紫色', {'logo':{'fill':'violet'}}),
]
