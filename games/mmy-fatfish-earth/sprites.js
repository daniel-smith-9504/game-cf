// 原创人类像素角色；大肥鱼使用 assets/fat-fish.js 中的用户动作表。
(function (root) {
  const palette = { o: '#172b46', b: '#2998ce', d: '#2075ac', h: '#5fc7df', a: '#9ce4df', w: '#fff4d3', p: '#ee9aaf', m: '#ac557b', s: '#f3cc9c', c: '#ed7f72', g: '#5e8ece', n: '#a1c9e5', t: '#675264', y: '#ffdb79', k: '#789467', l: '#b4cc87', r: '#f18b67', q: '#6be2cf', u: '#674899', v: '#f3cb68', e: '#a87552', z: '#e89245' };
  function sheet(w, h) {
    const rows = Array.from({ length: h }, () => Array(w).fill(' '));
    const rect = (x, y, rw, rh, color) => { for (let j = y; j < y + rh; j++) for (let i = x; i < x + rw; i++) if (rows[j] && i >= 0 && i < w) rows[j][i] = color; };
    return { rows, rect };
  }
  function human(type, frame, hit = false) {
    const { rows, rect } = sheet(type === 'rocket' ? 16 : 11, 18), shirt = type === 'rocket' ? 'k' : type === 'guard' ? 'g' : 'c';
    rect(3, 1, 5, 1, 'o'); rect(2, 2, 7, 4, 'o'); rect(3, 2, 5, 4, 's'); rect(6, 3, 1, 1, 'o');
    rect(2, 1, 7, type !== 'civilian' ? 2 : 1, type === 'rocket' ? 'k' : type === 'guard' ? 'g' : 't');
    if(type === 'guard') { rect(2, 0, 6, 1, 'o'); rect(6, 1, 1, 1, 'y'); }
    if(type === 'rocket') { rect(1, 1, 8, 1, 'o'); rect(2, 0, 6, 1, 'l'); rect(1, 6, 3, 7, 'o'); rect(1, 7, 2, 5, 'k'); }
    rect(3, 6, 5, 7, 'o'); rect(4, 6, 3, 6, shirt); rect(4, 12, 3, 1, 'o');
    if(type === 'guard') rect(5, 7, 1, 2, 'y');
    const swing = frame ? 1 : -1;
    if (hit) { rect(1, 3, 2, 7, 'o'); rect(8, 3, 2, 7, 'o'); rect(1, 3, 2, 2, 's'); rect(8, 3, 2, 2, 's'); }
    else { rect(2, 7 + swing, 1, 5, shirt); rect(8, 7 - swing, 1, 5, shirt); rect(1, 11 + swing, 2, 2, 's'); rect(8, 11 - swing, 2, 2, 's'); }
    rect(frame ? 2 : 3, 13, 2, 4, 'o'); rect(frame ? 7 : 6, 13, 2, 4, 'o');
    rect(frame ? 1 : 2, 16, 3, 1, 'o'); rect(frame ? 7 : 6, 16, 3, 1, 'o');
    if (type === 'rocket') {
      // 肩扛火箭筒和红色弹头，朝向由渲染器水平翻转。
      rect(7, 4, 6, 4, 'o'); rect(8, 5, 5, 2, 'l');
      rect(13, 5, 2, 2, 'r'); rect(15, 5, 1, 2, 'y');
      rect(9, 8, 2, 2, 'o'); rect(9, 8, 1, 2, 's');
      rect(3, 10, 5, 2, 'k');
    }
    return { rows: rows.map(row => row.join('')), palette };
  }
  function oceanFish(frame) {
    const { rows, rect } = sheet(18, 10);
    rect(1, 4, 2, 2, 'o'); rect(frame ? 0 : 1, frame ? 2 : 3, 3, 2, 'q'); rect(frame ? 0 : 1, frame ? 6 : 5, 3, 2, 'q');
    rect(3, 2, 11, 6, 'o'); rect(4, 3, 9, 4, 'h'); rect(6, 2, 4, 1, 'q'); rect(6, 7, 4, 1, 'q');
    rect(13, 3, 3, 4, 'o'); rect(14, 4, 2, 2, 'y'); rect(10, 3, 1, 1, 'o'); rect(9, 4, 1, 1, 'w');
    rect(5, 4, 2, 1, 'q'); rect(7, 5, 2, 1, 'q'); rect(4, 6, 3, 1, 'd');
    return { rows: rows.map(row => row.join('')), palette };
  }
  function kobe(frame, hit = false) {
    const { rows, rect } = sheet(14, 20);
    rect(3, 1, 7, 7, 'o'); rect(4, 2, 5, 5, 'e'); rect(8, 4, 1, 1, 'o');
    rect(3, 7, 8, 8, 'o'); rect(4, 8, 6, 6, 'u');
    rect(4, 8, 6, 1, 'v'); rect(4, 12, 6, 1, 'v');
    rect(5, 9, 1, 3, 'v'); rect(7, 9, 2, 1, 'v'); rect(8, 10, 1, 2, 'v');
    rect(3, 14, 8, 2, 'u'); rect(4, 15, 2, 3, 'e'); rect(8, 15, 2, 3, 'e');
    rect(frame ? 2 : 3, 18, 4, 2, 'w'); rect(frame ? 8 : 7, 18, 4, 2, 'w');
    if (hit) { rect(1, 5, 2, 5, 'e'); rect(11, 5, 2, 5, 'e'); }
    else { rect(1, 8 + (frame ? 1 : 0), 2, 5, 'e'); rect(11, 7 - (frame ? 1 : 0), 2, 4, 'e'); }
    rect(11, 3 + (frame ? 1 : 0), 3, 3, 'o'); rect(12, 3 + (frame ? 1 : 0), 2, 2, 'z');
    return { rows: rows.map(row => row.join('')), palette };
  }
  root.FishSprites = {
    humans: {
      civilian: [human('civilian', 0), human('civilian', 1), human('civilian', 0, true)],
      guard: [human('guard', 0), human('guard', 1), human('guard', 0, true)],
      rocket: [human('rocket', 0), human('rocket', 1), human('rocket', 0, true)],
      kobe: [kobe(0), kobe(1), kobe(0, true)]
    },
    oceanFish: [oceanFish(0), oceanFish(1)]
  };
})(typeof window !== 'undefined' ? window : globalThis);
