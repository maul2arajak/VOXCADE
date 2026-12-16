/**
 * 14. KNOCKOUT RING 87 (KO 3 Petinju Kejuaraan — Tamat)
 * A: Jab Kiri | B: Star Uppercut | X: Hook Kanan | Y: Guard Tangkis
 */
(function (global) {
    'use strict';

    const { W, H, BaseGame, registerGame } = global.VoxCore;
    const A = () => global.VoxAssets;
    const SFX = () => global.VoxSFX;

    class KnockoutBoxingGame extends BaseGame {
        constructor(host) {
            super(host);
            this.assetDir = 'games/fighter/knockout-ring/assets';
            A().preloadFolder(this.assetDir);
            this.reset();
        }

        reset() {
            this.resetBase(3);
            this.hp = 100;
            this.stars = 1;
            this.dodge = 0;
            this.dodgeT = 0;
            this.guardT = 0;
            this.jabL = 0;
            this.hookR = 0;
            this.cd = 0;
            this.opp = { hp: 100, state: 'idle', t: 45 };
        }

        _nextChamp(st) {
            this.hp = Math.min(100, this.hp + 35);
            this.opp = { hp: 90 + st * 20, state: 'idle', t: 40 };
        }

        update(inp, just) {
            if (this.checkEndRestart(just)) return;

            if (this.dodgeT > 0) {
                if (--this.dodgeT === 0) this.dodge = 0;
            } else {
                if (just.left)  { this.dodge = -1; this.dodgeT = 18; }
                if (just.right) { this.dodge = 1;  this.dodgeT = 18; }
            }
            if (this.guardT > 0) this.guardT--;
            if (this.cd > 0) this.cd--;
            if (this.jabL > 0) this.jabL--;
            if (this.hookR > 0) this.hookR--;

            const o = this.opp;
            if (just.y && !this.dodgeT) {
                this.guardT = 24;
                SFX().stomp();
            }
            if (just.a && !this.cd && !this.dodge) {
                this.jabL = 8;
                this.cd = 12;
                SFX().punch();
                if (o.state === 'warn' || o.state === 'stun' || o.state === 'idle') {
                    const counter = o.state === 'warn';
                    o.hp -= counter ? 14 : (o.state === 'stun' ? 10 : 5);
                    if (counter) {
                        this.stars = Math.min(3, this.stars + 1);
                        o.state = 'stun';
                        o.t = 36;
                        this.fx.popup(140, 62, 'STAR!');
                        SFX().coin();
                    }
                    this.score += 100;
                    this.fx.burst(156, 74, '#F2B705', 8, 2);
                }
            }
            if (just.x && !this.cd && !this.dodge) {
                this.hookR = 11;
                this.cd = 18;
                SFX().punch();
                if (o.state !== 'punch') {
                    o.hp -= 15;
                    this.score += 130;
                    this.fx.burst(166, 72, '#E60012', 10, 2.2);
                }
            }
            if (just.b && !this.cd) {
                this.jabL = 13;
                this.hookR = 13;
                this.cd = 22;
                if (this.stars > 0) {
                    this.stars--;
                    o.hp -= 34;
                    o.state = 'stun';
                    o.t = 30;
                    this.score += 350;
                    this.fx.shake = 8;
                    this.fx.burst(160, 68, '#FEF08A', 20, 3);
                    SFX().boom();
                } else {
                    o.hp -= 10;
                    this.score += 90;
                    SFX().punch();
                }
            }

            if (--o.t <= 0) {
                if (o.state === 'idle') {
                    o.state = 'warn';
                    o.t = Math.max(18, 30 - this.stage * 2);
                    SFX().coin();
                } else if (o.state === 'warn') {
                    o.state = 'punch';
                    o.t = 12;
                    if (this.dodge === 0) {
                        const dmg = this.guardT > 0 ? 3 : 18;
                        this.hp -= dmg;
                        this.fx.shake = this.guardT > 0 ? 2 : 7;
                        if (this.hp <= 0) {
                            this.failGame();
                            return;
                        }
                        SFX().hit();
                    } else {
                        o.state = 'stun';
                        o.t = 36;
                        this.fx.popup(142, 92, 'OPEN!');
                    }
                } else {
                    o.state = 'idle';
                    o.t = 36;
                }
            }

            if (o.hp <= 0) {
                this.completeStageOrWin(800, (next) => this._nextChamp(next));
                return;
            }

            this.fx.update();
            this.host.reportScore(this.score);
        }

        draw(ctx) {
            A().drawBg(ctx, this.assetDir, '#111827');
            ctx.fillStyle = '#E60012';
            ctx.fillRect(0, 56, W, 3);
            ctx.fillStyle = '#F8FAFC';
            ctx.fillRect(0, 76, W, 3);
            ctx.fillStyle = '#005BAC';
            ctx.fillRect(0, 96, W, 3);
            ctx.fillStyle = '#1E3A8A';
            ctx.fillRect(0, 100, W, 80);

            const oy = this.opp.state === 'punch' ? 68 : 54;
            ctx.fillStyle = this.opp.state === 'warn' ? '#FEF08A' : '#FDBA74';
            ctx.fillRect(142, oy, 36, 28);
            ctx.fillStyle = '#DC2626';
            ctx.fillRect(126, oy + 28, 68, 42);
            ctx.fillStyle = '#E60012';
            ctx.fillRect(108, oy + (this.opp.state === 'punch' ? 46 : 32), 20, 20);
            ctx.fillRect(192, oy + 32, 20, 20);

            const px = 144 + this.dodge * 34;
            ctx.fillStyle = '#090B10';
            ctx.fillRect(px, 134, 32, 42);
            ctx.fillStyle = this.guardT > 0 ? '#38BDF8' : '#009944';
            ctx.fillRect(px - 18, this.jabL > 0 ? 86 : (this.guardT > 0 ? 112 : 122), 18, 18);
            ctx.fillRect(px + 32, this.hookR > 0 ? 86 : (this.guardT > 0 ? 112 : 122), 18, 18);

            ctx.fillStyle = '#009944';
            ctx.fillRect(16, 20, Math.max(0, this.hp), 6);
            ctx.fillStyle = '#E60012';
            ctx.fillRect(204, 20, Math.max(0, Math.min(100, this.opp.hp)), 6);
            this.fx.draw(ctx);
            this.host.drawHudBar(ctx, [
                `SCORE ${String(this.score).padStart(6, '0')}`,
                `BOUT ${this.stage}/3`,
                `STAR ${'★'.repeat(this.stars)}`
            ]);
        }
    }

    registerGame('boxing', {
        cls: KnockoutBoxingGame,
        title: 'Knockout Ring 87',
        genre: 'Fighter',
        kw: ['knockout', 'ring', 'boxing']
    });
})(window);
