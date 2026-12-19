/* ===========================================================
   macOS 应用 · 快捷指令
   侧栏：所有快捷指令 / 共享的快捷指令 / 菜单栏 / 快速操作 / 我的文件夹
   彩色卡片网格：单击运行（卡片上显示进度 → 对勾，动作真的执行），双击打开编辑器
   编辑器：左边动作列表（添加/删除/上下移动/改参数），右边可搜索的"动作库"；名称、颜色、图标、菜单栏/快速操作
   动作：打开 App、设定外观、专注模式、锁定屏幕、显示通知、新建备忘录、添加提醒事项、播放提示音、打开网址（只允许
   哔哩哔哩或站内地址）、计时器、要求输入、显示结果、文本、随机数、当前日期、拷贝到剪贴板、朗读文本、等待
   "{结果}" 会被替换成上一个动作的输出；全部持久化在 app store 的 data 里
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.macos;
  const { esc, uid } = OSSim.u;

  const COLORS = [['红色', '#ff6b6b', '#e8394f'], ['橙色', '#ffa94d', '#f57a1c'], ['黄色', '#ffd43b', '#f2b200'], ['绿色', '#51cf66', '#24a148'], ['薄荷色', '#38d9a9', '#0ca678'], ['青色', '#3bc9db', '#1098ad'],
    ['蓝色', '#4dabf7', '#1c6fd6'], ['靛蓝', '#748ffc', '#4c5fd5'], ['紫色', '#b197fc', '#7c4dde'], ['粉色', '#f783ac', '#e64980'], ['棕色', '#c8a27a', '#94704c'], ['灰色', '#adb5bd', '#6c757d']];
  const ICONS = ['sparkle', 'moon', 'sun-max', 'timer', 'doc-text', 'checklist', 'globe', 'speaker', 'bell', 'lock', 'star', 'heart', 'music', 'photo', 'house', 'calendar', 'location', 'cloud-sun', 'bolt', 'gear', 'compose', 'book', 'clock', 'flag'];
  const URL_OK = u => /^https?:\/\/((www|m|space|search)\.)?bilibili\.com(\/|$)/i.test(u) || /^https?:\/\/b23\.tv\//i.test(u) || /^https?:\/\/([a-z0-9-]+\.)*ossim\.(example|test|local)(\/|$)/i.test(u) || /^(ossim:|about:)/i.test(u);
  const fill = (s, input) => String(s == null ? '' : s).replace(/\{结果\}/g, input == null ? '' : String(input));
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  let audio = null;
  function tone(kind) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      audio = audio || new AC(); if (audio.state === 'suspended') audio.resume();
      const seq = { ding: [[880, 0, .5]], chime: [[660, 0, .25], [880, .18, .25], [1320, .36, .45]], alarm: [[988, 0, .12], [988, .2, .12], [988, .4, .12], [988, .6, .12]] }[kind] || [[880, 0, .5]];
      const t0 = audio.currentTime + .02;
      seq.forEach(n => {
        const o = audio.createOscillator(), gn = audio.createGain(), t = t0 + n[1];
        o.type = 'sine'; o.frequency.value = n[0];
        gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(.25, t + .01); gn.gain.exponentialRampToValueAtTime(.001, t + n[2]);
        o.connect(gn); gn.connect(audio.destination); o.start(t); o.stop(t + n[2] + .02);
      });
    } catch (e) { /* 没有音频设备时静默 */ }
  }
  const CAN_SPEAK = typeof window.speechSynthesis !== 'undefined' && typeof window.SpeechSynthesisUtterance !== 'undefined';
  function appOpts() { return NS.appList.filter(id => NS.apps[id] && NS.apps[id].launchpad !== false && !['about', 'forcequit', 'shortcuts'].includes(id)).map(id => ({ v: id, label: NS.apps[id].name })).sort((a, b) => a.label.localeCompare(b.label, 'zh')); }

  /* ---------------- 动作库 ----------------
     p：参数 [key, 标签, 类型(text/area/num/select/app), 默认值, 选项]；run(p, input, ctx) → 输出（可 Promise） */
  const ACT = {
    openapp: { n: '打开 App', ic: 'apps', c: '#4c5fd5', cat: 'App', p: [['app', 'App', 'app', 'weather']],
      sum: p => '打开“' + ((NS.apps[p.app] || {}).name || p.app) + '”', run: (p, i, x) => { if (!NS.apps[p.app]) throw new Error('找不到这个 App。'); x.S.openApp(p.app); } },
    appearance: { n: '设定外观', ic: 'moon', c: '#5856d6', cat: '系统', p: [['mode', '外观', 'select', 'toggle', [['toggle', '切换浅色/深色'], ['dark', '深色'], ['light', '浅色']]]],
      run: (p, i, x) => { const S = x.S, dark = p.mode === 'toggle' ? !S.isDark() : p.mode === 'dark'; S.set('appearance', dark ? 'dark' : 'light'); S.applyTheme(); return dark ? '深色' : '浅色'; } },
    focus: { n: '设定专注模式', ic: 'moon', c: '#7c4dde', cat: '系统', p: [['on', '勿扰模式', 'select', 'on', [['on', '打开'], ['off', '关闭'], ['toggle', '切换']]]],
      run: (p, i, x) => { const S = x.S, v = p.on === 'toggle' ? !S.settings.focus : p.on === 'on'; S.set('focus', v); return v ? '勿扰模式已打开' : '勿扰模式已关闭'; } },
    lock: { n: '锁定屏幕', ic: 'lock', c: '#6c757d', cat: '系统', p: [], run: (p, i, x) => { x.S.lock && x.S.lock(); } },
    sound: { n: '播放提示音', ic: 'speaker', c: '#e8394f', cat: '系统', p: [['kind', '声音', 'select', 'chime', [['chime', '和弦'], ['ding', '叮'], ['alarm', '警报']]]], run: p => { tone(p.kind); return sleep(500); } },
    timer: { n: '启动计时器', ic: 'timer', c: '#f57a1c', cat: '系统', p: [['min', '分钟', 'num', 25]],
      run: (p, i, x) => { const m = Math.max(1, Math.min(600, +p.min || 1)); x.S.appStore('clock').set('timer', { dur: m * 60, run: true, end: Date.now() + m * 60000 }); x.S.emit('timer'); return m + ' 分钟计时器已开始'; } },
    notify: { n: '显示通知', ic: 'bell', c: '#e8394f', cat: '生产力', p: [['title', '标题', 'text', '快捷指令'], ['body', '内容', 'text', '{结果}']],
      run: (p, i, x) => { x.S.notify({ app: 'shortcuts', title: fill(p.title, i) || '快捷指令', body: fill(p.body, i) || '已完成。' }); } },
    note: { n: '新建备忘录', ic: 'compose', c: '#f2b200', cat: '生产力', p: [['text', '内容', 'area', '{结果}']], run: (p, i, x) => { x.S.openApp('notes', { newNote: fill(p.text, i) }); } },
    reminder: { n: '添加提醒事项', ic: 'checklist', c: '#1c6fd6', cat: '生产力', p: [['title', '提醒事项', 'text', '{结果}']], run: (p, i, x) => addReminder(x, fill(p.title, i)) },
    url: { n: '打开网址', ic: 'globe', c: '#1098ad', cat: '网页', p: [['url', '网址', 'text', 'https://www.bilibili.com/']],
      run: (p, i, x) => { const u = fill(p.url, i).trim(); if (!URL_OK(u)) throw new Error('只能打开哔哩哔哩（https://www.bilibili.com/）或站内网址。'); x.S.openApp('safari', { url: u }); } },
    ask: { n: '要求输入', ic: 'compose', c: '#0ca678', cat: '文本', p: [['q', '问题', 'text', '请输入：']],
      run: (p, i, x) => x.api.alert({ icon: x.S.icon('shortcuts', 64), title: x.sc.n, message: fill(p.q, i), input: { value: '' }, buttons: [{ label: '完成' }, { label: '取消', cancel: true }] }).then(r => { if (r.index !== 0) throw 'cancel'; return r.value; }) },
    show: { n: '显示结果', ic: 'doc-text', c: '#0ca678', cat: '文本', p: [['text', '内容', 'area', '{结果}']],
      run: (p, i, x) => x.api.alert({ icon: x.S.icon('shortcuts', 64), title: x.sc.n, message: fill(p.text, i) || '（空）', buttons: ['完成'] }).then(() => i) },
    text: { n: '文本', ic: 'doc-text', c: '#f2b200', cat: '文本', p: [['text', '文本', 'area', '']], run: (p, i) => fill(p.text, i) },
    random: { n: '随机数', ic: 'sparkle', c: '#7c4dde', cat: '文本', p: [['min', '最小', 'num', 1], ['max', '最大', 'num', 6]],
      run: p => { const a = Math.round(+p.min || 0), b = Math.round(+p.max || 0), lo = Math.min(a, b), hi = Math.max(a, b); return String(lo + Math.floor(Math.random() * (hi - lo + 1))); } },
    date: { n: '当前日期', ic: 'calendar', c: '#e8394f', cat: '文本', p: [['fmt', '格式', 'select', 'date', [['date', '日期'], ['time', '时间'], ['both', '日期和时间']]]],
      run: p => { const d = new Date(), D = d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日', T = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); return p.fmt === 'time' ? T : p.fmt === 'both' ? D + ' ' + T : D; } },
    copy: { n: '拷贝到剪贴板', ic: 'square-on-square', c: '#1c6fd6', cat: '文本', p: [['text', '内容', 'text', '{结果}']],
      run: (p, i, x) => { const t = fill(p.text, i); if (x.S.setTextClip) x.S.setTextClip(t); else { try { navigator.clipboard.writeText(t).catch(() => {}); } catch (e) { /* 忽略 */ } } return t; } },
    speak: { n: '朗读文本', ic: 'speaker', c: '#e64980', cat: '文本', p: [['text', '内容', 'text', '{结果}']], need: CAN_SPEAK,
      run: (p, i) => new Promise(res => { try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(fill(p.text, i)); u.lang = 'zh-CN'; u.onend = u.onerror = () => res(i); speechSynthesis.speak(u); setTimeout(() => res(i), 15000); } catch (e) { res(i); } }) },
    wait: { n: '等待', ic: 'clock', c: '#6c757d', cat: '脚本', p: [['sec', '秒', 'num', 1]], run: (p, i) => sleep(Math.max(0, Math.min(30, +p.sec || 0)) * 1000).then(() => i) }
  };
  const CATS = ['App', '系统', '生产力', '网页', '文本', '脚本'];
  function addReminder(x, title) {
    const S = x.S, st = S.appStore('reminders');
    let data = st.get('data', null);
    const t = (title || '').trim() || '新提醒事项';
    const running = S.appWindows && S.appWindows('reminders').length;
    const write = () => {
      data = st.get('data', null);
      if (!data) { S.notify({ app: 'reminders', title: '提醒事项', body: '请先打开一次“提醒事项”。' }); return; }
      data.items.push({ id: uid('r'), title: t, list: (data.lists[0] || { id: 'rem' }).id, done: false, flag: false, due: null, note: '' });
      st.set('data', data);
      if (running) S.openApp('reminders');
      S.notify({ app: 'reminders', title: '已添加提醒事项', body: t });
    };
    if (!data) { S.openApp('reminders'); return sleep(600).then(write).then(() => t); }
    if (running) { S.quitApp('reminders'); return sleep(450).then(write).then(() => t); }   // "提醒事项"开着时先关掉再写入，避免它用旧数据覆盖
    write(); return t;
  }
  const A = (t, p) => ({ t, p: Object.assign({}, ...ACT[t].p.map(q => ({ [q[0]]: q[3] })), p || {}) });
  function seed() {
    const s = (id, n, ic, c, actions, o) => Object.assign({ id, n, ic, c, actions, folder: null, menubar: false, quick: false }, o || {});
    return {
      v: 1,
      folders: [{ id: 'f1', n: '日常' }, { id: 'f2', n: '工作' }],
      list: [
        s('s1', '切换深色模式', 'moon', 7, [A('appearance'), A('notify', { title: '外观', body: '已切换为{结果}外观' })], { menubar: true, quick: true }),
        s('s2', '番茄钟', 'timer', 0, [A('timer', { min: 25 }), A('notify', { title: '番茄钟', body: '{结果}，专心工作吧！' })], { folder: 'f2', menubar: true }),
        s('s3', '写日记', 'compose', 2, [A('date'), A('note', { text: '日记 · {结果}\n今天' })], { folder: 'f1' }),
        s('s4', '记个待办', 'checklist', 6, [A('ask', { q: '要提醒你做什么？' }), A('reminder')], { folder: 'f2', quick: true }),
        s('s5', '打开哔哩哔哩', 'globe', 9, [A('url')], { folder: 'f1' }),
        s('s6', '掷骰子', 'sparkle', 8, [A('random', { min: 1, max: 6 }), A('show', { text: '🎲 掷出了 {结果} 点' })]),
        s('s7', '今日天气', 'cloud-sun', 5, [A('openapp', { app: 'weather' })], { folder: 'f1' }),
        s('s8', '专注工作', 'bolt', 3, [A('focus', { on: 'toggle' }), A('sound', { kind: 'ding' })], { folder: 'f2' }),
        s('s9', '打个招呼', 'heart', 1, [A('ask', { q: '你叫什么名字？' }), A('show', { text: '你好，{结果}！祝你今天愉快。' })]),
        s('s10', '提示音', 'speaker', 4, [A('sound', { kind: 'chime' })])
      ]
    };
  }
  const SHARED = [
    { id: 'x1', n: '给妈妈报平安', ic: 'heart', c: 9, from: '妈妈', actions: [A('notify', { title: '报平安', body: '已告诉妈妈：我到家了。' })] },
    { id: 'x2', n: '午休闹钟', ic: 'clock', c: 1, from: '王小明', actions: [A('timer', { min: 30 }), A('notify', { title: '午休', body: '{结果}' })] },
    { id: 'x3', n: '摸鱼一分钟', ic: 'globe', c: 9, from: '李华', actions: [A('url', { url: 'https://www.bilibili.com/' })] }
  ];
  function editMenu(S, extra) {
    const m = S.stdEditMenu(extra);
    m.items = m.items.filter(it => !(it && ['自动填充', '开始听写…', '表情与符号'].includes(it.label)));
    while (m.items.length && m.items[m.items.length - 1] === '-') m.items.pop();
    return m;
  }
  const grad = c => 'linear-gradient(160deg,' + COLORS[c % COLORS.length][1] + ',' + COLORS[c % COLORS.length][2] + ')';
  const sym = (n, s) => NS.symSvg(n, s);

  /* 未完成：界面还没写完，暂时只注册占位窗口；应用已在 lib/apps.js 的 NS.HIDDEN_APPS 里隐藏，用户点不到 */
  void [COLORS, ICONS, URL_OK, fill, sleep, tone, CAN_SPEAK, appOpts, CATS, addReminder, seed, SHARED, editMenu, grad, sym, esc, uid, audio];
  NS.defineApp({ id: 'shortcuts', name: '快捷指令', icon: 'shortcuts', titlebar: 'toolbar', w: 720, h: 480,
    render(body) { body.innerHTML = '<div style="padding:60px;text-align:center;color:var(--mx-text-2)">快捷指令</div>'; } });
})();
