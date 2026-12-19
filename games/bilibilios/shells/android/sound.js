/* ===========================================================
   Android · sound.js —— WebAudio 合成的系统声音（原创音色，不含任何原版铃声）
   sys.sound.play(name, { stream, loop }) → stop()
   铃声：闹钟（日出/晨曦/滴答）、来电、通知（水滴/叮咚）、按键音
   =========================================================== */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.android = OSSim.ns.android || {};
  NS.mods = NS.mods || {};

  // 每种音色：一组音符 [频率Hz, 起始秒, 时长秒, 波形]；loop 时按 len 秒循环
  const TONES = {
    sunrise: { name: '日出', len: 2.4, notes: [[523.25, 0, .35], [659.25, .25, .35], [783.99, .5, .35], [1046.5, .75, .6], [783.99, 1.3, .3], [1046.5, 1.55, .7]] },
    dawn: { name: '晨曦', len: 2.0, notes: [[392, 0, .3, 'triangle'], [493.88, .2, .3, 'triangle'], [587.33, .4, .3, 'triangle'], [783.99, .6, .5, 'triangle'], [587.33, 1.05, .3, 'triangle'], [783.99, 1.25, .55, 'triangle']] },
    tick: { name: '滴答', len: 1.0, notes: [[1318.5, 0, .09, 'square'], [1318.5, .18, .09, 'square'], [1318.5, .36, .09, 'square'], [1318.5, .54, .09, 'square']] },
    ring: { name: '和弦', len: 2.6, notes: [[440, 0, .45], [554.37, 0, .45], [659.25, 0, .45], [493.88, .55, .45], [622.25, .55, .45], [739.99, .55, .45]] },
    drop: { name: '水滴', len: .5, notes: [[1567.98, 0, .12], [2093, .07, .18]] },
    chime: { name: '叮咚', len: .8, notes: [[987.77, 0, .3, 'triangle'], [783.99, .18, .45, 'triangle']] },
    key: { name: '按键', len: .1, notes: [[1200, 0, .04, 'sine']] }
  };

  NS.mods.sound = function (sys) {
    const { ctx, S } = sys;
    let ac = null;
    function audio() {
      if (ac) return ac;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { ac = new AC(); } catch (e) { ac = null; }
      return ac;
    }
    // 浏览器要求用户交互后才能出声：任何一次点按都顺便唤醒音频
    ctx.listen(sys.root, 'pointerdown', () => { const a = audio(); if (a && a.state === 'suspended') a.resume().catch(() => {}); }, true);
    ctx.cleanup(() => { if (ac) { try { ac.close(); } catch (e) {} } });

    function streamVol(stream) {
      const v = (S.vol && S.vol[stream || 'media']);
      return Math.max(0, Math.min(1, (v == null ? 8 : v) / 15));
    }
    function schedule(a, tone, t0, gainNode) {
      tone.notes.forEach(n => {
        const o = a.createOscillator(), g = a.createGain();
        o.type = n[3] || 'sine'; o.frequency.value = n[0];
        g.gain.setValueAtTime(0, t0 + n[1]);
        g.gain.linearRampToValueAtTime(.32, t0 + n[1] + .015);
        g.gain.exponentialRampToValueAtTime(.001, t0 + n[1] + n[2]);
        o.connect(g); g.connect(gainNode);
        o.start(t0 + n[1]); o.stop(t0 + n[1] + n[2] + .05);
      });
    }
    /* 播放：返回 stop()。stream 决定用哪个音量（media/ring/alarm/call） */
    function play(name, o) {
      o = o || {};
      const tone = TONES[name] || TONES.chime;
      const a = audio(); if (!a) return () => {};
      if (a.state === 'suspended') a.resume().catch(() => {});
      const master = a.createGain();
      master.gain.value = o.volume != null ? o.volume : streamVol(o.stream);
      master.connect(a.destination);
      let stopped = false, timer = null, rounds = 0;
      const once = () => {
        if (stopped) return;
        schedule(a, tone, a.currentTime + .03, master);
        rounds++;
        // 闹钟逐渐变响（渐强）
        if (o.crescendo && rounds < 8) master.gain.value = Math.min(streamVol(o.stream), streamVol(o.stream) * (.35 + rounds * .1));
        if (o.loop) timer = setTimeout(once, tone.len * 1000);
      };
      if (o.crescendo) master.gain.value = streamVol(o.stream) * .35;
      once();
      return function stop() {
        stopped = true; clearTimeout(timer);
        try { master.gain.setTargetAtTime(0, a.currentTime, .05); } catch (e) {}
        setTimeout(() => { try { master.disconnect(); } catch (e) {} }, 300);
      };
    }
    /* 通知提示音：遵守勿扰和响铃模式 */
    function notifySound() {
      if (S.dnd || S.ringer !== 'ring') return;
      play(S.notifTone || 'drop', { stream: 'ring' });
    }
    sys.sound = { TONES, play, notifySound, state: () => (ac ? ac.state : 'none') };
    return sys.sound;
  };
})();
