/**
 * 10. CRIMSON MOON SURVIVORS (Capai Level 4 & Kalahkan Crimson Boss — Tamat)
 * A: Cambuk Suci | B: Nova Suci | X: Tebasan Area | Y: Magnet Semua Permata XP
 */
(function (global) {
    'use strict';

    const { W, H, BaseGame, clamp, registerGame } = global.VoxCore;
    const A = () => global.VoxAssets;
    const SFX = () => global.VoxSFX;

    class CrimsonSurvivorsGame extends BaseGame {
        constructor(host) {
            super(host);
            this.assetDir = 'games/horror/crimson-survivors/assets';
            A().preloadFolder(this.assetDir);
            this.reset();
        }

        reset() {
            this.resetBase(1);
            this.hp = 5;
            this.lvl = 1;
            this.xp = 0;
            this.novas = 2;
            this.p = { x: W / 2, y: H / 2, facing: 1, whipT: 0, cd: 0, inv: 0 };
            this.horde = [];
            this.gems = [];
            this.boss = null;
            this.angle = 0;
            this.spawnT = 12;
        }

        update(inp, just) {
            if (this.checkEndRestart(just)) return;

            const p = this.p;
            if (inp.left)  { p.x -= 1.75; p.facing = -1; }
            if (inp.right) { p.x += 1.75; p.facing = 1; }
            if (inp.up)    { p.y -= 1.75; }
            if (inp.down)  { p.y += 1.75; }
            p.x = clamp(p.x, 12, W - 22);
            p.y = clamp(p.y, 20, H - 20);

            if (p.cd > 0) p.cd--;
            if (p.whipT > 0) p.whipT--;
            if (p.inv > 0) p.inv--;
            this.angle += 0.085;

            if (just.a && !p.cd) {
                p.whipT = 10;
                p.cd = 16;
                SFX().slash();
            }
            if (just.x && !p.cd) {
                p.cd = 20;
                SFX().punch();
                for (let i = this.horde.length - 1; i >= 0; i--) {
                    const m = this.horde[i];
                    if (Math.hypot(m.x - (p.x + p.facing * 24), m.y - p.y) < 36) {
                        this.score += 55;
                        this.gems.push({ x: m.x + 4, y: m.y + 4, pull: false });
                        this.fx.burst(m.x, m.y, '#38BDF8', 7, 1.8);
                        this.horde.splice(i, 1);
                    }
                }
                if (this.boss && Math.hypot(this.boss.x - p.x, this.boss.y - p.y) < 46) {
                    this.boss.hp -= 2;
                }
            }
            if (just.y) {
                for (const g of this.gems) g.pull = true;
                SFX().coin();
            }
            if (just.b && this.novas > 0) {
                this.novas--;
                this.score += this.horde.length * 40;
                this.horde = [];
                if (this.boss) this.boss.hp -= 4;
                SFX().powerup();
            }

            const numOrbs = Math.min(6, 1 + this.lvl);
            const orbs = Array.from({ length: numOrbs }, (_, i) => {
                const a = this.angle + (i * Math.PI * 2) / numOrbs;
                return { x: p.x + 6 + Math.cos(a) * 28, y: p.y + 7 + Math.sin(a) * 28 };
            });

            if (--this.spawnT <= 0 && this.horde.length < 24) {
                this.spawnT = Math.max(9, 22 - this.lvl * 2);
                const s = (Math.random() * 4) | 0;
                this.horde.push({
                    x: s === 0 ? -10 : (s === 1 ? W + 10 : Math.random() * W),
                    y: s === 2 ? 14 : (s === 3 ? H + 10 : 20 + Math.random() * 150),
                    bat: Math.random() < 0.6
                });
            }

            for (let i = this.horde.length - 1; i >= 0; i--) {
                const m = this.horde[i];
                const ang = Math.atan2(p.y - m.y, p.x - m.x);
                m.x += Math.cos(ang) * (m.bat ? 1.0 : 0.72);
                m.y += Math.sin(ang) * (m.bat ? 1.0 : 0.72);
                let killed = false;
                for (const ob of orbs) {
                    if (Math.hypot(ob.x - (m.x + 6), ob.y - (m.y + 5)) < 11) killed = true;
                }
                if (p.whipT > 0 && (m.x - p.x) * p.facing > -6 && Math.abs(m.x - p.x) < 40 && Math.abs(m.y - p.y) < 15) {
                    killed = true;
                }
                if (killed) {
                    this.score += 50;
                    this.gems.push({ x: m.x + 4, y: m.y + 4, pull: false });
                    this.fx.burst(m.x + 5, m.y + 5, '#E60012', 5, 1.6);
                    this.horde.splice(i, 1);
                    SFX().punch();
                    continue;
                }
                if (!p.inv && Math.hypot(m.x - p.x, m.y - p.y) < 10) {
                    this._hurtPlayer();
                    if (this.gameOver) return;
                }
            }

            if (this.boss) {
                const b = this.boss;
                const ang = Math.atan2(p.y - b.y, p.x - b.x);
                b.x += Math.cos(ang) * 0.65;
                b.y += Math.sin(ang) * 0.65;
                if (b.hitCd > 0) b.hitCd--;
                if (b.hitCd === 0) {
                    for (const ob of orbs) {
                        if (Math.hypot(ob.x - (b.x + 10), ob.y - (b.y + 10)) < 14) {
                            b.hp--;
                            b.hitCd = 14;
                            SFX().hit();
                            break;
                        }
                    }
                    if (p.whipT > 0 && Math.abs(b.x - p.x) < 42 && Math.abs(b.y - p.y) < 20) {
                        b.hp -= 2;
                        b.hitCd = 14;
                        SFX().boom();
                    }
                }
                if (b.hp <= 0) {
                    this.fx.burst(b.x + 10, b.y + 10, '#F2B705', 22, 3);
                    this.winDirect(1000);
                    return;
                }
                if (!p.inv && Math.hypot((b.x + 8) - p.x, (b.y + 8) - p.y) < 14) {
                    this._hurtPlayer();
                    if (this.gameOver) return;
                }
            }

            for (let i = this.gems.length - 1; i >= 0; i--) {
                const g = this.gems[i];
                const d = Math.hypot(g.x - (p.x + 6), g.y - (p.y + 6));
                if (g.pull || d < 46) {
                    g.x += ((p.x + 6) - g.x) * 0.24;
                    g.y += ((p.y + 6) - g.y) * 0.24;
                }
                if (d < 11) {
                    this.xp++;
                    this.score += 25;
                    SFX().coin();
                    if (this.xp >= this.lvl * 6) {
                        this.xp = 0;
                        this.lvl++;
                        this.fx.popup(p.x, p.y - 6, 'LEVEL UP!');
                        SFX().clear();
                        if (this.lvl >= 4 && !this.boss) {
                            this.boss = { x: W - 26, y: 36, hp: 16, hitCd: 0 };
                            this.fx.popup(W / 2 - 28, 36, 'CRIMSON BOSS!', '#FF4D5A');
                        }
                    }
                    this.gems.splice(i, 1);
                }
            }

            this.orbsCache = orbs;
            this.fx.update();
            this.host.reportScore(this.score);
        }

        _hurtPlayer() {
            this.hp--;
            this.p.inv = 45;
            this.fx.shake = 6;
            if (this.hp <= 0) this.failGame();
            else SFX().hit();
        }

        draw(ctx) {
            A().drawBg(ctx, this.assetDir, '#140B1C');
            ctx.fillStyle = '#38BDF8';
            for (const g of this.gems) ctx.fillRect(g.x | 0, g.y | 0, 4, 4);
            for (const m of this.horde) A().draw(ctx, m.bat ? 'bat1' : 'skeleton', m.x, m.y, 1.1);
            if (this.boss) {
                A().draw(ctx, 'alienB', this.boss.x, this.boss.y, 2);
                ctx.fillStyle = '#E60012';
                ctx.fillRect(this.boss.x | 0, (this.boss.y | 0) - 5, Math.max(0, this.boss.hp * 2), 3);
            }
            ctx.fillStyle = '#F2B705';
            for (const ob of (this.orbsCache || [])) ctx.fillRect((ob.x | 0) - 3, (ob.y | 0) - 4, 6, 8);
            if (this.p.whipT > 0) {
                ctx.fillStyle = '#FEF08A';
                ctx.fillRect(this.p.facing > 0 ? this.p.x + 12 : this.p.x - 34, this.p.y + 4, 34, 3);
            }
            if (this.p.inv % 4 < 2) A().draw(ctx, 'knight', this.p.x, this.p.y, 1.2, this.p.facing < 0);
            this.fx.draw(ctx);
            this.host.drawHudBar(ctx, [
                `SCORE ${String(this.score).padStart(6, '0')}`,
                this.boss ? `BOSS HP ${this.boss.hp}` : `LV.${this.lvl}/4`,
                `NOVA ${this.novas}`,
                `HP ${'♥'.repeat(Math.max(0, this.hp))}`
            ]);
        }
    }

    registerGame('vampire', {
        cls: CrimsonSurvivorsGame,
        title: 'Crimson Moon Survivors',
        genre: 'Horror',
        kw: ['crimson', 'survivors', 'vampire']
    });
})(window);
