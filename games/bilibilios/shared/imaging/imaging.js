/* ===========================================================
   OSSim 共享图片编辑引擎 · imaging.js —— 小加载器
   外壳在 scripts 里只加载本文件；mount() 时再懒加载其余脚本与样式。

   用法：
     OSSim.imaging.mount(container, {
       src,            // 图片 data URL 或同源 URL
       name,           // 文件名（显示用；以 .jpg/.jpeg 结尾时导出 JPEG，否则 PNG）
       skin,           // 'win10' | 'win11' | 'macos' | 'gnome' | 'android'
       dark,           // 深色
       mobile,         // 触屏手机布局
       tools,          // 可选：['crop','adjust','filter','markup'] 的子集，默认全开
       format,         // 可选：强制导出 'image/png' | 'image/jpeg'
       onSave(dataUrl, { copy }) → Promise|void,
       onCancel()
     }) → Promise<{ el, destroy(), dirty(), save(copy), undo(), redo() }>

   文件分工：icons.js 图标 / color.js 调色矩阵与滤镜 / render.js 几何与合成导出 /
   editor.js 编辑器骨架与历史 / ui.js 顶栏、保存、键盘、滑块 / crop.js 裁剪 / adjust.js 调整与滤镜 / markup.js 标注
   内部共享对象挂在 OSSim.imaging._ 上，不新增全局变量。
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim = window.OSSim || {};
  if (OSSim.imaging && OSSim.imaging.mount) return;

  const me = document.currentScript && document.currentScript.src;
  const ownDir = me ? me.replace(/[^/]*$/, '') : '';
  const url = f => OSSim.url ? OSSim.url('shared/imaging/' + f) : ownDir + f;

  const SCRIPTS = ['icons.js', 'color.js', 'render.js', 'ui.js', 'editor.js', 'crop.js', 'adjust.js', 'markup.js'];
  const STYLES = ['imaging.css', 'skins.css', 'mobile.css'];

  function loadScript(src) {
    if (OSSim.u && OSSim.u.loadScript) return OSSim.u.loadScript(src);
    return new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = src; s.async = false; s.onload = () => res(); s.onerror = () => rej(new Error('脚本加载失败: ' + src));
      document.head.appendChild(s);
    });
  }
  function loadCSS(href) {
    if (OSSim.u && OSSim.u.loadCSS) return OSSim.u.loadCSS(href);
    return new Promise((res, rej) => {
      const l = document.createElement('link');
      l.rel = 'stylesheet'; l.href = href; l.onload = () => res(); l.onerror = () => rej(new Error('样式加载失败: ' + href));
      document.head.appendChild(l);
    });
  }

  let ready = null;
  function ensure() {
    if (ready) return ready;
    /* 脚本 async=false：并行下载、按序执行 */
    ready = Promise.all(STYLES.map(f => loadCSS(url(f))).concat(SCRIPTS.map(f => loadScript(url(f)))))
      .catch(err => { ready = null; throw err; });
    return ready;
  }

  OSSim.imaging = {
    _: {},
    preload: ensure,
    mount(container, opts) {
      return ensure().then(() => OSSim.imaging._.createEditor(container, opts || {}));
    }
  };
})();
