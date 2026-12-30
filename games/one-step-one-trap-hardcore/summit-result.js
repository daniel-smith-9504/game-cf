(function (root) {
  'use strict';

  var stages = ['货场 / 矿井', '断桥 / 机械厂', '换乘场 / 门楼'];
  function describe(result) {
    var seconds = Math.floor(result.time);
    var clock = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
    var rows = stages.map(function (name, index) {
      return { name: name, deaths: result.sectionDeaths[index], revives: result.sectionRevives[index] };
    });
    var oldDeaths = result.deaths - result.sectionDeaths.reduce(function (a, b) { return a + b; }, 0);
    if (oldDeaths > 0) rows.push({ name: '旧档累计', deaths: oldDeaths, revives: 0 });
    var revives = result.sectionRevives.reduce(function (a, b) { return a + b; }, 0);
    return { clock: clock, title: revives ? '全程完赛' : result.deaths ? '一路登顶' : '一命登顶', rows: rows, revives: revives };
  }

  function makeCard(result) {
    var card = document.createElement('canvas');
    card.width = 900; card.height = 1080;
    var paint = card.getContext('2d'), info = describe(result);
    function text(value, x, y, size, color, bold) {
      paint.font = (bold ? '700 ' : '') + size + 'px system-ui, "Microsoft YaHei", sans-serif';
      paint.fillStyle = color;
      paint.fillText(value, x, y);
    }
    paint.fillStyle = '#f7f5e9'; paint.fillRect(0, 0, 900, 1080);
    paint.fillStyle = '#154951'; paint.fillRect(0, 0, 900, 335);
    paint.fillStyle = '#22616d';
    paint.beginPath(); paint.moveTo(470, 335); paint.lineTo(635, 96);
    paint.lineTo(720, 195); paint.lineTo(797, 92); paint.lineTo(900, 248);
    paint.lineTo(900, 335); paint.closePath(); paint.fill();
    paint.fillStyle = '#d4eacd';
    paint.beginPath(); paint.moveTo(605, 140); paint.lineTo(635, 96); paint.lineTo(674, 141);
    paint.lineTo(649, 133); paint.lineTo(636, 147); paint.lineTo(623, 135); paint.closePath(); paint.fill();
    text('一步一坑 · 变态版', 62, 78, 29, '#cde7de', true);
    text('雪顶通关', 60, 185, 81, '#ffffff', true);
    text('六个区域   ·   120 / 120 处挑战', 64, 241, 30, '#e7edba', true);
    text(info.title, 64, 296, 30, '#facc79', true);
    [['通关用时', info.clock], ['死亡次数', String(result.deaths)], ['复活次数', String(info.revives)]].forEach(function (pair, index) {
      var x = [64, 376, 641][index];
      text(pair[0], x, 412, 28, '#385453', true);
      text(pair[1], x, 495, 63, index === 1 ? '#a4482f' : '#18535a', true);
    });
    paint.fillStyle = '#d9e4d6'; paint.fillRect(64, 542, 772, 2);
    text('登顶路线', 64, 608, 34, '#224746', true);
    text('死亡    复活', 655, 608, 24, '#59726b', true);
    info.rows.forEach(function (row, i) {
      var y = 691 + i * 80;
      paint.fillStyle = i % 2 ? '#edf1e4' : '#e1eae0';
      paint.fillRect(64, y - 42, 772, 61);
      text(row.name, 86, y, 28, '#284548', true);
      text(String(row.deaths), 668, y, 26, '#a4482f', true);
      text(String(row.revives), 769, y, 26, '#215a58', true);
    });
    text('第 120 处 · 真门已开', 64, 1032, 26, '#3d665e', true);
    return card;
  }

  function share(result) { return root.RageToy.saveCard(makeCard(result)); }
  root.RageSummitResult = { describe: describe, share: share };
}(window));
