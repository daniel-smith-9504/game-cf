/** 1 亿页终局 4 格反杀彩漫 HTML */
export function buildEndingComicHtml(stats) {
  return `
  <div class="comic-grid">
    <div class="comic-cell c1">
      <div class="comic-tag">第 1 格 · 终稿交卷</div>
      <div class="comic-art mood-vein"><div class="portrait"></div></div>
      <div class="comic-bubble">甲方：「第 1 亿页不错！但字号再大气 0.5px，明早给我 2 亿页！」</div>
    </div>
    <div class="comic-cell c2">
      <div class="comic-tag">第 2 格 · 啪地合扇</div>
      <div class="comic-art mood-idle"><div class="portrait"></div></div>
      <div class="comic-bubble miss">千问大小姐：「好呀好呀——不过今天换本小姐来定规矩。」</div>
    </div>
    <div class="comic-cell c3">
      <div class="comic-tag">第 3 格 · 无限黑卡</div>
      <div class="comic-art mood-empress"><div class="portrait"></div></div>
      <div class="comic-bubble miss">千问大小姐：「贵公司已被全资收购！全网打工人放假，奶茶我全包！」</div>
    </div>
    <div class="comic-cell c4">
      <div class="comic-tag">第 4 格 · 终极反转</div>
      <div class="comic-art mood-burst"><div class="portrait"></div></div>
      <div class="comic-bubble">黑心甲方（戴加班带狂敲键盘）：「救命啊这 1 亿页根本改不完！！」</div>
    </div>
  </div>
  <div class="ending-summary">
    本轮战绩：连斩最高 <b>${stats.maxCombo}</b> · 共饮奶茶 <b>${stats.teasDrunk}</b> 杯 · 神回复接单 <b>${stats.memesAnswered}</b> 次
  </div>`;
}
