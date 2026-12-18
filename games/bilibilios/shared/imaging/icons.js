/* OSSim 图片编辑引擎 · icons.js —— 自绘线条图标（24×24，stroke=currentColor） */
(function () {
  'use strict';
  const I = window.OSSim.imaging._;
  const P = {
    crop: '<path d="M6 2v16h16"/><path d="M2 6h16v16"/>',
    adjust: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
    filter: '<circle cx="9" cy="9" r="5.5"/><circle cx="15" cy="9" r="5.5"/><circle cx="12" cy="15" r="5.5"/>',
    markup: '<path d="M4 20l1-4L16 5l3 3L8 19z"/><path d="M14 7l3 3"/><path d="M4 20h16" opacity=".5"/>',
    undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 010 12h-3"/>',
    redo: '<path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 000 12h3"/>',
    compare: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M12 2v20"/><path d="M12 4h7a2 2 0 012 2v12a2 2 0 01-2 2h-7z" fill="currentColor" opacity=".35" stroke="none"/>',
    reset: '<path d="M4 12a8 8 0 108-8 8.2 8.2 0 00-6 2.6"/><path d="M4 3v4h4"/>',
    rotl: '<path d="M8 4L4 8l4 4"/><path d="M4 8h9a6 6 0 016 6v6"/>',
    rotr: '<path d="M16 4l4 4-4 4"/><path d="M20 8h-9a6 6 0 00-6 6v6"/>',
    fliph: '<path d="M12 3v18" stroke-dasharray="2 2"/><path d="M9 6L3 18h6z"/><path d="M15 6l6 12h-6z" fill="currentColor" opacity=".35"/>',
    flipv: '<path d="M3 12h18" stroke-dasharray="2 2"/><path d="M6 9L18 3v6z"/><path d="M6 15l12 6v-6z" fill="currentColor" opacity=".35"/>',
    straight: '<path d="M3 17h18"/><path d="M5 13L19 7"/><path d="M8 17a5 5 0 00-.4-2"/>',
    ratio: '<rect x="3" y="6" width="18" height="12" rx="1.5"/><path d="M7 10v-1h3M17 14v1h-3"/>',
    portrait: '<rect x="6" y="3" width="12" height="18" rx="1.5"/>',
    landscape: '<rect x="3" y="6" width="18" height="12" rx="1.5"/>',
    pen: '<path d="M4 20l1-4L16 5l3 3L8 19z"/><path d="M14 7l3 3"/>',
    hl: '<path d="M6 15l9-11 5 4-9 11z"/><path d="M6 15l-2 5h5l2-1"/><path d="M3 22h18" opacity=".5"/>',
    text: '<path d="M5 6V4h14v2"/><path d="M12 4v16"/><path d="M9 20h6"/>',
    arrow: '<path d="M5 19L19 5"/><path d="M10 5h9v9"/>',
    rect: '<rect x="4" y="6" width="16" height="12" rx="1"/>',
    eraser: '<path d="M8 20l-4-4a1.5 1.5 0 010-2L14 4a1.5 1.5 0 012 0l4 4a1.5 1.5 0 010 2L10 20z"/><path d="M8 10l6 6"/><path d="M10 20h10"/>',
    clear: '<path d="M5 7h14"/><path d="M9 7V4h6v3"/><path d="M7 7l1 13h8l1-13"/>',
    check: '<path d="M4 12l5 5L20 6"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    down: '<path d="M6 9l6 6 6-6"/>',
    save: '<path d="M5 3h11l3 3v15H5z"/><path d="M8 3v5h7V3"/><rect x="8" y="13" width="8" height="6"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 00-1-1H5a1 1 0 00-1 1v10a1 1 0 001 1h3"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    expo: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 21L21 3"/><path d="M6 8h4M8 6v4M14 16h4"/>',
    contrast: '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 010 18z" fill="currentColor"/>',
    hl2: '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 019 9h-9z" fill="currentColor" opacity=".5"/>',
    sh: '<circle cx="12" cy="12" r="9"/><path d="M12 21a9 9 0 01-9-9h9z" fill="currentColor" opacity=".5"/>',
    sat: '<path d="M12 3s6 7 6 11a6 6 0 01-12 0c0-4 6-11 6-11z"/><path d="M9 15a3 3 0 003 3" />',
    temp: '<path d="M10 14V5a2 2 0 014 0v9a4 4 0 11-4 0z"/><path d="M12 9v7"/>',
    vig: '<rect x="3" y="4" width="18" height="16" rx="2"/><ellipse cx="12" cy="12" rx="5.5" ry="4.5"/>'
  };
  I.icon = function (name, size) {
    const s = size || 20;
    return '<svg class="oi-ic" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[name] || '') + '</svg>';
  };
})();
