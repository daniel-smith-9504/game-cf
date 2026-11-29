/* ===========================================================
   Win7 · 共用对话框：文件夹选项、音量合成器（Windows 安全屏在 shell/boot.js）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.win7;
  const { esc } = OSSim.u;

  NS.exOpts = sys => Object.assign({ details: true, preview: false, nav: true, menubar: false, hidden: false, ext: false }, sys.store.get('exopts', {}));
  NS.folderOptions = function (sys, owner) {
    const o = NS.exOpts(sys);
    return sys.ui.dialog({
      title: '文件夹选项', owner, w: 420,
      render(b, w, done) {
        const id = w.id;
        const row = (k, label, on) => '<div class="field-row"><input type="checkbox" id="fo' + k + id + '"' + (on ? ' checked' : '') + '><label for="fo' + k + id + '">' + label + '</label></div>';
        b.innerHTML = '<div class="w7-dlg w7ui"><div class="w7-dlg-main" style="flex-direction:column;gap:8px;padding:16px 18px"><fieldset><legend>高级设置</legend>' +
          row('h', '显示隐藏的文件、文件夹和驱动器', o.hidden) + row('e', '隐藏已知文件类型的扩展名', !o.ext) + row('n', '显示导航窗格', o.nav) + row('d', '显示细节窗格', o.details) + row('p', '显示预览窗格', o.preview) + row('m', '始终显示菜单', o.menubar) +
          '</fieldset></div><div class="w7-dlg-btns"><button class="default ok">确定</button><button class="no">取消</button><button class="ap">应用(A)</button></div></div>';
        const g = k => b.querySelector('#fo' + k + id).checked;
        const apply = () => { sys.store.set('exopts', Object.assign(NS.exOpts(sys), { hidden: g('h'), ext: !g('e'), nav: g('n'), details: g('d'), preview: g('p'), menubar: g('m') })); sys.emit('exopts'); };
        b.querySelector('.ok').onclick = () => { apply(); done(true); };
        b.querySelector('.ap').onclick = apply;
        b.querySelector('.no').onclick = () => done(null);
      }
    });
  };

  /* 音量合成器：系统音量 + 正在发声的程序 */
  NS.volumeMixer = function (sys) {
    const ex = sys.wm.find('_mixer'); if (ex) { ex.focus(); return; }
    sys.wm.open({
      app: '_mixer', title: '音量合成器 - 扬声器', icon: NS.icon('cp-hardware', 16), w: 300, h: 330, resizable: false, maximizable: false, cls: 'w7-mixer', center: true,
      render(body, win) {
        /* 通道：[分组, 名称, 图标, 取音量, 设音量, 取静音, 设静音]；WMP 通道通过 sys.wmp（WMP 打开时提供）读写 */
        const chans = () => [['设备', '扬声器', 'cp-hardware', () => sys.volume, v => sys.setVolume(v), () => sys.muted, m => sys.setVolume(null, m)]]
          .concat(sys.wmp ? [['应用程序', 'Windows Media Player', 'wmp', () => sys.wmp.vol, v => sys.wmp.set({ vol: v }), () => sys.wmp.muted, m => sys.wmp.set({ muted: m })]] : []);
        const spk = m => '<svg viewBox="0 0 16 16" width="16" height="16"><path d="M1.8 6H4.6L8.4 2.6V13.4L4.6 10H1.8Z" fill="#3a6ea5"/>' + (m ? '<circle cx="12.4" cy="11" r="3.4" fill="#d8261c"/><path d="M10.9 9.5L13.9 12.5M13.9 9.5L10.9 12.5" stroke="#fff"/>' : '<path d="M10.4 5.4Q11.8 8 10.4 10.6M12.2 3.8Q14.8 8 12.2 12.2" stroke="#3a6ea5" stroke-width="1.2" fill="none"/>') + '</svg>';
        const TH = 120;   // 滑轨高度
        let n = -1, drag = -1;
        const place = (col, v) => { const y = (1 - v / 100) * TH; col.querySelector('.mx-k').style.top = y + 'px'; col.querySelector('.mx-f').style.height = (TH - y) + 'px'; col.querySelector('.mx-v').textContent = v; };
        function draw() {
          const cs = chans(); n = cs.length;
          body.innerHTML = '<div class="mx w7ui">' + cs.map((c, i) => '<div class="mx-c" data-i="' + i + '"><div class="mx-h">' + esc(c[0]) + '</div><div class="mx-ic">' + NS.icon(c[2], 32) + '</div><div class="mx-n">' + esc(c[1]) + '</div>' +
            '<div class="mx-t" tabindex="0" role="slider" aria-valuemin="0" aria-valuemax="100"><div class="mx-f"></div><div class="mx-k"></div></div><span class="mx-v"></span>' +
            '<button class="mx-m' + (c[5]() ? ' on' : '') + '" data-tip="静音">' + spk(c[5]()) + '</button></div>').join('') + '</div>';
          body.querySelectorAll('.mx-c').forEach(col => {
            const i = +col.getAttribute('data-i'), t = col.querySelector('.mx-t');
            place(col, chans()[i][3]());
            /* 拖动：只动滑块样式 + 调用设音量（音量本身的存储写入在外壳里已合并） */
            const at = cy => { const r = t.getBoundingClientRect(); return Math.round(Math.max(0, Math.min(1, (r.bottom - cy) / r.height)) * 100); };
            const set = v => { const c = chans()[i]; if (!c) return; c[4](v); place(col, v); };
            OSSim.u.drag(t, { start: e => { drag = i; set(at(e.clientY)); }, move: e => set(at(e.clientY)), end: () => { drag = -1; } });
            t.addEventListener('keydown', e => {
              const c = chans()[i]; if (!c) return;
              const d = { ArrowUp: 2, ArrowRight: 2, ArrowDown: -2, ArrowLeft: -2, PageUp: 20, PageDown: -20 }[e.key];
              if (d) { e.preventDefault(); set(Math.max(0, Math.min(100, c[3]() + d))); }
            });
            col.querySelector('.mx-m').onclick = () => { const c = chans()[i]; if (c) c[6](!c[5]()); sync(); };
          });
        }
        /* 外部变化（托盘、WMP、控制面板）：就地更新数值，不重建（重建会把正在拖的滑块换掉，拖动中断） */
        function sync() {
          const cs = chans();
          if (cs.length !== n) { draw(); return; }
          body.querySelectorAll('.mx-c').forEach((col, i) => {
            const c = cs[i], m = col.querySelector('.mx-m');
            if (i !== drag) place(col, c[3]());
            if (m.classList.contains('on') !== !!c[5]()) { m.classList.toggle('on', !!c[5]()); m.innerHTML = spk(c[5]()); }
          });
        }
        draw();
        const offs = [sys.on('volume', sync), sys.on('wmp', sync), sys.wm.on('open', sync), sys.wm.on('close', () => setTimeout(sync, 0))];
        win.on('close', () => offs.forEach(f => typeof f === 'function' && f()));
      }
    });
  };

  /* Windows 安全屏幕（Ctrl+Alt+Del）：实现在 shell/boot.js 的会话里（与登录/锁定屏共用一层） */
  NS.securityScreen = sys => sys.session.security();
})();
