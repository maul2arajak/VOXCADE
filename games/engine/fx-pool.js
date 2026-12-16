/**
 * VOXCADE Core Module 3 — Visual Particle FX Pool & Base Game Helpers
 * Lokasi: games/engine/fx-pool.js
 */
(function (global) {
    'use strict';

    const W = 320;
    const H = 180;

    class FXPool {
        constructor() {
            this.particles = [];
            this.popups = [];
            this.shake = 0;
        }

        burst(x, y, color, count = 10, speed = 2.2) {
            for (let i = 0; i < count; i++) {
                const a = Math.random() * Math.PI * 2;
                const s = 0.5 + Math.random() * speed;
                this.particles.push({
                    x,
                    y,
                    vx: Math.cos(a) * s,
                    vy: Math.sin(a) * s - 0.4,
                    life: 16 + ((Math.random() * 12) | 0),
                    color,
                    size: Math.random() > 0.5 ? 2 : 1
                });
            }
        }

        popup(x, y, text, color = '#F2B705') {
            this.popups.push({ x, y, text, color, life: 36 });
        }

        update() {
            if (this.shake > 0) {
                this.shake = Math.max(0, this.shake - 0.8);
            }
            for (let i = this.particles.length - 1; i >= 0; i--) {
                const p = this.particles[i];
                p.x += p.vx;
                p.y += p.vy;
                p.vy += 0.07;
                if (--p.life <= 0) {
                    this.particles.splice(i, 1);
                }
            }
            for (let i = this.popups.length - 1; i >= 0; i--) {
                const t = this.popups[i];
                t.y -= 0.45;
                if (--t.life <= 0) {
                    this.popups.splice(i, 1);
                }
            }
        }

        draw(ctx, camX = 0) {
            for (const p of this.particles) {
                ctx.fillStyle = p.color;
                ctx.fillRect(Math.round(p.x - camX), Math.round(p.y), p.size, p.size);
            }
            ctx.font = 'bold 8px monospace';
            for (const t of this.popups) {
                ctx.fillStyle = '#090B10';
                ctx.fillText(t.text, Math.round(t.x - camX) + 1, Math.round(t.y) + 1);
                ctx.fillStyle = t.color;
                ctx.fillText(t.text, Math.round(t.x - camX), Math.round(t.y));
            }
        }
    }

    function clamp(val, min, max) {
        return Math.max(min, Math.min(max, val));
    }

    function overlap(ax, ay, aw, ah, bx, by, bw, bh) {
        return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
    }

    /**
     * Base class untuk seluruh 30 game agar setiap game memiliki sistem
     * Stage Clear & Penyelesaian Tamat/Menang (Victory) yang logis & konsisten.
     */
    class BaseGame {
        constructor(host) {
            this.host = host;
            this.score = 0;
            this.stage = 1;
            this.maxStage = 3;
            this.gameOver = false;
            this.victory = false;
            this.stageBannerT = 0;
            this.fx = new FXPool();
        }

        resetBase(maxStage = 3) {
            this.score = 0;
            this.stage = 1;
            this.maxStage = maxStage;
            this.gameOver = false;
            this.victory = false;
            this.stageBannerT = 36;
            this.fx = new FXPool();
        }

        checkEndRestart(just) {
            if (this.gameOver || this.victory) {
                if (just.a || just.start) {
                    this.reset();
                }
                return true;
            }
            if (this.stageBannerT > 0) {
                this.stageBannerT--;
            }
            return false;
        }

        completeStageOrWin(bonus = 500, onNextStage = null) {
            this.score += bonus;
            this.host.reportScore(this.score);
            if (this.stage >= this.maxStage) {
                this.victory = true;
                global.VoxSFX.victory();
                this.host.feedback('COIN');
                return true;
            }
            this.stage++;
            this.stageBannerT = 45;
            global.VoxSFX.clear();
            if (onNextStage) {
                onNextStage(this.stage);
            }
            return false;
        }

        winDirect(bonus = 1000) {
            this.score += bonus;
            this.victory = true;
            this.host.reportScore(this.score);
            global.VoxSFX.victory();
            this.host.feedback('COIN');
        }

        failGame() {
            this.gameOver = true;
            this.host.reportScore(this.score);
            global.VoxSFX.hit();
            this.host.feedback('HIT');
        }
    }

    const REGISTRY = {};

    function registerGame(id, meta) {
        REGISTRY[id] = meta;
    }

    global.VoxCore = {
        W,
        H,
        FXPool,
        BaseGame,
        clamp,
        overlap,
        REGISTRY,
        registerGame
    };
})(window);
