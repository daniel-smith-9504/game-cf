/* ============================================================================
 * 雷达暗影：1980→2026  |  js/dossier.js
 * 1200x675 MIL-SPEC Classified After-Action Battle Dossier PNG Exporter
 * Includes 史图馆 2-Line Historical Declassification Note
 * Zero Unicode Emojis — 100% Vector Precision & Satellite Relief Mini-Map
 * ============================================================================ */
(function (root) {
  'use strict';

  var HexGrid = root.HexGrid;

  function drawChamferRect(ctx, x, y, w, h, cut) {
    ctx.beginPath();
    ctx.moveTo(x + cut, y);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x + w, y + h - cut);
    ctx.lineTo(x + w - cut, y + h);
    ctx.lineTo(x, y + h);
    ctx.lineTo(x, y + cut);
    ctx.closePath();
  }

  function generateDossierDataURL(engine) {
    var W = 1200;
    var H = 675;
    var canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext('2d');
    var summary = engine.getDebriefSummary();

    // 1. Matte Gunmetal-Obsidian Chassis Background
    ctx.fillStyle = '#080c10';
    ctx.fillRect(0, 0, W, H);

    // Subtle tactical graticule grid
    ctx.strokeStyle = 'rgba(91, 198, 255, 0.045)';
    ctx.lineWidth = 1;
    for (var x = 0; x < W; x += 32) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (var y = 0; y < H; y += 32) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }

    // Outer chamfered MIL-SPEC border
    drawChamferRect(ctx, 14, 14, W - 28, H - 28, 18);
    ctx.fillStyle = '#0f151b';
    ctx.fill();
    ctx.strokeStyle = 'rgba(132, 158, 180, 0.36)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // 2. Top Classification Strip & Title Header
    ctx.fillStyle = '#0b1015';
    ctx.fillRect(16, 16, W - 32, 94);
    ctx.strokeStyle = 'rgba(132, 158, 180, 0.24)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(16, 110); ctx.lineTo(W - 16, 110);
    ctx.stroke();

    ctx.fillStyle = '#5bc6ff';
    ctx.font = '700 11.5px Consolas, "Microsoft YaHei", monospace';
    ctx.fillText('DECLASSIFIED // C4ISR AFTER-ACTION DOSSIER  |  史图馆 · 2026 珠海航展特别策划', 38, 38);

    var docId = 'DOC-ID: RS-' + String(summary.year).replace(/[^0-9]/g, '00') + '-' + String(engine.seed % 10000).padStart(4, '0');
    ctx.fillStyle = '#5f7183';
    ctx.textAlign = 'right';
    ctx.fillText(docId, 740, 38);
    ctx.textAlign = 'left';

    ctx.fillStyle = '#edf4fa';
    ctx.font = '900 28px "Microsoft YaHei", sans-serif';
    ctx.fillText(
      '《雷达暗影》' + summary.chapter + ' · ' + summary.year + '《' + summary.title + '》',
      36, 82
    );

    // Victory / Defeat Status Plate
    var isWin = summary.outcome === 'victory';
    var pillColor = isWin ? '#35e0a1' : '#ef4550';
    ctx.fillStyle = isWin ? 'rgba(53, 224, 161, 0.14)' : 'rgba(239, 69, 80, 0.14)';
    ctx.fillRect(756, 30, 276, 56);
    ctx.strokeStyle = pillColor;
    ctx.lineWidth = 1.6;
    ctx.strokeRect(756, 30, 276, 56);

    ctx.strokeStyle = pillColor;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    if (isWin) {
      ctx.moveTo(774, 58); ctx.lineTo(781, 65); ctx.lineTo(793, 50);
    } else {
      ctx.moveTo(775, 50); ctx.lineTo(791, 66);
      ctx.moveTo(791, 50); ctx.lineTo(775, 66);
    }
    ctx.stroke();

    ctx.fillStyle = pillColor;
    ctx.font = '800 17px "Microsoft YaHei", sans-serif';
    ctx.fillText(summary.isTutorial && isWin ? '教学结业 · 演习通过' : (isWin ? '电磁制胜 · 任务完成' : '防线失守 · 战局复盘'), 804, 64);

    // Double-Border Military Rank Stamp Box
    var rankColors = { S: '#f0a830', A: '#5bc6ff', B: '#35e0a1', C: '#8a9bad' };
    var rc = rankColors[summary.rank] || '#5bc6ff';
    ctx.fillStyle = '#090e13';
    ctx.fillRect(1048, 24, 118, 72);
    ctx.strokeStyle = rc;
    ctx.lineWidth = 2.2;
    ctx.strokeRect(1048, 24, 118, 72);
    ctx.lineWidth = 1;
    ctx.strokeRect(1053, 29, 108, 62);
    ctx.fillStyle = rc;
    ctx.textAlign = 'center';
    ctx.font = '900 36px Consolas, monospace';
    ctx.fillText(summary.rank, 1107, 65);
    ctx.font = '700 10.5px "Microsoft YaHei", sans-serif';
    ctx.fillStyle = '#dde7f0';
    ctx.fillText(summary.medalTitle, 1107, 85);
    ctx.textAlign = 'left';

    // 3. Left Panel: Full-Fog-Revealed Satellite Hex Battlefield Snapshot
    var mapX = 34;
    var mapY = 126;
    var mapW = 692;
    var mapH = 482;

    ctx.fillStyle = '#060c12';
    ctx.fillRect(mapX, mapY, mapW, mapH);
    ctx.strokeStyle = 'rgba(132, 158, 180, 0.34)';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(mapX, mapY, mapW, mapH);

    _drawMiniMapSnapshot(ctx, engine, mapX, mapY, mapW, mapH);

    var legY = mapY + mapH - 28;
    ctx.fillStyle = 'rgba(8, 12, 16, 0.94)';
    ctx.fillRect(mapX + 1, legY, mapW - 2, 27);
    ctx.strokeStyle = 'rgba(132, 158, 180, 0.22)';
    ctx.beginPath();
    ctx.moveTo(mapX + 1, legY); ctx.lineTo(mapX + mapW - 1, legY);
    ctx.stroke();

    var legendItems = [
      { x: mapX + 14, color: '#5bc6ff', label: '侦察航路' },
      { x: mapX + 114, color: '#f0a830', label: '隐身突防航路' },
      { x: mapX + 242, color: '#9d74ff', label: '诱饵蜂群' },
      { x: mapX + 344, color: '#ef4550', label: '敌方突击轨迹' },
      { x: mapX + 474, color: '#35e0a1', label: '山脉雷达阴影' }
    ];
    ctx.font = '700 11px "Microsoft YaHei", sans-serif';
    for (var i = 0; i < legendItems.length; i++) {
      var it = legendItems[i];
      ctx.fillStyle = it.color;
      ctx.fillRect(it.x, legY + 9, 9, 9);
      ctx.fillStyle = '#c8d6e4';
      ctx.fillText(it.label, it.x + 14, legY + 18);
    }

    // 4. Right Panel: Tactical Telemetry Plates
    var rx = 746;
    var cards = [
      { label: '战役总耗时', value: summary.durationStr, accent: '#5bc6ff' },
      { label: '山脉阴影隐蔽率', value: summary.shadowRatio + '%', accent: '#35e0a1' },
      { label: '摧毁敌方雷达站', value: summary.enemyRadarsDestroyed + ' 座', accent: '#f0a830' },
      { label: '诱饵过载敌通道', value: summary.channelSaturations + ' 次', accent: '#9d74ff' },
      { label: 'EMCON 静默诱偏', value: summary.emconDodges + ' 次', accent: '#35e0a1' },
      { label: '己方 HQ 完好度', value: summary.playerHqHp + '%', accent: summary.playerHqHp > 50 ? '#35e0a1' : '#ef4550' }
    ];

    for (var ci = 0; ci < cards.length; ci++) {
      var col = ci % 2;
      var row = Math.floor(ci / 2);
      var cw = 202;
      var ch = 78;
      var cx = rx + col * 216;
      var cy = 126 + row * 88;

      ctx.fillStyle = '#141d25';
      ctx.fillRect(cx, cy, cw, ch);
      ctx.strokeStyle = 'rgba(132, 158, 180, 0.28)';
      ctx.lineWidth = 1;
      ctx.strokeRect(cx, cy, cw, ch);

      ctx.fillStyle = cards[ci].accent;
      ctx.fillRect(cx, cy, 4, ch);

      ctx.fillStyle = '#8a9bad';
      ctx.font = '700 11.5px "Microsoft YaHei", sans-serif';
      ctx.fillText(cards[ci].label, cx + 15, cy + 24);

      ctx.fillStyle = '#edf4fa';
      ctx.font = '900 24px Consolas, "Microsoft YaHei", monospace';
      ctx.fillText(cards[ci].value, cx + 15, cy + 58);
    }

    // 史图馆 Historical Declassification Note Box (x=746, y=396, w=418, h=212)
    var qy = 396;
    var qh = 212;
    ctx.fillStyle = '#090e13';
    ctx.fillRect(rx, qy, 418, qh);
    ctx.strokeStyle = 'rgba(240, 168, 48, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(rx, qy, 418, qh);

    ctx.fillStyle = '#f0a830';
    ctx.fillRect(rx, qy, 418, 3);

    ctx.font = '800 12.5px Consolas, "Microsoft YaHei", sans-serif';
    ctx.fillText('INTEL BRIEF // 史图馆历史解密注记', rx + 15, qy + 25);

    ctx.fillStyle = '#f2dfb4';
    ctx.font = '700 13px "Microsoft YaHei", sans-serif';
    var nextY = _drawWrappedText(ctx, summary.debriefQuote, rx + 15, qy + 49, 388, 21);

    // Thin emerald divider before 2-line historical technical note
    var divY = Math.min(qy + 106, nextY + 6);
    ctx.strokeStyle = 'rgba(53, 224, 161, 0.34)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(rx + 15, divY); ctx.lineTo(rx + 403, divY);
    ctx.stroke();

    ctx.fillStyle = '#a4e8d2';
    ctx.font = '500 12.5px "Microsoft YaHei", sans-serif';
    var histLines = String(summary.historyNote || '').split('\n');
    var hy = divY + 20;
    for (var hl = 0; hl < histLines.length; hl++) {
      if (!histLines[hl]) continue;
      hy = _drawWrappedText(ctx, histLines[hl], rx + 15, hy, 388, 19);
    }

    ctx.fillStyle = '#6f8295';
    ctx.font = '700 11px Consolas, "Microsoft YaHei", monospace';
    ctx.fillText(
      'SORTIES: ' + summary.playerSorties + '  |  LEO-SAR: ' + summary.playerSatellitesUsed + '  |  KILLS: ' + summary.enemyUnitsShotDown,
      rx + 15, qy + qh - 12
    );

    // 5. Footer Strip
    ctx.fillStyle = '#687a8c';
    ctx.font = '600 11.5px Consolas, "Microsoft YaHei", monospace';
    ctx.fillText('《雷达暗影：1980→2026》六边形迷雾信息战棋  //  史图馆跨时代电磁制空推演', 36, H - 28);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#5bc6ff';
    var modeTags = [];
    modeTags.push(summary.difficultyMode === 'hardcore' ? 'HARDCORE' : 'STORY');
    if (summary.aiAutoPilot) modeTags.push('AI-PILOT');
    if (summary.cheatMode) modeTags.push('SANDBOX');
    ctx.fillText('BILIBILI TOY EDITION // ' + modeTags.join(' · '), W - 36, H - 28);
    ctx.textAlign = 'left';

    return canvas.toDataURL('image/png');
  }

  function _drawMiniMapSnapshot(ctx, engine, boxX, boxY, boxW, boxH) {
    var padX = 24;
    var padY = 18;
    var availW = boxW - padX * 2;
    var availH = boxH - padY * 2 - 28;
    var gridW = 1.5 * (engine.cols - 1) + 2;
    var gridH = HexGrid.SQRT3 * (engine.rows + 0.5);
    var sz = Math.min(availW / gridW, availH / gridH);
    var ox = boxX + (boxW - gridW * sz) * 0.5 + sz;
    var oy = boxY + (boxH - 28 - gridH * sz) * 0.5 + HexGrid.SQRT3 * 0.5 * sz;

    function center(c, r) {
      return HexGrid.hexToPixel(c, r, sz, ox, oy);
    }

    function trace(cx, cy, r) {
      var pts = HexGrid.hexCorners(cx, cy, r);
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (var i = 1; i < 6; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.closePath();
    }

    var eField = (engine.enemy.radarField && engine.enemy.radarField.inRange && engine.enemy.radarField.inRange.size > 0)
      ? engine.enemy.radarField
      : (engine.initialEnemyRadarField || engine.enemy.radarField);
    var pField = engine.player.radarField;

    for (var row = 0; row < engine.rows; row++) {
      for (var col = 0; col < engine.cols; col++) {
        var elev = engine.getElev(col, row);
        var pt = center(col, row);
        var k = HexGrid.keyOf(col, row);
        trace(pt.x, pt.y, sz - 0.5);

        if (elev === 0) ctx.fillStyle = Math.abs(col - 7.5) < 3 ? '#07111a' : '#0b1925';
        else if (elev === 1) ctx.fillStyle = '#182425';
        else if (elev === 2) ctx.fillStyle = '#24312d';
        else ctx.fillStyle = '#3d4a54';
        ctx.fill();

        if (pField && pField.visible.has(k)) {
          ctx.fillStyle = 'rgba(91, 198, 255, 0.14)';
          ctx.fill();
        }
        if (eField && eField.visible.has(k)) {
          ctx.fillStyle = 'rgba(239, 69, 80, 0.15)';
          ctx.fill();
        }
        if ((eField && eField.shadowed.has(k)) || (pField && pField.shadowed.has(k))) {
          ctx.fillStyle = 'rgba(53, 224, 161, 0.24)';
          ctx.fill();
        }

        ctx.strokeStyle = 'rgba(110, 142, 164, 0.26)';
        ctx.lineWidth = 0.75;
        ctx.stroke();

        if (elev === 3) {
          ctx.fillStyle = '#b9cad6';
          ctx.beginPath();
          ctx.moveTo(pt.x, pt.y - sz * 0.46);
          ctx.lineTo(pt.x + sz * 0.36, pt.y + sz * 0.22);
          ctx.lineTo(pt.x, pt.y + sz * 0.08);
          ctx.lineTo(pt.x - sz * 0.36, pt.y + sz * 0.22);
          ctx.closePath();
          ctx.fill();
        }
      }
    }

    for (var i = 0; i < engine.recordedTrails.length; i++) {
      var rec = engine.recordedTrails[i];
      if (!rec.points || rec.points.length < 2) continue;
      ctx.beginPath();
      for (var j = 0; j < rec.points.length; j++) {
        var p = center(rec.points[j].col, rec.points[j].row);
        if (j === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      if (rec.faction === 'player') {
        ctx.strokeStyle = rec.cardId === 'stealth' ? '#f0a830' : (rec.cardId === 'decoy' ? '#9d74ff' : '#5bc6ff');
      } else {
        ctx.strokeStyle = '#ef4550';
      }
      ctx.lineWidth = rec.cardId === 'stealth' ? 2.3 : 1.5;
      ctx.globalAlpha = 0.85;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    function drawMarker(col, row, fill, radius, label) {
      var p = center(col, row);
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = '#080c10';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      if (label) {
        ctx.font = '700 10px Consolas, "Microsoft YaHei", monospace';
        ctx.fillStyle = '#edf4fa';
        ctx.textAlign = 'center';
        ctx.fillText(label, p.x, p.y - radius - 4);
        ctx.textAlign = 'left';
      }
    }

    drawMarker(engine.player.hq.col, engine.player.hq.row, '#5bc6ff', 7.5, 'HQ-W');
    drawMarker(engine.enemy.hq.col, engine.enemy.hq.row, '#ef4550', 7.5, 'HQ-E');
    for (var pr = 0; pr < engine.player.radars.length; pr++) {
      var r = engine.player.radars[pr];
      drawMarker(r.col, r.row, r.alive ? '#35e0a1' : '#4a5764', 4.6, '');
    }
    for (var er = 0; er < engine.enemy.radars.length; er++) {
      var erad = engine.enemy.radars[er];
      drawMarker(erad.col, erad.row, erad.alive ? '#ef4550' : '#4a5764', 4.6, '');
    }
  }

  function _drawWrappedText(ctx, text, x, y, maxW, lineH) {
    var chars = String(text || '').split('');
    var line = '';
    var cy = y;
    for (var i = 0; i < chars.length; i++) {
      var test = line + chars[i];
      if (ctx.measureText(test).width > maxW && line.length > 0) {
        ctx.fillText(line, x, cy);
        line = chars[i];
        cy += lineH;
      } else {
        line = test;
      }
    }
    if (line) {
      ctx.fillText(line, x, cy);
      cy += lineH;
    }
    return cy;
  }

  function downloadDossierPNG(engine) {
    var summary = engine.getDebriefSummary();
    var url = generateDossierDataURL(engine);
    try {
      var link = document.createElement('a');
      link.download = '雷达暗影_战报档案_' + summary.year + '_' + summary.rank + '级.png';
      link.href = url;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      // Safe fallback inside restricted Bilibili WebViews
    }

    // Mobile / Bilibili App WebView fallback: open long-pressable preview modal!
    if (url && typeof document !== 'undefined') {
      try {
        var modal = document.getElementById('save-dossier-modal');
        if (!modal) {
          modal = document.createElement('div');
          modal.id = 'save-dossier-modal';
          modal.className = 'save-card-backdrop';
          modal.innerHTML =
            '<div class="save-card-box atlas-enamel" role="dialog" aria-modal="true" aria-label="战报预览">' +
            '<img id="save-dossier-img" alt="史图馆战术战报卡" />' +
            '<p class="save-card-tip">已生成高清战报卡！电脑端已尝试自动下载；B站 App / 手机端请【长按上方图片】保存到相册</p>' +
            '<button id="btn-close-save-dossier" class="save-card-close" type="button">关闭预览</button>' +
            '</div>';
          modal.addEventListener('click', function (ev) {
            if (ev.target === modal) modal.classList.add('hidden');
          });
          document.body.appendChild(modal);
          var cBtn = document.getElementById('btn-close-save-dossier');
          if (cBtn) cBtn.addEventListener('click', function () { modal.classList.add('hidden'); });
        }
        var img = document.getElementById('save-dossier-img');
        if (img) img.src = url;
        modal.classList.remove('hidden');
      } catch (err2) {
        // Ignore DOM error
      }
    }
    return url;
  }

  root.DossierExporter = {
    generateDossierDataURL: generateDossierDataURL,
    downloadDossierPNG: downloadDossierPNG
  };
})(typeof window !== 'undefined' ? window : globalThis);
