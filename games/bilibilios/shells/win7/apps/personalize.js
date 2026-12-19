/* ===========================================================
   Win7 · 个性化（控制面板页面）：主题、桌面背景、窗口颜色、屏幕分辨率、桌面图标
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.win7;
  const { esc } = OSSim.u;
  const P = NS.cpPages = NS.cpPages || {};
  const SOLID = ['#1d5aa8', '#3b6ea5', '#0b4c7a', '#2b2b2b', '#5a6b7d', '#3a7a3a', '#7a3a3a', '#6a4a8a', '#c0c0c0', '#008080', '#004040', '#a05a00'];
  const thumbs = {};
  function thumb(id) { if (!thumbs[id]) thumbs[id] = NS.wallpapers.render(id, 192, 120).toDataURL('image/jpeg', 0.85); return thumbs[id]; }
  const wallThumb = w => /^#/.test(w) ? '' : /^C:/i.test(w) ? null : thumb(w);
  function colorOf(t) { const c = NS.COLORS.find(x => x.id === t.color) || NS.COLORS[0]; return { rgb: t.rgb || c.rgb, a: t.a != null ? t.a : c.a, name: t.rgb ? '自定义' : c.name }; }
  const sideMain = () => [['控制面板主页', 'home'], ['更改桌面图标', 'desktopicons'], ['更改鼠标指针'], ['更改帐户图片', 'users'], null, ['另请参阅'], ['显示', 'display'], ['任务栏和「开始」菜单', 'taskbar'], ['轻松访问中心', 'ease']];

  P.personalize = {
    title: '个性化', parent: 'cat-look', icon: 'personalize', side: sideMain,
    render(el, cp) {
      const sys = cp.sys, t = sys.theme();
      const cur = t.custom ? null : t.id;
      const card = (th, basic) => {
        const c = NS.COLORS.find(x => x.id === th.color) || NS.COLORS[0];
        return '<div class="pz-th' + (cur === th.id ? ' sel' : '') + '" data-t="' + th.id + '"><div class="pz-tt" style="background-image:url(' + thumb(th.wall) + ')"><span class="pz-sw" style="background:rgb(' + c.rgb.join(',') + ')"></span><span class="pz-mini' + (basic ? ' basic' : '') + '"></span></div><span>' + esc(th.name) + '</span></div>';
      };
      const my = t.custom ? '<div class="pz-th sel" data-t="custom"><div class="pz-tt" style="background:' + (/^#/.test(t.wall) ? t.wall : 'url(' + (wallThumb(t.wall) || thumb('win7')) + ') center/cover') + '"><span class="pz-sw" style="background:rgb(' + colorOf(t).rgb.join(',') + ')"></span><span class="pz-mini"></span></div><span>未保存的主题</span></div>' : '';
      el.innerHTML = NS.cpHead('更改计算机上的视觉效果和声音', '单击某个主题立即更改桌面背景、窗口颜色、声音和屏幕保护程序。') +
        (NS.pzUndo ? '<div style="padding:0 0 6px"><a class="w7-link pz-undo">撤销上一次主题更改(U)</a></div>' : '') +
        '<div class="pz-box">' + (my ? '<div class="pz-grp">我的主题 (1)</div><div class="pz-grid">' + my + '</div>' : '') +
        '<div class="pz-grp">Aero 主题 (' + NS.THEMES.length + ')</div><div class="pz-grid">' + NS.THEMES.map(th => card(th)).join('') + '</div>' +
        '<div class="pz-grp">基本和高对比度主题 (1)</div><div class="pz-grid">' + card({ id: 'basic', name: 'Windows 7 Basic', wall: 'win7', color: 'sky' }, true) + '</div></div>' +
        '<div class="pz-bar">' +
        '<a class="pz-bi" data-p="background"><span class="pz-bimg" style="background:' + (/^#/.test(t.wall) ? t.wall : 'url(' + (wallThumb(t.wall) || thumb('win7')) + ') center/cover') + '"></span><b>桌面背景</b><small>' + esc(wallName(t.wall)) + '</small></a>' +
        '<a class="pz-bi" data-p="color"><span class="pz-bimg pz-cimg" style="--c:' + colorOf(t).rgb.join(',') + '"></span><b>窗口颜色</b><small>' + esc(colorOf(t).name) + '</small></a>' +
        '<a class="pz-bi" data-p="sound">' + NS.icon('cp-hardware', 48).replace('w7-ico', 'w7-ico pz-bimg') + '<b>声音</b><small>Windows 默认</small></a>' +
        '<a class="pz-bi" data-a="ss">' + NS.icon('control', 48).replace('w7-ico', 'w7-ico pz-bimg') + '<b>屏幕保护程序</b><small>' + ((NS.saverKinds.find(k => k[0] === sys.store.get('saver', 'none')) || [0, '无'])[1].replace('(无)', '无')) + '</small></a></div>';
      el.querySelectorAll('.pz-th').forEach(d => d.addEventListener('click', () => {
        const id = d.getAttribute('data-t');
        if (id === 'custom') return;
        NS.pzUndo = Object.assign({}, sys.theme());
        if (id === 'basic') sys.applyTheme({ id: 'basic', wall: 'win7', color: 'sky', rgb: null, a: null, glass: false, custom: false });
        else { const th = NS.THEMES.find(x => x.id === id); sys.applyTheme({ id, wall: th.wall, color: th.color, rgb: null, a: null, glass: true, custom: false, pos: 'fill' }); }
        cp.refresh();
      }));
      const un = el.querySelector('.pz-undo');
      if (un) un.onclick = () => { const o = NS.pzUndo; NS.pzUndo = null; sys.applyTheme(o); cp.refresh(); };
      el.querySelector('[data-a="ss"]').onclick = () => saver(cp);
    }
  };
  function wallName(w) {
    if (/^#/.test(w)) return '纯色';
    if (/^C:/i.test(w)) return String(w).split('\\').pop();
    const x = NS.wallpapers.list.find(l => l.id === w); return x ? x.name : w;
  }
  function saver(cp) {
    const sys = cp.sys;
    sys.ui.dialog({
      title: '屏幕保护程序设置', owner: cp.win, w: 420,
      render(b, w, done) {
        const cur = sys.store.get('saver', 'none'), wait = sys.store.get('saverWait', 10);
        b.innerHTML = '<div class="w7-dlg w7ui"><div class="pz-ss"><div class="pz-mon"><canvas class="pz-scr" width="170" height="102" style="width:100%;height:100%"></canvas></div>' +
          '<fieldset><legend>屏幕保护程序(S)</legend><select class="sv">' + NS.saverKinds.map(k => '<option value="' + k[0] + '">' + k[1] + '</option>').join('') + '</select> <button class="pv" style="width:90px;min-width:0;display:inline-block">预览(V)</button><br><br>等待(W): <input type="text" class="wt" value="' + wait + '" style="width:40px"> 分钟</fieldset></div>' +
          '<div class="w7-dlg-btns"><button class="default ok">确定</button><button class="no">取消</button><button class="ap">应用(A)</button></div></div>';
        const sel = b.querySelector('.sv'), cv = b.querySelector('.pz-scr'); sel.value = cur;
        let stop = null;
        const show = () => { if (stop) stop(); stop = NS.paintSaver(cv, sel.value); };
        show(); sel.onchange = show;
        w.on && w.on('close', () => stop && stop());
        const save = () => { sys.store.set('saver', sel.value); sys.store.set('saverWait', Math.max(1, parseInt(b.querySelector('.wt').value, 10) || 10)); };
        b.querySelector('.pv').onclick = () => { if (sel.value !== 'none') NS.runSaver(sys, sel.value); };
        b.querySelector('.ap').onclick = save;
        b.querySelector('.ok').onclick = () => { save(); done(true); cp.refresh(); };
        b.querySelector('.no').onclick = () => done(null);
      }
    });
  }

  /* ---------- 桌面背景 ---------- */
  P.background = {
    title: '桌面背景', parent: 'personalize', icon: 'personalize', side: () => [['控制面板主页', 'home']],
    render(el, cp) {
      const sys = cp.sys, orig = sys.theme();
      let pick = orig.wall, pos = orig.pos || 'fill', loc = /^#/.test(pick) ? 'solid' : 'win';
      function draw() {
        const grid = loc === 'solid'
          ? '<div class="pz-grp">纯色</div><div class="pz-wgrid">' + SOLID.map(c => '<div class="pz-w' + (pick === c ? ' sel' : '') + '" data-w="' + c + '"><span style="background:' + c + '"></span></div>').join('') + '</div>'
          : ['Windows 桌面背景', '自然', '风景', '场景'].map(g => {
            const ws = NS.wallpapers.list.filter(w => w.group === g); if (!ws.length) return '';
            return '<div class="pz-grp">' + g + ' (' + ws.length + ')</div><div class="pz-wgrid">' + ws.map(w => '<div class="pz-w' + (pick === w.id ? ' sel' : '') + '" data-w="' + w.id + '" data-tip="' + esc(w.name) + '"><span style="background-image:url(' + thumb(w.id) + ')"></span><i class="pz-chk"></i></div>').join('') + '</div>';
          }).join('') + picsFromLib();
        el.innerHTML = NS.cpHead('选择桌面背景', '单击某个图片使其成为您的桌面背景，或选择多个图片创建一个幻灯片。') +
          '<div class="pz-loc w7ui">图片位置(<u>L</u>): <select class="pz-ls"><option value="win">Windows 桌面背景</option><option value="solid">纯色</option></select> <button class="pz-br">浏览(B)...</button></div>' +
          '<div class="pz-box pz-wbox">' + grid + '</div>' +
          '<div class="pz-pos w7ui">图片位置(<u>P</u>):<br><select class="pz-ps"><option value="fill">填充</option><option value="fit">适应</option><option value="stretch">拉伸</option><option value="tile">平铺</option><option value="center">居中</option></select></div>' +
          NS.cpBtns(['保存修改', '取消']);
        el.querySelector('.pz-ls').value = loc; el.querySelector('.pz-ps').value = pos;
        el.querySelector('.pz-ls').onchange = e => { loc = e.target.value; draw(); };
        el.querySelector('.pz-ps').onchange = e => { pos = e.target.value; sys.applyTheme({ wall: pick, pos }, false); };
        el.querySelectorAll('.pz-w').forEach(d => d.onclick = () => { pick = d.getAttribute('data-w'); sys.applyTheme({ wall: pick, pos }, false); el.querySelectorAll('.pz-w').forEach(x => x.classList.toggle('sel', x === d)); });
        el.querySelector('.pz-br').onclick = () => sys.ui.fileDialog({ mode: 'open', title: '浏览', owner: cp.win, dir: sys.F.P.pubPics + '\\示例图片', filters: [{ name: '图片', ext: ['jpg', 'jpeg', 'png', 'bmp', 'gif'] }] }).then(p => { if (p) { pick = p; sys.applyTheme({ wall: p, pos }, false); draw(); } });
        el.querySelector('.cp-b0').onclick = () => { sys.applyTheme({ wall: pick, pos, custom: true }); cp.go('personalize'); };
        el.querySelector('.cp-b1').onclick = () => { sys.applyTheme(orig, false); cp.go('personalize'); };
      }
      function picsFromLib() {
        const dir = sys.F.P.pubPics + '\\示例图片';
        let files = []; try { files = sys.fs.list(dir).filter(s => /^(jpg|jpeg|png)$/.test(s.ext)); } catch (e) {}
        if (!files.length) return '';
        return '<div class="pz-grp">示例图片 (' + files.length + ')</div><div class="pz-wgrid">' + files.map(s => '<div class="pz-w' + (pick === s.path ? ' sel' : '') + '" data-w="' + esc(s.path) + '" data-tip="' + esc(s.name) + '"><span style="background-image:url(' + sys.fs.read(s.path) + ')"></span></div>').join('') + '</div>';
      }
      draw();
      cp.leave = () => {};
    }
  };

  /* ---------- 窗口颜色和外观 ---------- */
  function rgb2hsl(r, g, b) { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let hh = 0, s = 0; const l = (mx + mn) / 2; if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); hh = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; hh /= 6; } return [hh * 360, s * 100, l * 100]; }
  function hsl2rgb(hh, s, l) { hh /= 360; s /= 100; l /= 100; const f = (p, q, t) => { if (t < 0) t += 1; if (t > 1) t -= 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; }; if (s === 0) return [l, l, l].map(v => Math.round(v * 255)); const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q; return [f(p, q, hh + 1 / 3), f(p, q, hh), f(p, q, hh - 1 / 3)].map(v => Math.round(v * 255)); }
  P.color = {
    title: '窗口颜色和外观', parent: 'personalize', icon: 'personalize', side: () => [['控制面板主页', 'home']],
    render(el, cp) {
      const sys = cp.sys, orig = sys.theme();
      let st = { color: orig.color, rgb: orig.rgb, a: orig.a, glass: orig.glass !== false };
      const cur = () => colorOf(Object.assign({}, orig, st));
      el.innerHTML = NS.cpHead('更改窗口边框、「开始」菜单和任务栏的颜色') +
        '<div class="pz-cols">' + NS.COLORS.map(c => '<div class="pz-col" data-c="' + c.id + '" data-tip="' + c.name + '"><span style="--c:' + c.rgb.join(',') + '"></span></div>').join('') + '</div>' +
        '<div class="pz-cur">当前颜色: <b></b></div>' +
        '<div class="w7ui pz-copts"><div class="field-row"><input type="checkbox" id="gl' + cp.win.id + '"><label for="gl' + cp.win.id + '">启用透明效果(<u>N</u>)</label></div>' +
        '<div class="field-row">颜色浓度(<u>I</u>): <input type="range" class="pz-int" min="5" max="95" style="width:260px"></div>' +
        '<div class="pz-mix"><a class="w7-link pz-tm">▾ 显示颜色混合器(<u>E</u>)</a><div class="pz-mixer" hidden>' +
        '<div class="field-row">色调(<u>H</u>): <input type="range" class="pz-h" min="0" max="359" style="width:260px"></div>' +
        '<div class="field-row">饱和度(<u>S</u>): <input type="range" class="pz-s" min="0" max="100" style="width:260px"></div>' +
        '<div class="field-row">亮度(<u>B</u>): <input type="range" class="pz-l" min="5" max="95" style="width:260px"></div></div></div>' +
        '</div>' + NS.cpBtns(['保存修改', '取消']);
      const q = s => el.querySelector(s);
      function paint() {
        const c = cur();
        mixed = false;
        q('.pz-cur b').textContent = c.name;
        el.querySelectorAll('.pz-col').forEach(d => d.classList.toggle('sel', !st.rgb && d.getAttribute('data-c') === st.color));
        q('#gl' + cp.win.id).checked = st.glass;
        q('.pz-int').value = Math.round(c.a * 100);
        const hsl = rgb2hsl(c.rgb[0], c.rgb[1], c.rgb[2]);
        q('.pz-h').value = Math.round(hsl[0]); q('.pz-s').value = Math.round(hsl[1]); q('.pz-l').value = Math.round(hsl[2]);
        sys.applyTheme(st, false);
      }
      el.querySelectorAll('.pz-col').forEach(d => d.onclick = () => { st.color = d.getAttribute('data-c'); st.rgb = null; st.a = null; paint(); });
      q('#gl' + cp.win.id).onchange = e => { st.glass = e.target.checked; paint(); };
      /* 拖滑块时预览合并到每帧一次（改玻璃颜色会重绘所有窗口，同一帧里多次 input 只算最后一次） */
      let pvRaf = 0;
      const preview = () => { if (!pvRaf) pvRaf = requestAnimationFrame(() => { pvRaf = 0; if (el.isConnected) sys.applyTheme(st, false); }); };
      q('.pz-int').oninput = e => { st.a = +e.target.value / 100; preview(); };
      let mixed = false;
      const mix = () => {
        st.rgb = hsl2rgb(+q('.pz-h').value, +q('.pz-s').value, +q('.pz-l').value);
        if (!mixed) { mixed = true; q('.pz-cur b').textContent = '自定义'; el.querySelectorAll('.pz-col').forEach(d => d.classList.remove('sel')); }
        preview();
      };
      ['.pz-h', '.pz-s', '.pz-l'].forEach(s => q(s).oninput = mix);
      q('.pz-tm').onclick = () => { const m = q('.pz-mixer'); m.hidden = !m.hidden; q('.pz-tm').innerHTML = (m.hidden ? '▾ 显示' : '▴ 隐藏') + '颜色混合器(<u>E</u>)'; };
      q('.cp-b0').onclick = () => { sys.applyTheme(Object.assign({}, st, { custom: true })); cp.go('personalize'); };
      q('.cp-b1').onclick = () => { sys.applyTheme(orig, false); cp.go('personalize'); };
      paint();
    }
  };

  /* ---------- 屏幕分辨率 ---------- */
  P.display = {
    title: '屏幕分辨率', parent: 'cat-look', icon: 'control', side: () => [['控制面板主页', 'home'], ['调整分辨率'], ['校准颜色'], ['更改显示器设置'], ['调整 ClearType 文本']],
    render(el, cp) {
      const sys = cp.sys, s = sys.ctx.screen;
      const res = Math.round(s.w * (window.devicePixelRatio || 1)) + ' × ' + Math.round(s.h * (window.devicePixelRatio || 1));
      el.innerHTML = NS.cpHead('更改显示器的外观') + '<div class="pz-dmon"><div class="pz-mon big"><b>1</b></div><div class="pz-dbtn"><button>检测(C)</button><button>识别(I)</button></div></div>' +
        '<div class="pz-dgrid w7ui"><label>显示器(S):</label><select><option>1. 通用 PnP 监视器</option></select><label>分辨率(R):</label><select><option>' + res + ' (推荐)</option></select>' +
        '<label>方向(O):</label><select><option>横向</option></select></div>' +
        '<p><a class="w7-link">放大或缩小文本和其他项目</a><br><a class="w7-link">我应该选择什么显示器设置?</a></p>' +
        '<p class="cp-sub">逻辑分辨率 ' + s.w + ' × ' + s.h + '，缩放 ' + Math.round(s.scale * 100) + '%（由浏览器窗口大小决定）。</p>' + NS.cpBtns(['确定', '取消', '应用']);
      el.querySelector('.cp-b0').onclick = () => cp.go('cat-look');
      el.querySelector('.cp-b1').onclick = () => cp.go('cat-look');
    }
  };

  /* ---------- 桌面图标设置 ---------- */
  P.desktopicons = {
    title: '桌面图标设置', parent: 'personalize', icon: 'personalize', side: () => [['控制面板主页', 'home']],
    render(el, cp) {
      const sys = cp.sys, o = Object.assign({ special: ['computer', 'user', 'recycle'] }, sys.store.get('desk', {}));
      const list = [['computer', '计算机', 'computer'], ['user', '用户的文件', 'user'], ['network', '网络', 'network'], ['recycle', '回收站', 'recycle-empty'], ['control', '控制面板', 'control']];
      el.innerHTML = NS.cpHead('桌面图标设置') + '<div class="w7ui cp-form"><fieldset><legend>桌面图标</legend><div class="pz-dichk">' +
        list.map(i => '<div class="field-row"><input type="checkbox" id="di' + i[0] + cp.win.id + '" data-k="' + i[0] + '"' + (o.special.indexOf(i[0]) >= 0 ? ' checked' : '') + '><label for="di' + i[0] + cp.win.id + '">' + i[1] + '</label></div>').join('') +
        '</div><div class="pz-dis">' + list.map(i => '<div>' + NS.icon(i[2], 48) + '<span>' + i[1] + '</span></div>').join('') + '</div></fieldset></div>' + NS.cpBtns(['确定', '取消']);
      el.querySelector('.cp-b0').onclick = () => {
        const sp = list.map(i => i[0]).filter(k => el.querySelector('[data-k="' + k + '"]').checked);
        sys.store.set('desk', Object.assign(sys.store.get('desk', {}), { special: sp })); sys.desktop.render(); cp.go('personalize');
      };
      el.querySelector('.cp-b1').onclick = () => cp.go('personalize');
    }
  };

  NS.defineApp({ id: 'personalize', name: '个性化', icon: 'personalize', exe: 'desk.cpl', hidden: true, keywords: '个性化 主题 壁纸 桌面背景 窗口颜色', launch: sys => sys.launch('control', { page: 'personalize' }) });
})();
