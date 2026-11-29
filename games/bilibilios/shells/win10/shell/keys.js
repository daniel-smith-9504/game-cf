/* ===========================================================
   Win10 · 系统快捷键  NS.mkKeys(sys)
   · Win 单独按下再松开 = 开始菜单（按住 Win 再按别的键算组合键，不弹开始菜单；Win+E、Win+X 在 start.js）
   · Alt+F4 关闭当前窗口；没有窗口时弹出"关闭 Windows"对话框（切换用户/注销/睡眠/关机/重启）
   · Win+D 显示桌面（再按恢复）
   真实键盘和触屏快捷键面板发来的合成按键（KeyboardEvent，isTrusted=false）走同一套逻辑
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.win10;

  NS.mkKeys = function (sys) {
    const { wm } = sys, ui = sys.ui;
    const ready = () => !sys.session || sys.session.state === 'desktop';

    /* ---------- 关闭 Windows ---------- */
    let shutDlg = false;
    const OPTS = [['switch', '切换用户', '在不关闭应用的情况下切换用户。'], ['signout', '注销', '关闭所有应用并注销。'], ['sleep', '睡眠', '电脑保持开启，但耗电量低。应用保持打开状态，这样在电脑唤醒后，你可以立即回到离开时的状态。'],
      ['off', '关机', '关闭所有应用，然后关闭电脑。'], ['restart', '重启', '关闭所有应用，关闭电脑，然后再重新打开电脑。']];
    function shutdownDialog() {
      if (shutDlg) return; shutDlg = true;
      ui.dialog({
        title: '关闭 Windows', w: 420, h: 248, autoHeight: false, cls: 'w10-shutdlg',
        render(body, win, done) {
          body.innerHTML = '<div class="w10-dlg"><div class="sd-ban">' + NS.logo(34, '#fff') + '<span>Windows 10</span></div><div class="w10-dlg-main col"><label>希望计算机做什么(<u>W</u>)?</label>' +
            '<select class="w10-select sd-sel">' + OPTS.map(o => '<option value="' + o[0] + '"' + (o[0] === 'off' ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select><div class="sd-desc"></div></div>' +
            '<div class="w10-dlg-btns"><button class="w10-btn default" data-b="ok">确定</button><button class="w10-btn" data-b="cancel">取消</button></div></div>';
          const s = body.querySelector('.sd-sel'), d = body.querySelector('.sd-desc');
          const upd = () => { d.textContent = OPTS.find(o => o[0] === s.value)[2]; };
          s.onchange = upd; upd();
          body.querySelector('[data-b=ok]').onclick = () => done(s.value);
          body.querySelector('[data-b=cancel]').onclick = () => done(null);
          body.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') { e.preventDefault(); done(s.value); } else if (e.key === 'Escape') { e.stopPropagation(); done(null); } });
          setTimeout(() => s.focus(), 40);
        }
      }).then(v => {
        shutDlg = false;
        const S = sys.session; if (!v || !S) return;
        if (v === 'switch') S.lock(); else if (v === 'signout') S.signOut(); else if (v === 'sleep') S.sleep(); else S.shutdown(v);
      });
    }
    function altF4() {
      const a = wm.active();
      if (a && a.state !== 'min' && wm.list().indexOf(a) >= 0 && !a.el.classList.contains('w10-offdesk')) { a.close(); return; }
      shutdownDialog();
    }

    /* ---------- 键盘 ---------- */
    let winAlone = false;
    sys.ctx.listen(document, 'keydown', e => {
      if (e.key === 'Meta') { if (!e.repeat) winAlone = true; return; }
      if (e.metaKey) winAlone = false;
      if (!ready()) return;
      if (e.altKey && !e.ctrlKey && !e.metaKey && e.key === 'F4') { e.preventDefault(); e.stopPropagation(); altF4(); return; }
      if (e.metaKey && !e.ctrlKey && !e.altKey && (e.key === 'd' || e.key === 'D')) {
        e.preventDefault(); e.stopPropagation();
        sys.ui.closeMenus(); sys.start && sys.start.close(); sys.action && sys.action.close(); sys.flyouts && sys.flyouts.close();
        wm.toggleDesktop();
      }
    }, true);
    sys.ctx.listen(document, 'keyup', e => {
      if (e.key !== 'Meta') return;
      const alone = winAlone; winAlone = false;
      if (alone && ready() && sys.start) { e.preventDefault(); sys.start.toggle(); }
    }, true);
    sys.ctx.listen(window, 'blur', () => { winAlone = false; });
    return { shutdownDialog };
  };
})();
