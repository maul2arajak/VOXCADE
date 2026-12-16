/**
 * 13. SAMURAI BUSHIDO DUEL (Kalahkan 3 Pendekar Ronin — Tamat)
 * A: Tebasan Iaido | B: Tangkis Parry | X: Lempar Kunai | Y: Langkah Mundur
 */
(function (global) {
    'use strict';

    const { W, H, BaseGame, clamp, registerGame } = global.VoxCore;
    const A = () => global.VoxAssets;
    const SFX = () => global.VoxSFX;

    class SamuraiDuelGame extends BaseGame {
        constructor(host) {
            super(host);
            this.assetDir = 'games/fighter/samurai-bushido-duel/assets';
            A().preloadFolder(this.assetDir);
            this.reset();
        }

        reset() {
            this.resetBase(3);
            this.hp = 3;
            this._nextFoe();
        }

        _nextFoe() {
            this.p = { x: 90, parryT: 0, flashT: 0, cd: 0 };
            this.foe = { x: 212, hp: 2 + this.stage, warnT: 0, stunT: 0, aiT: 50 };
            this.petals = Array.from({ length: 16 }, () => ({ x: Math.random() * W, y: Math.random() * H }));
        }

        update(inp, just) {
            if (this.checkEndRestart(just)) return;

            const p = this.p;
            const f = this.foe;
            if (inp.left) p.x = Math.max(24, p.x - 1.55);
            if (inp.right) p.x = Math.min(f.x - 24, p.x + 1.55);

            if (p.parryT > 0) p.parryT--;
            if (p.flashT > 0) p.flashT--;
            if (p.cd > 0) p.cd--;

            if (just.b && !p.cd) {
                p.parryT = 22;
                p.cd = 22;
                SFX().stomp();
            }
            if (just.x && !p.cd) {
                p.cd = 20;
                SFX().laser();
                this.fx.burst(f.x, 130, '#38BDF8', 7, 1.8);
                if (Math.abs(f.x - p.x) < 130) {
                    f.stunT = Math.max(f.stunT, 26);
                    this.score += 60;
                }
            }
            if (just.y && !p.cd) {
                p.cd = 16;
                p.x = clamp(p.x - 34, 20, W - 40);
                p.parryT = 12;
                SFX().jump();
            }
            if (just.a && !p.cd) {
                p.cd = 20;
                p.flashT = 8;
                SFX().slash();
                if (f.stunT > 0 || Math.abs(f.x - p.x) < 52) {
                    const dmg = f.stunT > 0 ? 2 : 1;
                    f.hp -= dmg;
                    f.stunT = 0;
                    p.x = Math.min(W - 40, f.x + 24);
                    this.score += dmg * 150;
                    this.fx.burst(f.x, 128, '#FEF08A', 14, 2.5);
                    if (f.hp <= 0) {
                        this.completeStageOrWin(500, () => this._nextFoe());
                        return;
                    }
                }
            }

            if (f.stunT > 0) {
                f.stunT--;
            } else if (f.warnT > 0) {
                if (--f.warnT === 0) {
                    if (p.parryT > 0) {
                        f.stunT = 65;
                        this.score += 200;
                        this.fx.burst((p.x + f.x) / 2, 126, '#F2B705', 18, 2.8);
                        this.fx.popup(p.x, 108, 'PARRY!');
                        SFX().coin();
                    } else if (Math.abs(f.x - p.x) < 76) {
                        this.hp--;
                        this.fx.shake = 8;
                        if (this.hp <= 0) {
                            this.failGame();
                            return;
                        }
                        SFX().hit();
                    }
                }
            } else {
                if (Math.abs(f.x - p.x) > 46) f.x -= Math.sign(f.x - p.x) * 0.9;
                if (--f.aiT <= 0) {
                    f.warnT = Math.max(18, 30 - this.stage * 2);
                    f.aiT = 55;
                    SFX().coin();
                }
            }

            for (const pt of this.petals) {
                pt.x = (pt.x - 0.5 + W) % W;
                pt.y = (pt.y + 0.5) % 146;
            }
            this.fx.update();
            this.host.reportScore(this.score);
        }

        draw(ctx) {
            A().drawBg(ctx, this.assetDir, this.p.flashT > 0 ? '#F8FAFC' : '#2B0D14');
            ctx.fillStyle = '#E60012';
            ctx.fillRect(116, 46, 88, 100);
            ctx.fillStyle = '#090A0E';
            ctx.fillRect(0, 146, W, 34);
            ctx.fillStyle = '#FDA4AF';
            for (const pt of this.petals) ctx.fillRect(pt.x | 0, pt.y | 0, 2, 2);

            if (this.foe.warnT > 0) {
                ctx.fillStyle = '#FEF08A';
                ctx.fillRect((this.foe.x | 0) - 4, 108, 24, 3);
            }
            if (this.foe.stunT > 0) {
                ctx.fillStyle = '#38BDF8';
                ctx.font = 'bold 8px monospace';
                ctx.fillText('STUN!', this.foe.x | 0, 114);
            }
            A().draw(ctx, 'samurai', this.p.x, 126, 1.5, this.p.x > this.foe.x);
            if (this.p.parryT > 0) {
                ctx.fillStyle = '#38BDF8';
                ctx.fillRect((this.p.x | 0) + 16, 124, 3, 18);
            }
            A().draw(ctx, 'samurai', this.foe.x, 126, 1.5, this.foe.x > this.p.x);
            this.fx.draw(ctx);
            this.host.drawHudBar(ctx, [
                `SCORE ${String(this.score).padStart(6, '0')}`,
                `RONIN ${this.stage}/3`,
                `FOE HP ${this.foe.hp}`,
                `HP ${'♥'.repeat(Math.max(0, this.hp))}`
            ]);
        }
    }

    registerGame('samurai', {
        cls: SamuraiDuelGame,
        title: 'Samurai Bushido Duel',
        genre: 'Fighter',
        kw: ['samurai', 'bushido']
    });
})(window);
