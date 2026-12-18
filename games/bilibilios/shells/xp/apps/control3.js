/* ===========================================================
   OSSim · Windows XP —— 控制面板小程序（二）：文件夹选项 / 电源选项 / 区域和语言选项 / 辅助功能选项
   每个选项都会真正改变系统行为（见 shell.js / explorer.js 中读取这些设置的地方）
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.xp = OSSim.ns.xp || {};
  NS.apps = NS.apps || {};
  const { q, qa, fmtDate } = OSSim.u;
  const radio = (name, v, cur, label) => '<label><input type="radio" name="' + name + '" value="' + v + '"' + (String(cur) === String(v) ? ' checked' : '') + '>' + label + '</label>';

  /* ================= 文件夹选项 ================= */
  NS.apps.folderopts = NS.dlgDef('folderopts', '文件夹选项', 'folderopts', 380, 430, (body, api) => {
    const S = api.S, st = S.settings;
    const pend = { classicFolders: !!st.classicFolders, newWindow: !!st.newWindow, singleClick: !!st.singleClick, showHidden: !!st.showHidden, showExt: !!st.showExt };
    NS.propSheet(api, ['常规', '查看'], (i, p) => {
      if (i === 0) {
        p.innerHTML = '<fieldset><legend>任务</legend><div class="fo-g">' + radio('fo1', 0, +pend.classicFolders, '在文件夹中显示常见任务(<u>S</u>)') + radio('fo1', 1, +pend.classicFolders, '使用 Windows 传统风格的文件夹(<u>C</u>)') + '</div></fieldset><br>' +
          '<fieldset><legend>浏览文件夹</legend><div class="fo-g">' + radio('fo2', 0, +pend.newWindow, '在同一窗口中打开每个文件夹(<u>M</u>)') + radio('fo2', 1, +pend.newWindow, '在不同窗口中打开不同的文件夹(<u>W</u>)') + '</div></fieldset><br>' +
          '<fieldset><legend>打开项目的方式</legend><div class="fo-g">' + radio('fo3', 1, +pend.singleClick, '通过单击打开项目(指向时选定)(<u>S</u>)') + radio('fo3', 0, +pend.singleClick, '通过双击打开项目(单击时选定)(<u>D</u>)') + '</div></fieldset>' +
          '<div style="text-align:right;margin-top:10px"><button class="xp-btn" data-def>还原为默认值(<u>R</u>)</button></div>';
        const bind = () => {
          pend.classicFolders = q('[name=fo1]:checked', p).value === '1';
          pend.newWindow = q('[name=fo2]:checked', p).value === '1';
          pend.singleClick = q('[name=fo3]:checked', p).value === '1';
        };
        qa('input', p).forEach(x => x.addEventListener('change', bind));
        q('[data-def]', p).addEventListener('click', () => { q('[name=fo1][value="0"]', p).checked = q('[name=fo2][value="0"]', p).checked = q('[name=fo3][value="0"]', p).checked = true; bind(); });
      } else {
        p.innerHTML = '<fieldset><legend>文件夹视图</legend>可以将所有文件夹的视图（例如“详细信息”或“平铺”）恢复为默认设置。<br><br><button class="xp-btn" data-reset>重置所有文件夹(<u>R</u>)</button></fieldset><br>高级设置:<div class="xp-list" style="height:120px;padding:6px;line-height:22px">' +
          '<label><input type="checkbox" data-o="showHidden"' + (pend.showHidden ? ' checked' : '') + '>显示所有文件和文件夹</label><br><label><input type="checkbox" data-o="hideExt"' + (!pend.showExt ? ' checked' : '') + '>隐藏已知文件类型的扩展名</label></div>';
        q('[data-reset]', p).addEventListener('click', async () => { const r = await api.msgbox({ title: '文件夹视图', icon: 'question', text: '此选项会将所有文件夹的视图设置重置为默认值。要继续吗?', buttons: ['是(&Y)', '否(&N)'] }); if (r === 0) { S.set('explorerView', {}); S.em.emit('fsview'); } });
        qa('[data-o]', p).forEach(c => c.addEventListener('change', () => { if (c.getAttribute('data-o') === 'hideExt') pend.showExt = !c.checked; else pend.showHidden = c.checked; }));
      }
    }, () => { Object.assign(S.settings, pend); S.save(); S.refreshDesktop(); S.em.emit('fsview'); });
  });

  /* ================= 电源选项 ================= */
  const TIMES = [[1, '1 分钟之后'], [5, '5 分钟之后'], [10, '10 分钟之后'], [15, '15 分钟之后'], [20, '20 分钟之后'], [30, '30 分钟之后'], [60, '1 小时之后'], [0, '从不']];
  const SCHEMES = { home: ['家用/办公桌', 20, 0], present: ['演示', 0, 0], always: ['一直开着', 20, 0], minimal: ['最少电源管理', 15, 0], max: ['最大电池模式', 5, 20] };
  NS.apps.powercfg = NS.dlgDef('powercfg', '电源选项 属性', 'power', 400, 390, (body, api) => {
    const S = api.S;
    const pend = { powerScheme: S.settings.powerScheme || 'home', monitorOff: S.settings.monitorOff != null ? S.settings.monitorOff : 20, standbyAfter: S.settings.standbyAfter || 0 };
    const sel = (cls, v) => '<select class="' + cls + '">' + TIMES.map(t => '<option value="' + t[0] + '"' + (t[0] === v ? ' selected' : '') + '>' + t[1] + '</option>').join('') + '</select>';
    NS.propSheet(api, ['电源使用方案'], (i, p) => {
      p.innerHTML = '<div style="display:flex;gap:10px;align-items:flex-start">' + NS.ico('power', 32) + '<div>选择最适合这台计算机的电源设置的电源使用方案。注意: 更改下面的设置将修改所选的方案。</div></div><br>' +
        '<fieldset><legend>电源使用方案(<u>W</u>)</legend><select class="ps" style="width:100%">' + Object.keys(SCHEMES).map(k => '<option value="' + k + '"' + (k === pend.powerScheme ? ' selected' : '') + '>' + SCHEMES[k][0] + '</option>').join('') + '</select></fieldset><br>' +
        '<fieldset><legend>家用/办公桌 计算机电源使用方案的设置</legend><div class="pw-g"><span>关闭监视器(<u>M</u>):</span>' + sel('mo', pend.monitorOff) + '<span>系统待机(<u>T</u>):</span>' + sel('sb', pend.standbyAfter) + '</div></fieldset>';
      const mo = q('.mo', p), sb = q('.sb', p);
      q('.ps', p).addEventListener('change', e => { const s = SCHEMES[e.target.value]; pend.powerScheme = e.target.value; pend.monitorOff = s[1]; pend.standbyAfter = s[2]; mo.value = s[1]; sb.value = s[2]; qa('legend', p)[1].textContent = s[0] + ' 计算机电源使用方案的设置'; });
      mo.addEventListener('change', () => { pend.monitorOff = +mo.value; });
      sb.addEventListener('change', () => { pend.standbyAfter = +sb.value; });
      qa('legend', p)[1].textContent = SCHEMES[pend.powerScheme][0] + ' 计算机电源使用方案的设置';
    }, () => { Object.assign(S.settings, pend); S.save(); });
  });

  /* ================= 区域和语言选项 ================= */
  const TFMT = [['H:mm', '时间短格式: H:mm'], ['HH:mm', '时间短格式: HH:mm'], ['A h:mm', '时间短格式: tt h:mm（上午/下午）']];
  const DFMT = [['YYYY-M-D', 'yyyy-M-d'], ['YYYY/MM/DD', 'yyyy/MM/dd'], ['YYYY年M月D日', 'yyyy年M月d日']];
  NS.apps.regional = NS.dlgDef('regional', '区域和语言选项', 'regional', 400, 470, (body, api) => {
    const S = api.S;
    const pend = { timeFmt: S.settings.timeFmt || 'H:mm', dateFmt: S.settings.dateFmt || 'YYYY-M-D' };
    NS.propSheet(api, ['区域选项'], (i, p) => {
      const sample = () => { const d = new Date(); q('.rg-t', p).textContent = fmtDate(d, pend.timeFmt); q('.rg-d', p).textContent = fmtDate(d, pend.dateFmt); q('.rg-l', p).textContent = fmtDate(d, 'YYYY年M月D日 dddd'); };
      p.innerHTML = '<fieldset><legend>标准和格式</legend>此选项影响某些程序如何格式化数字、货币、日期和时间。<div class="dp-row" style="margin-top:8px"><select style="flex:1"><option>中文(中国)</option></select></div>' +
        '<div class="dp-row">时间(<u>T</u>): <select class="rt" style="flex:1">' + TFMT.map(f => '<option value="' + f[0] + '">' + f[1] + '</option>').join('') + '</select></div>' +
        '<div class="dp-row">短日期(<u>S</u>): <select class="rd" style="flex:1">' + DFMT.map(f => '<option value="' + f[0] + '">' + f[1] + '</option>').join('') + '</select></div>' +
        '<div class="rg-s">示例<br>数字: 123,456,789.00<br>货币: ￥123,456,789.00<br>时间: <b class="rg-t"></b><br>短日期: <b class="rg-d"></b><br>长日期: <b class="rg-l"></b></div></fieldset><br>' +
        '<fieldset><legend>位置</legend>为了帮助服务为您提供本地信息，例如新闻和天气，请选择您当前的位置:<div class="dp-row"><select style="flex:1"><option>中国</option></select></div></fieldset>';
      q('.rt', p).value = pend.timeFmt; q('.rd', p).value = pend.dateFmt;
      q('.rt', p).addEventListener('change', e => { pend.timeFmt = e.target.value; sample(); });
      q('.rd', p).addEventListener('change', e => { pend.dateFmt = e.target.value; sample(); });
      sample();
    }, () => { Object.assign(S.settings, pend); S.save(); S.em.emit('settings', 'clock'); });
  });

  /* ================= 辅助功能选项 ================= */
  NS.apps.access = NS.dlgDef('access', '辅助功能选项', 'access', 380, 360, (body, api) => {
    const S = api.S;
    const pend = { highContrast: !!S.settings.highContrast, bigCursor: !!S.settings.bigCursor };
    NS.propSheet(api, ['显示'], (i, p) => {
      p.innerHTML = '<fieldset><legend>高对比度</legend>如果想让 Windows 使用便于阅读的颜色和字体，请选择该选项。<br><br><label><input type="checkbox" class="hc"' + (pend.highContrast ? ' checked' : '') + '>使用高对比度(<u>U</u>)</label></fieldset><br>' +
        '<fieldset><legend>鼠标指针</legend>使用更大的鼠标指针，便于在屏幕上找到它。<br><br><label><input type="checkbox" class="bc"' + (pend.bigCursor ? ' checked' : '') + '>使用大号鼠标指针(<u>L</u>)</label></fieldset>';
      q('.hc', p).addEventListener('change', e => { pend.highContrast = e.target.checked; });
      q('.bc', p).addEventListener('change', e => { pend.bigCursor = e.target.checked; });
    }, () => { Object.assign(S.settings, pend); S.save(); S.applyScheme(); });
  });
})();
