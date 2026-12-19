/* ===========================================================
   Android · 设置（第 3 部分：无障碍、安全、位置、紧急、系统、屏幕锁定、导航模式、日期时间）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.android;
  const { h, q, esc } = OSSim.u;

  NS.settingsPages3 = function (H, PAGES) {
    const { api, sys, ui, ic, S, st, list, sub, set, swOf, choose } = H;
    const P = {};

    P.accessibility = () => sub('无障碍', [
      { hd: '显示' },
      { title: '字体大小', sub: () => ({ .9: '小', 1: '默认', 1.12: '大', 1.25: '最大' })[S.fontScale || 1] || '默认', icon: 'text_fields', go: () => PAGES.fontsize() },
      { title: '显示大小', sub: () => ({ .9: '小', 1: '默认', 1.1: '大', 1.2: '最大' })[S.displayScale || 1] || '默认', icon: 'zoom_in', go: () => PAGES.dispsize() },
      { title: '粗体文字', sub: '让屏幕上的文字更粗', icon: 'text_fields', ...swOf('a11yBold') },
      { title: '高对比度文字', sub: '加深文字颜色', icon: 'contrast', ...swOf('a11yContrast') },
      { title: '颜色反转', sub: '把浅色界面变成深色，反之亦然', icon: 'contrast', ...swOf('a11yInvert') },
      { title: '深色主题', sub: '整个系统使用深色配色', icon: 'dark_mode', ...swOf('dark') },
      { title: '夜间模式', sub: '让屏幕偏暖黄色', icon: 'nightlight', ...swOf('night') },
      { hd: '交互' },
      { title: '移除动画', sub: '减少屏幕上的动态效果', icon: 'timer', ...swOf('a11yNoAnim') },
      { title: '显示点按操作', sub: '在屏幕上显示触摸反馈', icon: 'touch_app', ...swOf('showTaps') }
    ]);

    function pinDialog(title, ok) {
      api.dialog({ title, html: '<label class="m-field"><input type="password" inputmode="numeric" maxlength="8" placeholder=" "><label>PIN 码（至少 4 位数字）</label></label>',
        actions: [{ label: '取消' }, { label: '确定', onClick: d => { const v = q('input', d).value; if (!/^\d{4,8}$/.test(v)) { api.toast('PIN 码需要 4 到 8 位数字'); return false; } ok(v); } }] });
    }
    function needVerify(fn) {
      if (!(S.lockType === 'pin' && S.pin)) return fn();
      api.dialog({ title: '请输入当前 PIN 码', html: '<label class="m-field"><input type="password" inputmode="numeric" maxlength="8" placeholder=" "><label>PIN 码</label></label>',
        actions: [{ label: '取消' }, { label: '确定', onClick: d => { if (q('input', d).value !== S.pin) { api.toast('PIN 码不正确'); return false; } fn(); } }] });
    }
    const LOCKS = [['swipe', '滑动'], ['pin', 'PIN 码'], ['none', '无']];
    P.screenlock = () => sub('屏幕锁定', [
      { title: '屏幕锁定', sub: () => (LOCKS.find(x => x[0] === S.lockType) || LOCKS[0])[1], icon: 'lock', onClick: () => needVerify(() => {
        choose('选择屏幕锁定方式', LOCKS.map(x => ({ label: x[1], value: x[0] })), S.lockType, v => {
          if (!v) return;
          if (v === 'pin') pinDialog('设置 PIN 码', pin => { set('pin', pin); set('lockType', 'pin'); api.toast('已设置 PIN 码'); });
          else { set('pin', ''); set('lockType', v); }
        });
      }) },
      { title: '自动锁定', sub: () => S.timeout >= 60 ? S.timeout / 60 + ' 分钟后' : S.timeout + ' 秒后', icon: 'timer', onClick: () => choose('自动锁定', [[15, '15 秒'], [30, '30 秒'], [60, '1 分钟'], [300, '5 分钟'], [600, '10 分钟']].map(x => ({ label: x[1], value: x[0] })), S.timeout, v => v && set('timeout', v)) },
      { title: '在锁定屏幕上显示通知', sub: '锁屏时显示通知内容', icon: 'notifications', ...swOf('lockNotifs') }
    ]);

    P.security = () => sub('安全和隐私', [
      { title: '屏幕锁定', sub: () => S.lockType === 'pin' && S.pin ? 'PIN 码' : S.lockType === 'none' ? '无' : '滑动', icon: 'lock', go: () => PAGES.screenlock() },
      { title: '位置信息', sub: () => S.location ? '已开启' : '已关闭', icon: 'location_on', go: () => PAGES.location() },
      { title: '设备查找', sub: '可在其他设备上找到这部手机', icon: 'lock', onClick: () => api.toast('已开启（本机）') },
      { title: '安全更新', sub: '2026 年 11 月 5 日', icon: 'system_update', onClick: () => { api.toast('正在检查更新…'); setTimeout(() => api.toast('您的系统已是最新版本'), 1200); } },
      { title: '应用权限', sub: '管理应用对相机、位置等的访问', icon: 'apps', go: () => PAGES.allapps() }
    ]);

    P.location = () => sub('位置信息', [
      { title: '使用位置信息', sub: () => S.location ? '已开启' : '已关闭', ...swOf('location') },
      { foot: '关闭后，天气等应用将无法获取您的大致位置。' }
    ]);

    P.emergency = () => sub('安全与紧急情况', [
      { title: '紧急 SOS', sub: '快速按电源键 5 次拨打紧急电话', icon: 'sos', ...swOf('sos') },
      { title: '紧急联系人', sub: () => S.emContact ? S.emContact : '未设置', icon: 'emergency_home', onClick: () => api.dialog({ title: '紧急联系人', html: '<label class="m-field"><input type="text" value="' + esc(S.emContact || '') + '" placeholder=" "><label>姓名和电话</label></label>',
        actions: [{ label: '取消' }, { label: '保存', onClick: d => { set('emContact', q('input', d).value.trim()); } }] }) },
      { title: '医疗信息', sub: () => S.medInfo || '血型、过敏、药物', icon: 'emergency_home', onClick: () => api.dialog({ title: '医疗信息', html: '<label class="m-field"><input type="text" value="' + esc(S.medInfo || '') + '" placeholder=" "><label>例如：O 型血，青霉素过敏</label></label>',
        actions: [{ label: '取消' }, { label: '保存', onClick: d => { set('medInfo', q('input', d).value.trim()); } }] }) }
    ]);

    P.navmode = () => {
      const p = sub('系统导航', [
        { title: '手势导航', sub: () => S.nav === 'touch_app' ? '当前使用 · 从屏幕底部上滑返回主屏幕' : '从屏幕底部上滑返回主屏幕', onClick: () => set('nav', 'touch_app'), icon: 'touch_app' },
        { title: '三按钮导航', sub: () => S.nav !== 'touch_app' ? '当前使用 · 返回、主屏幕、概览三个按钮' : '返回、主屏幕、概览三个按钮', onClick: () => set('nav', 'buttons') }
      ]);
      return p;
    };

    P.datetime = () => sub('日期和时间', [
      { title: '使用 24 小时制', sub: () => S.h24 ? '13:00' : '下午 1:00', ...swOf('h24') },
      { title: '自动设置时间', sub: '使用网络提供的时间', icon: 'schedule', sw: () => true, onSw: () => api.toast('时间由本机时钟提供') },
      { title: '时区', sub: 'GMT+08:00 中国标准时间', icon: 'public', onClick: () => api.toast('时区由浏览器决定') },
      { title: '当前时间', sub: () => OSSim.u.fmtDate ? OSSim.u.fmtDate(new Date(), 'yyyy年M月d日 HH:mm') : new Date().toLocaleString(), icon: 'today' }
    ]);

    P.system = () => sub('系统', [
      { title: '手势', sub: () => S.nav === 'touch_app' ? '手势导航' : '三按钮导航', icon: 'touch_app', go: () => PAGES.navmode() },
      { title: '日期和时间', sub: () => S.h24 ? '24 小时制' : '12 小时制', icon: 'schedule', go: () => PAGES.datetime() },
      { title: '语言', sub: '简体中文（中国）', icon: 'language', onClick: () => api.toast('当前仅提供简体中文') },
      { title: '开发者选项', sub: () => S.devOpts ? '已开启' : '未开启', icon: 'code', hidden: () => !S.devOpts, go: () => PAGES.dev() },
      { title: '重置选项', sub: '恢复出厂设置', icon: 'restart_alt', go: () => PAGES.reset() },
      { title: '重启', sub: '重新启动手机', icon: 'refresh', onClick: () => sys.restart && sys.restart() },
      { title: '关机', sub: '关闭手机', icon: 'power_settings_new', onClick: () => sys.shutdown && sys.shutdown() }
    ]);

    return Object.assign(P, NS.settingsPages4 ? NS.settingsPages4(H, PAGES) : {});
  };
})();
