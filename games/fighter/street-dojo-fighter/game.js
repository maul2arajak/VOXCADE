/**
 * 11. STREET DOJO FIGHTER II (Turnamen 3 Ronde sampai Juara Dojo — Tamat)
 * A: Pukulan Cepat | B: Bola Energi Hadouken | X: Tendangan Berat | Y: Shoryuken Naik
 */
(function (global) {
    'use strict';

    const { W, H, BaseGame, clamp, registerGame } = global.VoxCore;
    const A = () => global.VoxAssets;
    const SFX = () => global.VoxSFX;

    class StreetFighterGame extends BaseGame {
        constructor(host) {
            super(host);
            this.assetDir = 'games/fighter/street-dojo-fighter/assets';
            A().preloadFolder(this.assetDir);
            this.reset();
        }

        reset() {
            this.resetBase(3);
            this._startRound();
        }

        _startRound() {
            this.p1 = { x: 74, y: 132, vy: 0, hp: 100, atkT: 0, atkKind: '', cd: 0, hitT: 0, block: false };
            this.cpu = { x: 224, y: 132, vy: 0, hp: 100, atkT: 0, cd: 24, hitT: 0 };
            this.fbs = [];
            this.banT = 36;
        }

        update(inp, just) {
            if (this.checkEndRestart(just)) return;
            if (this.banT > 0) {
                this.banT--;
                return;
            }

            const p = this.p1;
            const c = this.cpu;
            const face = c.x >= p.x ? 1 : -1;
            p.block = (face > 0 && inp.left) || (face < 0 && inp.right);

            if (p.hitT > 0) {
                p.hitT--;
            } else {
                if (inp.left) p.x -= 1.85;
                if (inp.right) p.x += 1.85;
                if (just.up && p.y >= 132) {
                    p.vy = -4.9;
                    SFX().jump();
                }
                if (p.cd > 0) p.cd--;
                if (p.atkT > 0) p.atkT--;

                if (just.a && !p.cd) {
                    p.atkT = 10;
                    p.atkKind = 'punch';
                    p.cd = 13;
                    SFX().punch();
                    if (Math.abs(c.x - p.x) < 31 && Math.abs(c.y - p.y) < 18) {
                        c.hp -= 12;
                        c.hitT = 10;
                        c.x += face * 9;
                        this.score += 100;
                        this.fx.burst(c.x + 8, c.y + 6, '#F2B705', 8, 2);
                        SFX().hit();
                    }
                }
                if (just.x && !p.cd) {
                    p.atkT = 13;
                    p.atkKind = 'kick';
                    p.cd = 20;
                    SFX().slash();
                    if (Math.abs(c.x - p.x) < 38 && Math.abs(c.y - p.y) < 20) {
                        c.hp -= 18;
                        c.hitT = 14;
                        c.x += face * 20;
                        this.score += 160;
                        this.fx.burst(c.x + 8, c.y + 8, '#E60012', 12, 2.4);
                        SFX().boom();
                    }
                }
                if (just.y && !p.cd) {
                    p.atkT = 14;
                    p.atkKind = 'upper';
                    p.cd = 24;
                    p.vy = -4.6;
                    p.x += face * 10;
                    SFX().jump();
                    if (Math.abs(c.x - p.x) < 33 && Math.abs(c.y - p.y) < 28) {
                        c.hp -= 17;
                        c.hitT = 15;
                        c.x += face * 14;
                        this.score += 180;
                        this.fx.burst(c.x + 8, c.y, '#38BDF8', 12, 2.4);
                        SFX().hit();
                    }
                }
                if (just.b && !p.cd) {
                    p.cd = 26;
                    p.atkT = 8;
                    p.atkKind = 'fire';
                    SFX().laser();
                    this.fbs.push({ x: p.x + face * 14, y: p.y + 6, vx: face * 3.5, p1: true });
                }
            }

            p.vy += 0.24;
            p.y = Math.min(132, p.y + p.vy);
            if (p.y >= 132) p.vy = 0;
            p.x = clamp(p.x, 16, W - 32);

            if (c.hitT > 0) {
                c.hitT--;
            } else {
                const d = Math.abs(c.x - p.x);
                if (d > 34) c.x -= face * (0.9 + this.stage * 0.12);
                if (c.atkT > 0) c.atkT--;
                if (--c.cd <= 0) {
                    if (d < 30) {
                        c.atkT = 10;
                        c.cd = 30;
                        p.hp -= p.block ? 2 : 10;
                        if (!p.block) {
                            p.hitT = 10;
                            this.fx.shake = 5;
                            SFX().hit();
                        } else {
                            SFX().stomp();
                        }
                    } else if (d > 68 && Math.random() < 0.45) {
                        c.cd = 46;
                        this.fbs.push({ x: c.x - face * 12, y: c.y + 6, vx: -face * 2.7, p1: false });
                    } else {
                        c.cd = 15;
                    }
                }
            }
            c.x = clamp(c.x, 16, W - 32);

            for (let i = this.fbs.length - 1; i >= 0; i--) {
                const f = this.fbs[i];
                f.x += f.vx;
                if (f.p1 && Math.abs(f.x - (c.x + 8)) < 13 && Math.abs(f.y - (c.y + 8)) < 14) {
                    c.hp -= 15;
                    this.score += 150;
                    SFX().boom();
                    this.fbs.splice(i, 1);
                    continue;
                }
                if (!f.p1 && Math.abs(f.x - (p.x + 8)) < 12 && Math.abs(f.y - (p.y + 8)) < 14) {
                    p.hp -= p.block ? 3 : 12;
                    SFX().hit();
                    this.fbs.splice(i, 1);
                    continue;
                }
                if (f.x < -10 || f.x > W + 10) this.fbs.splice(i, 1);
            }

            if (c.hp <= 0) {
                this.completeStageOrWin(600, () => this._startRound());
                return;
            }
            if (p.hp <= 0) {
                this.failGame();
                return;
            }

            this.fx.update();
            this.host.reportScore(this.score);
        }

        draw(ctx) {
            A().drawBg(ctx, this.assetDir, '#16233B');
            ctx.fillStyle = '#78350F';
            ctx.fillRect(0, 148, W, 32);
            ctx.fillStyle = '#F2B705';
            ctx.fillRect(0, 148, W, 3);

            ctx.fillStyle = '#991B1B';
            ctx.fillRect(16, 22, 120, 8);
            ctx.fillRect(184, 22, 120, 8);
            ctx.fillStyle = '#F2B705';
            const w1 = Math.max(0, (this.p1.hp / 100) * 120);
            const w2 = Math.max(0, (this.cpu.hp / 100) * 120);
            ctx.fillRect(16 + 120 - w1, 22, w1, 8);
            ctx.fillRect(184, 22, w2, 8);

            ctx.fillStyle = '#E60012';
            ctx.fillRect(148, 19, 24, 14);
            ctx.fillStyle = '#FFFFFF';
            ctx.font = 'bold 8px monospace';
            ctx.fillText('KO', 155, 29);

            const face = this.cpu.x >= this.p1.x ? 1 : -1;
            A().draw(ctx, 'fighterW', this.p1.x, this.p1.y, 1.6, face < 0);
            if (this.p1.atkT > 0 && this.p1.atkKind !== 'fire') {
                ctx.fillStyle = this.p1.atkKind === 'kick' ? '#E60012' : '#FEF08A';
                ctx.fillRect(face > 0 ? (this.p1.x | 0) + 18 : (this.p1.x | 0) - 10, (this.p1.y | 0) + 6, 12, 4);
            }
            A().draw(ctx, 'fighterR', this.cpu.x, this.cpu.y, 1.6, face > 0);

            for (const f of this.fbs) {
                ctx.fillStyle = f.p1 ? '#38BDF8' : '#F97316';
                ctx.fillRect((f.x | 0) - 5, (f.y | 0) - 4, 10, 8);
            }
            if (this.banT > 0) {
                ctx.fillStyle = '#F2B705';
                ctx.font = 'bold 12px monospace';
                ctx.fillText(`ROUND ${this.stage}/3 - FIGHT!`, 84, 90);
            }
            this.fx.draw(ctx);
            this.host.drawHudBar(ctx, [
                'RYU-VOX',
                `SCORE ${String(this.score).padStart(6, '0')}`,
                `ROUND ${this.stage}/3`,
                'KENJI-CPU'
            ]);
        }
    }

    registerGame('fighter', {
        cls: StreetFighterGame,
        title: 'Street Dojo Fighter II',
        genre: 'Fighter',
        kw: ['dojo', 'street']
    });
})(window);
