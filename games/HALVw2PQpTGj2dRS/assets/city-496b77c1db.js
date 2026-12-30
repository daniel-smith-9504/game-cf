
'use strict';
/* ============================================================
   开场：先选 2.5D 还是 3D，再进标题画面
   两个引擎各包在一个函数里，同一时间只有一个活着；存档、声音两边共用，
   所以玩到一半也能带着整座城换到另一边
   ============================================================ */
const SH = {
  kernel: document.getElementById('kernel').src, store: new Store(), snd: null, cur: null, busy: false, made: {},
  /* 启动某个版本。start = {save, slot} 就直接进那座城 */
  async run(ver, start) {
    if (this.busy) return; this.busy = true; if (this.cur) { this.cur.stop(); this.cur = null; } this.shutPick(); $('#title').classList.remove('hide'); $('#sub').textContent = ''; $('#menu').innerHTML = '<div id="load" class="p">' + (start ? '正在搬到 ' + (ver === '3d' ? '3D' : '2.5D') + ' 版' : '正在点灯') + '</div>'; logoP = .06;
    try { localStorage.setItem('wjdh:ver', ver); } catch (e) { } await sleep(30);
    try { const E = this.made[ver] || (this.made[ver] = ver === '3d' ? engine3d() : engine2d()); this.now = ver; await E.boot(this, start); } catch (e) { console.error(e); } finally { this.busy = false; }
  },
  /* 带着现在这座城换到另一个版本 */
  swap(ver) { const g = G; let start = null; if (g && (g.mode === 'play' || g.mode === 'photo')) { g.autosave(); start = { save: g.serialize(), slot: g.saveSlot || 'auto' }; } return this.run(ver, start); },
  /* 回到选择画面 */
  choose() { if (this.cur) { if (G) G.autosave(); this.cur.stop(); this.cur = null; } this.busy = false; this.pick(); },
  shutPick() { const P = $('#pick'); P.classList.add('hide'); if (this.pk) { this.pk.abort(); this.pk = null; } },
  pick() {
    const P = $('#pick'), AC = this.pk = new AbortController(), sg = { signal: AC.signal }; let last = null; try { last = localStorage.getItem('wjdh:ver'); } catch (e) { } $('#title').classList.add('hide'); P.classList.remove('hide'); relayout();
    const H = $$('.half', P), sel = v => H.forEach(h => h.classList.toggle('on', h.dataset.v === v)), go = v => { if (this.busy) return; sel(v); this.snd || (this.snd = new Sound()); this.snd.boot(); this.run(v); };
    H.forEach(h => { $('.was', h).classList.toggle('hide', h.dataset.v !== last); h.addEventListener('click', () => go(h.dataset.v), sg); h.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') sel(h.dataset.v); }, sg); h.addEventListener('focus', () => sel(h.dataset.v), sg); }); if (!LAY.touch) sel(last || '');
    addEventListener('keydown', e => { const k = e.code; if (k === 'Digit1' || k === 'Numpad1') go('2d'); else if (k === 'Digit2' || k === 'Numpad2') go('3d'); else if (k === 'ArrowLeft' || k === 'ArrowUp') H[0].focus(); else if (k === 'ArrowRight' || k === 'ArrowDown') H[1].focus(); }, sg);
    const lg = this.lg || (this.lg = new Logo($('#plogo'), true)); lg.p = 0; let t0 = 0; const loop = ts => { if (AC.signal.aborted) return; requestAnimationFrame(loop); lg.set(); if (!document.hidden && ts - t0 > 30) { t0 = ts; lg.draw(ts / 1000, 1); } }; requestAnimationFrame(loop);
  }
};
(function () {
  const start = async hot => {
    LAY.want = !!readPref().l; relayout(); try { await Promise.race([document.fonts.load('24px FP', TITLE), sleep(1500)]); } catch (e) { }
    SH.store.init(() => !!G && G.mode !== 'title', () => SH.cur && SH.cur.onStore());
    SH.pick();
  };
  start();
})();
