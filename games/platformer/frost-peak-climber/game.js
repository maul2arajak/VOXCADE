/**
 * 04. FROST PEAK CLIMBER (Panjat 3 Puncak Es & Raih Condor — Tamat)
 * A: Lompat Pecah Es | B: Pukul Palu | X: Kapak Es Jauh | Y: Lompat Tinggi
 */
(function (global) {
    'use strict';

    const { W, H, BaseGame, registerGame } = global.VoxCore;
    const A = () => global.VoxAssets;
    const SFX = () => global.VoxSFX;

    class IceClimberGame extends BaseGame {
        constructor(host) {
            super(host);
            this.assetDir = 'games/platformer/frost-peak-climber/assets';
            A().preloadFolder(this.assetDir);
            this.reset();
        }

        reset() {
            this.resetBase(3);
            this.lives = 3;
            this._buildPeak();
        }

        _buildPeak() {
            this.camY = 0;
            this.p = { x: 150, y: 146, vx: 0, vy: 0, onG: true, facing: 1, inv: 0, hitT: 0 };
            this.bricks = [];
            this.yetis = [];
            this.axes = [];

            for (let tier = 0; tier < 6; tier++) {
                const ty = 160 - tier * 38;
                for (let bx = 16; bx <= W - 32; bx += 16) {
                    if (tier > 0 && ((bx + tier * 32) % 96 === 0)) continue;
                    this.bricks.push({ x: bx, y: ty, w: 16, h: 8, alive: true, tier });
                }
                if (tier > 0 && tier < 5) {
                    this.yetis.push({ x: 52 + tier * 34, y: ty - 16, vx: tier % 2 ? 0.9 : -0.9, alive: true });
                }
            }
            this.condor = { x: 140, y: 160 - 5 * 38 - 28, vx: 1.35 };
        }

        update(inp, just) {
            if (this.checkEndRestart(just)) return;

            const p = this.p;
            if (inp.left) {
                p.vx = -2.05;
                p.facing = -1;
            } else if (inp.right) {
                p.vx = 2.05;
                p.facing = 1;
            } else {
                p.vx *= 0.7;
            }

            if ((just.a || just.up) && p.onG) {
                p.vy = -5.55;
                p.onG = false;
                SFX().jump();
            }
            if (just.y && p.onG) {
                p.vy = -6.6;
                p.onG = false;
                this.fx.burst(p.x + 6, p.y + 12 - this.camY, '#BAE6FD', 8, 1.8);
                SFX().jump();
            }
            if (p.hitT > 0) p.hitT--;

            if (just.b && p.hitT === 0) {
                p.hitT = 12;
                SFX().punch();
                for (const y of this.yetis) {
                    if (y.alive && Math.abs(y.x - (p.x + p.facing * 16)) < 20 && Math.abs(y.y - p.y) < 16) {
                        y.alive = false;
                        this.score += 200;
                        SFX().boom();
                    }
                }
            }
            if (just.x && this.axes.length < 2) {
                this.axes.push({ x: p.x + 6, y: p.y + 4, vx: p.facing * 4.0, life: 45 });
                SFX().laser();
            }

            p.vy = Math.min(4.8, p.vy + 0.21);
            p.x += p.vx;
            if (p.x < 16) p.x = W - 28;
            if (p.x > W - 26) p.x = 16;
            const prevB = p.y + 14;
            p.y += p.vy;
            p.onG = false;
            if (p.inv > 0) p.inv--;

            for (const br of this.bricks) {
                if (!br.alive) continue;
                if (p.x + 10 > br.x && p.x + 2 < br.x + br.w) {
                    if (p.vy >= 0 && prevB <= br.y + 5 && p.y + 14 >= br.y) {
                        p.y = br.y - 14;
                        p.vy = 0;
                        p.onG = true;
                    } else if (p.vy < 0 && p.y <= br.y + br.h && p.y - p.vy >= br.y + 2) {
                        br.alive = false;
                        p.vy = 0.7;
                        this.score += 40;
                        this.fx.burst(br.x + 8, br.y - this.camY, '#BAE6FD', 6, 1.8);
                        SFX().stomp();
                    }
                }
            }

            for (let i = this.axes.length - 1; i >= 0; i--) {
                const ax = this.axes[i];
                ax.x += ax.vx;
                let hit = --ax.life <= 0 || ax.x < 0 || ax.x > W;
                for (const y of this.yetis) {
                    if (!hit && y.alive && Math.abs(ax.x - (y.x + 6)) < 12 && Math.abs(ax.y - (y.y + 6)) < 14) {
                        y.alive = false;
                        hit = true;
                        this.score += 200;
                        this.fx.burst(y.x, y.y - this.camY, '#38BDF8', 10, 2);
                        SFX().boom();
                    }
                }
                if (hit) this.axes.splice(i, 1);
            }

            for (const y of this.yetis) {
                if (!y.alive) continue;
                y.x += y.vx;
                if (y.x < 28 || y.x > W - 42) y.vx = -y.vx;
                if (p.inv === 0 && Math.abs(y.x - p.x) < 12 && Math.abs(y.y - p.y) < 13) {
                    this.lives--;
                    p.inv = 70;
                    this.fx.shake = 6;
                    if (this.lives <= 0) {
                        this.failGame();
                        return;
                    }
                    SFX().hit();
                }
            }

            this.condor.x += this.condor.vx;
            if (this.condor.x < 30 || this.condor.x > W - 60) this.condor.vx = -this.condor.vx;
            if (Math.abs(p.x - (this.condor.x + 12)) < 22 && Math.abs(p.y - this.condor.y) < 20) {
                this.completeStageOrWin(800, () => this._buildPeak());
                return;
            }

            this.camY = Math.min(this.camY, p.y - 92);
            if (p.y - this.camY > H + 18) {
                this.lives--;
                if (this.lives <= 0) {
                    this.failGame();
                    return;
                }
                SFX().hit();
                // Respawn aman di atas pijakan es terdekat dalam layar kamera
                let safeBrick = null;
                for (const br of this.bricks) {
                    if (br.y > this.camY + 36 && br.y < this.camY + H - 16) {
                        br.alive = true;
                        safeBrick = br;
                        break;
                    }
                }
                if (safeBrick) {
                    p.x = safeBrick.x + 2;
                    p.y = safeBrick.y - 14;
                } else {
                    p.x = 150;
                    p.y = this.camY + 60;
                }
                p.vy = 0;
                p.onG = true;
                p.inv = 75;
            }

            this.fx.update();
            this.host.reportScore(this.score);
        }

        draw(ctx) {
            A().drawBg(ctx, this.assetDir, '#0C1E38');
            const cy = this.camY | 0;
            for (const br of this.bricks) {
                if (!br.alive) continue;
                const by = br.y - cy;
                if (by < -10 || by > H + 10) continue;
                ctx.fillStyle = '#38BDF8';
                ctx.fillRect(br.x, by, 15, 8);
                ctx.fillStyle = '#E0F2FE';
                ctx.fillRect(br.x, by, 15, 2);
            }
            for (const y of this.yetis) {
                if (y.alive) A().draw(ctx, 'yeti', y.x, y.y - cy, 1.3, y.vx < 0);
            }
            ctx.fillStyle = '#E0F2FE';
            for (const ax of this.axes) ctx.fillRect(ax.x | 0, (ax.y - cy) | 0, 6, 4);

            ctx.fillStyle = '#F2B705';
            ctx.fillRect(this.condor.x | 0, (this.condor.y - cy) | 0, 26, 8);
            if (this.p.inv % 4 < 2) {
                A().draw(ctx, 'bomber', this.p.x, this.p.y - cy, 1.3, this.p.facing < 0);
            }
            this.fx.draw(ctx);
            this.host.drawHudBar(ctx, [
                `SCORE ${String(this.score).padStart(6, '0')}`,
                `PEAK ${this.stage}/3`,
                `HP ${'♥'.repeat(Math.max(0, this.lives))}`
            ]);
        }
    }

    registerGame('iceclimber', {
        cls: IceClimberGame,
        title: 'Frost Peak Climber',
        genre: 'Platformer',
        kw: ['frost', 'climber', 'ice']
    });
})(window);
