/**
 * 05. CHRONO GRAVITY FLIP (Zero-G Inversion Runner — 3 Sektor Warp Tamat)
 * A: Balik Gravitasi | B: Dash Maju | X: Laser Hancur Gerbang | Y: Magnet Inti
 */
(function (global) {
    'use strict';

    const { W, H, BaseGame, clamp, registerGame } = global.VoxCore;
    const A = () => global.VoxAssets;
    const SFX = () => global.VoxSFX;

    class GravityFlipGame extends BaseGame {
        constructor(host) {
            super(host);
            this.assetDir = 'games/platformer/chrono-gravity-flip/assets';
            A().preloadFolder(this.assetDir);
            this.reset();
        }

        reset() {
            this.resetBase(3);
            this.lives = 3;
            this._buildSector(1);
        }

        _buildSector(st) {
            this.spd = 2.1 + st * 0.35;
            this.dist = 0;
            this.targetDist = 900 + st * 250;
            this.p = { x: 64, y: 144, grav: 1, airFlip: true, inv: 25 };
            this.gates = [];
            this.cores = [];
            this.lasers = [];
            this.spawnT = 16;
        }

        update(inp, just) {
            if (this.checkEndRestart(just)) return;

            const p = this.p;
            if (inp.left) p.x = clamp(p.x - 1.9, 20, 190);
            if (inp.right) p.x = clamp(p.x + 1.9, 20, 190);

            if ((just.a || just.up || just.down) && p.airFlip) {
                p.grav = -p.grav;
                p.airFlip = false;
                SFX().jump();
                this.fx.burst(p.x + 6, p.y + 7, '#38BDF8', 7, 1.6);
            }
            if (just.b) {
                p.x = clamp(p.x + 26, 20, 200);
                p.inv = Math.max(p.inv, 18);
                this.fx.burst(p.x, p.y + 6, '#38BDF8', 8, 2);
                SFX().boost();
            }
            if (just.x && this.lasers.length < 2) {
                this.lasers.push({ x: p.x + 12, y: p.y + 6 });
                SFX().laser();
            }
            if (just.y) {
                for (const c of this.cores) {
                    c.pull = true;
                }
                SFX().powerup();
            }

            p.y += p.grav * 4.3;
            if (p.y >= 144) {
                p.y = 144;
                p.airFlip = true;
            }
            if (p.y <= 26) {
                p.y = 26;
                p.airFlip = true;
            }
            if (p.inv > 0) p.inv--;

            this.dist += this.spd;
            this.score += 1;

            if (--this.spawnT <= 0 && this.dist < this.targetDist - 120) {
                this.spawnT = Math.max(28, Math.round(76 / this.spd));
                const top = Math.random() < 0.5;
                this.gates.push({ x: W + 10, y: top ? 26 : 102, h: 56 });
                this.cores.push({ x: W + 38, y: top ? 136 : 34, pull: false });
            }

            for (let i = this.lasers.length - 1; i >= 0; i--) {
                const l = this.lasers[i];
                l.x += 5.5;
                let hit = l.x > W + 10;
                for (let j = this.gates.length - 1; j >= 0 && !hit; j--) {
                    const g = this.gates[j];
                    if (l.x >= g.x && l.x <= g.x + 14 && l.y >= g.y - 4 && l.y <= g.y + g.h + 4) {
                        hit = true;
                        this.score += 100;
                        this.fx.burst(g.x, g.y + 24, '#E60012', 12, 2.2);
                        this.gates.splice(j, 1);
                        SFX().boom();
                    }
                }
                if (hit) this.lasers.splice(i, 1);
            }

            for (let i = this.gates.length - 1; i >= 0; i--) {
                const g = this.gates[i];
                g.x -= this.spd;
                if (p.inv === 0 && p.x + 10 > g.x && p.x + 2 < g.x + 10 && p.y + 12 > g.y && p.y + 2 < g.y + g.h) {
                    this.lives--;
                    p.inv = 60;
                    this.fx.shake = 7;
                    if (this.lives <= 0) {
                        this.failGame();
                        return;
                    }
                    SFX().hit();
                }
                if (g.x < -16) this.gates.splice(i, 1);
            }

            for (let i = this.cores.length - 1; i >= 0; i--) {
                const c = this.cores[i];
                if (c.pull) {
                    c.x += ((p.x + 6) - c.x) * 0.22;
                    c.y += ((p.y + 6) - c.y) * 0.22;
                } else {
                    c.x -= this.spd;
                }
                if (Math.hypot(c.x - (p.x + 6), c.y - (p.y + 6)) < 13) {
                    this.score += 150;
                    this.fx.popup(c.x, c.y, '+150');
                    SFX().coin();
                    this.cores.splice(i, 1);
                    continue;
                }
                if (c.x < -12) this.cores.splice(i, 1);
            }

            if (this.dist >= this.targetDist) {
                this.completeStageOrWin(500, (next) => this._buildSector(next));
                return;
            }

            this.fx.update();
            this.host.reportScore(this.score);
        }

        draw(ctx) {
            A().drawBg(ctx, this.assetDir, '#0B0F1A');
            ctx.fillStyle = '#334155';
            ctx.fillRect(0, 14, W, 12);
            ctx.fillRect(0, 158, W, 22);
            ctx.fillStyle = '#38BDF8';
            ctx.fillRect(0, 25, W, 1);
            ctx.fillRect(0, 158, W, 1);

            const rem = this.targetDist - this.dist;
            if (rem < W) {
                ctx.fillStyle = '#22C55E';
                ctx.fillRect(rem | 0, 26, 8, 132);
            }

            for (const g of this.gates) {
                ctx.fillStyle = '#E60012';
                ctx.fillRect(g.x | 0, g.y, 10, g.h);
                ctx.fillStyle = '#FDA4AF';
                ctx.fillRect((g.x | 0) + 3, g.y, 4, g.h);
            }
            for (const c of this.cores) {
                ctx.fillStyle = '#F2B705';
                ctx.fillRect((c.x | 0) - 4, (c.y | 0) - 4, 8, 8);
            }
            ctx.fillStyle = '#38BDF8';
            for (const l of this.lasers) ctx.fillRect(l.x | 0, l.y | 0, 10, 3);

            if (this.p.inv % 4 < 2) A().draw(ctx, 'knight', this.p.x, this.p.y, 1.2);
            this.fx.draw(ctx);
            const pct = Math.min(100, Math.round((this.dist / this.targetDist) * 100));
            this.host.drawHudBar(ctx, [
                `SCORE ${String(this.score).padStart(6, '0')}`,
                `SEC ${this.stage}/3 (${pct}%)`,
                `HP ${'♥'.repeat(Math.max(0, this.lives))}`
            ]);
        }
    }

    registerGame('gravity', {
        cls: GravityFlipGame,
        title: 'Chrono Gravity Flip',
        genre: 'Platformer',
        kw: ['gravity', 'chrono']
    });
})(window);
