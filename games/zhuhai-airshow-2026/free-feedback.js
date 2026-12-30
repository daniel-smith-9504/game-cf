(() => {
  'use strict';
  const { smoothstep, clamp } = THREE.MathUtils;
  const quiet = { thrust: 0, dive: 0, effort: 0 };

  function update(t) {
    // 只在自由飞行中调用。状态随本架次遥测释放，重飞、切换机型不会带入上局的音爆。
    const mach = t.speed / (1224 - .014 * clamp(t.altitude, 0, 11000));
    const fx = t.freeFX ||= { ready: mach < 1, ignited: false, ignition: -Infinity,
      crossing: -Infinity, lastStrain: -Infinity, pull: 0 };
    const airborne = t.state === 'flying' && !t.groundRoll;
    // 游戏内音速随高度近似递减。回落到 0.96 马赫才重新触发，避免临界点来回响。
    if (mach < .96) fx.ready = true;
    const crossed = airborne && fx.ready && mach >= 1;
    if (crossed) {
      fx.ready = false;
      fx.crossing = t.time;
      fx.pending = 'boom';
    }
    const age = t.time - fx.crossing;
    // 临界空速先在翼面起一层薄雾。突破后用本次飞行时钟驱动雾锥扩张和脱离。
    const gathering = fx.ready && t.acceleration > 0 ? .22 * smoothstep(mach, .965, 1) : 0;
    fx.wave = airborne && age >= 0 && age < 1.1 ? age / 1.1 : 0;
    fx.cloud = airborne ? Math.max(gathering, (.22 + .78 * smoothstep(age, 0, .105)) *
      (1 - smoothstep(age, .18, 1.04))) : 0;
    if (t.afterburner && !fx.ignited) fx.ignition = t.time;
    fx.ignited = t.afterburner;
    // 点火声随引擎推力建立，短按不再直接触发满幅低频。
    fx.thrust = t.afterburner ? .038 * (t.afterburnerLevel ?? 1) * Math.exp(-(t.time - fx.ignition) * 3.8) : 0;
    // 掠地气流跟随离地高度，越过山脊时平滑收回。
    const low = (1 - smoothstep(t.clearance ?? t.altitude, 12, 105)) * smoothstep(t.speed, 230, 760);
    fx.skim = airborne ? THREE.MathUtils.damp(fx.skim || 0, low, 7, Math.max(0, t.time - (fx.lastTime ?? t.time))) : 0;
    fx.lastTime = t.time;
    fx.dive = airborne ? .054 * smoothstep(-(t.verticalSpeed || 0), 15, 165) + .045 * fx.skim : 0;

    // 取带正负的机动载荷，不让纵向加速和地面滑跑触发承力声。
    const pull = airborne ? clamp(((t.signedG ?? 1) - 1) / 5, -.7, 1) : 0;
    if (Math.abs(pull) > .6 && Math.abs(fx.pull) <= .6 && t.time - fx.lastStrain > 2.6 && age > .8) {
      fx.lastStrain = t.time;
      fx.pending = 'strain';
    }
    fx.pull = pull;
    fx.effort = .74 * smoothstep(pull, .23, 1);
    return crossed;
  }

  // 双爆各有独立起音。低频负责冲击，中频谐波和短促气流保留小扬声器上的轮廓。
  function fillBoom(samples, rate) {
    const { PI, exp, sin } = Math;
    const blend = hz => 1 - exp(-2 * PI * hz / rate);
    const fast = blend(3100), medium = blend(360), slow = blend(94);
    let air = 0, body = 0, bass = 0;
    function shock(age, hz) {
      if (age <= 0 || age > .34) return 0;
      const phase = 2 * PI * hz * age + 8 * (1 - exp(-age * 86));
      return Math.min(1, age * 1800) * (
        (.25 * sin(phase) + .095 * sin(phase * 3.3)) * exp(-age * 22)
        + .43 * (air - body) * exp(-age * 68));
    }
    for (let i = 0; i < samples.length; i++) {
      const t = i / rate;
      const noise = Math.random() * 2 - 1;
      air += (noise - air) * fast;
      body += (noise - body) * medium;
      bass += (noise - bass) * slow;
      // 第二响更沉，随后留下迅速消散的风压声。软限幅给引擎和战斗音效留出余量。
      const tail = (.53 * bass + .25 * body) * smoothstep(t, 0, .045) * (1 - smoothstep(t, .16, .83)) ** 2;
      samples[i] = .5 * Math.tanh(2.3 * (shock(t, 62) + .9 * shock(t - .115, 45) + tail));
    }
  }

  // 低频双响与载荷下的短促颤音按需合成，各只缓存一段。平飞不增设常驻音源。
  const clips = {};
  function makeClip(context, boom) {
    const rate = context.sampleRate;
    const clip = context.createBuffer(1, Math.ceil(rate * (boom ? .83 : .52)), rate);
    const samples = clip.getChannelData(0);
    if (boom) {
      fillBoom(samples, rate);
      return clip;
    }
    let rumble = 0, skin = 0;
    const low = 1 - Math.exp(-560 / rate), mid = 1 - Math.exp(-4300 / rate);
    for (let i = 0; i < samples.length; i++) {
      const t = i / rate;
      const noise = Math.random() * 2 - 1;
      rumble += (noise - rumble) * low;
      skin += (noise - skin) * mid;
      // 受力时先有机体低颤，再有蒙皮短促的共振，避开告警音区。
      const bend = 800 * t + 4 * Math.sin(17 * t);
      const creak = .48 + .52 * Math.sin(83 * t + 2 * Math.sin(14 * t));
      const envelope = smoothstep(t, 0, .046) * (1 - smoothstep(t, .19, .52));
      samples[i] = envelope * (.34 * rumble + .036 * Math.sin(bend)
        + creak * (.15 * (skin - rumble) + .024 * Math.sin(2.57 * bend)));
    }
    return clip;
  }

  // 每层只合成一次。起音突出中频，手机小扬声器也能听清命中和击碎的区别。
  function makeImpact(context, kind) {
    const rate = context.sampleRate;
    const duration = { pulse: .104, prism: .21, echo: .115, stream: .074, launch: .44,
      hit: .15, alien: .19, burst: .72, chime: .3, warning: .075, damage: .26 }[kind];
    const clip = context.createBuffer(1, Math.ceil(rate * duration), rate);
    const buffer = clip.getChannelData(0);
    const { sin, exp } = Math;
    // 同一声部内混合冲击、机械细节与喷流，不为每次连发额外创建播放节点。
    const low = 1 - exp(-1050 / rate), high = 1 - exp(-13400 / rate);
    let bass = 0, air = 0;
    for (let i = 0; i < buffer.length; i++) {
      const s = i / rate;
      const white = Math.random() * 2 - 1;
      bass += (white - bass) * low;
      air += (white - air) * high;
      const snap = air - bass;
      let v;
      if (kind === 'pulse') {
        const drop = 590 * s + 9 * (1 - exp(-180 * s));
        v = (.21 * sin(drop) + .074 * sin(3.13 * drop)) * exp(-39 * s)
          + .33 * snap * exp(-87 * s) + .075 * sin(8610 * s) * exp(-165 * s);
      } else if (kind === 'prism') {
        const body = 560 * s + 29 * (1 - exp(-84 * s));
        v = (.21 * sin(body) + .08 * sin(body * 2.02) + .4 * bass) * exp(-21 * s)
          + (.09 * sin(3920 * s) + .25 * snap) * exp(-62 * s);
      } else if (kind === 'echo') {
        const bell = 2700 * s + 4 * sin(940 * s) * exp(-64 * s);
        v = (.135 * sin(bell) + .06 * sin(2.5 * bell)) * exp(-41 * s)
          + .19 * snap * exp(-95 * s);
      } else if (kind === 'stream') {
        v = (.115 * sin(s * (4300 - 24800 * s)) + .23 * snap + .055 * sin(880 * s)) * exp(-47 * s);
      } else if (kind === 'launch') {
        // 弹射、点火和喷流错开，保留专属技能原来的播放音高。
        const plume = smoothstep(s, .012, .06) * (1 - smoothstep(s, .085, duration));
        const rise = 1040 * s + 4200 * s * s;
        v = (.21 * sin(460 * s + 6 * (1 - exp(-120 * s))) + .28 * snap) * exp(-34 * s)
          + plume * (.66 * bass + .15 * snap + .041 * sin(rise + 1.7 * sin(rise * .51)));
      } else if (kind === 'burst') {
        const thump = 340 * s + 22 * (1 - exp(-70 * s));
        const echo = Math.max(0, s - .082);
        v = (.24 * sin(thump) + .115 * sin(2.12 * thump)) * exp(-13 * s)
          + .8 * bass * exp(-5.6 * s) + snap * .34 * exp(-31 * s)
          + (.13 * sin(555 * echo) + .06 * sin(7510 * echo) * sin(3650 * echo)) * exp(-15 * echo);
      } else if (kind === 'chime') {
        v = (.082 * sin(4930 * s) + .041 * sin(7395 * s)) * exp(-13 * s);
      } else if (kind === 'warning') {
        v = (.081 * sin(6100 * s) + .032 * sin(12200 * s)) * Math.min(1, s * 250, (duration - s) * 65);
      } else if (kind === 'damage') {
        const fall = 950 * s + 160 * (1 - exp(-18 * s));
        v = (.15 * sin(fall) + .13 * sin(fall * .53) + .48 * bass) * exp(-11 * s) + .25 * snap * exp(-42 * s);
      } else {
        const alien = kind === 'alien';
        const ring = alien ? 7600 * s + 6 * sin(s * 177) : 5900 * s;
        v = (.12 * sin(ring) + .063 * sin(ring * 1.53)) * exp(-(alien ? 23 : 37) * s)
          + (.16 * sin(s * 1580) + .37 * snap + .08 * white) * exp(-66 * s);
      }
      // 为多层同帧反馈与引擎声留出混音余量。
      buffer[i] = Math.min(1, s * 1050, (duration - s) * 160) * v * .86;
    }
    return clip;
  }

  let previous, source;
  const voices = new Set();
  const specialPitch = { nova: 1, link: 1.15, ward: .83, freeze: 1.5, surge: 1.31, leech: .68 };
  const defensePitch = { evade: 1.33, interrupt: .92, repair: .67 };
  function combat(context, task) {
    if (!context) return;
    const now = context.currentTime;
    function play(kind, pitch = 1, delay = 0) {
      const voice = context.createBufferSource();
      voice.buffer = clips[kind] ||= makeImpact(context, kind);
      voice.playbackRate.value = pitch;
      voices.add(voice);
      voice.onended = () => voices.delete(voice);
      voice.connect(context.destination);
      voice.start(now + delay);
    }
    // 命中比起音稍后，击碎后再响连击和弦，让三层瞬态错开。
    if (task.fired) {
      const mode = task.primary || 'pulse';
      const pitch = mode === 'echo' ? (task.ammo % 2 ? .88 : 1.32) : .97 + ((task.ammo || 0) % 3) * .033;
      play(mode, pitch);
    }
    if (task.launched) play('launch', specialPitch[task.special]);
    if (task.hit) play(task.alien ? 'alien' : 'hit', task.heavy ? .79 : 1, task.fired ? .018 : 0);
    if (task.heavy && !task.kill) play('prism', .56, .035);
    if (task.kill) {
      play('burst', task.heavy || task.kill.elite ? .82 : 1, .035);
      const steps = [0, 2, 4, 7, 9, 12];
      play('chime', 2 ** (steps[Math.min(task.kill.combo - 1, steps.length - 1)] / 12), .104);
    }
    // 干扰预告用两声短鸣，掉盾时音高下坠，修复时上行。
    if (task.warning) {
      play('warning');
      play('warning', 1, .11);
    }
    if (task.defense === 'damage') play('damage');
    else if (task.defense) {
      play('chime', defensePitch[task.defense]);
      if (task.defense === 'repair') play('chime', 1, .095);
    }
  }

  function sound(context, t) {
    const fx = t?.freeFX;
    if (!fx && voices.size) {
      for (const voice of voices) voice.stop();
      voices.clear();
    }
    // 静音、暂停、离开飞行时切断短音，恢复时丢弃已过期的提示。
    if (source && (!fx || fx.pending || previous !== fx)) {
      source.stop();
      source = null;
    }
    if (fx?.pending) {
      if (previous === fx) {
        source = context.createBufferSource();
        source.buffer = clips[fx.pending] ||= makeClip(context, fx.pending === 'boom');
        source.connect(context.destination);
        source.start();
      }
      fx.pending = null;
    }
    previous = fx;
    return fx || quiet;
  }

  window.AirshowFreeFeedback = { update, sound, combat };
})();
