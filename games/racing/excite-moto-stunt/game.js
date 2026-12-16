/**
 * 23. EXCITE MOTO STUNT (Capai Garis Finish Stadion 2500M — Tamat)
 * A: Gas | B: Turbo | X: Pendingin Mesin | Y: Lompat Wheelie
 */
(function (global) {
    'use strict';

    const { W, H, BaseGame, registerGame } = global.VoxCore;
    const A = () => global.VoxAssets;
    const SFX = () => global.VoxSFX;

    class ExciteMotoGame extends BaseGame {
        constructor(host) {
            super(host);
            this.assetDir = 'games/racing/excite-moto-stunt/assets';
            A().preloadFolder(this.assetDir);
            this.reset();
        }

        reset() {
            this.resetBase(1);
            this.lives = 3;
            this.heat = 0;
            this.spd = 2.6;
            this.dist = 0;
            this.targetDist = 2500;
            this.p = { x: 64, lane: 1, z: 0, vz: 0, inv: 0 };
            this.objs = [];
            this.spawnT = 18;
        }

        update(inp, just) {
            if (this.checkEndRestart(just)) return;

            const p = this.p;
            if (just.up && p.z === 0) p.lane = Math.max(0, p.lane - 1);
            if (just.down && p.z === 0) p.lane = Math.min(2, p.lane + 1);
            if (just.y && p.z === 0) {
                p.vz = 4.5;
                SFX().jump();
            }
            if (just.x) {
                this.heat = Math.max(0, this.heat - 35);
                this.fx.burst(p.x + 8, 108, '#38BDF8', 8, 1.6);
                SFX().coin();
            }

            if (inp.b && this.heat < 98) {
                this.spd = 4.5;
                this.heat += 0.62;
            } else {
                this.spd = inp.a ? 3.3 : 2.35;
                this.heat = Math.max(0, this.heat - 0.35);
            }

            if (p.z > 0 || p.vz > 0) {
                p.z += p.vz;
                p.vz -= 0.22;
                if (p.z <= 0) {
                    p.z = 0;
                    p.vz = 0;
                    this.score += 100;
                    SFX().stomp();
                }
            }
            if (p.inv > 0) p.inv--;

            this.dist += this.spd;
            this.score += Math.round(this.spd * 0.5);

            if (--this.spawnT <= 0 && this.dist < this.targetDist - 100) {
                this.spawnT = 34;
                const lane = (Math.random() * 3) | 0;
                const r = Math.random();
                this.objs.push({ x: W + 16, lane, kind: r < 0.36 ? 'ramp' : (r < 0.68 ? 'mud' : 'cool') });
            }

            for (let i = this.objs.length - 1; i >= 0; i--) {
                const o = this.objs[i];
                o.x -= this.spd;
                if (p.z < 4 && o.lane === p.lane && Math.abs(o.x - (p.x + 8)) < 12) {
                    if (o.kind === 'ramp') {
                        p.vz = 4.3;
                        SFX().jump();
                    } else if (o.kind === 'cool') {
                        this.heat = 0;
                        this.score += 80;
                        SFX().coin();
                        this.objs.splice(i, 1);
                        continue;
                    } else if (!p.inv) {
                        this.lives--;
                        p.inv = 60;
                        this.fx.shake = 6;
                        if (this.lives <= 0) {
                            this.failGame();
                            return;
                        }
                        SFX().hit();
                    }
                }
                if (o.x < -24) this.objs.splice(i, 1);
            }

            if (this.dist >= this.targetDist) {
                this.winDirect(900);
                return;
            }

            this.fx.update();
            this.host.reportScore(this.score);
        }

        draw(ctx) {
            A().drawBg(ctx, this.assetDir, '#1E3A8A');
            ctx.fillStyle = '#009944';
            ctx.fillRect(0, 72, W, 12);
            ctx.fillRect(0, 162, W, 18);
            ctx.fillStyle = '#B45309';
            ctx.fillRect(0, 84, W, 78);
            ctx.fillStyle = '#D97706';
            ctx.fillRect(0, 110, W, 1);
            ctx.fillRect(0, 136, W, 1);

            const rem = this.targetDist - this.dist;
            if (rem < W) {
                ctx.fillStyle = '#FFFFFF';
                ctx.fillRect((rem | 0) + 64, 84, 6, 78);
            }

            const LY = [90, 116, 142];
            for (const o of this.objs) {
                const y = LY[o.lane];
                if (o.kind === 'ramp') {
                    ctx.fillStyle = '#FEF08A';
                    ctx.fillRect(o.x | 0, y, 16, 14);
                } else if (o.kind === 'cool') {
                    ctx.fillStyle = '#38BDF8';
                    ctx.fillRect(o.x | 0, y + 3, 12, 8);
                } else {
                    ctx.fillStyle = '#451A03';
                    ctx.fillRect(o.x | 0, y + 3, 16, 9);
                }
            }
            const py = LY[this.p.lane] - (this.p.z | 0);
            ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
            ctx.fillRect(this.p.x + 2, LY[this.p.lane] + 12, 14, 3);
            if (this.p.inv % 4 < 2) A().draw(ctx, 'moto', this.p.x, py, 1.5);
            this.fx.draw(ctx);
            const pct = Math.min(100, Math.round((this.dist / this.targetDist) * 100));
            this.host.drawHudBar(ctx, [
                `SCORE ${String(this.score).padStart(6, '0')}`,
                `LAP ${pct}%`,
                `TEMP ${this.heat | 0}%`,
                `BIKE ${'♥'.repeat(Math.max(0, this.lives))}`
            ]);
        }
    }

    registerGame('moto', {
        cls: ExciteMotoGame,
        title: 'Excite Moto Stunt',
        genre: 'Racing',
        kw: ['moto', 'excite', 'stunt']
    });
})(window);
