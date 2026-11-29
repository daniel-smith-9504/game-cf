/* ===========================================================
   Android · 天气（Pixel 天气风格：按天气/昼夜变化的背景、逐小时、10 日预报、详情卡片）
   数据为本地生成的模拟数据（按日期稳定）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.android;
  const { h, q, qa, esc, clamp, pad } = OSSim.u;
  const CITIES = [['上海市', 0], ['北京市', 7], ['广州市', 13], ['成都市', 21]];

  NS.defineApp({
    id: 'weather', name: '天气', py: 'tianqi', icon: 'weather', small: 'partly_cloudy_day',
    render(view, api) {
      const { sys, ic } = api;
      let city = api.store.get('city', 0);
      view.innerHTML = '<div class="wx"><div class="wx-bg"></div><div class="wx-scroll scroll"></div></div>';
      const bg = q('.wx-bg', view), sc = q('.wx-scroll', view);
      api.statusBar('light');
      api.on('resume', () => api.statusBar('light'));

      function data(dayOff) {
        const base = sys.weather(dayOff);
        const shift = CITIES[city][1];
        const r = OSSim.u.rng(shift * 97 + (dayOff || 0) * 13 + new Date().getDate());
        const kinds = [['sunny', '晴', 'sunny'], ['partly_cloudy_day', '多云', 'partly'], ['cloud', '阴', 'cloudy'], ['rainy', '小雨', 'rain'], ['thunderstorm', '雷阵雨', 'rain']];
        const k = shift ? kinds[Math.floor(r() * 4)] : [base.icon, base.text, base.kind];
        const dt = shift ? Math.round((r() - .6) * 8) - (city === 1 ? 6 : 0) + (city === 2 ? 6 : 0) : 0;
        return Object.assign({}, base, { icon: k[0], text: k[1], kind: k[2], hi: base.hi + dt, lo: base.lo + dt, temp: base.temp + dt, city: CITIES[city][0], rain: k[2] === 'rain' ? 60 + Math.floor(r() * 35) : Math.floor(r() * 25) });
      }
      function wxIcon(icon, kind, night, cls) {
        if (night && kind === 'sunny') return ic('partly_night', 'wi wi-night ' + (cls || ''));
        return ic(icon, 'wi wi-' + kind + ' ' + (cls || ''));
      }
      function draw() {
        const d = new Date(), w = data(0), hr = d.getHours(), night = hr < 6 || hr >= 18;
        const theme = night ? 'night' : w.kind;
        bg.className = 'wx-bg t-' + theme;
        // 逐小时
        let hours = '';
        for (let i = 0; i < 24; i++) {
          const hh = (hr + i) % 24, nt = hh < 6 || hh >= 18;
          const t = Math.round(w.lo + (w.hi - w.lo) * Math.max(0, Math.sin(Math.PI * (hh - 6) / 14)));
          const pr = w.kind === 'rain' ? 40 + ((i * 17) % 50) : (i * 7) % 20;
          hours += '<div class="wh"><span>' + (i === 0 ? '现在' : pad(hh) + ':00') + '</span>' + wxIcon(w.icon, w.kind, nt) + '<b>' + t + '°</b><small>' + (pr >= 20 ? ic('water_drop', 's16') + pr + '%' : '') + '</small></div>';
        }
        let days = '';
        const all = []; for (let i = 0; i < 10; i++) all.push(data(i));
        const mn = Math.min(...all.map(x => x.lo)), mx = Math.max(...all.map(x => x.hi));
        all.forEach((x, i) => {
          const dd = new Date(); dd.setDate(dd.getDate() + i);
          days += '<div class="wd"><span class="wd-n">' + (i === 0 ? '今天' : i === 1 ? '明天' : OSSim.u.WD_S[dd.getDay()]) + '</span><span class="wd-r">' + (x.rain >= 20 ? ic('water_drop', 's16') + x.rain + '%' : '') + '</span>' + wxIcon(x.icon, x.kind, false) +
            '<span class="wd-lo">' + x.lo + '°</span><span class="wd-bar"><i style="left:' + ((x.lo - mn) / (mx - mn || 1) * 100) + '%;right:' + ((mx - x.hi) / (mx - mn || 1) * 100) + '%"></i></span><span class="wd-hi">' + x.hi + '°</span></div>';
        });
        const aqiT = w.aqi < 50 ? '优' : w.aqi < 100 ? '良' : '轻度污染';
        const sunrise = 6 * 60 + 32, sunset = 17 * 60 + 2, nowM = hr * 60 + d.getMinutes();
        const sp = clamp((nowM - sunrise) / (sunset - sunrise), 0, 1);
        sc.innerHTML =
          '<div class="wx-top"><div class="wx-loc rp" data-x="city">' + ic('location', 's20') + '<span>' + esc(w.city) + '</span>' + ic('arrow_drop_down', 's20') + '</div><button class="m-icbtn rp" data-x="more">' + ic('more_vert') + '</button></div>' +
          '<div class="wx-hero"><div class="wx-now"><div class="wx-t">' + w.temp + '°</div><div class="wx-c">' + esc(w.text) + '</div><div class="wx-hl">最高 ' + w.hi + '° · 最低 ' + w.lo + '°</div><div class="wx-fl">体感温度 ' + (w.temp - 2) + '°</div></div>' + wxIcon(w.icon, w.kind, night, 'wx-big') + '</div>' +
          '<div class="wx-card"><div class="wc-h">' + ic('schedule', 's18') + '逐小时预报</div><div class="wx-hours">' + hours + '</div></div>' +
          '<div class="wx-card"><div class="wc-h">' + ic('calendar_today', 's18') + '10 日预报</div>' + days + '</div>' +
          '<div class="wx-grid">' +
            '<div class="wx-card sm"><div class="wc-h">' + ic('air', 's18') + '空气质量</div><div class="wv">' + w.aqi + '<small> ' + aqiT + '</small></div><div class="aqi-bar"><i style="left:' + Math.min(96, w.aqi / 2) + '%"></i></div><div class="wsub">空气质量令人满意，基本无空气污染。</div></div>' +
            '<div class="wx-card sm"><div class="wc-h">' + ic('sunny', 's18') + '紫外线指数</div><div class="wv">' + w.uv + '<small> ' + (w.uv < 3 ? '低' : w.uv < 6 ? '中等' : '高') + '</small></div><div class="uv-bar"><i style="left:' + (w.uv / 11 * 100) + '%"></i></div><div class="wsub">' + (w.uv < 3 ? '无需防护' : '外出请涂抹防晒霜') + '</div></div>' +
            '<div class="wx-card sm"><div class="wc-h">' + ic('humidity_percentage', 's18') + '湿度</div><div class="wv">' + w.hum + '%</div><div class="wsub">露点 ' + (w.temp - 6) + '°</div><div class="hum"><i style="height:' + w.hum + '%"></i></div></div>' +
            '<div class="wx-card sm"><div class="wc-h">' + ic('air', 's18') + '风</div><div class="wind"><div class="wd-c"><span>北</span><i style="transform:rotate(' + (40 + w.wind * 30) + 'deg)"></i></div><div><div class="wv">' + (w.wind * 4 + 3) + '<small> 公里/时</small></div><div class="wsub">' + w.wind + ' 级 · 东北风</div></div></div></div>' +
            '<div class="wx-card sm"><div class="wc-h">' + ic('wb_twilight', 's18') + '日出和日落</div><svg class="sun" viewBox="0 0 160 70"><path d="M8 64 Q80 -20 152 64" class="arc"/><circle cx="' + (8 + 144 * sp) + '" cy="' + (64 - Math.sin(Math.PI * sp) * 42) + '" r="6" class="dot"/><line x1="0" y1="64" x2="160" y2="64" class="hz"/></svg><div class="wsub">日出 06:32 · 日落 17:02</div></div>' +
            '<div class="wx-card sm"><div class="wc-h">' + ic('compress', 's18') + '气压</div><div class="wv">1,0' + (10 + w.wind) + '<small> 百帕</small></div><div class="wsub">' + (w.kind === 'rain' ? '正在下降' : '保持稳定') + '</div></div>' +
          '</div><div class="wx-foot">模拟天气数据 · 仅供界面演示</div>';
      }
      sc.addEventListener('click', e => {
        const x = e.target.closest('[data-x]'); if (!x) return;
        if (x.dataset.x === 'city') api.dialog({ title: '选择地点', options: CITIES.map((c, i) => ({ label: c[0], value: i })), selected: city }).then(v => { if (v != null) { city = v; api.store.set('city', v); draw(); sc.scrollTop = 0; } });
        else api.menu(x, [{ label: '刷新', icon: 'refresh' }, { label: '单位：°C' }, { label: '设置', icon: 'settings' }]).then(it => { if (it && it.label === '刷新') { draw(); api.toast('已更新：刚刚'); } else if (it) api.toast(it.label); });
      });
      sc.addEventListener('scroll', () => bg.style.filter = 'brightness(' + (1 - Math.min(.25, sc.scrollTop / 1200)) + ')', { passive: true });
      draw();
      const off = sys.on('minute', draw); api.on('destroy', off);
    }
  });
})();
