/* ===========================================================
   OSSim 共享办公引擎 · 公共工具：清理 HTML、字体表、读取/上传图片、打印
   =========================================================== */
(function () {
  'use strict';
  const O = OSSim.office;
  const IMG_EXT = ['png', 'jpg', 'jpeg', 'gif', 'bmp', 'svg', 'webp'];
  O.IMG_EXT = IMG_EXT;
  O.FONTS = ['宋体', '黑体', '楷体', '仿宋', '微软雅黑', '等线', 'Arial', 'Calibri', 'Times New Roman', 'Georgia', 'Verdana', 'Courier New'];
  O.fontStack = f => '"' + f + '", "Microsoft YaHei", "PingFang SC", "Noto Sans CJK SC", sans-serif';
  /* 清理外来 HTML（粘贴、打开）：去脚本/框架/外部资源/事件属性 */
  O.cleanHtml = function (html) {
    const t = document.createElement('template'); t.innerHTML = html;
    t.content.querySelectorAll('script,iframe,object,embed,link,meta,style,base,frame,frameset,form,input,button,select,textarea').forEach(n => n.remove());
    t.content.querySelectorAll('*').forEach(el => {
      [...el.attributes].forEach(a => {
        const n = a.name.toLowerCase(), v = a.value.trim();
        if (n.startsWith('on') || n === 'contenteditable' || n === 'srcset') el.removeAttribute(a.name);
        else if ((n === 'src' || n === 'href' || n === 'background' || n === 'poster') && !/^(data:|#)/i.test(v)) el.removeAttribute(a.name);
        else if (n === 'style' && /url\s*\(/i.test(v)) el.style.removeProperty('background-image'), el.style.removeProperty('background');
      });
    });
    return t.innerHTML;
  };

  /* 读 VFS 里的图片 → data URL（SVG 文本也能转） */
  O.readImage = function (fs, p) {
    const d = String(fs.read(p) || '');
    if (/^data:image\//.test(d)) return d;
    if (/^\s*<svg[\s>]/i.test(d) || /\.svg$/i.test(p)) return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(d);
    return null;
  };
  O.uploadImage = function () {
    return new Promise(res => {
      const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
      inp.onchange = () => { const f = inp.files[0]; if (!f) return res(null); const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => res(null); r.readAsDataURL(f); };
      inp.click();
    });
  };
  O.pickImage = async function (app) {
    const p = await app.dlg.openFile({ title: '插入图片', exts: IMG_EXT, dir: O.picturesDir(app.fs) });
    if (!p) return null;
    const src = O.readImage(app.fs, p);
    if (!src) app.dlg.alert('无法读取这张图片。');
    return src;
  };
  O.picturesDir = function (fs) {
    const cands = ['Pictures', '图片', 'My Documents\\My Pictures', '我的文档\\图片收藏', 'Documents\\Pictures', 'Photos', '照片'];
    for (const c of cands) { try { const p = fs.norm(c, fs.home); if (fs.isDir(p)) return p; } catch (e) { /* 下一个 */ } }
    return fs.home;
  };

  /* 用隐藏 iframe 调起浏览器自己的打印（脚本已去掉，只有静态内容） */
  O.printHtml = function (html) {
    const f = document.createElement('iframe');
    f.style.cssText = 'position:fixed;width:0;height:0;border:0;left:-9999px';
    f.setAttribute('sandbox', 'allow-modals allow-same-origin');
    f.srcdoc = html.replace(/<script[\s\S]*?<\/script>/gi, '');
    document.body.appendChild(f);
    f.onload = () => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { /* 忽略 */ } setTimeout(() => f.remove(), 1000); };
  };
})();
