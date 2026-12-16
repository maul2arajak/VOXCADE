/**
 * 24. NEON COIN CATCHER (Tangkap 30 Koin Dingdong sampai Jackpot — Tamat)
 * A: Magnet Penarik Koin | B: Lebarkan Keranjang | X: Geser Kiri Cepat | Y: Geser Kanan Cepat
 */
(function (global) {
    'use strict';

    const { W, H, BaseGame, clamp, registerGame } = global.VoxCore;
    const A = () => global.VoxAssets;
    const SFX = () => global.VoxSFX;

    class NeonCatcherGame extends BaseGame {
        constructor(host) {
            super(host);
            this.assetDir = 'games/arcade/neon-coin-catcher/assets';
            A().preloadFolder(this.assetDir);
            this.reset();
        }

        reset() {
            this.resetBase(1);
            this.lives = 3;
            this.combo = 1;
            this.caught = 0;
            this.targetCoins = 30;
            this.rig = { x: W / 2 - 20, w: 40, y: 152, vx: 0, mag: 0, wideT: 0, inv: 0 };
            this.items = [];
            this.spawnT = 0;
        }

        update(inp, just) {
            if (this.checkEndRestart(just)) return;

            const r = this.rig;
            if (r.mag > 0) r.mag--;
            if (r.wideT > 0) r.wideT--;
            if (r.inv > 0) r.inv--;
            r.w = r.wideT > 0 ? 58 : 40;

            const spd = r.mag > 0 ? 4.2 : 3.2;
            r.vx = inp.left ? -spd : (inp.right ? spd : r.vx * 0.72);

            if (just.a && !r.mag) {
                r.mag = 55;
                SFX().boost();
            }
            if (just.b && !r.wideT) {
                r.wideT = 160;
                SFX().powerup();
            }
            if (just.x) {
                r.x = clamp(r.x - 48, 8, W - r.w - 8);
                SFX().jump();
            }
            if (just.y) {
                r.x = clamp(r.x + 48, 8, W - r.w - 8);
                SFX().jump();
            }
            r.x = clamp(r.x + r.vx, 8, W - r.w - 8);

            if (--this.spawnT <= 0) {
                this.spawnT = 20;
                this.items.push({
                    x: 18 + Math.random() * (W - 36),
                    y: -10,
                    vy: 1.8 + Math.random(),
                    mine: Math.random() < 0.27
                });
            }

            for (let i = this.items.length - 1; i >= 0; i--) {
                const it = this.items[i];
                if (r.mag > 0 && !it.mine && Math.hypot((r.x + r.w / 2) - it.x, r.y - it.y) < 92) {
                    it.x += ((r.x + r.w / 2) - it.x) * 0.12;
                }
                it.y += it.vy;
                if (it.y >= r.y - 8 && it.y <= r.y + 12 && it.x >= r.x - 4 && it.x <= r.x + r.w + 4) {
                    if (it.mine) {
                        if (!r.inv) {
                            this.lives--;
                            this.combo = 1;
                            r.inv = 55;
                            if (this.lives <= 0) {
                                this.failGame();
                                return;
                            }
                            SFX().hit();
                        }
                    } else {
                        this.caught++;
                        this.score += 25 * this.combo;
                        this.combo = Math.min(8, this.combo + 1);
                        SFX().coin();
                        if (this.caught >= this.targetCoins) {
                            this.winDirect(750);
                            return;
                        }
                    }
                    this.items.splice(i, 1);
                    continue;
                }
                if (it.y > H + 10) {
                    if (!it.mine) this.combo = 1;
                    this.items.splice(i, 1);
                }
            }

            this.fx.update();
            this.host.reportScore(this.score);
        }

        draw(ctx, tick) {
            A().drawBg(ctx, this.assetDir, '#0D1018');
            ctx.fillStyle = '#005BAC';
            ctx.fillRect(0, 165, W, 15);
            for (const it of this.items) {
                if (it.mine) {
                    ctx.fillStyle = '#E60012';
                    ctx.fillRect((it.x | 0) - 4, (it.y | 0) - 4, 8, 8);
                } else {
                    A().drawCoin(ctx, it.x - 4, it.y - 5, tick);
                }
            }
            if (this.rig.inv % 4 < 2) {
                ctx.fillStyle = this.rig.mag > 0 ? '#F2B705' : '#009944';
                ctx.fillRect(this.rig.x | 0, this.rig.y, this.rig.w, 9);
            }
            this.fx.draw(ctx);
            this.host.drawHudBar(ctx, [
                `SCORE ${String(this.score).padStart(6, '0')}`,
                `DINGDONG ${this.caught}/${this.targetCoins}`,
                `x${this.combo}`,
                `HP ${'♥'.repeat(Math.max(0, this.lives))}`
            ]);
        }
    }

    registerGame('catcher', {
        cls: NeonCatcherGame,
        title: 'Neon Coin Catcher',
        genre: 'Arcade',
        kw: ['catcher', 'coin']
    });
})(window);
