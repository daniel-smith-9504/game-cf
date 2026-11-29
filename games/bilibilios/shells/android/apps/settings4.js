/* ===========================================================
   Android · 设置（第 4 部分：关于手机、版本信息、开发者选项、重置）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.android;
  const { h, q, esc } = OSSim.u;

  NS.settingsPages4 = function (H, PAGES) {
    const { api, sys, ui, ic, S, st, list, sub, set, swOf } = H;
    const P = {};
    let taps = 0, tapT = 0;

    P.about = () => sub('关于手机', [
      { title: '设备名称', sub: () => S.deviceName, icon: 'smartphone', onClick: () => api.dialog({ title: '设备名称', html: '<label class="m-field"><input type="text" maxlength="24" value="' + esc(S.deviceName) + '" placeholder=" "><label>名称</label></label>',
        actions: [{ label: '取消' }, { label: '确定', onClick: d => { const v = q('input', d).value.trim(); if (!v) { api.toast('名称不能为空'); return false; } set('deviceName', v); } }] }) },
      { title: 'Android 版本', sub: '15', icon: 'android', go: () => PAGES.version() },
      { title: '电池', sub: () => Math.round(sys.batt.level * 100) + '%', icon: 'battery_full', go: () => PAGES.battery() },
      { title: '存储', sub: '已使用 38 GB / 128 GB', icon: 'pie_chart', go: () => PAGES.storage() },
      { title: '型号', sub: 'BiliBiliOS Pixel 复刻机', icon: 'info' },
      { title: '版本号', sub: () => 'BILIBILIOS.250815.001' + (S.devOpts ? '' : ''), icon: 'info', onClick: () => {
        if (S.devOpts) return api.toast('您已处于开发者模式，无需这么做');
        const now = Date.now(); taps = now - tapT < 1500 ? taps + 1 : 1; tapT = now;
        if (taps >= 7) { taps = 0; set('devOpts', true); api.toast('现在您已处于开发者模式！'); }
        else if (taps >= 3) api.toast('还差 ' + (7 - taps) + ' 步即可进入开发者模式');
      } }
    ]);

    P.version = () => sub('Android 版本', [
      { title: 'Android 版本', sub: '15', icon: 'android' },
      { title: 'Android 安全更新', sub: '2026 年 11 月 5 日', icon: 'security' },
      { title: '基带版本', sub: 'BiliBiliOS-modem-1.0', icon: 'smartphone' },
      { title: '内核版本', sub: '6.1.0-bilibilios #1 SMP', icon: 'settings' },
      { title: '版本号', sub: 'BILIBILIOS.250815.001', icon: 'info' }
    ]);

    P.dev = () => sub('开发者选项', [
      { title: '显示布局边界', sub: '显示剪辑边界、边距等', icon: 'grid_on', ...swOf('layoutBounds') },
      { title: '显示点按操作', sub: '在屏幕上显示点按位置', icon: 'touch_app', ...swOf('showTaps') },
      { title: '窗口动画缩放', sub: () => S.a11yNoAnim ? '关闭动画' : '1x', icon: 'timer', ...swOf('a11yNoAnim') },
      { title: '关闭开发者选项', sub: '从系统菜单中隐藏', icon: 'close', onClick: () => { set('devOpts', false); st.pop(); } }
    ]);

    P.reset = () => sub('重置选项', [
      { title: '重置 Wi-Fi、移动网络和蓝牙', sub: '会重置所有网络设置', icon: 'wifi', onClick: () => api.dialog({ title: '重置网络设置？', text: '将重置 WLAN、移动数据和蓝牙设置。', actions: [{ label: '取消' }, { label: '重置', value: 1 }] }).then(v => {
        if (v) { set('wifi', true); set('bt', false); set('airplane', false); set('wifiNet', ''); set('hotspot', false); set('btDevice', ''); api.toast('网络设置已重置'); } }) },
      { title: '重置应用偏好设置', sub: '应用通知屏蔽会恢复默认', icon: 'apps', onClick: () => api.dialog({ title: '重置应用偏好设置？', text: '将重置通知屏蔽等应用设置，不会删除应用数据。', actions: [{ label: '取消' }, { label: '重置', value: 1 }] }).then(v => {
        if (v) { set('blockedNotif', []); api.toast('应用偏好设置已重置'); } }) },
      { title: '清除所有数据（恢复出厂设置）', sub: '会清除手机上的全部数据', icon: 'close', onClick: () => api.dialog({ title: '要清除所有数据吗？', text: '将删除所有应用数据、文件、照片和设置，并重新启动。此操作无法撤消。', actions: [{ label: '取消' }, { label: '清除所有数据', value: 1, danger: true }] }).then(async v => {
        if (!v) return;
        try { await OSSim.store.wipe('android'); } catch (e) {}
        if (OSSim.storeApps) { try { OSSim.storeApps.installed('android').forEach(id => OSSim.storeApps.uninstall('android', id)); } catch (e) {} }
        try { OSSim.store.ns('android').clear(); } catch (e) {}
        sys.ctx.power('restart');
      }) }
    ]);

    return P;
  };
})();
