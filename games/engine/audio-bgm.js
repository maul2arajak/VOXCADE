/**
 * VOXCADE Core Module 2 — Chiptune SFX & 30 Unique BGM Soundtracks
 * Lokasi: games/engine/audio-bgm.js
 */
(function (global) {
    'use strict';

    const BGM_TRACKS = {
        voxbros:    { bpm: 150, wave: 'square',   gate: 0.72, bass: [48, 55, 52, 55, 53, 57, 55, 43], lead: [76, 76, 0, 76, 0, 72, 76, 0, 79, 0, 0, 0, 67, 0, 0, 0, 72, 0, 67, 0, 64, 0, 69, 71, 70, 69, 67, 76, 79, 81, 77, 79] },
        dungeon:    { bpm: 154, wave: 'sawtooth', gate: 0.68, bass: [38, 38, 45, 38, 41, 41, 40, 33], lead: [62, 65, 69, 74, 72, 69, 65, 62, 64, 67, 70, 76, 74, 69, 67, 64, 62, 69, 74, 77, 76, 74, 72, 69, 68, 71, 74, 77, 76, 0, 69, 0] },
        jungle:     { bpm: 132, wave: 'triangle', gate: 0.80, bass: [41, 45, 48, 45, 46, 48, 43, 48], lead: [65, 0, 69, 72, 74, 72, 69, 0, 67, 0, 70, 74, 72, 0, 65, 0, 69, 69, 72, 77, 76, 74, 72, 69, 67, 70, 69, 67, 65, 0, 0, 0] },
        iceclimber: { bpm: 142, wave: 'triangle', gate: 0.65, bass: [43, 50, 47, 50, 48, 52, 50, 43], lead: [79, 74, 71, 74, 79, 83, 79, 0, 81, 76, 72, 76, 81, 84, 79, 0, 78, 74, 79, 83, 86, 83, 79, 74, 76, 79, 78, 74, 79, 0, 0, 0] },
        gravity:    { bpm: 162, wave: 'square',   gate: 0.60, bass: [40, 52, 47, 52, 43, 55, 45, 57], lead: [64, 71, 76, 71, 67, 71, 79, 71, 66, 71, 78, 71, 64, 71, 76, 0, 76, 74, 71, 67, 72, 71, 69, 64, 66, 69, 71, 75, 76, 0, 64, 0] },

        manor:      { bpm: 94,  wave: 'triangle', gate: 0.88, bass: [36, 0, 43, 0, 39, 0, 38, 0],     lead: [72, 75, 74, 72, 68, 0, 67, 0, 72, 75, 79, 78, 74, 0, 0, 0, 77, 75, 72, 71, 68, 67, 65, 68, 67, 0, 62, 0, 60, 0, 0, 0] },
        zombie:     { bpm: 126, wave: 'sawtooth', gate: 0.55, bass: [30, 30, 0, 30, 31, 30, 0, 33],   lead: [54, 0, 55, 54, 0, 57, 55, 54, 58, 0, 55, 54, 0, 52, 54, 0, 61, 62, 61, 58, 55, 54, 55, 58, 57, 0, 55, 0, 54, 0, 0, 0] },
        crypt:      { bpm: 118, wave: 'sawtooth', gate: 0.85, bass: [33, 40, 45, 40, 38, 44, 40, 33], lead: [69, 72, 76, 81, 80, 76, 74, 71, 72, 69, 65, 69, 68, 71, 76, 0, 77, 74, 71, 68, 69, 72, 76, 81, 80, 77, 76, 71, 69, 0, 0, 0] },
        vhs:        { bpm: 86,  wave: 'triangle', gate: 0.92, bass: [34, 0, 33, 0, 29, 0, 28, 0],     lead: [70, 0, 69, 0, 64, 65, 0, 0, 68, 0, 67, 0, 61, 0, 60, 0, 70, 69, 64, 0, 63, 62, 58, 0, 61, 0, 60, 0, 58, 0, 0, 0] },
        vampire:    { bpm: 168, wave: 'square',   gate: 0.74, bass: [38, 50, 45, 50, 46, 50, 49, 45], lead: [74, 76, 77, 74, 81, 0, 79, 77, 76, 74, 73, 74, 76, 0, 69, 0, 77, 79, 81, 82, 81, 79, 77, 76, 74, 77, 76, 73, 74, 0, 0, 0] },

        fighter:    { bpm: 158, wave: 'sawtooth', gate: 0.75, bass: [40, 40, 47, 40, 36, 36, 38, 38], lead: [64, 67, 71, 74, 76, 0, 74, 71, 72, 76, 79, 76, 74, 0, 71, 0, 64, 67, 71, 76, 79, 78, 76, 74, 72, 71, 69, 71, 64, 0, 0, 0] },
        brawler:    { bpm: 136, wave: 'square',   gate: 0.65, bass: [33, 33, 43, 45, 36, 36, 38, 40], lead: [69, 0, 72, 69, 74, 72, 0, 69, 76, 0, 74, 72, 71, 69, 67, 0, 69, 72, 76, 79, 76, 74, 72, 69, 67, 69, 72, 71, 69, 0, 0, 0] },
        samurai:    { bpm: 116, wave: 'triangle', gate: 0.78, bass: [38, 45, 38, 0, 39, 45, 38, 0],   lead: [62, 63, 67, 69, 74, 0, 69, 67, 63, 62, 0, 63, 67, 69, 67, 0, 74, 75, 79, 74, 69, 67, 63, 67, 69, 67, 63, 62, 62, 0, 0, 0] },
        boxing:     { bpm: 148, wave: 'sawtooth', gate: 0.70, bass: [36, 36, 43, 36, 41, 41, 43, 43], lead: [60, 0, 60, 63, 67, 0, 67, 70, 72, 0, 75, 74, 72, 0, 67, 0, 68, 68, 72, 75, 74, 70, 67, 70, 72, 72, 70, 71, 72, 0, 0, 0] },

        shooter:    { bpm: 172, wave: 'square',   gate: 0.62, bass: [42, 54, 49, 54, 45, 57, 47, 59], lead: [66, 69, 73, 78, 76, 73, 69, 73, 66, 71, 74, 78, 80, 78, 73, 0, 81, 78, 76, 73, 74, 71, 69, 66, 68, 71, 73, 77, 78, 0, 0, 0] },
        commando:   { bpm: 162, wave: 'sawtooth', gate: 0.70, bass: [43, 43, 50, 43, 46, 46, 48, 50], lead: [67, 70, 74, 0, 75, 74, 70, 67, 72, 74, 75, 77, 74, 0, 70, 0, 79, 77, 74, 70, 75, 74, 72, 70, 69, 72, 74, 73, 74, 0, 67, 0] },
        tank:       { bpm: 134, wave: 'square',   gate: 0.76, bass: [46, 53, 46, 53, 51, 53, 48, 53], lead: [70, 70, 70, 65, 70, 74, 77, 0, 75, 74, 72, 70, 72, 74, 65, 0, 70, 74, 77, 82, 81, 79, 77, 74, 75, 77, 74, 72, 70, 0, 0, 0] },
        skyviper:   { bpm: 156, wave: 'square',   gate: 0.78, bass: [45, 52, 49, 52, 50, 54, 52, 40], lead: [69, 73, 76, 81, 80, 78, 76, 73, 74, 78, 81, 78, 76, 0, 73, 0, 71, 74, 78, 80, 81, 76, 73, 69, 71, 73, 74, 76, 81, 0, 0, 0] },
        asteroids:  { bpm: 128, wave: 'triangle', gate: 0.58, bass: [35, 35, 34, 34, 31, 31, 30, 30], lead: [71, 0, 78, 0, 74, 71, 66, 0, 70, 0, 76, 0, 73, 70, 66, 0, 71, 74, 78, 83, 82, 78, 74, 71, 73, 76, 78, 73, 71, 0, 0, 0] },
        moonbuggy:  { bpm: 138, wave: 'square',   gate: 0.68, bass: [39, 43, 46, 48, 46, 43, 44, 46], lead: [63, 67, 70, 72, 70, 67, 63, 0, 68, 72, 75, 72, 70, 67, 70, 0, 75, 73, 70, 67, 68, 70, 72, 68, 67, 70, 68, 65, 63, 0, 0, 0] },
        subhunt:    { bpm: 108, wave: 'triangle', gate: 0.82, bass: [37, 0, 44, 0, 40, 0, 39, 0],     lead: [85, 0, 0, 0, 61, 64, 68, 69, 68, 64, 61, 0, 85, 0, 0, 0, 64, 68, 73, 72, 68, 66, 64, 63, 61, 64, 63, 60, 61, 0, 0, 0] },

        drift:      { bpm: 166, wave: 'sawtooth', gate: 0.74, bass: [45, 45, 57, 45, 43, 43, 41, 43], lead: [69, 73, 76, 79, 78, 76, 73, 69, 67, 71, 74, 79, 76, 0, 73, 0, 74, 76, 78, 81, 79, 76, 74, 71, 73, 76, 74, 71, 69, 0, 0, 0] },
        moto:       { bpm: 170, wave: 'sawtooth', gate: 0.68, bass: [40, 40, 47, 52, 45, 45, 47, 47], lead: [64, 68, 71, 76, 76, 78, 76, 71, 69, 73, 76, 78, 76, 71, 68, 0, 71, 75, 78, 80, 76, 71, 69, 73, 71, 68, 66, 68, 64, 0, 0, 0] },

        catcher:    { bpm: 152, wave: 'square',   gate: 0.66, bass: [50, 57, 54, 57, 55, 59, 57, 45], lead: [74, 78, 81, 86, 83, 81, 78, 74, 79, 83, 86, 83, 81, 0, 78, 0, 76, 79, 81, 85, 86, 81, 78, 74, 76, 78, 79, 81, 74, 0, 0, 0] },
        arkanoid:   { bpm: 142, wave: 'square',   gate: 0.72, bass: [43, 50, 46, 50, 48, 51, 50, 38], lead: [67, 70, 74, 79, 77, 75, 74, 70, 72, 75, 79, 75, 74, 0, 70, 0, 75, 74, 72, 70, 69, 72, 74, 78, 79, 74, 70, 69, 67, 0, 0, 0] },
        chomp:      { bpm: 150, wave: 'square',   gate: 0.56, bass: [47, 54, 51, 54, 48, 55, 47, 42], lead: [71, 83, 78, 75, 83, 78, 0, 75, 72, 84, 79, 76, 84, 79, 0, 76, 71, 83, 78, 75, 83, 78, 0, 75, 76, 77, 78, 80, 83, 0, 0, 0] },
        frogger:    { bpm: 144, wave: 'square',   gate: 0.70, bass: [48, 55, 52, 55, 53, 57, 55, 43], lead: [72, 74, 76, 77, 76, 74, 72, 0, 76, 77, 79, 81, 79, 77, 76, 0, 72, 0, 72, 0, 72, 74, 76, 77, 76, 74, 74, 71, 72, 0, 0, 0] },
        bomber:     { bpm: 154, wave: 'square',   gate: 0.68, bass: [41, 48, 45, 48, 46, 50, 48, 36], lead: [77, 76, 77, 72, 69, 72, 77, 0, 79, 77, 76, 74, 72, 0, 67, 0, 77, 76, 77, 81, 79, 77, 76, 74, 72, 76, 74, 70, 65, 0, 0, 0] },
        snake:      { bpm: 148, wave: 'sawtooth', gate: 0.60, bass: [44, 44, 51, 56, 42, 42, 44, 47], lead: [68, 71, 75, 68, 76, 75, 71, 68, 66, 70, 73, 75, 71, 68, 75, 0, 80, 78, 75, 71, 73, 71, 68, 66, 68, 71, 75, 74, 75, 0, 68, 0] },
        blocks:     { bpm: 150, wave: 'square',   gate: 0.76, bass: [40, 52, 45, 57, 44, 56, 45, 57], lead: [76, 71, 72, 74, 72, 71, 69, 69, 72, 76, 74, 72, 71, 71, 72, 74, 76, 0, 72, 0, 69, 0, 69, 0, 74, 77, 81, 79, 77, 76, 72, 76] }
    };

    function midiToHz(n) {
        return 440 * Math.pow(2, (n - 69) / 12);
    }

    class ChiptuneSFX {
        constructor() {
            this.ctx = null;
            this.muted = false;
            this.trackId = 'voxbros';
            this.stepIdx = 0;
            this.stepAcc = 0;
            this._bindAutoUnlock();
        }

        _bindAutoUnlock() {
            if (typeof window === 'undefined' || !window.addEventListener) return;
            const unlock = () => { this._ensure(); };
            window.addEventListener('pointerdown', unlock, { passive: true });
            window.addEventListener('keydown', unlock, { passive: true });
        }

        _ensure() {
            if (this.muted) return false;
            if (!this.ctx) {
                const AC = window.AudioContext || window.webkitAudioContext;
                if (AC) this.ctx = new AC();
            }
            if (this.ctx && this.ctx.state === 'suspended') {
                this.ctx.resume().catch(() => {});
            }
            return !!(this.ctx && this.ctx.state === 'running');
        }

        setTrack(cartId) {
            const next = BGM_TRACKS[cartId] ? cartId : 'voxbros';
            this.trackId = next;
            this.stepIdx = 0;
            this.stepAcc = 0;
        }

        tickBgm(canPlay) {
            if (!canPlay || this.muted) return;
            if (!this.ctx || this.ctx.state !== 'running') return;
            const tr = BGM_TRACKS[this.trackId] || BGM_TRACKS.voxbros;
            const framesPerStep = Math.max(5, Math.round((60 * 60) / (tr.bpm * 2)));
            if (++this.stepAcc < framesPerStep) return;
            this.stepAcc = 0;

            const stepSec = framesPerStep / 60;
            const lNote = tr.lead[this.stepIdx % tr.lead.length];
            if (lNote > 0) {
                const hz = midiToHz(lNote);
                this.tone(hz, hz, stepSec * (tr.gate || 0.72), tr.wave || 'square', 0.025, 0);
            }
            if (this.stepIdx % 2 === 0) {
                const bNote = tr.bass[(this.stepIdx >> 1) % tr.bass.length];
                if (bNote > 0) {
                    const bHz = midiToHz(bNote);
                    this.tone(bHz, bHz, stepSec * 1.65, 'triangle', 0.024, 0);
                }
            }
            this.stepIdx = (this.stepIdx + 1) % tr.lead.length;
        }

        tone(freq, endFreq, dur, type = 'square', vol = 0.065, delay = 0) {
            if (!this._ensure()) return;
            const t0 = this.ctx.currentTime + delay;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(freq, t0);
            if (endFreq !== freq) {
                osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), t0 + dur);
            }
            gain.gain.setValueAtTime(vol, t0);
            gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(t0);
            osc.stop(t0 + dur + 0.01);
        }

        jump()    { this.tone(240, 610, 0.12, 'square', 0.06); }
        coin()    { this.tone(988, 988, 0.05, 'square', 0.06, 0); this.tone(1319, 1319, 0.13, 'square', 0.06, 0.05); }
        laser()   { this.tone(860, 195, 0.08, 'sawtooth', 0.05); }
        punch()   { this.tone(220, 72, 0.09, 'triangle', 0.09); }
        slash()   { this.tone(560, 135, 0.08, 'triangle', 0.08); }
        stomp()   { this.tone(190, 440, 0.1, 'square', 0.07); }
        boost()   { this.tone(160, 640, 0.16, 'sawtooth', 0.06); }
        powerup() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, f, 0.07, 'square', 0.06, i * 0.055)); }
        hit()     { this.tone(145, 48, 0.2, 'sawtooth', 0.09); this.tone(105, 42, 0.2, 'square', 0.07); }
        boom()    { this.tone(120, 36, 0.24, 'sawtooth', 0.09); }
        clear()   { [523, 659, 784, 1046, 1318].forEach((f, i) => this.tone(f, f, 0.09, 'square', 0.07, i * 0.07)); }
        victory() { [523, 659, 784, 1046, 784, 1046, 1318, 1568].forEach((f, i) => this.tone(f, f, 0.12, 'square', 0.075, i * 0.085)); }
    }

    global.VoxSFX = new ChiptuneSFX();
})(window);
