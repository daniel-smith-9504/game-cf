/* ===========================================================
   Android · 相册（照片网格按日期分组 / 合集 / 大图浏览：滑动切换、收藏、删除、修改滤镜）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.android;
  const { h, q, qa, esc, clamp, fmtDate, fmtBytes } = OSSim.u;
  const ROOT = '/storage/emulated/0';

  function scan(sys) {
    const out = [];
    try {
      sys.fs.walk(ROOT, s => {
        if (s.isDir) return;
        if (!/^(image|video)\//.test(s.mime || '') && !/\.(jpe?g|png|svg|webp|gif|mp4)$/i.test(s.name)) return;
        const d = sys.fs.read(s.path);
        if (!/^data:image/.test(d)) return;
        const m = /(\d{4})(\d{2})(\d{2})[_-](\d{2})(\d{2})(\d{2})/.exec(s.name);
        out.push({ path: s.path, name: s.name, t: m ? new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +m[6]).getTime() : s.mtime, size: s.size, video: /\.mp4$/i.test(s.name), url: d, dir: s.path.split('/').slice(-2, -1)[0] });
      });
    } catch (e) {}
    return out.sort((a, b) => b.t - a.t);
  }
  function dayLabel(t) {
    const d = new Date(t), n = new Date();
    if (d.toDateString() === n.toDateString()) return '今天';
    if (d.toDateString() === new Date(n - 864e5).toDateString()) return '昨天';
    return (d.getFullYear() !== n.getFullYear() ? d.getFullYear() + '年' : '') + (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + OSSim.u.WD_S[d.getDay()];
  }

  NS.defineApp({
    id: 'photos', name: '相册', py: 'xiangce', icon: 'photos', small: 'photo_library.f',
    render(view, api, args) {
      const { sys, ui, ic } = api;
      let tab = 'photos', items = scan(sys);
      const favs = new Set(api.store.get('favs', []));
      view.innerHTML = '<div class="m-page pt with-navbar"><div class="m-topbar"><div class="m-title">相册</div><button class="m-icbtn rp" data-x="search">' + ic('search') + '</button><button class="m-icbtn rp" data-x="me">' + ic('account_circle') + '</button></div>' +
        '<div class="m-body scroll pt-body"></div>' + ui.navbar([{ id: 'photos', label: '照片', icon: 'photo_library', iconF: 'photo_library.f' }, { id: 'albums', label: '合集', icon: 'folder', iconF: 'folder.f' }], tab) + '</div>';
      const body = q('.pt-body', view);
      ui.bindNav(view, id => { tab = id; draw(); });
      const offFs = sys.fs.on ? sys.fs.on('change', () => { items = scan(sys); if (!viewer) draw(); }) : null;
      api.on('destroy', () => { if (typeof offFs === 'function') offFs(); });
      api.on('resume', () => { items = scan(sys); if (!viewer) draw(); });

      function grid(list) {
        let html = '', last = '';
        list.forEach((it, i) => {
          const l = dayLabel(it.t);
          if (l !== last) { html += (last ? '</div>' : '') + '<div class="pt-day">' + l + '</div><div class="pt-grid">'; last = l; }
          html += '<div class="pt-c" data-i="' + items.indexOf(it) + '" style="background-image:url(&quot;' + it.url + '&quot;)">' + (it.video ? '<span class="pt-v">' + ic('play_arrow', 's16') + '</span>' : '') + (favs.has(it.path) ? '<span class="pt-f">' + ic('favorite.f', 's16') + '</span>' : '') + '</div>';
        });
        return html ? html + '</div>' : '<div class="st-empty">' + ic('photo_library', 's48') + '<div>没有照片。用相机拍几张吧！</div></div>';
      }
      function draw() {
        if (tab === 'photos') body.innerHTML = '<div class="pt-mem"><div class="pm-c" style="background-image:url(&quot;' + (items[1] || items[0] || { url: '' }).url + '&quot;)"><span>一年前的今天</span></div><div class="pm-c" style="background-image:url(&quot;' + (items[3] || items[0] || { url: '' }).url + '&quot;)"><span>旅途时光</span></div><div class="pm-c" style="background-image:url(&quot;' + (items[5] || items[0] || { url: '' }).url + '&quot;)"><span>最佳照片</span></div></div>' + grid(items);
        else {
          const albums = [['相机', items.filter(x => x.dir === 'Camera')], ['屏幕截图', items.filter(x => x.dir === 'Screenshots')], ['收藏', items.filter(x => favs.has(x.path))], ['壁纸', items.filter(x => x.dir === '壁纸')], ['下载', items.filter(x => x.dir === 'Download')]];
          body.innerHTML = '<div class="pt-albums">' + albums.map((a, i) => '<div class="pa rp" data-a="' + i + '"><div class="pa-c" style="' + (a[1][0] ? 'background-image:url(&quot;' + a[1][0].url + '&quot;)' : '') + '">' + (a[1][0] ? '' : ic(i === 2 ? 'favorite' : 'image', 's36')) + '</div><b>' + a[0] + '</b><span>' + a[1].length + ' 项</span></div>').join('') + '</div>';
          body._albums = albums;
        }
      }
      body.addEventListener('click', e => {
        const c = e.target.closest('.pt-c'); if (c) { openViewer(+c.dataset.i, c); return; }
        const a = e.target.closest('.pa'); if (a) { const al = body._albums[+a.dataset.a]; albumPage(al[0], al[1]); }
      });
      q('[data-x="search"]', view).addEventListener('click', () => api.toast('搜索：试试“海边”“日落”'));
      q('[data-x="me"]', view).addEventListener('click', () => api.toast('照片仅保存在本机'));
      function albumPage(name, list) {
        const p = ui.page({ title: name, cls: 'pt-album' });
        p.content.innerHTML = grid(list);
        view.appendChild(p); p.classList.add('enter');
        const un = api.onBack(close);
        function close() { un(); p.classList.add('leave'); setTimeout(() => p.remove(), 380); }
        q('[data-act="back"]', p).addEventListener('click', close);
        p.content.addEventListener('click', e => { const c = e.target.closest('.pt-c'); if (c) openViewer(+c.dataset.i, c); });
      }

      /* ---------- 大图浏览 ---------- */
      let viewer = null;
      function openViewer(i, fromEl) {
        if (!items[i]) return;
        let idx = i, chrome = true, zoomed = false;
        const v = h('<div class="pv"><div class="pv-track"></div><div class="pv-top"><button class="m-icbtn rp" data-x="back">' + ic('arrow_back') + '</button><span class="pv-d"></span><button class="m-icbtn rp" data-x="info">' + ic('info') + '</button><button class="m-icbtn rp" data-x="more">' + ic('more_vert') + '</button></div>' +
          '<div class="pv-bot"><button class="pv-b rp" data-x="share">' + ic('share') + '<span>分享</span></button><button class="pv-b rp" data-x="edit">' + ic('tune') + '<span>修改</span></button><button class="pv-b rp" data-x="fav"></button><button class="pv-b rp" data-x="del">' + ic('delete') + '<span>删除</span></button></div></div>');
        view.appendChild(v);
        viewer = v; api.statusBar('light');
        const track = q('.pv-track', v);
        function slide(k) { const it = items[k]; return it ? '<div class="pv-s"><img src="' + it.url + '" draggable="false">' + (it.video ? '<div class="pv-play">' + ic('play_arrow', 's48') + '</div>' : '') + '</div>' : '<div class="pv-s"></div>'; }
        function draw() {
          track.innerHTML = slide(idx - 1) + slide(idx) + slide(idx + 1);
          track.style.transition = 'none'; track.style.transform = 'translateX(-100%)';
          const it = items[idx];
          q('.pv-d', v).textContent = fmtDate(new Date(it.t), 'M月D日 HH:mm');
          q('[data-x="fav"]', v).innerHTML = ic(favs.has(it.path) ? 'favorite.f' : 'favorite') + '<span>收藏</span>';
          q('[data-x="fav"]', v).classList.toggle('on', favs.has(it.path));
          zoomed = false;
        }
        draw();
        if (fromEl) { const r = fromEl.getBoundingClientRect(), vr = v.getBoundingClientRect(); const s = r.width / vr.width; q('.pv-s:nth-child(2) img', v).animate([{ transform: 'translate(' + (r.left + r.width / 2 - vr.left - vr.width / 2) / (vr.width / v.offsetWidth) + 'px,' + (r.top + r.height / 2 - vr.top - vr.height / 2) / (vr.width / v.offsetWidth) + 'px) scale(' + s + ')' }, { transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.05,.7,.1,1)' }); }
        const un = api.onBack(close);
        function close() { un(); viewer = null; api.statusBar('auto'); v.classList.add('out'); setTimeout(() => v.remove(), 250); items = scan(sys); const bt = body.scrollTop; tabDraw(); body.scrollTop = bt; }
        // 横滑切换
        let p0 = null, dx = 0, moved = false;
        track.addEventListener('pointerdown', e => { if (zoomed) return; p0 = sys.pt(e); dx = 0; moved = false; track.style.transition = 'none'; });
        api.listen(window, 'pointermove', e => { if (!p0) return; dx = sys.pt(e).x - p0.x; if (Math.abs(dx) > 6) moved = true; track.style.transform = 'translateX(calc(-100% + ' + dx + 'px))'; });
        api.listen(window, 'pointerup', () => {
          if (!p0) return; p0 = null;
          const w = v.offsetWidth;
          let dir = 0; if (dx < -w * .2 && items[idx + 1]) dir = 1; else if (dx > w * .2 && items[idx - 1]) dir = -1;
          track.style.transition = 'transform .3s cubic-bezier(.2,0,0,1)';
          track.style.transform = 'translateX(' + (-100 - dir * 100) + '%)';
          if (dir) setTimeout(() => { idx += dir; draw(); }, 300);
          else if (!moved) { chrome = !chrome; v.classList.toggle('bare', !chrome); }
        });
        track.addEventListener('dblclick', () => { zoomed = !zoomed; const img = q('.pv-s:nth-child(2) img', v); img.style.transition = 'transform .3s'; img.style.transform = zoomed ? 'scale(2)' : ''; });
        v.addEventListener('click', e => {
          const x = e.target.closest('[data-x]'); if (!x) return;
          const it = items[idx], k = x.dataset.x;
          if (k === 'back') close();
          else if (k === 'fav') { if (favs.has(it.path)) favs.delete(it.path); else favs.add(it.path); api.store.set('favs', [...favs]); draw(); }
          else if (k === 'share') api.sheet(h('<div class="pv-share"><div class="ps-h">分享</div><div class="ps-g">' + [['chat', '信息'], ['bluetooth', '蓝牙'], ['link', '复制链接'], ['devices', '附近分享']].map(s => '<div class="ps-i rp"><span>' + ic(s[0]) + '</span>' + s[1] + '</div>').join('') + '</div></div>'));
          else if (k === 'info') api.dialog({ title: '详细信息', html: '<div class="pv-info"><div>' + ic('calendar_today', 's20') + '<span>' + fmtDate(new Date(it.t), 'YYYY年M月D日 HH:mm') + '</span></div><div>' + ic('image', 's20') + '<span>' + esc(it.name) + '<br><small>' + fmtBytes(it.size) + ' · ' + esc(it.path.replace(ROOT, '内部存储')) + '</small></span></div><div>' + ic('photo_camera', 's20') + '<span>Pixel 9 · f/1.7 · 1/120 · ISO 64（模拟）</span></div></div>', actions: [{ label: '关闭' }] });
          else if (k === 'del') api.dialog({ title: '要删除这张照片吗？', text: '照片会从此设备中永久删除。', actions: [{ label: '取消' }, { label: '删除', value: 'del' }] }).then(r => {
            if (r !== 'del') return;
            try { sys.fs.rm(it.path); } catch (er) {}
            items = scan(sys);
            if (!items.length) { close(); return; }
            idx = Math.min(idx, items.length - 1); draw(); api.snack('已删除 1 张照片');
          });
          else if (k === 'edit') imgEdit(it);
          else if (k === 'more') api.menu(x, [{ label: '设为壁纸', icon: 'wallpaper' }, { label: '幻灯片' }]).then(m => {
            if (m && m.label === '设为壁纸') { sys.set('colorSource', 'wallpaper'); sys.S.wallOption = 0; sys.set('wallpaper', it.url); api.toast('已设为壁纸，系统配色已更新'); }
            else if (m) api.toast('幻灯片（模拟）');
          });
        });
        function imgEdit(it) {
          if (!OSSim.imaging || it.video) return editor(it);
          const host = h('<div class="pe-host" style="position:absolute;left:0;right:0;bottom:0;top:var(--android-sb,44px);z-index:60;background:#fff"></div>');
          view.appendChild(host);
          let ed = null;
          const done = () => { if (ed) { ed.destroy(); ed = null; } host.remove(); };
          OSSim.imaging.mount(host, {
            src: it.url, name: it.name, skin: 'android', mobile: true, dark: false,
            onSave(data, o) {
              const ext = /^data:image\/png/.test(data) ? 'png' : 'jpg', mime = ext === 'png' ? 'image/png' : 'image/jpeg';
              let p = it.path;
              if (o && o.copy) p = it.path.replace(/[^/]+$/, it.name.replace(/(\.\w+)?$/, '_' + Date.now().toString(36) + '.' + ext));
              try { sys.fs.write(p, data, { mime }); } catch (er) { api.snack('保存失败'); return; }
              items = scan(sys); idx = Math.max(0, items.findIndex(x => x.path === p)); draw(); api.snack(o && o.copy ? '已保存副本' : '已保存');
              done();
            },
            onCancel: done
          }).then(e => { ed = e; }).catch(er => { console.error(er); host.remove(); editor(it); });
        }
        function editor(it) {
          const F = [['原图', 'none'], ['鲜艳', 'saturate(1.5) contrast(1.05)'], ['暖色', 'sepia(.25) saturate(1.3) hue-rotate(-8deg)'], ['冷色', 'saturate(1.1) hue-rotate(12deg) brightness(1.03)'], ['黑白', 'grayscale(1) contrast(1.1)'], ['复古', 'sepia(.6) contrast(.9) brightness(1.05)']];
          let sel = 0;
          const box = h('<div class="pe"><div class="pe-h">修改</div><div class="pe-fs">' + F.map((f, i) => '<div class="pe-f rp' + (i ? '' : ' on') + '" data-i="' + i + '"><div style="background-image:url(&quot;' + it.url + '&quot;);filter:' + f[1] + '"></div><span>' + f[0] + '</span></div>').join('') + '</div><div class="pe-act"><button class="m-btn tonal rp" data-y="cancel">取消</button><button class="m-btn rp" data-y="save">保存副本</button></div></div>');
          const sh = api.sheet(box);
          const img = q('.pv-s:nth-child(2) img', v);
          box.addEventListener('click', e => {
            const f = e.target.closest('.pe-f'); if (f) { sel = +f.dataset.i; qa('.pe-f', box).forEach(x => x.classList.toggle('on', x === f)); img.style.filter = F[sel][1]; return; }
            const y = e.target.closest('[data-y]'); if (!y) return;
            if (y.dataset.y === 'save' && sel) {
              const im = new Image(); im.onload = () => {
                const c = document.createElement('canvas'); c.width = im.naturalWidth || 720; c.height = im.naturalHeight || 960;
                const g = c.getContext('2d'); g.filter = F[sel][1]; g.drawImage(im, 0, 0, c.width, c.height);
                const name = it.name.replace(/(\.\w+)$/, '_' + Date.now().toString(36) + '.jpg');
                try { sys.fs.write(it.path.replace(/[^/]+$/, name), c.toDataURL('image/jpeg', .88), { mime: 'image/jpeg' }); } catch (er) {}
                items = scan(sys); idx = 0; draw(); api.snack('已保存副本');
              };
              im.src = it.url;
            }
            img.style.filter = ''; sh.close();
          });
        }
      }
      function tabDraw() { draw(); }
      draw();
      function handle(a) {
        if (!a || !a.open) return;
        items = scan(sys); const i = items.findIndex(x => x.path === a.open);
        if (i >= 0) { if (viewer) viewer.remove(); viewer = null; openViewer(i); }
      }
      handle(args);
      api.on('args', handle);
    }
  });
})();
