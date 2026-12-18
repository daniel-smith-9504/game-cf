/* ===========================================================
   OSSim 共享办公引擎 · 文档引擎（命令表 + 菜单/功能区布局）
   查找替换、图片表格、打印预览、导出在 doc3（docTools）里
   =========================================================== */
(function () {
  'use strict';
  const O = OSSim.office, U = OSSim.u;
  const FONTS = ['宋体', '黑体', '楷体', '仿宋', '微软雅黑', '等线', 'Arial', 'Calibri', 'Times New Roman', 'Georgia', 'Verdana', 'Courier New'];
  const SIZES = [8, 9, 10, 10.5, 11, 12, 14, 16, 18, 20, 22, 24, 26, 28, 36, 48, 72];
  const STYLES = [['p', '正文'], ['h1', '标题 1'], ['h2', '标题 2'], ['h3', '标题 3'], ['h4', '标题 4'], ['blockquote', '引用'], ['pre', '代码']];
  const SPACING = [['1', '1.0'], ['1.15', '1.15'], ['1.5', '1.5'], ['2', '2.0'], ['2.5', '2.5'], ['3', '3.0']];
  O.FONTS = FONTS; O.FONT_SIZES = SIZES;
  const fontStack = f => '"' + f + '", "Microsoft YaHei", "PingFang SC", "Noto Sans CJK SC", sans-serif';
  O.fontStack = fontStack;

  O.docExtras = function (ed, app) {
    const T = O.docTools(ed, app);   // doc3.js
    const cs = () => getComputedStyle(ed.anchorEl());
    const curPt = () => Math.round(parseFloat(cs().fontSize) * 0.75 * 2) / 2;
    const tog = (cmd) => ({ state: () => ({ on: ed.q(cmd) }), run: () => ed.exec(cmd) });
    const blockTag = () => { let n = ed.anchorEl(); while (n && n !== ed.flow) { if (/^(P|H\d|BLOCKQUOTE|PRE|LI)$/.test(n.tagName)) return n.tagName.toLowerCase(); n = n.parentNode; } return 'p'; };
    const align = a => ({ state: () => ({ on: ed.q('justify' + a) }), run: () => ed.exec('justify' + a) });
    let painter = null;
    app.listen(ed.flow, 'mouseup', () => {
      if (!painter) return;
      const s = window.getSelection(); if (s.isCollapsed) return;
      const p = painter; painter = null; app.el.classList.remove('ofx-painting');
      ed.change(() => {
        document.execCommand('styleWithCSS', false, true);
        ['bold', 'italic', 'underline', 'strikeThrough'].forEach(k => { if (ed.q(k) !== p[k]) document.execCommand(k); });
        document.execCommand('fontName', false, p.font); document.execCommand('foreColor', false, p.color);
      });
      ed.styleSel('fontSize', p.size + 'pt'); app.refresh();
    });
    const C = {
      undo: { label: '撤销', icon: 'undo', key: 'Ctrl+Z', run: ed.undo, state: () => ({ disabled: !ed.canUndo() }) },
      redo: { label: '恢复', icon: 'redo', key: 'Ctrl+Y / Ctrl+Shift+Z', run: ed.redo, state: () => ({ disabled: !ed.canRedo() }) },
      cut: { label: '剪切', icon: 'cut', run: () => { ed.restoreSel(); document.execCommand('cut'); } },
      copy: { label: '复制', icon: 'copy', run: () => { ed.restoreSel(); document.execCommand('copy'); } },
      paste: { label: '粘贴', icon: 'paste', big: true, run: T.paste },
      painter: { label: '格式刷', icon: 'painter', run: () => {
        if (painter) { painter = null; app.el.classList.remove('ofx-painting'); return; }
        const c = cs(); painter = { bold: ed.q('bold'), italic: ed.q('italic'), underline: ed.q('underline'), strikeThrough: ed.q('strikeThrough'), font: c.fontFamily.split(',')[0].replace(/["']/g, ''), size: curPt(), color: c.color };
        app.el.classList.add('ofx-painting'); app.dlg.toast('选中要套用格式的文字');
      }, state: () => ({ on: !!painter }) },
      font: { label: '字体', type: 'select', width: 118, options: FONTS, run: v => ed.exec('fontName', fontStack(v)), state: () => ({ value: cs().fontFamily.split(',')[0].replace(/["']/g, '').trim() }) },
      size: { label: '字号', type: 'select', width: 54, options: SIZES.map(String), run: v => ed.styleSel('fontSize', v + 'pt'), state: () => ({ value: String(curPt()) }) },
      grow: { label: '增大字号', icon: 'grow', key: 'Ctrl+]', run: () => { const p = curPt(); ed.styleSel('fontSize', (SIZES.find(s => s > p) || p + 4) + 'pt'); } },
      shrink: { label: '减小字号', icon: 'shrink', key: 'Ctrl+[', run: () => { const p = curPt(); ed.styleSel('fontSize', ([...SIZES].reverse().find(s => s < p) || Math.max(1, p - 1)) + 'pt'); } },
      bold: Object.assign({ label: '加粗', icon: 'bold', key: 'Ctrl+B' }, tog('bold')),
      italic: Object.assign({ label: '倾斜', icon: 'italic', key: 'Ctrl+I' }, tog('italic')),
      underline: Object.assign({ label: '下划线', icon: 'underline', key: 'Ctrl+U' }, tog('underline')),
      strike: Object.assign({ label: '删除线', icon: 'strike' }, tog('strikeThrough')),
      sub: Object.assign({ label: '下标', icon: 'sub', key: 'Ctrl+=' }, tog('subscript')),
      sup: Object.assign({ label: '上标', icon: 'sup', key: 'Ctrl+Shift++' }, tog('superscript')),
      fontcolor: { label: '字体颜色', icon: 'fontcolor', type: 'color', def: '#c00000', run: v => ed.exec('foreColor', v || '#000000') },
      highlight: { label: '突出显示', icon: 'highlight', type: 'color', def: '#ffff00', none: '无颜色', run: v => ed.exec('hiliteColor', v || 'transparent') },
      clearfmt: { label: '清除格式', icon: 'clear', run: () => { ed.exec('removeFormat'); ed.exec('unlink'); } },
      case: { label: '更改大小写', icon: 'case', type: 'menu', items: () => [
        { label: '全部大写', run: () => T.caseSel(s => s.toUpperCase()) }, { label: '全部小写', run: () => T.caseSel(s => s.toLowerCase()) },
        { label: '每个单词首字母大写', run: () => T.caseSel(s => s.toLowerCase().replace(/\b[a-z]/g, c => c.toUpperCase())) },
        { label: '切换大小写', run: () => T.caseSel(s => s.replace(/[a-zA-Z]/g, c => c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase())) }] },
      style: { label: '样式', type: 'select', width: 92, options: STYLES, run: v => ed.exec('formatBlock', v), state: () => ({ value: blockTag() === 'li' ? 'p' : blockTag() }) },
      h1: { label: '标题 1', icon: 'heading', run: () => ed.exec('formatBlock', 'h1') },
      alignL: Object.assign({ label: '左对齐', icon: 'alignL', key: 'Ctrl+L' }, align('Left')),
      alignC: Object.assign({ label: '居中', icon: 'alignC', key: 'Ctrl+E' }, align('Center')),
      alignR: Object.assign({ label: '右对齐', icon: 'alignR', key: 'Ctrl+R' }, align('Right')),
      alignJ: Object.assign({ label: '两端对齐', icon: 'alignJ', key: 'Ctrl+J' }, align('Full')),
      bullets: { label: '项目符号', icon: 'bullets', run: () => ed.exec('insertUnorderedList'), state: () => ({ on: ed.q('insertUnorderedList') }) },
      numbers: { label: '编号', icon: 'numbers', run: () => ed.exec('insertOrderedList'), state: () => ({ on: ed.q('insertOrderedList') }) },
      indent: { label: '增加缩进量', icon: 'indent', run: () => T.indent(1) },
      outdent: { label: '减少缩进量', icon: 'outdent', run: () => T.indent(-1) },
      firstline: { label: '首行缩进 2 字符', icon: 'indent', run: () => T.firstLine(), state: () => ({ on: parseFloat(cs().textIndent) > 0 }) },
      linespace: { label: '行距', type: 'select', width: 58, options: SPACING, run: v => ed.change(() => ed.blocks().forEach(b => { b.style.lineHeight = v; })), state: () => { const c = cs(); const lh = parseFloat(c.lineHeight) / parseFloat(c.fontSize); return { value: isNaN(lh) ? '1.15' : String(SPACING.map(s => +s[0]).reduce((a, b) => Math.abs(b - lh) < Math.abs(a - lh) ? b : a)) }; } },
      find: { label: '查找', icon: 'find', key: 'Ctrl+F', run: () => T.find(false) },
      replace: { label: '替换', icon: 'replace', key: 'Ctrl+H', run: () => T.find(true) },
      selectall: { label: '全选', icon: 'selectall', run: () => { ed.flow.focus(); document.execCommand('selectAll'); } },
      table: { label: '表格', icon: 'table', big: true, run: T.insertTable },
      tableops: { label: '表格操作', icon: 'table', type: 'menu', items: () => T.tableMenu() },
      image: { label: '图片', icon: 'image', big: true, type: 'menu', items: () => [{ label: '此设备上的图片…', run: T.imageFromFs }, { label: '从本机上传…', run: T.imageUpload }] },
      pagebreak: { label: '分页符', icon: 'pagebreak', big: true, key: 'Ctrl+Enter', run: () => ed.exec('insertHTML', '<hr class="ofx-pb"><p><br></p>') },
      hr: { label: '水平线', icon: 'hr', run: () => ed.exec('insertHTML', '<hr><p><br></p>') },
      date: { label: '日期和时间', icon: 'date', type: 'menu', items: () => { const d = new Date(); return [U.fmtDate(d, 'YYYY年M月D日'), U.fmtDate(d, 'YYYY/M/D'), U.fmtDate(d, 'YYYY-MM-DD'), U.fmtDate(d, 'YYYY年M月D日 HH:mm'), U.fmtDate(d, 'HH:mm:ss')].map(s => ({ label: s, run: () => ed.exec('insertText', s) })); } },
      symbol: { label: '符号', icon: 'symbol', type: 'menu', items: () => '©®™§¶°±×÷≈≠≤≥∞√∑π→←↑↓★☆●○■□◆◇※【】《》「」—…￥€£'.split('').map(ch => ({ label: ch, run: () => ed.exec('insertText', ch) })) },
      margins: { label: '页边距', icon: 'margins', type: 'menu', items: () => T.marginMenu() },
      orient: { label: '纸张方向', icon: 'orient', type: 'menu', items: () => [['portrait', '纵向'], ['landscape', '横向']].map(o => ({ label: o[1], on: ed.page().orient === o[0], run: () => ed.setPage({ orient: o[0] }) })) },
      pagesize: { label: '纸张大小', icon: 'new', type: 'menu', items: () => Object.keys(O.DOC_SIZES).map(k => ({ label: k + '（' + O.DOC_SIZES[k].join(' × ') + ' 毫米）', on: ed.page().size === k, run: () => ed.setPage({ size: k }) })) },
      wordcount: { label: '字数统计', icon: 'wordcount', run: T.wordCount },
      zoom: { label: '缩放', type: 'select', width: 66, options: [['0.5', '50%'], ['0.75', '75%'], ['1', '100%'], ['1.25', '125%'], ['1.5', '150%'], ['2', '200%']], run: v => ed.setZoom(+v), state: () => ({ value: String(Math.round(ed.getZoom() * 100) / 100) }) },
      zoomin: { label: '放大', icon: 'zoomin', run: () => ed.setZoom(ed.getZoom() + 0.1) },
      zoomout: { label: '缩小', icon: 'zoomout', run: () => ed.setZoom(ed.getZoom() - 0.1) },
      fitwidth: { label: '页宽', icon: 'orient', run: ed.fitWidth },
      zoom100: { label: '100%', icon: 'zoomin', run: () => ed.setZoom(1) },
      exportHtml: { label: '导出为网页 (.html)…', icon: 'html', run: () => app.exportAs('html', 'text/html', T.toHtml) },
      exportTxt: { label: '导出为纯文本 (.txt)…', icon: 'export', run: () => app.exportAs('txt', 'text/plain', () => ed.flow.innerText.replace(/​/g, '')) }
    };
    ed.commands = C;
    ed.printPreview = T.printPreview;
    ed.stats = () => { const c = ed.counts(); return [['页数', c.pages], ['字数', c.words]]; };
    ed.refresh = () => ed.status && ed.status();
    const iwork = app.opts.skin === 'iwork', g = (name, items, extra) => Object.assign({ name, items }, extra);
    ed.ui = {
      file: ['exportHtml', 'exportTxt'],
      tabs: [
        { name: '开始', groups: [g('剪贴板', ['paste', ['cut', 'copy', 'painter']]), g('字体', [['font', 'size', 'grow', 'shrink', 'case', 'clearfmt'], ['bold', 'italic', 'underline', 'strike', 'sub', 'sup', '|', 'highlight', 'fontcolor']], { icons: true }),
          g('段落', [['bullets', 'numbers', '|', 'outdent', 'indent', 'firstline'], ['alignL', 'alignC', 'alignR', 'alignJ', '|', 'linespace']], { icons: true }), g('样式', ['style']), g('编辑', [['find', 'replace', 'selectall']])] },
        { name: '插入', groups: [g('页面', ['pagebreak']), g('表格', ['table']), g('插图', ['image']), g('文本', [['date', 'symbol', 'hr']])] },
        { name: iwork ? '文稿' : '布局', groups: [g('页面设置', ['margins', 'orient', 'pagesize'], { small: false }), g('段落', [['indent', 'outdent', 'linespace']])] },
        { name: '审阅', groups: [g('校对', ['wordcount']), g('表格', ['tableops'])] },
        { name: '视图', groups: [g('缩放', ['zoomin', 'zoomout', 'zoom100', 'fitwidth']), g('打印', ['print'])] }
      ],
      menus: [
        { name: '编辑', items: ['undo', 'redo', '-', 'cut', 'copy', 'paste', '-', 'selectall', 'find', 'replace'] },
        { name: '视图', items: ['zoomin', 'zoomout', 'zoom100', 'fitwidth', '-', 'print'] },
        { name: '插入', items: ['pagebreak', 'table', 'image', '-', 'date', 'symbol', 'hr'] },
        { name: '格式', items: ['bold', 'italic', 'underline', 'strike', 'sub', 'sup', '-', 'fontcolor', 'highlight', 'case', 'clearfmt', '-', 'style', 'bullets', 'numbers', 'linespace', 'firstline', '-', 'margins', 'orient', 'pagesize'] },
        { name: '表格', items: ['table', 'tableops'] },
        { name: '工具', items: ['wordcount', 'painter'] }
      ],
      toolbars: [['new', 'open', 'save', '|', 'print', '|', 'cut', 'copy', 'paste', 'painter', '|', 'undo', 'redo', '|', 'table', 'image', '|', 'find', 'wordcount', 'zoom'],
        ['style', 'font', 'size', '|', 'bold', 'italic', 'underline', 'strike', '|', 'alignL', 'alignC', 'alignR', 'alignJ', 'linespace', '|', 'numbers', 'bullets', 'outdent', 'indent', '|', 'highlight', 'fontcolor', 'clearfmt']],
      gdocsBar: ['undo', 'redo', 'print', 'painter', 'zoom', '|', 'style', '|', 'font', '|', 'size', '|', 'bold', 'italic', 'underline', 'fontcolor', 'highlight', '|', 'image', 'table', '|', 'alignL', 'alignC', 'alignR', 'alignJ', 'linespace', 'numbers', 'bullets', 'outdent', 'indent', 'clearfmt'],
      insert: ['table', 'image', 'pagebreak', 'date', 'symbol'],
      iworkLeft: ['zoom'],
      inspector: [
        { name: '样式', groups: [g('段落样式', ['style']), g('字体', ['font', 'size']), g('字形', ['bold', 'italic', 'underline', 'strike', 'sub', 'sup'], { icons: true }), g('颜色', ['fontcolor', 'highlight', 'clearfmt'], { icons: true })] },
        { name: '布局', groups: [g('对齐', ['alignL', 'alignC', 'alignR', 'alignJ'], { icons: true }), g('缩进', ['outdent', 'indent', 'firstline'], { icons: true }), g('间距', ['linespace']), g('项目符号与列表', ['bullets', 'numbers'], { icons: true })] },
        { name: '文稿', groups: [g('页面', ['pagesize', 'orient', 'margins']), g('统计', ['wordcount']), g('表格', ['tableops'])] }
      ],
      mobile: ['style', 'font', 'size', 'bold', 'italic', 'underline', 'strike', 'fontcolor', 'highlight', 'alignL', 'alignC', 'alignR', 'alignJ', 'bullets', 'numbers', 'outdent', 'indent', 'table', 'image', 'find']
    };
    if (app.opts.skin === 'office2003' || app.opts.skin === 'libre') {
      const defFont = app.opts.skin === 'libre' ? 'Liberation Serif' : '宋体';
      ed.flow.style.setProperty('--ofx-doc-font', fontStack(defFont));
    }
  };
})();
