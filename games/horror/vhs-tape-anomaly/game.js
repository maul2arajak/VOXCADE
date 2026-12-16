/**
 * 09. VHS TAPE ANOMALY (Kumpulkan 6 Kaset Bukti VHS — Tamat)
 * A: Lari Cepat | B: Flash Kamera | X: Pulsa Pengusir Anomali | Y: Engkol Baterai
 */
(function (global) {
    'use strict';

    const { W, H, BaseGame, clamp, registerGame } = global.VoxCore;
    const A = () => global.VoxAssets;
    const SFX = () => global.VoxSFX;

    class VhsAnomalyGame extends BaseGame {
        constructor(host) {
            super(host);
            this.assetDir = 'games/horror/vhs-tape-anomaly/assets';
            A().preloadFolder(this.assetDir);
            this.reset();
        }

        reset() {
            this.resetBase(1);
            this.lives = 3;
            this.tapes = 0;
            this.targetTapes = 6;
            this.battery = 100;
            this.flashes = 3;
            this.p = { x: 46, y: 95, dx: 1, dy: 0, inv: 40 };
            this.entity = { x: 266, y: 95, stunT: 0 };
            this.pillars = [
                { x: 100, y: 52,  w: 26, h: 26 },
                { x: 194, y: 52,  w: 26, h: 26 },
                { x: 147, y: 112, w: 26, h: 26 }
            ];
            this.tape = { x: 226, y: 48 };
        }

        _hitsPillar(px, py) {
            return this.pillars.some((pl) => px + 10 > pl.x && px < pl.x + pl.w && py + 10 > pl.y && py < pl.y + pl.h);
        }

        _spawnSafeTape() {
            for (let tries = 0; tries < 20; tries++) {
                const tx = 26 + Math.random() * (W - 52);
                const ty = 30 + Math.random() * (H - 54);
                if (!this._hitsPillar(tx - 5, ty - 5) && Math.hypot(tx - this.p.x, ty - this.p.y) > 45) {
                    this.tape = { x: tx, y: ty };
                    return;
                }
            }
            this.tape = { x: W - 36, y: 36 };
        }

        update(inp, just) {
            if (this.checkEndRestart(just)) return;

            const p = this.p;
            if (p.inv > 0) p.inv--;
            const spd = inp.a ? 2.15 : 1.5;
            const dx = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
            const dy = (inp.down ? 1 : 0) - (inp.up ? 1 : 0);

            if (dx || dy) {
                const l = Math.hypot(dx, dy);
                p.dx = dx / l;
                p.dy = dy / l;
                // Geser per sumbu agar tidak pernah menyangkut di sudut pilar
                const nx = clamp(p.x + p.dx * spd, 16, W - 24);
                if (!this._hitsPillar(nx, p.y)) p.x = nx;
                const ny = clamp(p.y + p.dy * spd, 24, H - 24);
                if (!this._hitsPillar(p.x, ny)) p.y = ny;
            }

            if (just.b && this.flashes > 0) {
                this.flashes--;
                this.entity.stunT = 140;
                this.battery = Math.min(100, this.battery + 20);
                SFX().powerup();
            }
            if (just.x) {
                const a = Math.atan2(this.entity.y - p.y, this.entity.x - p.x);
                this.entity.x = clamp(this.entity.x + Math.cos(a) * 44, 18, W - 18);
                this.entity.y = clamp(this.entity.y + Math.sin(a) * 44, 24, H - 18);
                this.entity.stunT = Math.max(this.entity.stunT, 35);
                this.fx.burst(this.entity.x, this.entity.y, '#38BDF8', 8, 1.8);
                SFX().laser();
            }
            if (just.y) {
                this.battery = Math.min(100, this.battery + 15);
                SFX().coin();
            }

            const dist = Math.hypot(this.entity.x - p.x, this.entity.y - p.y);
            const dot = ((this.entity.x - p.x) * p.dx + (this.entity.y - p.y) * p.dy) / (dist || 1);
            const watched = dot > 0.62 && dist < 162 && this.battery > 0;

            if (watched) this.battery = Math.max(0, this.battery - 0.13);
            else this.battery = Math.min(100, this.battery + 0.09);

            if (this.entity.stunT > 0) {
                this.entity.stunT--;
            } else if (!watched) {
                const ang = Math.atan2(p.y - this.entity.y, p.x - this.entity.x);
                const espd = 1.15 + this.tapes * 0.08;
                this.entity.x += Math.cos(ang) * espd;
                this.entity.y += Math.sin(ang) * espd;
            }

            if (dist < 11 && this.entity.stunT === 0 && p.inv === 0) {
                this.lives--;
                p.inv = 70;
                this.entity.stunT = 55;
                this.fx.shake = 7;
                if (this.lives <= 0) {
                    this.failGame();
                    return;
                }
                SFX().hit();
            }

            if (Math.hypot(this.tape.x - p.x, this.tape.y - p.y) < 15) {
                this.tapes++;
                this.score += 300;
                SFX().coin();
                if (this.tapes >= this.targetTapes) {
                    this.winDirect(900);
                    return;
                }
                this._spawnSafeTape();
            }

            this.fx.update();
            this.host.reportScore(this.score);
        }

        draw(ctx, tick) {
            A().drawBg(ctx, this.assetDir, '#242111');
            for (const pl of this.pillars) {
                ctx.fillStyle = '#716321';
                ctx.fillRect(pl.x, pl.y, pl.w, pl.h);
            }

            ctx.fillStyle = '#090B10';
            ctx.fillRect((this.tape.x | 0) - 5, (this.tape.y | 0) - 3, 10, 6);
            ctx.fillStyle = '#F2B705';
            ctx.fillRect((this.tape.x | 0) - 3, (this.tape.y | 0) - 2, 6, 3);

            ctx.save();
            ctx.fillStyle = 'rgba(254, 240, 138, 0.18)';
            ctx.beginPath();
            const ang = Math.atan2(this.p.dy, this.p.dx);
            ctx.moveTo(this.p.x + 5, this.p.y + 5);
            ctx.arc(this.p.x + 5, this.p.y + 5, 150, ang - 0.5, ang + 0.5);
            ctx.closePath();
            ctx.fill();
            ctx.restore();

            ctx.fillStyle = this.entity.stunT > 0 ? '#38BDF8' : '#050507';
            ctx.fillRect((this.entity.x | 0) - 4, (this.entity.y | 0) - 8, 10, 20);
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect((this.entity.x | 0) - 2, (this.entity.y | 0) - 5, 2, 2);
            ctx.fillRect((this.entity.x | 0) + 2, (this.entity.y | 0) - 5, 2, 2);

            if (this.p.inv % 4 < 3) {
                A().draw(ctx, 'hero1', this.p.x, this.p.y, 1.1, this.p.dx < 0);
            }
            ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
            ctx.fillRect(0, (tick * 3) % H, W, 2);
            if (tick % 30 < 18) {
                ctx.fillStyle = '#E60012';
                ctx.fillRect(268, 22, 5, 5);
            }
            ctx.fillStyle = '#FFFFFF';
            ctx.font = 'bold 8px monospace';
            ctx.fillText('REC 1991', 276, 27);
            this.fx.draw(ctx);
            this.host.drawHudBar(ctx, [
                `SCORE ${String(this.score).padStart(6, '0')}`,
                `VHS ${this.tapes}/${this.targetTapes}`,
                `BAT ${this.battery | 0}%`,
                `HP ${'♥'.repeat(Math.max(0, this.lives))}`
            ]);
        }
    }

    registerGame('vhs', {
        cls: VhsAnomalyGame,
        title: 'VHS Tape Anomaly',
        genre: 'Horror',
        kw: ['vhs', 'anomaly', 'tape']
    });
})(window);
