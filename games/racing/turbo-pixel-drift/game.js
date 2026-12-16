/**
 * 22. TURBO PIXEL DRIFT (Tembus Garis Finish Grand Prix 3000M — Tamat)
 * A: Gas Penuh | B: Nitro Boost | X: Drift Kiri Cepat | Y: Drift Kanan Cepat
 */
(function (global) {
    'use strict';

    const { W, H, BaseGame, clamp, registerGame } = global.VoxCore;
    const A = () => global.VoxAssets;
    const SFX = () => global.VoxSFX;

    class TurboDriftGame extends BaseGame {
        constructor(host) {
            super(host);
            this.assetDir = 'games/racing/turbo-pixel-drift/assets';
            A().preloadFolder(this.assetDir);
            this.reset();
        }

        reset() {
            this.resetBase(1);
            this.shield = 3;
            this.nitro = 100;
            this.speed = 2.5;
            this.dist = 0;
            this.targetDist = 3000;
            this.scroll = 0;
            this.car = { x: W / 2 - 8, y: 138, vx: 0, inv: 0, nitroOn: false };
            this.traffic = [];
            this.coins = [];
            this.spawnT = 0;
            this.lastLane = -1;
        }

        update(inp, just) {
            if (this.checkEndRestart(just)) return;

            const c = this.car;
            c.nitroOn = inp.b && this.nitro > 4;
            if (c.nitroOn) {
                this.nitro -= 0.65;
                if (just.b) SFX().boost();
            } else {
                this.nitro = Math.min(100, this.nitro + 0.22);
            }

            if (just.x) {
                c.x = clamp(c.x - 36, 78, 226);
                this.fx.burst(c.x + 8, c.y + 14, '#38BDF8', 6, 1.5);
                SFX().boost();
            }
            if (just.y) {
                c.x = clamp(c.x + 36, 78, 226);
                this.fx.burst(c.x + 8, c.y + 14, '#F2B705', 6, 1.5);
                SFX().boost();
            }

            this.speed += ((c.nitroOn ? 4.8 : (inp.a || inp.up ? 3.5 : 2.5)) - this.speed) * 0.1;
            this.scroll = (this.scroll + this.speed) % 24;
            this.dist += this.speed;
            c.vx = inp.left ? -2.35 : (inp.right ? 2.35 : c.vx * 0.74);
            c.x = clamp(c.x + c.vx, 78, 226);
            if (c.inv > 0) c.inv--;

            this.score += Math.round(this.speed * 0.6);

            if (--this.spawnT <= 0 && this.dist < this.targetDist - 120) {
                this.spawnT = Math.max(21, Math.round(50 / (this.speed * 0.55)));
                const lanes = [88, 126, 166, 206];
                let laneIdx = (Math.random() * 4) | 0;
                if (laneIdx === this.lastLane) laneIdx = (laneIdx + 1) % 4;
                this.lastLane = laneIdx;
                const lx = lanes[laneIdx];
                if (Math.random() < 0.34) this.coins.push({ x: lx + 4, y: 40 });
                else this.traffic.push({ x: lx, y: 38, spd: 1.1 });
            }

            for (let i = this.coins.length - 1; i >= 0; i--) {
                this.coins[i].y += this.speed;
                if (Math.abs(this.coins[i].x - (c.x + 6)) < 13 && Math.abs(this.coins[i].y - (c.y + 6)) < 13) {
                    this.score += 120;
                    SFX().coin();
                    this.coins.splice(i, 1);
                    continue;
                }
                if (this.coins[i].y > H) this.coins.splice(i, 1);
            }

            for (let i = this.traffic.length - 1; i >= 0; i--) {
                const tr = this.traffic[i];
                tr.y += this.speed - tr.spd;
                if (!c.inv && Math.abs(tr.x - c.x) < 13 && Math.abs(tr.y - c.y) < 13) {
                    this.shield--;
                    c.inv = 60;
                    this.speed = 1.4;
                    this.traffic.splice(i, 1);
                    if (this.shield <= 0) {
                        this.failGame();
                        return;
                    }
                    SFX().hit();
                    continue;
                }
                if (tr.y > H + 20) this.traffic.splice(i, 1);
            }

            if (this.dist >= this.targetDist) {
                this.winDirect(1000);
                return;
            }

            this.fx.update();
            this.host.reportScore(this.score);
        }

        draw(ctx, tick) {
            A().drawBg(ctx, this.assetDir, '#1E1B4B');
            for (let y = 44; y < H; y += 12) {
                const st = (((y + this.scroll) / 12) | 0) % 2 === 0;
                ctx.fillStyle = st ? '#14532D' : '#166534';
                ctx.fillRect(0, y, W, 12);
                ctx.fillStyle = st ? '#E60012' : '#F4F5F7';
                ctx.fillRect(70, y, 6, 12);
                ctx.fillRect(244, y, 6, 12);
            }
            ctx.fillStyle = '#272A34';
            ctx.fillRect(76, 44, 168, H - 44);
            ctx.fillStyle = '#F2B705';
            for (let y = 44 + (this.scroll % 24) - 24; y < H; y += 24) {
                if (y >= 44) {
                    ctx.fillRect(118, y, 2, 12);
                    ctx.fillRect(159, y, 2, 12);
                    ctx.fillRect(200, y, 2, 12);
                }
            }

            const rem = this.targetDist - this.dist;
            if (rem < 110) {
                const fy = 138 - rem;
                if (fy >= 44) {
                    ctx.fillStyle = '#FFFFFF';
                    ctx.fillRect(76, fy | 0, 168, 6);
                }
            }

            for (const cn of this.coins) A().drawCoin(ctx, cn.x, cn.y, tick);
            for (const tr of this.traffic) A().draw(ctx, 'carBlue', tr.x, tr.y, 1.4);
            if (this.car.inv % 4 < 2) A().draw(ctx, 'carRed', this.car.x, this.car.y, 1.4);
            this.fx.draw(ctx);
            const pct = Math.min(100, Math.round((this.dist / this.targetDist) * 100));
            this.host.drawHudBar(ctx, [
                `SCORE ${String(this.score).padStart(6, '0')}`,
                `GP ${pct}%`,
                `NITRO ${this.nitro | 0}%`,
                `HP ${'♥'.repeat(Math.max(0, this.shield))}`
            ]);
        }
    }

    registerGame('drift', {
        cls: TurboDriftGame,
        title: 'Turbo Pixel Drift',
        genre: 'Racing',
        kw: ['drift', 'turbo']
    });
})(window);
