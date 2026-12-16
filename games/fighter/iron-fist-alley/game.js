/**
 * 12. IRON FIST ALLEY (Kalahkan Preman di 3 Gang Jalanan — Tamat)
 * A: Combo Pukul | B: Tendangan Putar | X: Terjangan Lutut | Y: Hentakan Tanah
 */
(function (global) {
    'use strict';

    const { W, BaseGame, clamp, registerGame } = global.VoxCore;
    const A = () => global.VoxAssets;
    const SFX = () => global.VoxSFX;

    class IronFistBrawlerGame extends BaseGame {
        constructor(host) {
            super(host);
            this.assetDir = 'games/fighter/iron-fist-alley/assets';
            A().preloadFolder(this.assetDir);
            this.reset();
        }

        reset() {
            this.resetBase(3);
            this.hp = 5;
            this.kills = 0;
            this.targetKills = 6;
            this.p = { x: 80, y: 132, facing: 1, atkT: 0, spinT: 0, cd: 0, inv: 0 };
            this.punks = [];
            this.spawnT = 15;
        }

        _nextAlley(st) {
            this.kills = 0;
            this.targetKills = 5 + st * 2;
            this.punks = [];
        }

        update(inp, just) {
            if (this.checkEndRestart(just)) return;

            const p = this.p;
            if (inp.left)  { p.x -= 1.85; p.facing = -1; }
            if (inp.right) { p.x += 1.85; p.facing = 1; }
            if (inp.up)    { p.y -= 1.3; }
            if (inp.down)  { p.y += 1.3; }
            p.x = clamp(p.x, 12, W - 28);
            p.y = clamp(p.y, 102, 156);

            if (p.cd > 0) p.cd--;
            if (p.atkT > 0) p.atkT--;
            if (p.spinT > 0) p.spinT--;
            if (p.inv > 0) p.inv--;

            if (just.a && !p.cd) {
                p.atkT = 9;
                p.cd = 12;
                SFX().punch();
                for (let i = this.punks.length - 1; i >= 0; i--) {
                    const e = this.punks[i];
                    if ((e.x - p.x) * p.facing > -4 && Math.abs(e.x - p.x) < 28 && Math.abs(e.y - p.y) < 13) {
                        e.hp--;
                        e.x += p.facing * 9;
                        if (e.hp <= 0) this._koPunk(i, 120);
                    }
                }
            }
            if (just.b && !p.cd) {
                p.spinT = 14;
                p.cd = 26;
                SFX().slash();
                for (let i = this.punks.length - 1; i >= 0; i--) {
                    const e = this.punks[i];
                    if (Math.abs(e.x - p.x) < 32 && Math.abs(e.y - p.y) < 15) {
                        e.hp -= 2;
                        if (e.hp <= 0) this._koPunk(i, 150);
                    }
                }
            }
            if (just.x && !p.cd) {
                p.cd = 18;
                p.x = clamp(p.x + p.facing * 24, 12, W - 28);
                SFX().boost();
                for (let i = this.punks.length - 1; i >= 0; i--) {
                    const e = this.punks[i];
                    if (Math.abs(e.x - p.x) < 24 && Math.abs(e.y - p.y) < 14) {
                        e.hp -= 2;
                        e.x += p.facing * 16;
                        if (e.hp <= 0) this._koPunk(i, 140);
                    }
                }
            }
            if (just.y && !p.cd) {
                p.cd = 24;
                this.fx.burst(p.x + 8, p.y + 12, '#F2B705', 14, 2.2);
                SFX().boom();
                for (let i = this.punks.length - 1; i >= 0; i--) {
                    const e = this.punks[i];
                    if (Math.hypot(e.x - p.x, e.y - p.y) < 40) {
                        e.hp--;
                        e.x += Math.sign(e.x - p.x || 1) * 18;
                        if (e.hp <= 0) this._koPunk(i, 130);
                    }
                }
            }

            if (--this.spawnT <= 0 && this.punks.length < 5) {
                this.spawnT = 44;
                this.punks.push({
                    x: Math.random() < 0.5 ? -12 : W + 10,
                    y: 106 + Math.random() * 46,
                    hp: 2,
                    cd: 35
                });
            }

            for (const e of this.punks) {
                if (Math.abs(p.x - e.x) > 16) e.x += Math.sign(p.x - e.x) * 0.9;
                if (Math.abs(p.y - e.y) > 4) e.y += Math.sign(p.y - e.y) * 0.55;
                if (Math.abs(p.x - e.x) <= 18 && Math.abs(p.y - e.y) <= 10 && --e.cd <= 0) {
                    e.cd = 40;
                    if (!p.inv && !p.spinT) {
                        this.hp--;
                        p.inv = 45;
                        if (this.hp <= 0) {
                            this.failGame();
                            return;
                        }
                        SFX().hit();
                    }
                }
            }

            if (this.kills >= this.targetKills) {
                this.completeStageOrWin(500, (next) => this._nextAlley(next));
                return;
            }

            this.fx.update();
            this.host.reportScore(this.score);
        }

        _koPunk(idx, pts) {
            this.score += pts;
            this.kills++;
            this.fx.burst(this.punks[idx].x + 8, this.punks[idx].y + 6, '#F2B705', 9, 2);
            this.punks.splice(idx, 1);
            SFX().boom();
        }

        draw(ctx) {
            A().drawBg(ctx, this.assetDir, '#2A1E24');
            ctx.fillStyle = '#475569';
            ctx.fillRect(0, 102, W, 10);
            ctx.fillStyle = '#262932';
            ctx.fillRect(0, 112, W, 68);
            for (const e of this.punks) A().draw(ctx, 'fighterR', e.x, e.y, 1.5, e.x > this.p.x);
            if (this.p.inv % 4 < 2) A().draw(ctx, 'fighterW', this.p.x, this.p.y, 1.5, this.p.facing < 0);
            if (this.p.atkT > 0 || this.p.spinT > 0) {
                ctx.fillStyle = '#FEF08A';
                ctx.fillRect(this.p.facing > 0 ? (this.p.x | 0) + 16 : (this.p.x | 0) - 10, (this.p.y | 0) + 5, 10, 4);
            }
            this.fx.draw(ctx);
            this.host.drawHudBar(ctx, [
                `SCORE ${String(this.score).padStart(6, '0')}`,
                `ALLEY ${this.stage}/3 (${this.kills}/${this.targetKills})`,
                `HP ${'♥'.repeat(Math.max(0, this.hp))}`
            ]);
        }
    }

    registerGame('brawler', {
        cls: IronFistBrawlerGame,
        title: 'Iron Fist Alley',
        genre: 'Fighter',
        kw: ['fist', 'alley']
    });
})(window);
