/* ===========================================================
   iOS · shell/power.js —— 电源键（短按息屏/亮屏，长按"滑动来关机"）、轻点唤醒、音量键 HUD、操作按钮（静音）
   sys.power = { press(), hold(), slideToPowerOff(), sleep(), wake() }   sys.volumeStep(±1)   sys.actionButton()
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;

  NS.power = function (sys) {
    const { ctx, settings, G } = sys;
    const off = sys.layer('off', 'ios-off');
    const pw = sys.layer('power', 'ios-poweroff');
    const hud = sys.layer('hud', 'ios-hud-layer', '<div class="ios-vhud"><div class="vh-track"><i></i><span class="vh-ic"></span></div></div>');
    const vhud = U.q('.ios-vhud', hud);

    /* ---------- 息屏 / 亮屏 ---------- */
    function sleep() {
      if (sys.state.screenOff) return;
      sys.closeOverlays && sys.closeOverlays();
      if (sys.cc && sys.cc.isOpen) sys.cc.close();
      sys.state.screenOff = true;
      off.classList.add('on');
      setTimeout(() => { if (sys.state.screenOff) sys.lock.lock({ noFace: true }); }, 280);
    }
    function wake() {
      if (!sys.state.screenOff) return;
      sys.state.screenOff = false;
      off.classList.remove('on');
      sys.emit('wake');
    }
    off.addEventListener('click', wake); // 轻点唤醒
    sys.wake = wake;

    /* ---------- 滑动来关机 ---------- */
    function slideToPowerOff() {
      if (pw.classList.contains('on')) return;
      sys.closeOverlays && sys.closeOverlays();
      const knob = (id, inner, label, cls) => '<div class="po-slider ' + (cls || '') + '" data-sl="' + id + '"><div class="po-knob">' + inner + '</div><span class="po-label">' + label + '</span></div>';
      pw.innerHTML = '<div class="po-bg"></div>' +
        knob('off', NS.sf('power', { size: 26, color: '#ff3b30', weight: 2.6 }), '滑动来关机', 'po-top') +
        '<div class="po-mid">' + knob('medical', '<span class="po-ast">✱</span>', '医疗急救卡') + knob('sos', '<b>SOS</b>', 'SOS 紧急联络') + '</div>' +
        '<button class="po-cancel"><span>' + NS.sf('xmark', { size: 24, color: '#fff', weight: 2.4 }) + '</span>取消</button>';
      pw.classList.add('on');
      requestAnimationFrame(() => pw.classList.add('in'));
      const close = () => { pw.classList.remove('in'); setTimeout(() => { pw.classList.remove('on'); pw.innerHTML = ''; }, 350); };
      U.q('.po-cancel', pw).addEventListener('click', close);
      U.qa('.po-slider', pw).forEach(sl => {
        const k = U.q('.po-knob', sl), lab = U.q('.po-label', sl), id = sl.getAttribute('data-sl');
        G.pan(k, {
          axis: 'x', threshold: 2,
          move(p) {
            const max = sl.offsetWidth - k.offsetWidth - 8;
            const x = U.clamp(p.dx, 0, max);
            k.style.transform = 'translateX(' + x + 'px)';
            lab.style.opacity = String(1 - x / max * 1.6);
          },
          end(p) {
            const max = sl.offsetWidth - k.offsetWidth - 8;
            if (p.dx >= max * 0.92) {
              k.style.transform = 'translateX(' + max + 'px)';
              if (id === 'off') shutdown();
              else { close(); if (sys.emergency) sys.emergency[id === 'sos' ? 'sos' : 'medical'](); }
              return;
            }
            k.style.transition = 'transform .35s cubic-bezier(.3,1.3,.5,1)'; k.style.transform = '';
            lab.style.opacity = '';
            setTimeout(() => { k.style.transition = ''; }, 360);
          }
        });
      });
    }
    function shutdown() {
      pw.classList.add('po-shutting');
      setTimeout(() => {
        pw.innerHTML = '<div class="po-black">' + NS.spinnerHTML(30, '#8e8e93') + '</div>';
        setTimeout(() => ctx.power('off'), 2200);
      }, 450);
    }

    /* ---------- 音量 ---------- */
    let hudT = null, dragging = false;
    function hideSoon(ms) { clearTimeout(hudT); hudT = setTimeout(() => { if (!dragging) hud.classList.remove('on'); }, ms || 1500); }
    const vFill = U.q('.vh-track i', vhud), vIc = U.q('.vh-ic', vhud);
    let vLv = null;
    function showHud() {
      const v = settings.volume;
      vFill.style.transform = 'scaleY(' + v + ')';   // 只改 transform；拖动时 CSS 去掉过渡（.drag），按键时短过渡
      const lv = v < 0.01 ? 0 : v < 0.34 ? 1 : v < 0.67 ? 2 : 3;
      if (lv !== vLv) { vLv = lv; vIc.innerHTML = NS.glyph(v < 0.01 ? 'speaker-mute' : 'speaker', { size: 18, color: '#fff', level: lv }); }
      hud.classList.add('on');
      hideSoon(1500);
    }
    sys.volumeStep = function (d) {
      if (sys.state.screenOff) return;
      sys.set('volume', U.clamp(Math.round((settings.volume + d / 16) * 16) / 16, 0, 1));
      showHud();
      NS.haptic(4);
    };
    G.pan(vhud, { axis: 'y', threshold: 2,
      start() { this.v0 = settings.volume; this.h = U.q('.vh-track', vhud).offsetHeight || 145; dragging = true; vhud.classList.add('drag'); clearTimeout(hudT); },
      move(p) { sys.setLive('volume', U.clamp(this.v0 - p.dy / this.h, 0, 1)); showHud(); clearTimeout(hudT); },
      end() { dragging = false; vhud.classList.remove('drag'); sys.commit(); hideSoon(1500); },
      cancel() { dragging = false; vhud.classList.remove('drag'); sys.commit(); hideSoon(1500); } });

    /* ---------- 操作按钮：切换静音模式 ---------- */
    sys.actionButton = function () {
      if (sys.state.screenOff) return;
      sys.toggle('silent');
      sys.island.flash(NS.silentFlash ? NS.silentFlash(settings.silent) : { lead: '', trail: settings.silent ? '静音' : '响铃' });
      NS.haptic(15);
    };

    sys.power = {
      press() { if (pw.classList.contains('on')) { pw.querySelector('.po-cancel') && pw.querySelector('.po-cancel').click(); return; } if (sys.state.screenOff) wake(); else sleep(); },
      hold() { if (sys.state.screenOff) wake(); slideToPowerOff(); },
      slideToPowerOff, sleep, wake
    };
    // 桌面浏览器里的键盘快捷键（截图测试与无外框时用）：Alt+P 电源、Alt+↑/↓ 音量
    ctx.listen(window, 'keydown', e => {
      if (!e.altKey) return;
      if (e.key === 'p' || e.key === 'P') { sys.power.press(); e.preventDefault(); }
      else if (e.key === 'ArrowUp') { sys.volumeStep(1); e.preventDefault(); }
      else if (e.key === 'ArrowDown') { sys.volumeStep(-1); e.preventDefault(); }
    });
  };
})();
