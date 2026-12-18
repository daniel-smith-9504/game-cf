(() => {
  'use strict';
  const PARAM = 'tune';
  const FORMAT = '1.';
  const PALETTE = ['#81a65d','#d893bc','#71a8c0','#c8a469','#74a98a','#c893aa','#879ca6','#769664','#afa84f','#a88b74','#c68574'];
  const $ = id => document.getElementById(id);

  // Each nibble is a key index plus one. Zero marks a score position skipped
  // in the built-in demo. The URL carries no account or unlock information.
  function encode(take) {
    let end = take.length;
    while (end && take[end - 1] === 0) end--;
    let packed = '';
    for (let i = 0; i < end; i += 2) {
      packed += String.fromCharCode((take[i] << 4) | (take[i + 1] || 0));
    }
    return FORMAT + btoa(packed).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function decode(token, songLength, keyCount) {
    const maxLength = Math.ceil(Math.ceil(songLength / 2) * 4 / 3);
    if (!token.startsWith(FORMAT) || token.length > maxLength + FORMAT.length ||
      !/^[A-Za-z0-9_-]+$/.test(token.slice(FORMAT.length))) return null;
    let packed;
    try {
      packed = atob(token.slice(FORMAT.length).replace(/-/g, '+').replace(/_/g, '/'));
    } catch {
      return null;
    }
    const take = new Uint8Array(songLength);
    const notes = [];
    for (let i = 0; i < packed.length * 2; i++) {
      const byte = packed.charCodeAt(i >> 1);
      const role = i % 2 ? byte & 15 : byte >> 4;
      if (!role) continue;
      if (i >= songLength || role > keyCount) return null;
      take[i] = role;
      notes.push({position: i, index: role - 1});
    }
    return notes.length && encode(take) === token ? notes : null;
  }

  function bounded(call) {
    let timer;
    return Promise.race([
      Promise.resolve().then(call),
      new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('timeout')), 10000); })
    ]).finally(() => clearTimeout(timer));
  }

  function paintCard(notes, songLength, qr) {
    const canvas = document.createElement('canvas');
    canvas.width = 720;
    canvas.height = 880;
    const g = canvas.getContext('2d');
    function rect(x, y, width, height, color) {
      g.fillStyle = color;
      g.fillRect(x, y, width, height);
    }
    function text(value, x, y, size, color, weight = 700) {
      g.fillStyle = color;
      g.font = weight + ' ' + size + 'px "Microsoft YaHei","PingFang SC",sans-serif';
      g.fillText(value, x, y);
    }
    rect(0, 0, 720, 880, '#d4e6ad');
    rect(24, 24, 672, 832, '#f9f5e7');
    rect(24, 24, 672, 238, '#e5edc9');
    rect(54, 57, 125, 31, '#34513b');
    text('FROG FM', 65, 80, 20, '#f7f1d8', 850);
    text('小跳蛙钢琴', 54, 144, 54, '#283e2c', 900);
    text(notes.length === songLength ? '完整演奏' : '我的演奏片段', 56, 192, 30, '#37573c');
    text(notes.length + ' / ' + songLength + ' 音节', 56, 232, 25, '#395340', 600);
    const frog = document.querySelector('.sleeve img');
    // The file:// page has an opaque origin, so its image can taint an export.
    if (location.protocol !== 'file:' && frog?.complete && frog.naturalWidth) {
      g.drawImage(frog, 488, 68, 149, 149);
    }
    text('♪', 635, 76, 38, '#b56854');

    const columns = Math.min(notes.length, 54);
    const spacing = 11;
    const first = 360 - columns * spacing / 2;
    rect(55, 298, 610, 2, '#e7e9ce');
    for (let i = 0; i < columns; i++) {
      const {index} = notes[Math.floor(i * notes.length / columns)];
      const height = 14 + ((index * 7 + i * 11) % 26);
      rect(first + i * spacing, 299 - height / 2, 8, height, PALETTE[index]);
    }
    g.textAlign = 'center';
    text(qr ? '扫码听我的小曲' : '演奏分享卡片', 360, 367, 36, '#2c4631', 900);
    rect(154, 393, 412, 412, '#fff');
    if (qr) {
      g.imageSmoothingEnabled = false;
      g.drawImage(qr, 174, 413, 372, 372);
    } else {
      text('等待 Toy 二维码', 360, 611, 27, '#42624a');
    }
    text(qr ? '打开游戏后，点「播放好友曲子」' : '在 B 站 Toy 内生成扫码链接', 360, 838, 23, '#3c5540', 650);
    return canvas.toDataURL('image/png');
  }

  window.createFrogShare = ({songLength, keyCount, pauseGame, playFriend, stopFriend}) => {
    const take = new Uint8Array(songLength);
    let count = 0;
    let ticket = 0;
    let snapshot;
    let cachedQR;
    let poster;
    let publicUrl;
    const dialog = $('share-card');
    const setMessage = text => { $('share-status').textContent = text; };
    const app = /biliapp|biliharmony|bilibili/i.test(navigator.userAgent);

    function showActions(ready, retry = false) {
      $('share-save').hidden = !ready;
      $('share-copy').hidden = !ready;
      $('share-native').hidden = !(ready && app && typeof window.toy?.share === 'function');
      $('share-retry').hidden = !retry;
      $('share-link').hidden = true;
    }
    function paint(qr) {
      poster = paintCard(snapshot.notes, songLength, qr);
      $('share-poster').src = poster;
      $('share-poster').hidden = false;
    }
    async function refreshQR() {
      const current = ++ticket;
      const path = snapshot.path;
      if (window.frogToy.localPreview) {
        setMessage('本地版已记录这段演奏。在 B 站 Toy 内弹奏后，可生成好友扫码听曲的卡片。');
        return;
      }
      showActions(false);
      setMessage('正在生成扫码卡片…');
      try {
        if (cachedQR?.path !== path) {
          const result = await bounded(async () => {
            const sdk = await window.frogToy.getSDK();
            if (typeof sdk?.getQrCode !== 'function') throw new Error('unsupported');
            return sdk.getQrCode({path, size: 512});
          });
          const url = new URL(result?.url);
          if (url.protocol !== 'https:' || url.username || url.password ||
            typeof result.base64 !== 'string' || result.base64.length > 2000000 ||
            !/^data:image\/png;base64,[A-Za-z0-9+/=\r\n]+$/.test(result.base64)) {
            throw new Error('invalid QR');
          }
          const image = new Image();
          await bounded(() => new Promise((resolve, reject) => {
            image.onload = resolve;
            image.onerror = reject;
            image.src = result.base64;
          }));
          if (current !== ticket || !dialog.open) return;
          cachedQR = {path, url: url.href, image};
        }
        if (current !== ticket || !dialog.open) return;
        publicUrl = cachedQR.url;
        paint(cachedQR.image);
        showActions(true);
        setMessage('卡片已生成。保存图片或发链接给好友即可。');
      } catch {
        if (current !== ticket || !dialog.open) return;
        showActions(false, true);
        setMessage('暂时无法生成二维码，请在 B 站 Toy 内重试。');
      }
    }

    function updateCount() {
      $('share-count').textContent = count ? '已记录 ' + count + ' 个音节' : '弹过的音节会记录在这里';
    }
    $('share-open').addEventListener('click', () => {
      pauseGame();
      ++ticket;
      publicUrl = '';
      showActions(false);
      $('share-poster').hidden = true;
      dialog.showModal();
      if (!count) {
        setMessage('先弹一个音节，就能生成演奏卡片。');
        return;
      }
      const token = encode(take);
      snapshot = {path: 'index.html?' + PARAM + '=' + token, notes: decode(token, songLength, keyCount)};
      paint(null);
      void refreshQR();
    });
    $('share-close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => { ++ticket; });
    $('share-retry').addEventListener('click', () => { void refreshQR(); });
    $('share-copy').addEventListener('click', async () => {
      const url = publicUrl;
      const current = ticket;
      if (!url) return;
      try {
        await navigator.clipboard.writeText(url);
        if (current === ticket) setMessage('链接已复制。');
      } catch {
        if (current !== ticket) return;
        const field = $('share-link');
        field.value = url;
        field.hidden = false;
        field.select();
        setMessage('长按或选中下方链接复制。');
      }
    });
    $('share-native').addEventListener('click', async () => {
      const current = ticket;
      if (!publicUrl) return;
      try {
        const job = window.toy.share({path: snapshot.path});
        await bounded(() => job);
      } catch {
        if (current === ticket) setMessage('分享面板暂时不可用，可以保存卡片或复制链接。');
      }
    });
    $('share-save').addEventListener('click', async () => {
      if (!publicUrl) return;
      if (app && typeof window.toy?.saveImageToAlbum === 'function') {
        const current = ticket;
        try {
          const job = window.toy.saveImageToAlbum({base64Data: poster});
          const result = await bounded(() => job);
          if (!result?.localPath) throw new Error('save incomplete');
          if (current === ticket) setMessage('已保存卡片到相册。');
        } catch {
          if (current === ticket) setMessage('相册保存未完成，可以长按卡片保存。');
        }
        return;
      }
      const link = document.createElement('a');
      link.href = poster;
      link.download = '小跳蛙钢琴-演奏卡片.png';
      document.body.append(link);
      link.click();
      link.remove();
    });

    const tokens = new URLSearchParams(location.search).getAll(PARAM);
    if (tokens.length) {
      const notes = tokens.length === 1 ? decode(tokens[0], songLength, keyCount) : null;
      const control = $('friend-play');
      const progress = $('friend-progress');
      const steps = $('friend-steps');
      $('friend-recording').hidden = false;
      if (!notes) {
        $('friend-summary').textContent = '这条演奏链接不完整，可以请好友重新发送。';
        control.hidden = true;
        progress.parentElement.hidden = true;
      } else {
        $('friend-summary').textContent = notes.length === songLength
          ? '完整演奏 · ' + notes.length + ' 个音节'
          : '演奏片段 · ' + notes.length + ' 个音节';
        progress.max = notes.length;
        function updateProgress(position) {
          progress.value = position;
          steps.textContent = position + ' / ' + notes.length;
        }
        updateProgress(0);
        control.addEventListener('click', () => {
          if (control.getAttribute('aria-pressed') === 'true') {
            stopFriend();
            return;
          }
          pauseGame();
          control.setAttribute('aria-pressed', 'true');
          control.textContent = '停止播放';
          updateProgress(0);
          $('friend-status').textContent = '';
          playFriend(notes, updateProgress, message => {
            control.setAttribute('aria-pressed', 'false');
            control.textContent = '播放好友曲子';
            $('friend-status').textContent = message;
          });
        });
      }
    }

    return {
      record(position, index) {
        if (!take[position]) count++;
        take[position] = index + 1;
        updateCount();
      },
      clear() {
        take.fill(0);
        count = 0;
        updateCount();
      }
    };
  };
})();
