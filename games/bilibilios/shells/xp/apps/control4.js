/* ===========================================================
   OSSim · Windows XP —— 控制面板小程序：鼠标 属性
   指针大小 / 键入时隐藏指针 / 显示指针轨迹 都会真实改变外壳行为（NS.mouseFx 由 shell.js 的 applyScheme 调用）
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.xp = OSSim.ns.xp || {};
  NS.apps = NS.apps || {};
  const { q } = OSSim.u;

  /* 真实效果：在外壳根节点上安装一次监听，之后按 S.settings 开关 */
  NS.mouseFx = function (root, S) {
    root.classList.toggle('xp-hidetyping', !!S.settings.mouseHideTyping);
    if (root.__mouseFx) return;
    root.__mouseFx = true;
    let last = 0;
    root.addEventListener('mousemove', e => {
      root.classList.remove('xp-cur-hidden');
      if (!S.settings.mouseTrail) return;
      const now = performance.now();
      if (now - last < 24) return;
      last = now;
      const d = document.createElement('div');
      d.className = 'xp-mtrail';
      d.style.left = e.clientX + 'px'; d.style.top = e.clientY + 'px';
      document.body.appendChild(d);
      setTimeout(() => d.remove(), 260);
    }, true);
    root.addEventListener('keydown', e => {
      if (!S.settings.mouseHideTyping || e.ctrlKey || e.altKey || e.metaKey) return;
      if (e.key.length === 1 || e.key === 'Backspace' || e.key === 'Enter') root.classList.add('xp-cur-hidden');
    }, true);
  };

  NS.apps.mouseprops = NS.dlgDef('mouseprops', '鼠标 属性', 'mouse', 380, 360, (body, api) => {
    const S = api.S;
    const pend = { bigCursor: !!S.settings.bigCursor, mouseHideTyping: !!S.settings.mouseHideTyping, mouseTrail: !!S.settings.mouseTrail };
    const cb = (cls, on, label) => '<label style="display:block;margin:6px 0"><input type="checkbox" class="' + cls + '"' + (on ? ' checked' : '') + '> ' + label + '</label>';
    NS.propSheet(api, ['指针选项'], (i, p) => {
      p.innerHTML = '<div style="display:flex;gap:12px;align-items:center">' + NS.ico('mouse', 32) + '<span>在这里可以设置鼠标指针的外观和行为。</span></div><br>' +
        '<fieldset><legend>指针大小</legend>' + cb('mo-big', pend.bigCursor, '使用大号鼠标指针(<u>L</u>)') + '</fieldset><br>' +
        '<fieldset><legend>可见性</legend>' + cb('mo-trail', pend.mouseTrail, '显示指针踪迹(<u>D</u>)') + cb('mo-hide', pend.mouseHideTyping, '在打字时隐藏指针(<u>H</u>)') + '</fieldset>';
      q('.mo-big', p).addEventListener('change', e => { pend.bigCursor = e.target.checked; });
      q('.mo-trail', p).addEventListener('change', e => { pend.mouseTrail = e.target.checked; });
      q('.mo-hide', p).addEventListener('change', e => { pend.mouseHideTyping = e.target.checked; });
    }, () => { Object.assign(S.settings, pend); S.save(); S.applyScheme(); });
  });
})();
