/* ===========================================================
   macOS 应用 · 强制退出应用程序（⌥⌘⎋）
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.macos;
  const { esc } = OSSim.u;

  NS.defineApp({
    id: 'forcequit', name: '强制退出', icon: 'finder', system: true, launchpad: false, noDock: true, single: true, quitOnClose: true,
    keywords: 'force quit 强制退出应用程序',
    titlebar: 'plain', title: '强制退出应用程序', w: 400, h: 400, minW: 360, minH: 300, maximizable: false, minimizable: false, noFullscreen: true, center: true,
    menus: (api, S) => [{ title: '文件', items: [{ label: '关闭', key: '⌘W', action: () => api.close() }] }],
    render(body, api) {
      const S = api.shell;
      let sel = null;
      body.innerHTML = '<div class="mx-fq"><p>如果应用程序未响应，请从列表中选择其名称并点按"强制退出"。</p><div class="mx-fq-list" tabindex="0"></div>' +
        '<p class="mx-fq-tip">你可以按下 Command + Option + Esc 来打开此窗口。</p><div class="mx-fq-btns"><button class="mx-btn mx-primary" disabled>强制退出</button></div></div>';
      const list = body.querySelector('.mx-fq-list'), btn = body.querySelector('.mx-btn');
      function apps() {
        const out = [];
        S.running.forEach((r, id) => { if (NS.apps[id] && !NS.apps[id].noDock && id !== 'finder') out.push(id); });
        out.sort((a, b) => NS.apps[a].name.localeCompare(NS.apps[b].name, 'zh-CN'));
        out.push('finder');
        return out;
      }
      function paint() {
        const ids = apps();
        if (sel && !ids.includes(sel)) sel = null;
        if (!sel) sel = ids[0];
        list.innerHTML = ids.map(id => '<div class="mx-fq-row' + (id === sel ? ' mx-sel' : '') + '" data-id="' + id + '">' + S.icon(NS.apps[id].icon, 20) + '<span>' + esc(NS.apps[id].name) + '</span></div>').join('');
        btn.disabled = !sel;
        btn.textContent = sel === 'finder' ? '重新开启' : '强制退出';
      }
      list.addEventListener('pointerdown', e => { const r = e.target.closest('[data-id]'); if (r) { sel = r.dataset.id; paint(); } });
      list.addEventListener('dblclick', e => { if (e.target.closest('[data-id]')) go(); });
      btn.addEventListener('click', go);
      async function go() {
        if (!sel) return;
        const def = NS.apps[sel];
        const r = await api.alert({ icon: S.icon(def.icon, 64), title: sel === 'finder' ? '你要重新开启"访达"吗？' : '你要强制"' + def.name + '"退出吗？', message: sel === 'finder' ? '' : '你将丢失所有未存储的更改。', buttons: [sel === 'finder' ? '重新开启' : '强制退出', { label: '取消', cancel: true }] });
        if (r.index !== 0) return;
        if (sel === 'finder') { S.wm.findAll('finder').filter(w => !w.opts.mxPanel).forEach(w => w.close(true)); S.renderDesktop && S.renderDesktop(); }
        else S.quitApp(sel, true);
        paint();
      }
      api.sub('running', paint);
      paint();
    }
  });
})();
