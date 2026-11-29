/* ===========================================================
   OSSim · Windows 桌面示例内容小工具（XP / Win7 / Win10 / Win11 各带一份相同的副本，先加载的生效）
   OSSim.winDesk：
     doc(id, app) / sheet(id, app) / slides(id, app) → 共享办公引擎格式的示例文件内容（JSON 字符串）
     jpeg(canvas, q)            → { data: JPEG dataURL, mime }
     svgJpeg(svg, w, h, q)      → Promise<{ data, mime }>（画不出来时退回 SVG dataURL）
     sort(list, order, nameOf)  → 按"放上桌面的先后"排序：order 里的名字（小写）在前、按 order 顺序，其余保持原顺序在后
     rename(order, old, neu)    → 改名后 order 里跟着改（返回新数组）
     fill({ fs, dir, items })   → Promise<order>：桌面上缺的项目补上（不覆盖已有文件），返回新的桌面顺序
       items: [{ name, own, make() }]  own=false 只参与排序（系统种子文件、虚拟机快捷方式由别处负责创建）
              make() → 字符串 | { data, mime } | { dir: [items] }（文件夹，里面的项目同样只补缺的）| Promise
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  if (OSSim.winDesk) return;

  const c = (v, s) => (s ? { v: String(v), s } : { v: String(v) });
  const HEAD = { b: true, bg: '#dce6f2', al: 'center' };
  /* rows：二维数组；第一行是表头（加粗、浅蓝底）；以 = 开头的是公式 */
  function grid(rows) {
    const cells = {};
    rows.forEach((r, y) => r.forEach((v, x) => { if (v === '' || v == null) return; cells[String.fromCharCode(65 + x) + (y + 1)] = c(v, y === 0 ? HEAD : (/^(合计|总计|总和)/.test(String(r[0])) ? { b: true } : null)); }));
    return cells;
  }
  const sheetData = (name, rows, charts, colW) => ({ active: 0, sheets: [{ name, cells: grid(rows), colW: colW || {}, rowH: {}, freeze: { rows: 1, cols: 0 }, filter: null, charts: charts || [] }] });

  const DOCS = {
    plan: '<h1>暑假计划</h1><p>这个暑假一共 50 天，要过得充实一点。</p><h2>学习</h2><ul><li>每天上午做一页数学练习册</li><li>每天背 20 个英语单词，周末默写</li><li>读完《西游记》和《昆虫记》，写两篇读后感</li></ul><h2>生活</h2><ul><li>学会游泳</li><li>帮妈妈做晚饭，学会炒两个菜</li><li>八月去姥姥家住一周</li></ul><p><b>每天上网不超过 1 小时！</b></p>',
    report: '<h1>2010 年度工作总结</h1><p><b>部门：</b>市场部　<b>姓名：</b>用户</p><h2>一、主要工作</h2><ol><li>完成华东、华南两个地区的渠道拓展，新增经销商 12 家。</li><li>组织产品推介会 4 场，累计到场客户 600 余人。</li><li>建立客户回访制度，季度回访率达到 95%。</li></ol><h2>二、存在的不足</h2><p>新产品上市节奏偏慢，线上推广经验不足。</p><h2>三、明年计划</h2><p>重点开拓华北市场，全年销售额目标增长 20%。</p>',
    weekly: '<h1>项目周报（第 46 周）</h1><p><b>项目：</b>新版客户端　<b>负责人：</b>用户</p><h2>本周完成</h2><ul><li>完成登录、注册模块的界面改版</li><li>修复 23 个测试反馈的问题</li><li>性能优化：启动时间从 4.2 秒降到 2.8 秒</li></ul><h2>下周计划</h2><ul><li>开始消息中心开发</li><li>周三与设计组评审新图标</li></ul><h2>风险</h2><p>第三方支付接口文档尚未更新，可能影响联调进度。</p>',
    minutes: '<h1>产品例会纪要</h1><p><b>时间：</b>周一 10:00　<b>地点：</b>2 号会议室（线上同步）</p><p><b>参会：</b>产品组、设计组、研发组</p><h2>议题</h2><ol><li>上月数据回顾：日活增长 12%</li><li>冬季活动方案</li><li>新功能排期</li></ol><h2>结论与待办</h2><ul><li>活动方案周三前定稿（产品组）</li><li>活动页面设计周五前交付（设计组）</li><li>下周二开始联调（研发组）</li></ul>'
  };
  const SHEETS = {
    pocket: () => sheetData('零花钱', [['日期', '项目', '收入', '支出'], ['7月1日', '妈妈给的零花钱', '50', ''], ['7月3日', '买练习本', '', '6'], ['7月6日', '冰棍', '', '2'], ['7月10日', '买《昆虫记》', '', '18'], ['7月15日', '帮爸爸洗车', '10', ''], ['合计', '', '=SUM(C2:C6)', '=SUM(D2:D6)'], ['结余', '', '=C7-D7', '']], null, { 1: 120 }),
    budget: () => sheetData('部门预算', [['项目', '第一季度', '第二季度', '第三季度', '第四季度', '全年'], ['差旅费', '12000', '15000', '13500', '16000', '=SUM(B2:E2)'], ['办公用品', '3200', '2800', '3000', '3500', '=SUM(B3:E3)'], ['市场推广', '25000', '30000', '28000', '35000', '=SUM(B4:E4)'], ['培训', '6000', '4000', '8000', '5000', '=SUM(B5:E5)'], ['合计', '=SUM(B2:B5)', '=SUM(C2:C5)', '=SUM(D2:D5)', '=SUM(E2:E5)', '=SUM(F2:F5)']]),
    sales: () => sheetData('销售数据', [['月份', '线上', '门店', '合计'], ['1月', '186', '142', '=B2+C2'], ['2月', '172', '120', '=B3+C3'], ['3月', '210', '158', '=B4+C4'], ['4月', '238', '163', '=B5+C5'], ['5月', '265', '171', '=B6+C6'], ['6月', '302', '180', '=B7+C7'], ['总计', '=SUM(B2:B7)', '=SUM(C2:C7)', '=SUM(D2:D7)']],
      [{ id: 'c1', type: 'bar', range: 'A1:C7', title: '上半年销售额（万元）', x: 330, y: 20, w: 420, h: 260 }]),
    family: () => sheetData('家庭预算', [['类别', '预算', '实际', '差额'], ['房租', '3500', '3500', '=B2-C2'], ['伙食', '2200', '2380', '=B3-C3'], ['交通', '400', '356', '=B4-C4'], ['水电燃气', '450', '412', '=B5-C5'], ['娱乐', '600', '720', '=B6-C6'], ['储蓄', '2000', '2000', '=B7-C7'], ['合计', '=SUM(B2:B7)', '=SUM(C2:C7)', '=SUM(D2:D7)']],
      [{ id: 'c1', type: 'pie', range: 'A1:B7', title: '本月预算分配', x: 330, y: 20, w: 380, h: 260 }])
  };
  /* 幻灯片：16:9 画布 960×540 */
  let uid = 0;
  const T = (role, x, y, w, h, fs, html, al) => ({ id: 'd' + (++uid).toString(36), t: 'text', role, x, y, w, h, fs, al, html });
  const titleSlide = (t, s) => ({ layout: 'title', trans: 'fade', notes: '', items: [T('title', 80, 160, 800, 130, 44, t, 'center'), T('sub', 140, 300, 680, 70, 24, s, 'center')] });
  const listSlide = (t, li) => ({ layout: 'content', trans: 'push', notes: '', items: [T('title', 60, 28, 840, 90, 36, t), T('body', 60, 130, 840, 370, 24, '<ul>' + li.map(x => '<li>' + x + '</li>').join('') + '</ul>')] });
  const twoSlide = (t, a, b) => ({ layout: 'two', trans: 'push', notes: '', items: [T('title', 60, 28, 840, 90, 36, t), T('body', 60, 130, 405, 370, 22, '<ul>' + a.map(x => '<li>' + x + '</li>').join('') + '</ul>'), T('body', 495, 130, 405, 370, 22, '<ul>' + b.map(x => '<li>' + x + '</li>').join('') + '</ul>')] });
  const DECKS = {
    hometown: () => ({ theme: 'facet', ratio: '16:9', slides: [titleSlide('我的家乡', '五年级二班　班会发言'), listSlide('家乡在哪里', ['一座靠山临水的小城', '冬天会下雪，夏天很凉快', '坐火车到省城要三个小时']), twoSlide('家乡的特产', ['苹果', '核桃', '手工挂面'], ['剪纸', '皮影戏', '庙会']), listSlide('我想对家乡说', ['长大以后，我要把家乡建设得更美！'])] }),
    product: () => ({ theme: 'ion', ratio: '16:9', slides: [titleSlide('新品发布：轻享系列', '市场部　2010 年 11 月'), listSlide('产品亮点', ['更轻：整机重量减轻 30%', '更久：续航提升到 10 小时', '更省：价格比上一代低 15%']), twoSlide('目标人群', ['大学生', '经常出差的上班族'], ['重视性价比', '需要长续航']), listSlide('上市计划', ['12 月：重点城市首发', '明年 1 月：全国铺货', '春节：线上促销活动'])] }),
    annual: () => ({ theme: 'slate', ratio: '16:9', slides: [titleSlide('年度工作汇报', '产品研发中心'), listSlide('全年回顾', ['完成 3 个大版本、18 次小版本发布', '用户满意度从 82% 提升到 91%', '核心页面加载速度提升 40%']), twoSlide('做得好的', ['按时交付', '质量稳定'], ['跨部门协作顺畅', '新人成长快']), listSlide('明年目标', ['推出全新设计语言', '覆盖更多平台', '持续优化性能和体验'])] }),
    trip: () => ({ theme: 'gradient', ratio: '16:9', slides: [titleSlide('国庆旅行计划', '五天四晚 · 云南'), listSlide('行程安排', ['第 1-2 天：昆明，滇池、石林', '第 3 天：大理古城、洱海骑行', '第 4-5 天：丽江古城、玉龙雪山']), twoSlide('出发前准备', ['身份证、充电宝', '防晒霜、雨伞'], ['提前订好酒店', '雪山门票提前预约']), listSlide('预算', ['交通 2400 元', '住宿 1600 元', '餐饮和门票 1500 元'])] })
  };

  const W = OSSim.winDesk = {
    doc: (id, app) => OSSim.office.serialize('doc', { html: DOCS[id] || DOCS.plan, page: { size: 'A4', orient: 'portrait', margin: [25.4, 31.8, 25.4, 31.8] } }, app),
    sheet: (id, app) => OSSim.office.serialize('sheet', (SHEETS[id] || SHEETS.budget)(), app),
    slides: (id, app) => OSSim.office.serialize('slides', (DECKS[id] || DECKS.product)(), app),
    jpeg(cv, q) { try { return { data: cv.toDataURL('image/jpeg', q || 0.86), mime: 'image/jpeg' }; } catch (e) { return null; } },
    svgJpeg(svg, w, h, q) {
      const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
      return new Promise(res => {
        const img = new Image();
        const fallback = () => res({ data: url, mime: 'image/svg+xml' });
        img.onload = () => {
          try { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.getContext('2d').drawImage(img, 0, 0, w, h); res(W.jpeg(cv, q) || { data: url, mime: 'image/svg+xml' }); }
          catch (e) { fallback(); }
        };
        img.onerror = fallback;
        img.src = url;
      });
    },
    sort(list, order, nameOf) {
      if (!order || !order.length || !list.length) return list;
      const idx = new Map(order.map((n, i) => [String(n).toLowerCase(), i]));
      const rank = x => { const i = idx.get(String(nameOf(x)).toLowerCase()); return i == null ? 1e9 : i; };
      return list.map((x, i) => [x, i, rank(x)]).sort((a, b) => (a[2] - b[2]) || (a[1] - b[1])).map(a => a[0]);
    },
    rename(order, oldName, newName) {
      if (!order || !order.length) return order;
      const o = String(oldName).toLowerCase(), n = String(newName).toLowerCase();
      return order.filter(x => x !== n).map(x => (x === o ? n : x));
    },
    async fill(o) {
      const fs = o.fs;
      const put = async (dir, items) => {
        if (!fs.exists(dir)) fs.mkdir(dir, { parents: true });
        for (const it of items) {
          if (it.own === false) continue;
          const p = fs.join(fs.split(dir).concat(it.name));
          try {
            const v = await it.make();
            if (v && v.dir) { if (!fs.exists(p)) fs.mkdir(p, { parents: true }); if (fs.isDir(p)) await put(p, v.dir); continue; }
            if (fs.exists(p) || v == null) continue;
            if (typeof v === 'string') fs.write(p, v); else fs.write(p, v.data, v.mime ? { mime: v.mime } : undefined);
          } catch (e) { console.warn('[winDesk] 写入失败', it.name, e); }
        }
      };
      const mine = new Set(o.items.map(i => i.name.toLowerCase()));
      let before = [];
      try { before = fs.list(o.dir, null, { hidden: true }).map(s => s.name); } catch (e) {}
      await put(o.dir, o.items);
      // 原来就在桌面上、不在清单里的（用户自己的文件）排在前面，保持原来的位置；补进来的接在后面
      return before.filter(n => !mine.has(n.toLowerCase())).concat(o.items.map(i => i.name)).map(n => n.toLowerCase());
    }
  };
})();
