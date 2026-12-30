/* Offscreen Canvas renderer to export a crisp PNG thermal-paper receipt */
(function () {
  function drawZigzag(ctx, x, y, w, h, teeth, flip) {
    const step = w / teeth;
    ctx.beginPath();
    ctx.moveTo(x, flip ? y : y + h);
    for (let i = 0; i < teeth; i++) {
      ctx.lineTo(x + step * (i + 0.5), flip ? y + h : y);
      ctx.lineTo(x + step * (i + 1), flip ? y : y + h);
    }
    ctx.closePath();
    ctx.fill();
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  window.ReceiptExporter = {
    downloadPng(summary) {
      const items = summary.items.slice(0, 12);
      const hasMore = summary.items.length > 12;
      const W = 750;
      const paperX = 64;
      const paperW = W - paperX * 2;
      const rowH = 44;
      const paperBodyH = 190 + items.length * rowH + (hasMore ? 34 : 0) + 375;
      const headerH = 278;
      const footerH = 74;
      const H = headerH + 18 + paperBodyH + 18 + footerH;

      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      const sans = '-apple-system, BlinkMacSystemFont, "PingFang SC", "HarmonyOS Sans SC", "Microsoft YaHei", sans-serif';
      const mono = 'ui-monospace, SFMono-Regular, Menlo, Consolas, "PingFang SC", "HarmonyOS Sans SC", "Microsoft YaHei", sans-serif';

      // Dark obsidian-gold gradient background
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#101015');
      bg.addColorStop(0.45, '#24180F');
      bg.addColorStop(1, '#101015');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      const glow = ctx.createRadialGradient(W / 2, 260, 20, W / 2, 260, 380);
      glow.addColorStop(0, 'rgba(245, 180, 70, 0.28)');
      glow.addColorStop(1, 'rgba(245, 180, 70, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, 680);

      // Header pill
      ctx.fillStyle = 'rgba(242, 208, 139, 0.16)';
      ctx.strokeStyle = 'rgba(242, 208, 139, 0.42)';
      ctx.lineWidth = 2;
      roundRect(ctx, W / 2 - 155, 42, 310, 42, 21);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F5D593';
      ctx.font = `700 20px ${sans}`;
      ctx.textAlign = 'center';
      ctx.fillText(summary.modeLabel, W / 2, 70);

      // Title
      ctx.fillStyle = '#F6DC9E';
      ctx.font = `900 46px ${sans}`;
      ctx.fillText(`${summary.badge.emoji} ${summary.badge.title}`, W / 2, 144);

      // 3 KPI pills
      const kpis = [
        { k: summary.timeLabel || '清零用时', v: summary.timeText, c: '#FFFFFF' },
        { k: '累计挥霍', v: summary.spentShort, c: '#FF6B3D' },
        { k: '本地排名', v: summary.rankText, c: '#F5D593' }
      ];
      const gap = 18;
      const boxW = (paperW - gap * 2) / 3;
      kpis.forEach((kp, i) => {
        const bx = paperX + i * (boxW + gap);
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.strokeStyle = 'rgba(242,208,139,0.24)';
        ctx.lineWidth = 1.5;
        roundRect(ctx, bx, 174, boxW, 78, 18);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.68)';
        ctx.font = `600 18px ${sans}`;
        ctx.fillText(kp.k, bx + boxW / 2, 203);
        ctx.fillStyle = kp.c;
        ctx.font = `900 28px ${mono}`;
        ctx.fillText(kp.v, bx + boxW / 2, 238);
      });

      // Receipt paper
      const py = headerH + 18;
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.55)';
      ctx.shadowBlur = 40;
      ctx.shadowOffsetY = 18;
      ctx.fillStyle = '#FFFEFA';
      ctx.fillRect(paperX, py, paperW, paperBodyH);
      ctx.restore();

      ctx.fillStyle = '#FFFEFA';
      drawZigzag(ctx, paperX, headerH, paperW, 18, 28, false);
      drawZigzag(ctx, paperX, py + paperBodyH, paperW, 18, 28, true);

      // Receipt header
      let y = py + 56;
      ctx.fillStyle = '#14151A';
      ctx.font = `900 32px ${sans}`;
      ctx.textAlign = 'center';
      ctx.fillText('首富严选 · X-MALL', W / 2, y);
      y += 32;
      ctx.fillStyle = '#6B7280';
      ctx.font = `600 20px ${sans}`;
      ctx.fillText(`${summary.date} 每日实时身价版 · ${summary.nickname}`, W / 2, y);
      y += 30;
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.moveTo(paperX + 36, y);
      ctx.lineTo(paperX + paperW - 36, y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Line items
      y += 42;
      items.forEach(it => {
        ctx.textAlign = 'left';
        ctx.fillStyle = '#18181B';
        ctx.font = `600 22px ${sans}`;
        const label = `${it.name}  ×${it.qtyText}`;
        ctx.fillText(label.length > 21 ? label.slice(0, 20) + '…' : label, paperX + 36, y);
        ctx.textAlign = 'right';
        ctx.font = `700 22px ${mono}`;
        ctx.fillText(it.costText, paperX + paperW - 36, y);
        y += rowH;
      });
      if (hasMore) {
        ctx.textAlign = 'center';
        ctx.fillStyle = '#6B7280';
        ctx.font = `600 18px ${sans}`;
        ctx.fillText(`…… 其余 ${summary.items.length - 12} 项商品已打包装船`, W / 2, y - 6);
        y += 34;
      }

      y += 4;
      ctx.strokeStyle = '#CBD5E1';
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.moveTo(paperX + 36, y);
      ctx.lineTo(paperX + paperW - 36, y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Totals
      const totalsTop = y;
      y += 44;
      const rows = [
        { k: '本次败家总计', v: '-' + summary.spentShort, c: '#FF2E4D', size: 26 },
        { k: '期间利息与热梗反赚', v: '+' + summary.earnedShort, c: '#16A34A', size: 22 },
        { k: '最终剩余身价', v: summary.leftText, c: '#111827', size: 26 }
      ];
      rows.forEach(r => {
        ctx.textAlign = 'left';
        ctx.fillStyle = '#1F2937';
        ctx.font = `800 ${r.size - 2}px ${sans}`;
        ctx.fillText(r.k, paperX + 36, y);
        ctx.textAlign = 'right';
        ctx.fillStyle = r.c;
        ctx.font = `900 ${r.size}px ${mono}`;
        ctx.fillText(r.v, paperX + paperW - 36, y);
        y += 40;
      });

      // Rubber stamp
      ctx.save();
      ctx.translate(W / 2 - 12, totalsTop + 62);
      ctx.rotate(-0.22);
      ctx.fillStyle = 'rgba(254, 242, 242, 0.88)';
      ctx.strokeStyle = '#DC2626';
      ctx.lineWidth = 4;
      roundRect(ctx, -86, -26, 172, 52, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#DC2626';
      ctx.font = `900 24px ${sans}`;
      ctx.textAlign = 'center';
      ctx.fillText(summary.stampText, 0, 9);
      ctx.restore();

      // Dramatic enlarged anchor callout box
      y += 20;
      const anchor = summary.anchor || { label: '相当于普通人打工', value: (summary.anchorText || '').replace('相当于普通人打工 ', ''), sub: '' };
      const abg = ctx.createLinearGradient(paperX + 36, y, paperX + paperW - 36, y + 138);
      abg.addColorStop(0, '#FEF3C7');
      abg.addColorStop(1, '#FDE68A');
      ctx.fillStyle = abg;
      ctx.strokeStyle = '#D97706';
      ctx.lineWidth = 3;
      ctx.setLineDash([9, 7]);
      roundRect(ctx, paperX + 36, y, paperW - 72, 138, 18);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#92400E';
      ctx.font = `800 24px ${sans}`;
      ctx.fillText(anchor.label, W / 2, y + 34);
      ctx.fillStyle = '#DC2626';
      ctx.font = `900 60px ${sans}`;
      ctx.fillText(anchor.value, W / 2, y + 96);
      if (anchor.sub) {
        ctx.fillStyle = '#B45309';
        ctx.font = `700 20px ${sans}`;
        ctx.fillText(anchor.sub, W / 2, y + 124);
      }

      // Barcode
      y += 164;
      let bx = W / 2 - 190;
      const pattern = [4,2,6,3,2,7,3,4,2,6,3,7,2,4,6,2,3,7,3,4,2,6,3,2,7,3,5,2,6,3,7,2,4,3,6,5];
      ctx.fillStyle = '#18181B';
      pattern.forEach((pw, idx) => {
        if (bx + pw < W / 2 + 190) {
          ctx.fillRect(bx, y, pw, 44);
          bx += pw + (idx % 3 === 0 ? 5 : 4);
        }
      });

      ctx.fillStyle = '#6B7280';
      ctx.font = `600 18px ${sans}`;
      ctx.fillText('Bilibili Toy · 首富严选', W / 2, y + 68);

      const link = document.createElement('a');
      link.download = `首富严选小票_${summary.timeText.replace(/[:.]/g, '-')}.png`;
      link.href = canvas.toDataURL('image/png');
      document.body.appendChild(link);
      link.click();
      link.remove();
    }
  };
})();
