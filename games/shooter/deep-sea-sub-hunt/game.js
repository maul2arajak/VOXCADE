/**
 * 21. DEEP SEA SUB HUNT (Selamatkan 8 Penyelam Laut Dalam — Tamat)
 * A: Torpedo | B: Mesin Boost | X: Torpedo Ganda | Y: Ledakan Sonar
 */
(function (global) {
    'use strict';

    const { W, H, BaseGame, clamp, registerGame } = global.VoxCore;
    const A = () => global.VoxAssets;
    const SFX = () => global.VoxSFX;

    class SubHuntGame extends BaseGame {
        constructor(host) {
            super(host);
            this.assetDir = 'games/shooter/deep-sea-sub-hunt/assets';
            A().preloadFolder(this.assetDir);
            this.reset();
        }

        reset() {
            this.resetBase(1);
            this.lives = 3;
            this.oxy = 100;
            this.rescued = 0;
            this.targetRescue = 8;
            this.p = { x: 80, y: 70, facing: 1, cd: 0, inv: 0 };
            this.torps = [];
            this.foes = [];
            this.divers = [];
            this.spawnT = 15;
        }

        update(inp, just) {
            if (this.checkEndRestart(just)) return;

            const p = this.p;
            const spd = inp.b ? 2.65 : 1.85;
            if (just.b) p.x = clamp(p.x + p.facing * 14, 10, W - 28);
            if (inp.left)  { p.x -= spd; p.facing = -1; }
            if (inp.right) { p.x += spd; p.facing = 1; }
            if (inp.up)    p.y -= 1.65;
            if (inp.down)  p.y += 1.65;
            p.x = clamp(p.x, 10, W - 28);
            p.y = clamp(p.y, 30, 158);

            if (p.cd > 0) p.cd--;
            if (p.inv > 0) p.inv--;

            if (p.y <= 34) {
                this.oxy = Math.min(100, this.oxy + 0.95);
            } else {
                this.oxy -= 0.08;
                if (this.oxy <= 0) {
                    this.oxy = 100;
                    this._hurt();
                    if (this.gameOver) return;
                }
            }

            if (just.a && !p.cd) {
                p.cd = 11;
                this.torps.push({ x: p.x + 8, y: p.y + 4, vx: p.facing * 4.3, vy: 0 });
                SFX().laser();
            }
            if (just.x && !p.cd) {
                p.cd = 17;
                this.torps.push(
                    { x: p.x + 8, y: p.y + 4, vx: p.facing * 3.8, vy: -1.2 },
                    { x: p.x + 8, y: p.y + 4, vx: p.facing * 3.8, vy: 1.2 }
                );
                SFX().laser();
            }
            if (just.y && !p.cd) {
                p.cd = 36;
                this.fx.burst(p.x + 8, p.y + 4, '#BAE6FD', 18, 2.6);
                SFX().boom();
                for (let j = this.foes.length - 1; j >= 0; j--) {
                    if (Math.hypot(this.foes[j].x - p.x, this.foes[j].y - p.y) < 52) {
                        this.score += 110;
                        this.foes.splice(j, 1);
                    }
                }
            }

            if (--this.spawnT <= 0) {
                this.spawnT = 36;
                const left = Math.random() < 0.5;
                if (Math.random() < 0.34) {
                    this.divers.push({ x: left ? -10 : W + 10, y: 56 + Math.random() * 90, vx: left ? 0.65 : -0.65 });
                } else {
                    this.foes.push({ x: left ? -14 : W + 14, y: 48 + Math.random() * 104, vx: left ? 1.2 : -1.2, shark: Math.random() < 0.5 });
                }
            }

            for (let i = this.torps.length - 1; i >= 0; i--) {
                const t = this.torps[i];
                t.x += t.vx;
                t.y += t.vy;
                if (t.x < -10 || t.x > W + 10 || t.y < 32 || t.y > H) {
                    this.torps.splice(i, 1);
                    continue;
                }
                for (let j = this.foes.length - 1; j >= 0; j--) {
                    if (Math.abs(t.x - (this.foes[j].x + 8)) < 11 && Math.abs(t.y - (this.foes[j].y + 4)) < 9) {
                        this.torps.splice(i, 1);
                        this.score += 110;
                        this.fx.burst(this.foes[j].x, this.foes[j].y, '#FEF08A', 8, 2);
                        this.foes.splice(j, 1);
                        SFX().boom();
                        break;
                    }
                }
            }

            for (let i = this.foes.length - 1; i >= 0; i--) {
                const f = this.foes[i];
                f.x += f.vx;
                if (!p.inv && Math.abs(f.x - p.x) < 12 && Math.abs(f.y - p.y) < 9) {
                    this._hurt();
                    this.foes.splice(i, 1);
                    if (this.gameOver) return;
                    continue;
                }
                if (f.x < -24 || f.x > W + 24) this.foes.splice(i, 1);
            }

            for (let i = this.divers.length - 1; i >= 0; i--) {
                const d = this.divers[i];
                d.x += d.vx;
                if (Math.abs(d.x - p.x) < 13 && Math.abs(d.y - p.y) < 12) {
                    this.rescued++;
                    this.score += 250;
                    this.fx.popup(p.x, p.y, '+250');
                    SFX().coin();
                    this.divers.splice(i, 1);
                    if (this.rescued >= this.targetRescue) {
                        this.winDirect(900);
                        return;
                    }
                    continue;
                }
                if (d.x < -20 || d.x > W + 20) this.divers.splice(i, 1);
            }

            this.fx.update();
            this.host.reportScore(this.score);
        }

        _hurt() {
            this.lives--;
            this.p.inv = 70;
            this.fx.shake = 7;
            if (this.lives <= 0) this.failGame();
            else SFX().hit();
        }

        draw(ctx, tick) {
            A().drawBg(ctx, this.assetDir, '#082F49');
            ctx.fillStyle = '#38BDF8';
            ctx.fillRect(0, 14, W, 20);
            ctx.fillStyle = '#BAE6FD';
            ctx.fillRect(0, 34, W, 2);

            for (const d of this.divers) {
                A().draw(ctx, 'hero1', d.x, d.y - 4, 0.9, d.vx < 0);
            }
            for (const f of this.foes) {
                const eFrame = ((tick / 8) | 0) % 2;
                if (!A().drawSheetFrame(ctx, `${this.assetDir}/enemy.png`, eFrame, 2, f.x | 0, (f.y | 0) - 3, 18, 12, f.vx < 0)) {
                    ctx.fillStyle = f.shark ? '#009944' : '#E60012';
                    ctx.fillRect(f.x | 0, f.y | 0, 16, 7);
                }
            }
            ctx.fillStyle = '#FEF08A';
            for (const t of this.torps) ctx.fillRect(t.x | 0, t.y | 0, 6, 2);
            if (this.p.inv % 4 < 2) A().draw(ctx, 'subYellow', this.p.x, this.p.y, 1.3, this.p.facing < 0);
            this.fx.draw(ctx);
            this.host.drawHudBar(ctx, [
                `SCORE ${String(this.score).padStart(6, '0')}`,
                `O2 ${this.oxy | 0}%`,
                `DIVER ${this.rescued}/${this.targetRescue}`,
                `SUB ${'♥'.repeat(Math.max(0, this.lives))}`
            ]);
        }
    }

    registerGame('subhunt', {
        cls: SubHuntGame,
        title: 'Deep Sea Sub Hunt',
        genre: 'Shooter',
        kw: ['sub', 'deep sea']
    });
})(window);
