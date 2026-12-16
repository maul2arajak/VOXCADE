/**
 * 08. CURSED CRYPT EXORCIST (Usir Roh Kuburan pada 3 Stage — Tamat)
 * A: Tombak Lurus | B: Double Jump | X: Salib Miring Atas | Y: Aura Pengusir Roh
 */
(function (global) {
    'use strict';

    const { W, H, BaseGame, clamp, registerGame } = global.VoxCore;
    const A = () => global.VoxAssets;
    const SFX = () => global.VoxSFX;

    class CursedCryptGame extends BaseGame {
        constructor(host) {
            super(host);
            this.assetDir = 'games/horror/cursed-crypt/assets';
            A().preloadFolder(this.assetDir);
            this.reset();
        }

        reset() {
            this.resetBase(3);
            this.armor = 3;
            this.kills = 0;
            this.targetKills = 8;
            this.p = { x: 60, y: 136, vx: 0, vy: 0, facing: 1, jumps: 0, cd: 0, inv: 0 };
            this.tombs = [
                { x: 96,  y: 136, w: 18, h: 16 },
                { x: 206, y: 136, w: 18, h: 16 }
            ];
            this.lances = [];
            this.ghouls = [];
            this.spawnT = 20;
        }

        _nextCrypt(st) {
            this.kills = 0;
            this.targetKills = 7 + st * 3;
            this.ghouls = [];
            this.lances = [];
            this.armor = Math.min(3, this.armor + 1);
        }

        update(inp, just) {
            if (this.checkEndRestart(just)) return;

            const p = this.p;
            p.vx = inp.left ? (p.facing = -1, -2.05) : (inp.right ? (p.facing = 1, 2.05) : 0);

            if ((just.b || just.up) && p.jumps < 2) {
                p.vy = -4.85;
                p.jumps++;
                SFX().jump();
            }
            if (p.cd > 0) p.cd--;
            if (p.inv > 0) p.inv--;

            if (just.a && !p.cd) {
                p.cd = 13;
                this.lances.push({ x: p.x + 8, y: p.y + 6, vx: p.facing * 4.5, vy: 0 });
                SFX().slash();
            }
            if (just.x && !p.cd) {
                p.cd = 15;
                this.lances.push({ x: p.x + 8, y: p.y + 4, vx: p.facing * 3.9, vy: -1.7 });
                SFX().laser();
            }
            if (just.y && !p.cd) {
                p.cd = 25;
                this.fx.burst(p.x + 8, p.y + 8, '#F2B705', 14, 2.2);
                SFX().powerup();
                for (let j = this.ghouls.length - 1; j >= 0; j--) {
                    if (Math.hypot(this.ghouls[j].x - p.x, this.ghouls[j].y - p.y) < 46) {
                        this.score += 120;
                        this.kills++;
                        this.ghouls.splice(j, 1);
                    }
                }
            }

            const prevB = p.y + 16;
            p.vy = Math.min(5, p.vy + 0.22);
            p.x = clamp(p.x + p.vx, 8, W - 24);
            p.y += p.vy;

            for (const tb of this.tombs) {
                if (p.x + 12 > tb.x && p.x + 2 < tb.x + tb.w && p.vy >= 0 && prevB <= tb.y + 4 && p.y + 16 >= tb.y) {
                    p.y = tb.y - 16;
                    p.vy = 0;
                    p.jumps = 0;
                }
            }
            if (p.y >= 136) {
                p.y = 136;
                p.vy = 0;
                p.jumps = 0;
            }

            for (let i = this.lances.length - 1; i >= 0; i--) {
                const l = this.lances[i];
                l.x += l.vx;
                l.y += l.vy;
                if (l.x < -16 || l.x > W + 16 || l.y < 10) {
                    this.lances.splice(i, 1);
                    continue;
                }
                for (let j = this.ghouls.length - 1; j >= 0; j--) {
                    const g = this.ghouls[j];
                    if (Math.abs(l.x - (g.x + 8)) < 12 && Math.abs(l.y - (g.y + 7)) < 12) {
                        this.lances.splice(i, 1);
                        if (--g.hp <= 0) {
                            this.score += 140;
                            this.kills++;
                            this.fx.burst(g.x + 6, g.y + 6, '#F2B705', 10, 2);
                            this.ghouls.splice(j, 1);
                            SFX().boom();
                        }
                        break;
                    }
                }
            }

            if (--this.spawnT <= 0 && this.ghouls.length < 6) {
                this.spawnT = Math.max(28, 44 - this.stage * 4);
                const flying = Math.random() < 0.4;
                this.ghouls.push({
                    x: Math.random() < 0.5 ? -10 : W + 10,
                    y: flying ? 70 : 136,
                    g: flying,
                    hp: flying ? 2 : 1,
                    t: 0
                });
            }

            for (const g of this.ghouls) {
                g.t += 0.07;
                g.x += Math.sign(p.x - g.x) * (g.g ? 1.05 : 0.8);
                if (g.g) g.y = 76 + Math.sin(g.t) * 30;
                if (!p.inv && Math.abs(g.x - p.x) < 11 && Math.abs(g.y - p.y) < 12) {
                    this.armor--;
                    p.inv = 70;
                    if (this.armor <= 0) {
                        this.failGame();
                        return;
                    }
                    SFX().hit();
                }
            }

            if (this.kills >= this.targetKills) {
                this.completeStageOrWin(550, (next) => this._nextCrypt(next));
                return;
            }

            this.fx.update();
            this.host.reportScore(this.score);
        }

        draw(ctx, tick) {
            A().drawBg(ctx, this.assetDir, (tick % 180 < 3) ? '#475569' : '#11101C');
            ctx.fillStyle = '#009944';
            ctx.fillRect(0, 152, W, 3);
            ctx.fillStyle = '#1B241E';
            ctx.fillRect(0, 155, W, 25);

            for (const tb of this.tombs) {
                ctx.fillStyle = '#64748B';
                ctx.fillRect(tb.x, tb.y, tb.w, tb.h);
                ctx.fillStyle = '#CBD5E1';
                ctx.fillRect(tb.x + 2, tb.y, tb.w - 4, 2);
            }
            ctx.fillStyle = '#F2B705';
            for (const l of this.lances) ctx.fillRect((l.x | 0) - 5, l.y | 0, 10, 3);
            for (const g of this.ghouls) {
                A().draw(ctx, g.g ? 'bat1' : 'skeleton', g.x, g.y, 1.5);
            }
            if (this.p.inv % 4 < 2) {
                A().draw(ctx, this.armor >= 2 ? 'knight' : 'hero2', this.p.x, this.p.y, 1.4, this.p.facing < 0);
            }
            this.fx.draw(ctx);
            this.host.drawHudBar(ctx, [
                `SCORE ${String(this.score).padStart(6, '0')}`,
                `CRYPT ${this.stage}/3 (${this.kills}/${this.targetKills})`,
                `ARMOR ${'♥'.repeat(Math.max(0, this.armor))}`
            ]);
        }
    }

    registerGame('crypt', {
        cls: CursedCryptGame,
        title: 'Cursed Crypt Exorcist',
        genre: 'Horror',
        kw: ['crypt', 'exorcist']
    });
})(window);
