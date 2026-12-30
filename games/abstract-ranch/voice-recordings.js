(function () {
  "use strict";

  const MAX_MS = 10000;
  const BONUS_TIERS = [{ score: 80, bonus: 10 }, { score: 65, bonus: 5 }];

  function bonusForScore(score) {
    return BONUS_TIERS.find(tier => score >= tier.score)?.bonus || 0;
  }

  async function openLibrary() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open("abstract-ranch:voice-recordings", 1);
      request.onupgradeneeded = () => request.result.createObjectStore("voices", { keyPath: "slug" });
      request.onsuccess = () => resolve(request.result);
      request.onerror = request.onblocked = () => reject(request.error || new Error("Voice storage unavailable"));
    });
  }

  function transact(db, mode, operation) {
    return new Promise((resolve, reject) => {
      const transaction = db.transaction("voices", mode);
      const request = operation(transaction.objectStore("voices"));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error || new Error("Voice storage interrupted"));
    });
  }

  class VoiceLibrary {
    constructor() {
      this.entries = new Map();
      this.ready = openLibrary().then(async db => {
        const entries = await transact(db, "readonly", store => store.getAll());
        for (const entry of entries) {
          if (entry.blob instanceof Blob && entry.blob.size) this.entries.set(entry.slug, entry);
        }
        this.db = db;
      }).catch(() => {});
    }

    async write(slug, entry) {
      await this.ready;
      if (!this.db) throw new Error("Voice storage unavailable");
      await transact(this.db, "readwrite", store => entry ? store.put(entry) : store.delete(slug));
      if (entry) this.entries.set(slug, entry);
      else this.entries.delete(slug);
    }
  }

  function profile(buffer, offset = 0, length = buffer.duration - offset) {
    const samples = buffer.getChannelData(0);
    const rate = buffer.sampleRate;
    const frame = Math.round(rate * 0.02);
    const start = Math.round(offset * rate);
    const end = Math.min(samples.length, Math.round((offset + length) * rate));
    const energy = [];
    for (let from = start; from < end; from += frame) {
      const to = Math.min(from + frame, end);
      let total = 0;
      for (let i = from; i < to; i += 4) total += samples[i] * samples[i];
      energy.push(Math.sqrt(total / Math.ceil((to - from) / 4)));
    }
    const peak = Math.max(...energy);
    if (!(peak >= 0.008)) return null;
    const threshold = Math.max(0.005, peak * 0.10);
    const first = energy.findIndex(value => value >= threshold);
    let last = energy.length - 1;
    while (energy[last] < threshold) last--;
    if (last - first < 7) return null;
    const voiced = energy.slice(first, last + 1);
    const active = voiced.filter(value => value >= threshold);
    if (active.length < 7) return null;
    const sorted = active.slice().sort((a, b) => a - b);
    const loud = sorted[Math.floor((sorted.length - 1) * 0.85)];
    const paddedStart = Math.max(0, first - 2);
    return {
      duration: voiced.length * frame / rate,
      shape: contour(voiced.map(value => Math.min(1, value / loud))),
      offset: offset + paddedStart * frame / rate,
      length: Math.min(end - start, (last + 4) * frame) / rate - paddedStart * frame / rate,
      gain: Math.min(3, Math.max(0.35, 0.14 / loud))
    };
  }

  function contour(values) {
    return Array.from({ length: 24 }, (_, i) => {
      const start = Math.floor(i * values.length / 24);
      const end = Math.max(start + 1, Math.floor((i + 1) * values.length / 24));
      return values.slice(start, end).reduce((sum, value) => sum + value, 0) / (end - start);
    });
  }

  function similarity(reference, take) {
    if (!reference) return null;
    const original = reference.shape;
    const recording = take.shape;
    const distance = Math.min(...[-1, 0, 1].map(shift => original.reduce((sum, value, i) => {
      const index = Math.max(0, Math.min(i + shift, recording.length - 1));
      return sum + Math.abs(value - recording[index]);
    }, 0) / original.length));
    const length = Math.min(reference.duration, take.duration) / Math.max(reference.duration, take.duration);
    const rhythm = Math.max(0, 1 - distance * 1.9);
    return Math.round(100 * (length * 0.45 + rhythm * 0.55));
  }

  async function decode(ctx, blob) {
    const data = await blob.arrayBuffer();
    return new Promise((resolve, reject) => ctx.decodeAudioData(data, resolve, reject));
  }

  function stopStream(stream) {
    try { window.toy?.stopMedia?.(stream); } catch (error) {}
    stream.getTracks().forEach(track => track.stop());
  }

  async function record(signal, started) {
    const stream = await (window.toy?.requestMicrophone
      ? window.toy.requestMicrophone()
      : navigator.mediaDevices.getUserMedia({ audio: true }));
    if (signal.aborted) {
      stopStream(stream);
      return null;
    }
    return new Promise((resolve, reject) => {
      let recorder, timer, finished = false;
      const chunks = [];
      const stop = () => {
        if (recorder?.state === "recording") recorder.stop();
      };
      const cancel = () => {
        stop();
        finish(null);
      };
      const finish = (blob, error) => {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        signal.removeEventListener("abort", cancel);
        stopStream(stream);
        if (error) reject(error);
        else resolve(blob);
      };
      try {
        recorder = new MediaRecorder(stream);
        recorder.ondataavailable = event => {
          if (event.data.size) chunks.push(event.data);
        };
        recorder.onstop = () => {
          if (!signal.aborted) finish(new Blob(chunks, { type: recorder.mimeType }));
        };
        recorder.onerror = event => finish(null, event.error || new Error("Recording interrupted"));
        signal.addEventListener("abort", cancel, { once: true });
        recorder.start();
        timer = setTimeout(stop, MAX_MS);
        started(stop);
      } catch (error) {
        finish(null, error);
      }
    });
  }

  window.RanchVoices = { VoiceLibrary, MAX_MS, BONUS_TIERS, bonusForScore, profile, similarity, decode, record };
}());
