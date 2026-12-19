(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.ReactorBounce = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
    'use strict';

    const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));
    // Opus's original, unfiltered four-beat phrase (bounce-baseline.js).
    const tail = [[.467, .85], [.533, .644], [.6, .583], [.667, .556],
        [.733, .544], [.8, .544], [.867, .55], [.933, .6], [.985, .62], [1, .955]];
    const keys = [
        [[0, .955], [.067, .994], [.133, 1], [.2, 1.006], [.267, 1.022], [.333, 1.061], [.4, 1], ...tail],
        [[0, .95], [.067, .99], [.133, .994], [.2, .994], [.267, .983], [.333, .967], [.4, .9], ...tail]
    ];
    const curves = keys.map(points => {
        const slopes = points.slice(1).map((p, i) => (p[1] - points[i][1]) / (p[0] - points[i][0]));
        const wrapped = [slopes[slopes.length - 1], ...slopes, slopes[0]];
        const tangents = points.map((p, i) => {
            const a = wrapped[i], b = wrapped[i + 1];
            return a * b > 0 ? 2 / (1 / a + 1 / b) : 0;
        });
        return { points, tangents };
    });
    function sample(curve, phase) {
        const { points, tangents } = curve;
        let i = 1;
        while (i < points.length - 1 && points[i][0] < phase) i++;
        const [x0, y0] = points[i - 1], [x1, y1] = points[i];
        const width = x1 - x0, t = clamp((phase - x0) / width), t2 = t * t, t3 = t2 * t;
        return (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * width * tangents[i - 1]
            + (-2 * t3 + 3 * t2) * y1 + (t3 - t2) * width * tangents[i];
    }

    function ratio(beat) {
        const whole = Math.floor(beat), phase = beat - whole;
        return sample(curves[((whole % 4) + 4) % 4 === 3 ? 1 : 0], phase);
    }
    function heightAt(beat, radius, amount = 1) {
        // Opus's original volume-preserving dome, including the rim's .06-beat lag.
        const s = ratio(beat - .06 * radius);
        const edgeRadius = .86 / Math.sqrt(Math.max(.2, s));
        const x = radius / edgeRadius;
        if (x >= 1) return 0;
        return clamp(amount * 4.0 * s * Math.sqrt(1 - x * x), 0, 5.2);
    }

    class Motion {
        constructor() { this.reset(); }
        reset() {
            this.period = 60 / 130;
            this.beat = 0;
            this.twist = 0;
            this.amount = 0;
            this.correction = 0;
            this.time = 0;
            this.lastOnset = -100;
            this.intervals = [];
        }
        onset(time) {
            const interval = time - this.lastOnset;
            if (interval < .26) return;
            this.lastOnset = time;
            if (interval < .34 || interval > .68) {
                this.intervals.length = 0;
                return;
            }
            this.intervals.push(interval);
            if (this.intervals.length > 4) this.intervals.shift();
            if (this.intervals.length < 2) return;
            const sorted = [...this.intervals].sort((a, b) => a - b);
            const period = sorted[sorted.length >> 1];
            if (Math.abs(interval - period) < .06) {
                this.period += (period - this.period) * .3;
                this.correction = Math.round(this.beat) - this.beat;
            }
        }
        update(dt, active = true) {
            const target = active ? 1 : 0;
            this.amount += (target - this.amount) * (1 - Math.exp(-dt / (target > this.amount ? .18 : .30)));
            if (this.amount < .0001 && target === 0) this.amount = 0;
            if (1 - this.amount < .0001 && target === 1) this.amount = 1;
            if (this.lastOnset + 2 < this.time) this.period += (60 / 130 - this.period) * (1 - Math.exp(-dt));
            const shift = this.correction * (1 - Math.exp(-dt * 3));
            this.correction -= shift;
            this.beat = (this.beat + dt / this.period + shift) % 4;
            this.time += dt;
            this.twist = (this.twist + dt * (Math.PI * 2 / 3) * this.amount) % (Math.PI * 2);
        }
        height(radius) {
            return heightAt(this.beat, radius, this.amount);
        }
    }
    return { Motion, ratio, originalRatio: ratio, heightAt };
});
