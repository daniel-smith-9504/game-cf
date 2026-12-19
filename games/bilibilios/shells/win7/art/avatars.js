/* ===========================================================
   Win7 · 用户头像（自绘：花 / 鱼 / 吉他 / 足球 / 风筝 / 猫）
   NS.avatar(id) → data URL；NS.avatar.ids
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.win7;
  const K = NS.iconKit, lg = K.lg, rg = K.rg, B = true;
  const AV = {
    flower: '<defs>' + rg('bg', 0.5, 0.4, 0.8, [[0, '#a6e47c'], [1, '#2a6418']], B) + rg('pt', 0.5, 0.2, 0.9, [[0, '#ffe39a'], [1, '#f08a1c']], B) + rg('ct', 0.4, 0.4, 0.6, [[0, '#b07024'], [1, '#4a2a08']], B) + '</defs>' +
      '<rect width="64" height="64" fill="url(#bg)"/>' + Array.from({ length: 14 }, (_, i) => '<ellipse cx="32" cy="17" rx="5" ry="13" fill="url(#pt)" stroke="#c8640a" stroke-width=".4" transform="rotate(' + (i * 360 / 14) + ' 32 31)"/>').join('') +
      '<circle cx="32" cy="31" r="8" fill="url(#ct)"/>' + Array.from({ length: 12 }, (_, i) => '<circle cx="' + (32 + Math.cos(i) * 4.5).toFixed(2) + '" cy="' + (31 + Math.sin(i) * 4.5).toFixed(2) + '" r=".8" fill="#e2a03a"/>').join(''),
    fish: '<defs>' + lg('wa', 0, 0, 0, 1, [[0, '#7fd6ff'], [1, '#0b4f9a']], B) + lg('fi', 0, 0, 0, 1, [[0, '#ffc04a'], [1, '#e8580a']], B) + '</defs><rect width="64" height="64" fill="url(#wa)"/>' +
      '<path d="M14 32Q28 14 46 30L56 22L54 32L56 42L46 34Q28 50 14 32Z" fill="url(#fi)" stroke="#a83a00" stroke-width=".8"/><circle cx="22" cy="30" r="2.4" fill="#fff"/><circle cx="22.4" cy="30" r="1.2" fill="#000"/>' +
      '<circle cx="12" cy="18" r="2" fill="none" stroke="#fff" stroke-width=".8" opacity=".7"/><circle cx="16" cy="11" r="1.4" fill="none" stroke="#fff" stroke-width=".8" opacity=".7"/>',
    guitar: '<defs>' + lg('wa', 0, 0, 1, 1, [[0, '#3a3f6e'], [1, '#12142a']], B) + lg('gw', 0, 0, 0, 1, [[0, '#f0a24a'], [1, '#9a4a0a']], B) + '</defs><rect width="64" height="64" fill="url(#wa)"/>' +
      '<path d="M40 6L46 2L50 6L46 12Z" fill="#2b1a0a"/><rect x="34" y="8" width="5" height="30" fill="#5a3a1a" transform="rotate(30 36 24)"/>' +
      '<path d="M18 34Q12 30 14 24Q18 18 24 22Q30 20 34 26Q38 34 32 38Q34 46 26 52Q16 58 10 50Q6 42 18 34Z" fill="url(#gw)" stroke="#5a2a00" stroke-width=".8"/><circle cx="22" cy="38" r="3.2" fill="#2b1a0a"/>',
    ball: '<defs>' + lg('gr', 0, 0, 0, 1, [[0, '#9ee05a'], [1, '#2f7a1c']], B) + rg('bl', 0.38, 0.32, 0.7, [[0, '#ffffff'], [1, '#bfc6cc']], B) + '</defs><rect width="64" height="64" fill="url(#gr)"/>' +
      '<circle cx="32" cy="32" r="20" fill="url(#bl)" stroke="#555" stroke-width=".8"/><path d="M32 23L40 29L37 38L27 38L24 29Z" fill="#222"/><path d="M32 12V23M40 29L50 26M37 38L43 47M27 38L21 47M24 29L14 26" stroke="#333" stroke-width="1.2"/>',
    kite: '<defs>' + lg('sk', 0, 0, 0, 1, [[0, '#4aa3ef'], [1, '#d6f0ff']], B) + '</defs><rect width="64" height="64" fill="url(#sk)"/>' +
      '<path d="M34 6L50 24L34 44L20 24Z" fill="#e8352a"/><path d="M34 6L50 24L34 24Z" fill="#f6c21c"/><path d="M20 24L34 44L34 24Z" fill="#2a7fe0"/><path d="M34 44Q30 52 36 56Q42 60 38 64" stroke="#fff" stroke-width="1" fill="none"/>' +
      '<ellipse cx="14" cy="50" rx="10" ry="4" fill="#fff" opacity=".8"/><ellipse cx="22" cy="48" rx="7" ry="4" fill="#fff" opacity=".8"/>',
    cat: '<defs>' + lg('bg', 0, 0, 0, 1, [[0, '#f6e7c8'], [1, '#d9b98a']], B) + lg('ca', 0, 0, 0, 1, [[0, '#9aa3ad'], [1, '#4d5660']], B) + '</defs><rect width="64" height="64" fill="url(#bg)"/>' +
      '<path d="M16 22L18 8L28 18Q32 17 36 18L46 8L48 22Q54 34 46 46Q32 56 18 46Q10 34 16 22Z" fill="url(#ca)"/>' +
      '<ellipse cx="25" cy="30" rx="3.2" ry="4" fill="#b7e35a"/><ellipse cx="39" cy="30" rx="3.2" ry="4" fill="#b7e35a"/><ellipse cx="25" cy="30" rx="1" ry="3.2" fill="#111"/><ellipse cx="39" cy="30" rx="1" ry="3.2" fill="#111"/>' +
      '<path d="M30 38L34 38L32 40.5Z" fill="#e79aa0"/><path d="M20 39L10 37M20 41L10 42M44 39L54 37M44 41L54 42" stroke="#fff" stroke-width=".7"/>'
  };
  const cache = Object.create(null);
  NS.avatar = function (id) {
    id = AV[id] ? id : 'flower';
    return cache[id] || (cache[id] = OSSim.u.svgUrl('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="128" height="128">' + AV[id] + '</svg>'));
  };
  NS.avatar.ids = Object.keys(AV);
})();
