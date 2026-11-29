/* ===========================================================
   ChromeOS · apps/personalize.js —— 壁纸和样式：内置壁纸 / 我的图片（从文件选取）/ 颜色模式（浅/深/自动）/ 强调色 / 配色风格
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.chromeos;
  const { h, q, qa, esc } = OSSim.u;
  const ic = (n, c) => NS.ic(n, c);

  NS.defineApp({
    id: 'personalization', name: '壁纸和样式', w: 860, h: 600, minW: 520, minH: 380, single: true, keywords: ['wallpaper', 'personalization', '壁纸', '主题', '颜色', '深色', 'style'],
    render(body, api) {
      const S = api.S; let tab = api.opts.tab || 'wall'; const L = S.lib();
      body.classList.add('cr-pz');
      body.innerHTML = '<div class="pz-tabs"><button data-t="wall">壁纸</button><button data-t="style">主题和颜色</button></div><div class="pz-body"></div>';
      const main = q('.pz-body', body);
      const seg = (opts, cur, k) => '<div class="pz-seg">' + opts.map(o => '<button data-k="' + k + '" data-v="' + o[0] + '" class="' + (String(cur) === String(o[0]) ? 'on' : '') + '">' + o[1] + '</button>').join('') + '</div>';
      function mine() { const out = []; [S.paths.pics, S.paths.dl, S.paths.cam].forEach(d => { try { S.fs.list(d).forEach(s => { if (!s.isDir && /^image\//.test(s.mime || '')) { let d2 = ''; try { d2 = S.fs.read(s.path); } catch (e) {} if (/^data:image/.test(d2)) out.push(s); } }); } catch (e) {} }); return out; }
      function drawWall() {
        const cur = S.set.wallpaper, my = mine();
        main.innerHTML = '<div class="pz-h">内置壁纸</div><div class="pz-grid">' + NS.WALLPAPERS.map(w => '<div class="pz-w' + (cur === w.id ? ' on' : '') + '" data-w="' + w.id + '" style="background-image:url(&quot;' + NS.wallUrl(w.id) + '&quot;)"><span>' + w.name + '</span></div>').join('') + '</div>' +
          '<div class="pz-h" style="margin-top:22px">我的图片</div><div class="pz-grid">' + my.map(s => '<div class="pz-w' + (cur === 'file:' + s.path ? ' on' : '') + '" data-w="file:' + esc(s.path) + '" style="background-image:url(&quot;' + S.fs.read(s.path) + '&quot;)"><span>' + esc(s.name) + '</span></div>').join('') + '</div>' +
          '<div style="margin-top:14px"><button class="cr-btn tonal" data-a="pick">' + ic('add_photo_alternate') + '从文件中选择…</button></div>';
      }
      function drawStyle() {
        const s = S.set, seed = S.seed;
        let wallSw = '<div class="pz-row">' + ((S._seedsCache || []).map((sd, i) => { const c = NS.theme.swatch(L, sd, s.variant); return '<button class="pz-sw' + (s.colorMode === 'wallpaper' && (s.seedIdx | 0) === i ? ' on' : '') + '" data-seed="' + i + '"><i style="background:' + c[0] + '"></i><i style="background:' + c[1] + '"></i><i style="background:' + c[2] + '"></i></button>'; }).join('')) + '</div>';
        const basic = '<div class="pz-row">' + NS.theme.BASIC.map(b => { const c = L ? NS.theme.swatch(L, L.argb(b.seed), s.variant) : [b.seed, b.seed, b.seed]; return '<button class="pz-sw' + (s.colorMode === 'basic' && s.basic === b.seed ? ' on' : '') + '" data-basic="' + b.seed + '" title="' + b.name + '"><i style="background:' + c[0] + '"></i><i style="background:' + c[1] + '"></i><i style="background:' + c[2] + '"></i></button>'; }).join('') + '</div>';
        main.innerHTML = '<div class="pz-h">颜色模式</div>' + seg([['light', '浅色'], ['dark', '深色'], ['auto', '自动']], s.theme, 'theme') +
          '<div class="pz-h" style="margin-top:22px">来自壁纸的颜色</div>' + wallSw + '<div class="pz-h">基本颜色</div>' + basic +
          '<div class="pz-h">配色风格</div>' + seg(Object.keys(NS.theme.VARIANTS).map(k => [k, NS.theme.VARIANTS[k]]), s.variant, 'variant');
        void seed;
      }
      async function draw() {
        qa('.pz-tabs button', body).forEach(b => b.classList.toggle('on', b.getAttribute('data-t') === tab));
        if (tab === 'style') { S._seedsCache = await S.wallSeeds(); drawStyle(); } else drawWall();
      }
      body.addEventListener('click', async e => {
        const t = e.target.closest('.pz-tabs button'); if (t) { tab = t.getAttribute('data-t'); draw(); return; }
        const w = e.target.closest('[data-w]'); if (w) { S.setWallpaper(w.getAttribute('data-w')); drawWall(); return; }
        if (e.target.closest('[data-a="pick"]')) { const p = await NS.ui.chooser(S, { mode: 'open', title: '选择壁纸', filter: s => /^image\//.test(s.mime || ''), start: S.paths.pics }); if (p) { S.setWallpaper('file:' + p); drawWall(); } return; }
        const sd = e.target.closest('[data-seed]'); if (sd) { S.set.colorMode = 'wallpaper'; S.set.seedIdx = +sd.getAttribute('data-seed'); S.save(); S.emit('set', 'seedIdx'); await S.applyTheme(); drawStyle(); return; }
        const bs = e.target.closest('[data-basic]'); if (bs) { S.set.basic = bs.getAttribute('data-basic'); S.set.colorMode = 'basic'; S.save(); S.emit('set', 'basic'); await S.applyTheme(); drawStyle(); return; }
        const sg = e.target.closest('[data-k]'); if (sg) { S.setKey(sg.getAttribute('data-k'), sg.getAttribute('data-v')); setTimeout(drawStyle, 60); }
      });
      draw();
    }
  });
})();
