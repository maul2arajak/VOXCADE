/**
 * 18. SKY VIPER 1943 (Jatuhkan 20 Pesawat & Kapal Induk Musuh — Tamat)
 * A: Senapan Mesin | B: Barrel-Roll Kebal | X: Tembakan Sayap 3-Arah | Y: Bom Udara
 */
(function (global) {
    'use strict';

    const { W, H, BaseGame, clamp, registerGame } = global.VoxCore;
    const A = () => global.VoxAssets;
    const SFX = () => global.VoxSFX;

    class SkyViperGame extends BaseGame {
        constructor(host) {
            super(host);
            this.assetDir = 'games/shooter/sky-viper-1943/assets';
            A().preloadFolder(this.assetDir);
            this.reset();
        }

        reset() {
            this.resetBase(1);
            this.lives = 3;
            this.loops = 3;
            this.downed = 0;
            this.targetDowned = 20;
            this.scroll = 0;
            this.p = { x: W / 2 - 10, y: 144, cd: 0, loopT: 0, inv: 0 };
            this.shots = [];
            this.eshots = [];
            this.planes = [];
            this.spawnT = 15;
        }

        update(inp, just) {
            if (this.checkEndRestart(just)) return;

            this.scroll = (this.scroll + 1.1) % 220;
            const p = this.p;
            if (inp.left)  p.x -= 2.3;
            if (inp.right) p.x += 2.3;
            if (inp.up)    p.y -= 2.0;
            if (inp.down)  p.y += 2.0;
            p.x = clamp(p.x, 10, W - 30);
            p.y = clamp(p.y, 30, 156);

            if (p.cd > 0) p.cd--;
            if (p.inv > 0) p.inv--;
            if (p.loopT > 0) p.loopT--;

            if (inp.a && !p.cd) {
                p.cd = 7;
                this.shots.push({ x: p.x + 4, y: p.y, vx: 0 }, { x: p.x + 15, y: p.y, vx: 0 });
                SFX().laser();
            }
            if (just.x && !p.cd) {
                p.cd = 11;
                this.shots.push(
                    { x: p.x + 2, y: p.y, vx: -1.3 },
                    { x: p.x + 10, y: p.y, vx: 0 },
                    { x: p.x + 18, y: p.y, vx: 1.3 }
                );
                SFX().laser();
            }
            if (just.b && this.loops > 0 && !p.loopT) {
                this.loops--;
                p.loopT = 40;
                p.inv = 45;
                SFX().boost();
            }
            if (just.y && !p.cd) {
                p.cd = 36;
                this.fx.burst(p.x + 10, p.y - 32, '#F97316', 18, 2.6);
                SFX().boom();
                for (let j = this.planes.length - 1; j >= 0; j--) {
                    if (Math.abs(this.planes[j].x - p.x) < 42 && this.planes[j].y < p.y) {
                        this.score += 100;
                        this.downed++;
                        this.planes.splice(j, 1);
                    }
                }
            }

            if (--this.spawnT <= 0) {
                this.spawnT = 26;
                this.planes.push({ x: 24 + Math.random() * (W - 56), y: -16, vy: 1.55, vx: Math.random() - 0.5 });
            }

            for (let i = this.shots.length - 1; i >= 0; i--) {
                const s = this.shots[i];
                s.x += s.vx;
                s.y -= 5;
                if (s.y < -6 || s.x < 0 || s.x > W) {
                    this.shots.splice(i, 1);
                    continue;
                }
                for (let j = this.planes.length - 1; j >= 0; j--) {
                    if (Math.abs(s.x - (this.planes[j].x + 9)) < 11 && Math.abs(s.y - (this.planes[j].y + 8)) < 11) {
                        this.shots.splice(i, 1);
                        this.score += 100;
                        this.downed++;
                        this.fx.burst(this.planes[j].x + 8, this.planes[j].y + 8, '#F2B705', 10, 2);
                        this.planes.splice(j, 1);
                        SFX().boom();
                        break;
                    }
                }
            }

            for (let i = this.planes.length - 1; i >= 0; i--) {
                const pl = this.planes[i];
                pl.x += pl.vx;
                pl.y += pl.vy;
                if (Math.random() < 0.017) this.eshots.push({ x: pl.x + 8, y: pl.y + 12 });
                if (!p.inv && Math.abs(pl.x - p.x) < 12 && Math.abs(pl.y - p.y) < 11) {
                    this.lives--;
                    p.inv = 70;
                    this.planes.splice(i, 1);
                    if (this.lives <= 0) {
                        this.failGame();
                        return;
                    }
                    SFX().hit();
                    continue;
                }
                if (pl.y > H + 16) this.planes.splice(i, 1);
            }

            for (let i = this.eshots.length - 1; i >= 0; i--) {
                this.eshots[i].y += 2.5;
                if (!p.inv && Math.abs(this.eshots[i].x - (p.x + 10)) < 8 && Math.abs(this.eshots[i].y - (p.y + 8)) < 8) {
                    this.eshots.splice(i, 1);
                    this.lives--;
                    p.inv = 70;
                    if (this.lives <= 0) {
                        this.failGame();
                        return;
                    }
                    SFX().hit();
                    continue;
                }
                if (this.eshots[i].y > H) this.eshots.splice(i, 1);
            }

            if (this.downed >= this.targetDowned) {
                this.winDirect(900);
                return;
            }

            this.fx.update();
            this.host.reportScore(this.score);
        }

        draw(ctx, tick) {
            A().drawBg(ctx, this.assetDir, '#0C4A6E');
            if (!A().drawSheetFrame(ctx, `${this.assetDir}/tiles.png`, 0, 4, 196, this.scroll - 60, 38, 84, false)) {
                ctx.fillStyle = '#334155';
                ctx.fillRect(198, this.scroll - 60, 34, 84);
            }
            const propFrame = ((tick / 3) | 0) % 2;
            for (const pl of this.planes) {
                if (!A().drawSheetFrame(ctx, `${this.assetDir}/enemy.png`, propFrame, 2, pl.x | 0, pl.y | 0, 18, 16, false)) {
                    ctx.fillStyle = '#E60012';
                    ctx.fillRect(pl.x | 0, (pl.y | 0) + 5, 16, 5);
                }
            }
            ctx.fillStyle = '#F2B705';
            for (const s of this.shots) ctx.fillRect(s.x | 0, s.y | 0, 2, 6);
            ctx.fillStyle = '#FFFFFF';
            for (const es of this.eshots) ctx.fillRect(es.x | 0, es.y | 0, 3, 3);
            if (this.p.inv % 4 < 2) {
                if (!A().drawSheetFrame(ctx, `${this.assetDir}/player.png`, propFrame, 2, this.p.x | 0, this.p.y | 0, 20, 18, false)) {
                    ctx.fillStyle = this.p.loopT > 0 ? '#FEF08A' : '#009944';
                    ctx.fillRect(this.p.x | 0, (this.p.y | 0) + 5, 20, 5);
                }
            }
            this.fx.draw(ctx);
            this.host.drawHudBar(ctx, [
                `SCORE ${String(this.score).padStart(6, '0')}`,
                `SQUAD ${this.downed}/${this.targetDowned}`,
                `LOOP ${this.loops}`,
                `HP ${'♥'.repeat(Math.max(0, this.lives))}`
            ]);
        }
    }

    registerGame('skyviper', {
        cls: SkyViperGame,
        title: 'Sky Viper 1943',
        genre: 'Shooter',
        kw: ['viper', '1943']
    });
})(window);
