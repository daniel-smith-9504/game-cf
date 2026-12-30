(function (root) {
  'use strict';
  var pending = false;
  function claim(info, save) {
    if (!info || info.capability !== 'ready' || info.pending || info.querying || (info.status !== 1 && info.status !== 2)) return false;
    if (!save.petOwned) { save.petOwned = true; save.petEquipped = true; }
    return true;
  }
  function wrap(ctx, text, x, y, width, height) {
    var line = '';
    Array.from(text).forEach(function (ch) { if (ctx.measureText(line + ch).width > width) { ctx.fillText(line, x, y); y += height; line = ''; } line += ch; });
    ctx.fillText(line, x, y);
  }
  function card(result, scene, pet) {
    var canvas = document.createElement('canvas'); canvas.width = 720; canvas.height = 960;
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = '#f7f2e6'; ctx.fillRect(0, 0, 720, 960);
    ctx.fillStyle = '#304b46'; ctx.font = 'bold 30px sans-serif'; ctx.fillText('超难闯关 / 无限重试', 44, 64);
    ctx.font = 'bold 68px "Microsoft YaHei",sans-serif'; ctx.fillText('这也能死？！', 40, 160);
    ctx.fillStyle = result.won ? '#4b8b64' : '#e57a4c'; ctx.font = 'bold 56px sans-serif'; ctx.fillText(result.endless ? '无尽跑了 ' + result.distance + '米' : result.won ? '这关，我拿下了！' : '又栽了，再来！', 44, 256);
    if (scene) {
      ctx.save(); ctx.beginPath(); ctx.rect(40, 300, 640, 270); ctx.clip();
      var factor = Math.max(640 / scene.width, 270 / scene.height);
      ctx.drawImage(scene, 40 + (640 - scene.width * factor) / 2, 300 + (270 - scene.height * factor) / 2, scene.width * factor, scene.height * factor); ctx.restore();
    } else {
      // Some offline hosts isolate local image origins; this card remains exportable without any image source.
      ctx.fillStyle = '#cce9e2'; ctx.fillRect(40, 300, 640, 270);
      ctx.fillStyle = '#304b46'; ctx.font = 'bold 84px sans-serif'; ctx.fillText(result.endless ? '∞ ' + result.distance + 'm' : String(result.level).padStart(2, '0'), 80, 420);
      ctx.font = 'bold 34px sans-serif'; ctx.fillText(result.won ? '成功一次，就够了' : '这点小坑，下次一定', 80, 490);
      ctx.fillStyle = '#d6b18a'; ctx.fillRect(40, 530, 640, 40);
      ctx.fillStyle = '#657f79';
      for (var spike = 0; spike < 4; spike++) { ctx.beginPath(); ctx.moveTo(490 + spike * 36, 530); ctx.lineTo(508 + spike * 36, 502); ctx.lineTo(526 + spike * 36, 530); ctx.fill(); }
    }
    ctx.strokeStyle = '#304b46'; ctx.lineWidth = 4; ctx.strokeRect(40, 300, 640, 270);
    ctx.fillStyle = '#304b46'; ctx.font = 'bold 34px sans-serif'; ctx.fillText(result.endless ? '无尽追逃 · 最远 ' + result.distance + ' 米' : '第 ' + String(result.level).padStart(2, '0') + ' 关 · ' + result.name, 44, 636);
    ctx.font = '26px sans-serif';
    ctx.fillText((result.endless ? '无尽栽了 ' : '本关栽了 ') + result.deaths + ' 次  /  本次 ' + result.time.toFixed(2) + ' 秒', 44, 690);
    wrap(ctx, result.endless ? result.cause + ' · 种子' + result.seed + '。下次还能更远！' : result.won ? '只要成功一次，就不算白来。你能过几关？' : result.cause + '。你能过这关吗？', 44, 750, 620, 42);
    if (pet) { ctx.drawImage(pet, 574, 810, 80, 80); }
    ctx.fillStyle = '#e57a4c'; ctx.font = 'bold 26px sans-serif'; ctx.fillText('一步一坑 · 百关持续更新', 44, 906);
    try { return canvas.toDataURL('image/jpeg', 0.88); }
    catch (error) { if (scene || pet) return card(result, null, null); throw error; }
  }
  function path(result) { return 'index.html?from=share&mode=' + (result.endless ? 'endless' : 'campaign'); }
  async function prepare() { await root.RageToy.support('share'); await root.RageToy.support('saveImageToAlbum'); }
  prepare();
  function available() { return root.RageToy.known('share'); }
  async function post(result) {
    if (pending) return { kind: 'busy' };
    if (!available()) return { kind: 'unavailable' };
    pending = true;
    try { await root.RageToy.sdk().share({ path: path(result) }); return { kind: 'returned' }; }
    catch (error) { return { kind: error && (error.type === 'cancelled' || error.type === 'canceled') ? 'cancelled' : 'failed' }; }
    finally { pending = false; }
  }
  async function saveImage(image) {
    if (typeof image !== 'string' || image.length > 2097152 || image.indexOf('data:image/jpeg;base64,') !== 0) return { message: '战绩图生成失败或过大，请重新生成。' };
    if (root.RageToy.known('saveImageToAlbum')) {
      try { await root.RageToy.sdk().saveImageToAlbum({ base64Data: image, hintMsg: '保存本次战绩图片' }); return { message: '战绩图已保存到相册。' }; }
      catch (error) { return { message: '未保存图片，可重试或检查相册权限。' }; }
    }
    var a = document.createElement('a'); a.href = image; a.download = '这也能死-战绩.jpg'; document.body.appendChild(a); a.click(); a.parentNode.removeChild(a);
    return { message: '已请求浏览器下载战绩图，请查看下载结果。' };
  }
  root.RageSocial = { claim: claim, card: card, post: post, available: available, saveImage: saveImage, prepare: prepare, path: path };
}(window));
