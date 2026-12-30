(function () {
  "use strict";
  const BEAT = 60000 / 112;
  const GRID = BEAT / 2;
  const SPEECH = {
    "big-bark": "大狗，叫！叫！叫！",
    "drog": "我的刀盾",
    "laughing-dragon": "哈哈哈哈！",
    "opossum": "……",
    "banana-cat": "呜呜……",
    luna: "呼噜噜……",
    "crazy-pigeon": "跟我甩！", "happy-frog": "♪ 小跳蛙",
    cowlai: "妈妈！", "grass-cow": "哞——", kangaroo: "胆子真是肥嘟嘟的啊", "classmate-dog": "……吱",
    "milk-frog": "呱、呱！", "cicada-seal": "嗷！嗷！嗷！", "night-heron": "呱——！",
    "deepseek-fish": "嚼嚼……",
    "administrator-penguin": "咕咕嘎嘎！", "elegant-penguin": "♪", "bugles-cat": "咔嚓！", "crying-horse": "咴——"
  };
  const COMPLETE_CALLS = new Set(["cowlai", "kangaroo", "cicada-seal", "happy-frog", "deepseek-fish", "elegant-penguin", "crying-horse"]);
  const REPLIES = {
    cowlai: ["kangaroo", "grass-cow"], kangaroo: ["classmate-dog"],
    "happy-frog": ["cicada-seal", "milk-frog"], "cicada-seal": ["night-heron"],
    "elegant-penguin": ["bugles-cat"], "bugles-cat": ["crying-horse"]
  };

  // One foreground line, one quiet reaction, and the same grid as the band.
  class GrassShow {
    constructor(audio, actors, saved, remember, onSong, skit, onSkit) {
      this.audio = audio;
      this.actors = actors;
      this.remember = remember;
      this.onSong = onSong;
      this.skit = skit;
      this.onSkit = onSkit;
      this.saved = saved;
      this.hasMusicLead = Array.from(actors.values()).some(actor => actor.row.musicClip);
      this.clear();
    }

    clear() {
      this.notes = [];
      this.pending = [];
      this.pickups = [];
      this.replay = null;
      this.meeting = null;
      this.meetings = [];
      this.singer = null;
      this.busyUntil = 0;
      this.lastTap = 0;
      this.nextIdle = 0;
      this.phase = "idle";
      this.resetSkit();
      this.actors.forEach(actor => {
        actor.el.classList.remove("playing");
        actor.img.src = actor.row.frames[0];
        window.PaperFace.cueMotion(actor);
        actor.pose = 0;
        actor.line.hidden = true;
        actor.motion = null;
        window.PaperFace.respondToLead(actor);
        if (actor.el.style) {
          actor.el.style.removeProperty("--flock-tilt");
          actor.el.style.removeProperty("--flock-lift");
        }
      });
    }

    stop() {
      this.audio.cut();
      this.audio.cutAccent();
      this.audio.clearMotif();
      this.clear();
    }

    // Switch conductors without cutting a spoken line or its mouth animation.
    changeTurn(now) {
      if (now >= this.busyUntil || !COMPLETE_CALLS.has(this.singer)) {
        this.stop();
        return;
      }
      const key = this.singer, end = this.busyUntil, actor = this.actors.get(key);
      const motion = actor.motion;
      this.audio.cutAccent();
      this.audio.clearMotif();
      this.clear();
      this.singer = key;
      this.busyUntil = end;
      actor.motion = motion;
    }

    move(key, at, timing, text, soloLine = false) {
      const actor = this.actors.get(key);
      actor.motion = { at, timing, text, soloLine };
    }

    resetSkit() {
      this.skitStep = 0;
      this.skitEnding = null;
      if (!this.skit) return;
      const dog = this.skit.chair && this.actors.get("classmate-dog");
      if (dog?.art) {
        delete dog.el.dataset.deskSkit;
        dog.el.style.removeProperty("--desk-direction");
      }
      for (const key of [this.skit.reaction?.[0], this.skit.stinger[0]]) {
        const actor = this.actors.get(key);
        if (actor?.art) delete actor.el.dataset.skitPose;
      }
    }

    trackSkitLine(key, at, duration) {
      if (!this.skit || this.phase === "ambient" || this.phase === "idle") return;
      const cast = this.skit.cast;
      if (key !== cast[this.skitStep]) this.resetSkit();
      if (key !== cast[this.skitStep]) return;
      this.skitStep++;
      const dog = this.skit.chair && this.actors.get("classmate-dog");
      if (this.skitStep === 2 && dog?.art) {
        const kangaroo = this.actors.get("kangaroo");
        dog.el.style.setProperty("--desk-direction", dog.x <= kangaroo.x ? "-1" : "1");
        dog.el.dataset.deskSkit = "scoot";
      }
      if (this.skitStep === cast.length) {
        const changeAt = at + duration;
        const soundAt = changeAt + 300;
        this.skitEnding = { changeAt, soundAt, end: soundAt + this.skit.stinger[1] + 420 };
        this.busyUntil = this.skitEnding.end;
      }
    }

    advanceSkitEnding(now) {
      const ending = this.skitEnding;
      if (!ending) return;
      if (now >= ending.changeAt && !ending.reacted) {
        ending.reacted = true;
        const [key, pose] = this.skit.reaction || [];
        const actor = this.actors.get(key);
        if (actor?.art) actor.el.dataset.skitPose = pose;
        if (this.skit.chair) {
          const dog = this.actors.get("classmate-dog");
          if (dog?.art) dog.el.dataset.deskSkit = "gone";
        }
      }
      if (now >= ending.soundAt && !ending.played) {
        ending.played = true;
        const [key, duration, gain, text, pose] = this.skit.stinger;
        const actor = this.actors.get(key);
        if (actor) {
          this.audio.accent(actor.row, now, duration / 1000, gain);
          this.move(key, now, { duration, offset: 0, rate: 1, ranges: [[0, duration]] }, text, true);
          if (pose && actor.art) actor.el.dataset.skitPose = pose;
        }
      }
      if (now >= ending.end) {
        const take = this.skit.cast.map((key, index) => ({ key, slot: index * 2, tier: 1 }));
        const live = this.phase === "live";
        if (live) {
          this.saved = take;
          this.notes = [];
          this.pickups = [];
        }
        this.resetSkit();
        this.onSkit?.(take, live);
      }
    }

    perform(key, at, solo = false, natural = false) {
      const actor = this.actors.get(key);
      const witness = this.actors.get("grass-cow");
      if (this.skit?.chair && this.skitStep === 1 && key === "kangaroo" && witness) {
        this.audio.accent(witness.row, at, 0.24, 0.55);
        this.move(witness.row.slug, at, { duration: 270, offset: 0, rate: 1, ranges: [[0, 250]] }, "哞？", true);
        at += 280;
      }
      this.singer = key;
      if (key === "opossum" && !natural && !this.audio.customVoices?.has(key)) {
        this.audio.accent(actor.row, at, 0.13, 0.48);
        this.audio.rest(at, at + GRID);
        this.move(key, at, { duration: BEAT, offset: 0, rate: 1, ranges: [[0, BEAT]] }, SPEECH[key], true);
        this.busyUntil = at + GRID;
        this.trackSkitLine(key, at, BEAT);
        return;
      }
      const shortLead = this.skitStep === 1 && key === this.skit?.shortLead;
      const mode = (key === "laughing-dragon" && !solo) || (key === "crazy-pigeon" && (natural || shortLead)) ? "auto" : "tap";
      const timing = this.audio.play(actor.row, at, mode);
      this.move(key, at, timing, SPEECH[key], true);
      this.busyUntil = at + timing.duration + 18;
      this.trackSkitLine(key, at, timing.duration);
    }

    meet(keys, now) {
      if (keys.length < 2 || this.skitEnding || this.phase === "live" || this.phase === "replay") return;
      const groups = this.meeting ? [this.meeting, ...this.meetings] : this.meetings;
      const overlapping = groups.filter(group => keys.some(key => group.keys.includes(key)));
      if (overlapping.length) {
        const first = overlapping[0];
        for (const key of keys.concat(...overlapping.slice(1).map(group => group.keys))) {
          if (!first.keys.includes(key)) first.keys.push(key);
        }
        this.meetings = this.meetings.filter(group => !overlapping.slice(1).includes(group));
        if (first === this.meeting) this.orderSkitMeeting(first);
        return;
      }
      const group = { keys: keys.slice(), index: 0 };
      if (this.meeting) this.meetings.push(group);
      else this.startMeeting(group, now);
    }

    orderSkitMeeting(group) {
      const cast = this.skit?.cast;
      if (group.skit || !cast?.every(key => group.keys.includes(key))) return;
      group.keys = [...cast, ...group.keys.filter(key => !cast.includes(key))];
      group.index = this.skitStep;
      group.skit = true;
    }

    startMeeting(group, now) {
      this.resetSkit();
      this.orderSkitMeeting(group);
      this.phase = "collision";
      this.meeting = group;
      group.lead = group.skit ? null : this.singer;
      // Announce the gathering immediately, letting any current syllable finish.
      if (now >= this.busyUntil) {
        group.lead = group.keys[group.index++];
        this.perform(group.lead, now, true, true);
      }
    }

    tap(key, now, tier = 1) {
      if (this.skitEnding) return;
      if (["replay", "ambient", "collision"].includes(this.phase)) this.changeTurn(now);
      // Reserve separate ticks for different attacks received in the same eighth.
      // At capacity keep the near-term beats and let the newest tap take the tail.
      const last = this.pickups[this.pickups.length - 1];
      if (!last || last.key !== key || last.tier !== tier) {
        if (this.pickups.length === 4) this.pickups.pop();
        this.pickups.push({ key, tier });
      }
      const firstTap = this.phase !== "live";
      this.lastTap = now;
      this.phase = "live";
      const actor = this.actors.get(key);
      if (actor.el.animate && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
        actor.el.querySelector(".resident-art").animate([
          { transform: "scale(0.96,0.92)" }, { transform: "translateY(-4px) scale(1.04)" }, { transform: "none" }
        ], { duration: 220 });
      }
      if (now >= this.busyUntil && !this.pending.length) {
        this.perform(key, now, firstTap);
        return;
      }
      if (key === "laughing-dragon" || key === "opossum") {
        this.audio.accent(actor.row, now, 0.18, 0.35);
      }
      if (!actor.motion || now >= actor.motion.at + actor.motion.timing.duration) {
        const anticipation = { "big-bark": "吸气…", drog: "举盾", "laughing-dragon": "噗…", opossum: "……",
          "banana-cat": "吸鼻子…", luna: "呼…", "crazy-pigeon": "准备甩头", "happy-frog": "蹲下…",
          cowlai: "抬头", "grass-cow": "皱眉", kangaroo: "瞄一眼", "classmate-dog": "回头",
          "milk-frog": "鼓气…", "cicada-seal": "抬头吸气…", "night-heron": "伸脖", "deepseek-fish": "抱稳饭碗…",
          "administrator-penguin": "站好…", "elegant-penguin": "准备走台步", "bugles-cat": "叼好脆角", "crying-horse": "眨眨眼" };
        this.move(key, now, { duration: GRID, offset: 0, rate: 1, ranges: [[0, GRID]] }, anticipation[key]);
      }
      // Fast repeats give immediate motion and reserve one complete next line.
      if (this.pending[this.pending.length - 1] !== key && this.pending.length < 4) this.pending.push(key);
    }

    beginReplay(step, outro = null) {
      if (!this.saved.length) return false;
      this.changeTurn(performance.now());
      if (this.busyUntil) step = Math.max(step, this.audio.stepAt(this.busyUntil) + 1);
      this.phase = "replay";
      this.replay = { index: 0, due: step, origin: step, beatIndex: 0, nextBeat: step, tail: false, outro };
      return true;
    }

    note(key, step, time, tier) {
      if (this.actors.get(this.singer)?.row.musicClip && time < this.busyUntil) return;
      this.audio.showNote(key, step, time, tier);
    }

    tick(step, time, allowIdle, idleRest = 18) {
      if (this.skitEnding) return;
      if (this.pickups.length) {
        const {key,tier} = this.pickups.shift();
        if (key === "opossum") this.audio.rest(time, time + GRID);
        else this.note(key, step, time, tier);
        this.notes = this.notes.filter(note => step - note.slot < 16);
        this.notes.push({ key, tier, slot: step });
        if (this.notes.length > 8) this.notes.shift();
      }
      if (this.replay) {
        const r = this.replay;
        if (r.beatIndex < this.saved.length && step >= r.nextBeat &&
            this.saved[r.beatIndex].slot <= step - r.origin) {
          const {key,tier} = this.saved[r.beatIndex++];
          r.nextBeat = step + 1;
          if (key === "opossum") this.audio.rest(time, time + GRID);
          else this.note(key, step, time, tier);
        }
      }
      const reactingToLine = REPLIES[this.singer] && time < this.busyUntil;
      if (this.meeting && !reactingToLine && step % 2 === 0) {
        const band = this.meeting.keys.filter(key => key !== this.meeting.lead);
        const key = band[(step / 2) % band.length];
        if (key) {
          this.note(key, step, time, (step / 2) % 3);
          if (step % 4 === 2 && ["laughing-dragon", "opossum"].includes(key)) {
            this.audio.accent(this.actors.get(key).row, time, 0.17, 0.24);
          }
          this.move(key, time, { duration: 210, offset: 0, rate: 1, ranges: [[0, 170]] }, "♪");
        }
      }
      if (performance.now() < this.busyUntil) return;
      if (this.phase === "collision") {
        const group = this.meeting;
        if (group.index < group.keys.length) {
          // Choose among the guests still waiting at this encounter.
          const replies = group.skit && group.index < this.skit.cast.length ? [] : REPLIES[group.lead] || [];
          for (const reply of replies) {
            const at = group.keys.indexOf(reply, group.index);
            if (at < 0) continue;
            group.keys.splice(at, 1);
            group.keys.splice(group.index, 0, reply);
            break;
          }
          const key = group.keys[group.index++];
          group.lead = key;
          this.note(key, step, time);
          this.perform(key, time, true, true);
        } else if (this.meetings.length) {
          this.startMeeting(this.meetings.shift(), time);
        } else {
          this.resetSkit();
          this.meeting = null;
          this.phase = "idle";
          this.nextIdle = step + idleRest;
        }
        return;
      }
      if (this.phase === "replay") {
        const replay = this.replay;
        if (step < replay.due) return;
        if (replay.index < this.saved.length) {
          const note = this.saved[replay.index++];
          this.perform(note.key, time);
          const next = this.saved[replay.index];
          replay.due = step + (next ? Math.max(1, next.slot - note.slot) : 1);
          return;
        }
        if (!replay.tail && this.saved.some(note => note.key === "laughing-dragon")) {
          replay.tail = true;
          replay.due = step + 1;
          this.audio.rest(time, time + GRID);
          return;
        }
        if (replay.tail === true) {
          const actor = this.actors.get("laughing-dragon");
          this.audio.accent(actor.row, time, 0.32, 0.63);
          this.move(actor.row.slug, time, { duration: 320, offset: 0, rate: 1, ranges: [[0, 280]] }, "哈！", true);
          replay.tail = "played";
          this.busyUntil = time + 320;
          return;
        }
        if (replay.outro) {
          const duration = replay.outro.clip[1];
          this.audio.accent(replay.outro, time, duration, 0.89);
          replay.outro = null;
          this.busyUntil = time + duration * 1000;
          return;
        }
        this.phase = "idle";
        this.replay = null;
        this.resetSkit();
        this.nextIdle = step + idleRest;
        return;
      }
      if (this.pending.length) {
        this.perform(this.pending.shift(), time);
        return;
      }
      if (this.phase === "live") {
        if (this.pickups.length || time - this.lastTap < BEAT * 2) return;
        if (this.notes.length >= 2) {
          const origin = this.notes[0].slot;
          this.saved = this.notes.map(note => ({ key: note.key, tier: note.tier, slot: note.slot - origin }));
          const outro = this.remember(this.saved) || null;
          this.beginReplay(step + 1, outro);
          return;
        }
        this.notes = [];
        this.phase = "idle";
        this.resetSkit();
        this.nextIdle = step + idleRest;
      }
      if (this.phase === "ambient") this.phase = "idle";
      if (!this.nextIdle) this.nextIdle = step + idleRest;
      if (allowIdle && step >= this.nextIdle) {
        const choices = Array.from(this.actors.values()).filter(allowIdle);
        if (!choices.length) return;
        this.idleIndex = ((this.idleIndex || 0) + 1) % choices.length;
        this.phase = "ambient";
        this.perform(choices[this.idleIndex].row.slug, time, true, true);
        this.nextIdle = step + idleRest;
      }
    }

    marchCrunch(lead, now) {
      const cat = this.actors.get("bugles-cat");
      if (!cat || !(this.meeting?.keys.includes(cat.row.slug) || this.pending.includes(cat.row.slug) ||
          (this.replay && this.saved.some(note => note.key === cat.row.slug)))) return;
      const played = lead.crunches || (lead.crunches = new Set());
      // The march's marked steps are 1.675 s apart, four beats per bar.
      for (const [start] of lead.timing.ranges) {
        const at = lead.at + (start + 209 - lead.timing.offset) / lead.timing.rate;
        if (at < now - 35 || at > now + 45 || played.has(start)) continue;
        played.add(start);
        this.audio.accent(cat.row, at, 0.16, 0.75);
        this.move(cat.row.slug, at, { duration: 220, offset: 0, rate: 1, ranges: [[0, 200]] }, "咔嚓！");
      }
    }

    draw(now, reduced) {
      this.advanceSkitEnding(now);
      const dancer = this.actors.get(this.singer);
      const lead = dancer?.row.musicClip ? dancer.motion : null;
      const line = dancer?.motion;
      const responding = !reduced && line && now >= line.at && now < line.at + line.timing.duration;
      const position = responding ? line.timing.offset + (now-line.at)*line.timing.rate : 0;
      let tilt = 0, lift = 0, pigeonLeading = false;
      if (lead && now >= lead.at && now < lead.at + lead.timing.duration) {
        if (dancer.row.slug === "elegant-penguin") this.marchCrunch(lead, now);
        const ms = lead.timing.offset + (now - lead.at) * lead.timing.rate;
        pigeonLeading = dancer.row.slug === "crazy-pigeon";
        if (!reduced) {
          if (pigeonLeading) [tilt,lift] = window.PaperFace.flockSway(lead.timing.ranges, ms);
          else {
            const i = lead.timing.ranges.findIndex(([lo,hi]) => ms >= lo && ms < hi);
            if (i >= 0) tilt = i % 2 ? 4 : -6;
          }
        }
      }
      this.actors.forEach((actor,key) => {
        window.PaperFace.respondToLead(actor, responding ? this.singer : null, line?.timing.ranges, position);
        if (this.hasMusicLead) {
          const follows = (pigeonLeading || actor === dancer || !REPLIES[this.singer]) &&
            (pigeonLeading || !this.meeting || this.meeting.keys.includes(key));
          actor.el.style.setProperty("--flock-tilt", (follows ? tilt : 0) + "deg");
          actor.el.style.setProperty("--flock-lift", (pigeonLeading && actor !== dancer ? lift : 0) + "px");
        }
        const motion = actor.motion;
        if (motion && now < motion.at) return;
        if (motion && now < motion.at + motion.timing.duration) {
          if (motion.soloLine) {
            motion.soloLine = false;
            this.onSong?.(actor, motion.at);
          }
          const timing = motion.timing;
          const ms = timing.offset + (now - motion.at) * timing.rate;
          const range = (timing.ranges || []).find(([a, b]) => ms >= a && ms < b);
          const pose = range ? 1 : 0;
          if (actor.pose !== pose) actor.img.src = actor.row.frames[pose];
          window.PaperFace.cueMotion(actor, reduced ? null : range, ms);
          actor.pose = pose;
          if (actor.face) actor.face.render(0);
          actor.line.textContent = motion.text;
          actor.line.hidden = false;
          actor.el.classList.add("playing");
        } else {
          if (motion) {
            actor.motion = null;
            actor.img.src = actor.row.frames[0];
            window.PaperFace.cueMotion(actor);
            actor.pose = 0;
            actor.line.hidden = true;
            actor.el.classList.remove("playing");
          }
          if (!reduced && actor.face) actor.face.render(window.PaperFace.sample(actor.row.idleFace, now));
        }
      });
    }
  }
  window.GrassShow = GrassShow;
}());
