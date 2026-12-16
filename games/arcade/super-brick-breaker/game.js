/**
 * 25. SUPER BRICK BREAKER (Hancurkan Dinding Bata di 2 Stage — Tamat)
 * A: Luncurkan Bola | B: Lebarkan Paddle | X: Laser Paddle | Y: Pantul Tegak / Magnet
 */
(function (global) {
    'use strict';

    const { W, H, BaseGame, clamp, registerGame } = global.VoxCore;
    const A = () => global.VoxAssets;
    const SFX = () => global.VoxSFX;

    class BrickBreakerGame extends BaseGame {
        constructor(host) {
            super(host);
            this.assetDir = 'games/arcade/super-brick-breaker/assets';
            A().preloadFolder(this.assetDir);
            this.reset();
        }

        reset() {
            this.resetBase(2);
            this.lives = 3;
            this.pad = { x: W / 2 - 22, w: 44, y: 162, wideT: 0, cd: 0 };
            this.lasers = [];
            this._buildWall(1);
            this._resetBall();
        }

        _buildWall(st) {
            this.bricks = [];
            const cols = [
                ['#E60012', '#FDA4AF'],
                ['#F2B705', '#FEF08A'],
                ['#009944', '#86EFAC'],
                ['#005BAC', '#93C5FD']
            ];
            const rows = 3 + st;
            for (let r = 0; r < rows; r++) {
                for (let c = 0; c < 10; c++) {
                    this.bricks.push({
                        x: 20 + c * 28,
                        y: 30 + r * 12,
                        w: 26,
                        h: 10,
                        c: cols[r % 4][0],
                        hi: cols[r % 4][1]
                    });
                }
            }
        }

        _resetBall() {
            this.b = { x: this.pad.x + this.pad.w / 2, y: 156, vx: 1.9, vy: -2.3, stuck: true, autoT: 90 };
        }

        update(inp, just) {
            if (this.checkEndRestart(just)) return;

            const pd = this.pad;
            if (pd.wideT > 0) pd.wideT--;
            if (pd.cd > 0) pd.cd--;
            pd.w = pd.wideT > 0 ? 64 : 44;

            if (inp.left)  pd.x -= 3.3;
            if (inp.right) pd.x += 3.3;
            pd.x = clamp(pd.x, 8, W - pd.w - 8);

            if (just.b && !pd.wideT) {
                pd.wideT = 200;
                SFX().powerup();
            }
            if (just.x && !pd.cd && this.lasers.length < 2) {
                pd.cd = 26;
                this.lasers.push({ x: pd.x + pd.w / 2, y: pd.y - 4 });
                SFX().laser();
            }

            const b = this.b;
            if (just.y && !b.stuck) {
                b.vy = -Math.max(2.2, Math.abs(b.vy));
                b.vx = clamp(b.vx * 0.7, -2.5, 2.5);
                SFX().stomp();
            }

            for (let i = this.lasers.length - 1; i >= 0; i--) {
                const l = this.lasers[i];
                l.y -= 5;
                let hit = l.y < 16;
                for (let j = this.bricks.length - 1; j >= 0 && !hit; j--) {
                    const br = this.bricks[j];
                    if (l.x >= br.x && l.x <= br.x + br.w && l.y <= br.y + br.h && l.y >= br.y) {
                        hit = true;
                        this.score += 50;
                        this.fx.burst(br.x + 12, br.y + 4, br.c, 7, 1.8);
                        this.bricks.splice(j, 1);
                        SFX().coin();
                    }
                }
                if (hit) this.lasers.splice(i, 1);
            }

            if (!this.bricks.length) {
                this.completeStageOrWin(600, (next) => {
                    this._buildWall(next);
                    this._resetBall();
                });
                return;
            }

            if (b.stuck) {
                b.x = pd.x + pd.w / 2;
                b.y = pd.y - 5;
                if (just.a || just.up || (b.autoT && --b.autoT <= 0)) {
                    b.stuck = false;
                    SFX().jump();
                }
                this.fx.update();
                return;
            }

            b.x += b.vx;
            b.y += b.vy;
            if (Math.abs(b.vy) < 0.9) {
                b.vy = (b.vy < 0 ? -1 : 1) * 1.4;
            }

            if (b.x < 6 || b.x > W - 6) {
                b.vx = -b.vx;
                b.x = clamp(b.x, 6, W - 6);
                SFX().stomp();
            }
            if (b.y < 18) {
                b.vy = Math.abs(b.vy);
                SFX().stomp();
            }
            if (b.vy > 0 && b.y + 3 >= pd.y && b.y - 3 <= pd.y + 8 && b.x >= pd.x - 3 && b.x <= pd.x + pd.w + 3) {
                b.vx = (((b.x - pd.x) / pd.w) - 0.5) * 4.4;
                b.vy = -2.4;
                SFX().jump();
            }

            for (let i = this.bricks.length - 1; i >= 0; i--) {
                const br = this.bricks[i];
                if (b.x + 3 > br.x && b.x - 3 < br.x + br.w && b.y + 3 > br.y && b.y - 3 < br.y + br.h) {
                    b.vy = -b.vy;
                    this.score += 50;
                    this.fx.burst(br.x + 12, br.y + 4, br.c, 7, 1.8);
                    this.bricks.splice(i, 1);
                    SFX().coin();
                    break;
                }
            }

            if (!this.bricks.length) {
                this.completeStageOrWin(600, (next) => {
                    this._buildWall(next);
                    this._resetBall();
                });
                return;
            }

            if (b.y > H + 10) {
                if (--this.lives <= 0) {
                    this.failGame();
                    return;
                }
                SFX().hit();
                this._resetBall();
            }

            this.fx.update();
            this.host.reportScore(this.score);
        }

        draw(ctx) {
            A().drawBg(ctx, this.assetDir, '#0E111A');
            for (const br of this.bricks) {
                A().drawBrickTile(ctx, br.x, br.y, br.w, br.h, br.c, br.hi, '#090B10');
            }
            ctx.fillStyle = '#38BDF8';
            for (const l of this.lasers) ctx.fillRect((l.x | 0) - 1, l.y | 0, 2, 7);

            ctx.fillStyle = '#E60012';
            ctx.fillRect(this.pad.x | 0, this.pad.y, 6, 7);
            ctx.fillRect(((this.pad.x + this.pad.w) | 0) - 6, this.pad.y, 6, 7);
            ctx.fillStyle = '#DCDFE4';
            ctx.fillRect((this.pad.x | 0) + 6, this.pad.y, this.pad.w - 12, 7);

            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect((this.b.x | 0) - 3, (this.b.y | 0) - 3, 6, 6);
            this.fx.draw(ctx);
            this.host.drawHudBar(ctx, [
                `SCORE ${String(this.score).padStart(6, '0')}`,
                `STAGE ${this.stage}/2 (${this.bricks.length})`,
                `BALLS ${'♥'.repeat(Math.max(0, this.lives))}`
            ]);
        }
    }

    registerGame('arkanoid', {
        cls: BrickBreakerGame,
        title: 'Super Brick Breaker',
        genre: 'Arcade',
        kw: ['brick', 'arkanoid']
    });
})(window);
