/**
 * 03. KONG VINES 1982 (Panjat Menara Baja & Raih Mahkota Puncak — 3 Stage Tamat)
 * A: Lompat Tong | B: Lari Cepat | X: Ayun Palu | Y: Lompat Tinggi
 */
(function (global) {
    'use strict';

    const { W, H, BaseGame, clamp, registerGame } = global.VoxCore;
    const A = () => global.VoxAssets;
    const SFX = () => global.VoxSFX;

    class KongGirderGame extends BaseGame {
        constructor(host) {
            super(host);
            this.assetDir = 'games/platformer/kong-vines/assets';
            A().preloadFolder(this.assetDir);
            this.reset();
        }

        reset() {
            this.resetBase(3);
            this.lives = 3;
            this.floors = [160, 124, 88, 52];
            this.ladders = [
                { x: 254, y1: 124, y2: 160 },
                { x: 56,  y1: 88,  y2: 124 },
                { x: 242, y1: 52,  y2: 88 }
            ];
            this._resetRound();
        }

        _resetRound() {
            this.p = { x: 32, y: 146, vx: 0, vy: 0, onG: true, climbing: false, hammerT: 0, facing: 1, inv: 40 };
            this.barrels = [];
            this.spawnT = 24;
            this.hammerPickup = { x: 150, y: 108, taken: false };
        }

        update(inp, just) {
            if (this.checkEndRestart(just)) return;

            const p = this.p;
            if (p.hammerT > 0) p.hammerT--;
            if (p.inv > 0) p.inv--;

            let nearLad = null;
            for (const l of this.ladders) {
                if (Math.abs((p.x + 6) - (l.x + 5)) < 12 && p.y + 14 >= l.y1 - 3 && p.y + 14 <= l.y2 + 5) {
                    nearLad = l;
                }
            }

            if (nearLad && (inp.up || inp.down)) {
                p.climbing = true;
                p.vx = 0;
                p.vy = 0;
                p.x = nearLad.x - 1;
                if (inp.up) p.y = Math.max(nearLad.y1 - 14, p.y - 1.45);
                if (inp.down) p.y = Math.min(nearLad.y2 - 14, p.y + 1.45);
                if (p.y <= nearLad.y1 - 14 || p.y >= nearLad.y2 - 14) {
                    p.climbing = false;
                    p.onG = true;
                }
            } else {
                p.climbing = false;
                const spd = inp.b ? 2.35 : 1.75;
                if (inp.left) {
                    p.vx = -spd;
                    p.facing = -1;
                } else if (inp.right) {
                    p.vx = spd;
                    p.facing = 1;
                } else {
                    p.vx = 0;
                }

                if (just.a && p.onG) {
                    p.vy = -3.9;
                    p.onG = false;
                    SFX().jump();
                }
                if (just.y && p.onG) {
                    p.vy = -4.9;
                    p.onG = false;
                    this.fx.burst(p.x + 6, p.y + 13, '#F2B705', 6, 1.5);
                    SFX().jump();
                }
                if (just.x) {
                    p.hammerT = Math.max(p.hammerT, 20);
                    SFX().punch();
                }

                p.vy += 0.22;
                p.x = clamp(p.x + p.vx, 16, W - 28);
                const prevB = p.y + 14;
                p.y += p.vy;
                p.onG = false;
                for (const fy of this.floors) {
                    if (p.vy >= 0 && prevB <= fy + 4 && p.y + 14 >= fy) {
                        p.y = fy - 14;
                        p.vy = 0;
                        p.onG = true;
                    }
                }
            }

            if (!this.hammerPickup.taken && Math.abs(p.x - this.hammerPickup.x) < 13 && Math.abs(p.y - this.hammerPickup.y) < 15) {
                this.hammerPickup.taken = true;
                p.hammerT = 260;
                SFX().powerup();
            }

            if (--this.spawnT <= 0) {
                this.spawnT = Math.max(42, 86 - this.stage * 9);
                this.barrels.push({ x: 64, y: 42, floorIdx: 3, vx: 1.5 + this.stage * 0.16, scored: false });
            }

            for (let i = this.barrels.length - 1; i >= 0; i--) {
                const b = this.barrels[i];
                b.x += b.vx;
                b.y = this.floors[b.floorIdx] - 10;
                if ((b.vx > 0 && b.x > 276) || (b.vx < 0 && b.x < 34)) {
                    if (b.floorIdx > 0) {
                        b.floorIdx--;
                        b.vx = -b.vx;
                    } else {
                        this.barrels.splice(i, 1);
                        continue;
                    }
                }
                if (!b.scored && !p.onG && Math.abs(b.x - p.x) < 10 && b.y - p.y > 6 && b.y - p.y < 32) {
                    b.scored = true;
                    this.score += 100;
                    this.fx.popup(p.x, p.y - 6, '+100');
                    SFX().coin();
                }
                const hitRange = p.hammerT > 0 ? 18 : 10;
                if (Math.abs(b.x - (p.x + (p.hammerT > 0 ? p.facing * 8 : 4))) < hitRange && Math.abs(b.y - (p.y + 5)) < 11) {
                    if (p.hammerT > 0) {
                        this.score += 200;
                        this.fx.burst(b.x, b.y, '#F2B705', 10, 2);
                        this.barrels.splice(i, 1);
                        SFX().boom();
                    } else if (p.inv === 0) {
                        this.lives--;
                        this.fx.shake = 7;
                        if (this.lives <= 0) {
                            this.failGame();
                        } else {
                            SFX().hit();
                            this._resetRound();
                        }
                        return;
                    }
                }
            }

            // Raih Mahkota Emas di Lantai Puncak
            if (p.y <= 42 && p.x < 118) {
                this.completeStageOrWin(600, () => this._resetRound());
                return;
            }

            this.fx.update();
            this.host.reportScore(this.score);
        }

        draw(ctx, tick) {
            A().drawBg(ctx, this.assetDir, '#090A10');
            for (const fy of this.floors) {
                ctx.fillStyle = '#E60012';
                ctx.fillRect(16, fy, W - 32, 6);
                ctx.fillStyle = '#991B1B';
                for (let gx = 20; gx < W - 24; gx += 12) ctx.fillRect(gx, fy + 2, 6, 2);
            }
            ctx.fillStyle = '#38BDF8';
            for (const l of this.ladders) {
                ctx.fillRect(l.x, l.y1, 2, l.y2 - l.y1);
                ctx.fillRect(l.x + 8, l.y1, 2, l.y2 - l.y1);
                for (let ry = l.y1 + 5; ry < l.y2; ry += 6) ctx.fillRect(l.x, ry, 10, 2);
            }
            A().draw(ctx, 'ape', 36, 36, 1.8);
            ctx.fillStyle = '#F2B705';
            ctx.fillRect(94, 40, 14, 10);
            ctx.fillStyle = '#FEF08A';
            ctx.fillRect(96, 38, 10, 3);

            if (!this.hammerPickup.taken) {
                ctx.fillStyle = '#B45309';
                ctx.fillRect(150, 108, 10, 6);
                ctx.fillStyle = '#F8FAFC';
                ctx.fillRect(154, 114, 2, 7);
            }
            for (const b of this.barrels) {
                ctx.fillStyle = '#D97706';
                ctx.fillRect(b.x | 0, b.y | 0, 10, 10);
                ctx.fillStyle = '#FEF08A';
                ctx.fillRect((b.x | 0) + 2, (b.y | 0) + 2, 6, 6);
            }
            if (this.p.inv % 4 < 2) {
                A().draw(ctx, (tick % 10 < 5 && this.p.vx) ? 'hero2' : 'hero1', this.p.x, this.p.y, 1, this.p.facing < 0);
            }
            if (this.p.hammerT > 0) {
                ctx.fillStyle = '#F2B705';
                ctx.fillRect((this.p.x | 0) + (this.p.facing > 0 ? 12 : -8), (this.p.y | 0) + (tick % 8 < 4 ? -4 : 4), 8, 6);
            }
            this.fx.draw(ctx);
            this.host.drawHudBar(ctx, [
                `SCORE ${String(this.score).padStart(6, '0')}`,
                `TOWER ${this.stage}/3`,
                `HP ${'♥'.repeat(Math.max(0, this.lives))}`
            ]);
        }
    }

    registerGame('jungle', {
        cls: KongGirderGame,
        title: 'Kong Vines 1982',
        genre: 'Platformer',
        kw: ['kong', 'vines']
    });
})(window);
