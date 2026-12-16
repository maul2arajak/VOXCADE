/**
 * 19. VECTOR METEOR STORM (Bersihkan 3 Sektor Asteroid — Tamat)
 * A: Laser Vektor | B: Roket Pendorong | X: Tri-Laser | Y: Hyperspace Warp
 */
(function (global) {
    'use strict';

    const { W, H, BaseGame, registerGame } = global.VoxCore;
    const A = () => global.VoxAssets;
    const SFX = () => global.VoxSFX;

    class VectorMeteorGame extends BaseGame {
        constructor(host) {
            super(host);
            this.assetDir = 'games/shooter/vector-meteor-storm/assets';
            A().preloadFolder(this.assetDir);
            this.reset();
        }

        reset() {
            this.resetBase(3);
            this.lives = 3;
            this.p = { x: W / 2, y: H / 2, vx: 0, vy: 0, ang: -Math.PI / 2, cd: 0, inv: 60 };
            this.shots = [];
            this.rocks = [];
            this._spawnRocks(4);
        }

        _spawnRocks(n) {
            this.rocks = [];
            for (let i = 0; i < n; i++) {
                const a = Math.random() * Math.PI * 2;
                this.rocks.push({
                    x: Math.random() < 0.5 ? 22 : W - 22,
                    y: 26 + Math.random() * 136,
                    vx: Math.cos(a) * 1.1,
                    vy: Math.sin(a) * 1.1,
                    r: 14
                });
            }
        }

        update(inp, just) {
            if (this.checkEndRestart(just)) return;

            const p = this.p;
            if (inp.left)  p.ang -= 0.085;
            if (inp.right) p.ang += 0.085;
            if (inp.up || inp.b) {
                p.vx += Math.cos(p.ang) * 0.11;
                p.vy += Math.sin(p.ang) * 0.11;
            }
            p.vx *= 0.985;
            p.vy *= 0.985;
            p.x = (p.x + p.vx + W) % W;
            p.y = 16 + ((p.y - 16 + p.vy + (H - 16)) % (H - 16));

            if (p.cd > 0) p.cd--;
            if (p.inv > 0) p.inv--;

            if (just.a && !p.cd) {
                p.cd = 10;
                this.shots.push({ x: p.x, y: p.y, vx: Math.cos(p.ang) * 4.5, vy: Math.sin(p.ang) * 4.5, life: 45 });
                SFX().laser();
            }
            if (just.x && !p.cd) {
                p.cd = 15;
                for (const da of [-0.3, 0, 0.3]) {
                    this.shots.push({ x: p.x, y: p.y, vx: Math.cos(p.ang + da) * 4.5, vy: Math.sin(p.ang + da) * 4.5, life: 40 });
                }
                SFX().laser();
            }
            if (just.y) {
                p.x = 30 + Math.random() * (W - 60);
                p.y = 32 + Math.random() * (H - 56);
                p.vx = 0;
                p.vy = 0;
                p.inv = 45;
                this.fx.burst(p.x, p.y, '#38BDF8', 10, 2);
                SFX().boost();
            }

            for (let i = this.shots.length - 1; i >= 0; i--) {
                const s = this.shots[i];
                s.x = (s.x + s.vx + W) % W;
                s.y = 16 + ((s.y - 16 + s.vy + (H - 16)) % (H - 16));
                if (--s.life <= 0) {
                    this.shots.splice(i, 1);
                    continue;
                }
                for (let j = this.rocks.length - 1; j >= 0; j--) {
                    const r = this.rocks[j];
                    if (Math.hypot(s.x - r.x, s.y - r.y) < r.r + 2) {
                        this.shots.splice(i, 1);
                        this.score += r.r < 9 ? 150 : 80;
                        this.fx.burst(r.x, r.y, '#94A3B8', 8, 2);
                        SFX().boom();
                        if (r.r > 8) {
                            for (const k of [-0.7, 0.7]) {
                                this.rocks.push({ x: r.x, y: r.y, vx: r.vx + k, vy: r.vy - k, r: (r.r * 0.6) | 0 });
                            }
                        }
                        this.rocks.splice(j, 1);
                        break;
                    }
                }
            }

            for (const r of this.rocks) {
                r.x = (r.x + r.vx + W) % W;
                r.y = 16 + ((r.y - 16 + r.vy + (H - 16)) % (H - 16));
                if (!p.inv && Math.hypot(r.x - p.x, r.y - p.y) < r.r + 4) {
                    this.lives--;
                    p.inv = 80;
                    p.x = W / 2;
                    p.y = H / 2;
                    p.vx = 0;
                    p.vy = 0;
                    if (this.lives <= 0) {
                        this.failGame();
                        return;
                    }
                    SFX().hit();
                }
            }

            if (!this.rocks.length) {
                this.completeStageOrWin(600, (next) => {
                    p.inv = 50;
                    this._spawnRocks(3 + next);
                });
                return;
            }

            this.fx.update();
            this.host.reportScore(this.score);
        }

        draw(ctx) {
            A().drawBg(ctx, this.assetDir, '#07080D');
            for (const r of this.rocks) {
                ctx.fillStyle = '#475569';
                ctx.fillRect((r.x - r.r) | 0, (r.y - r.r) | 0, r.r * 2, r.r * 2);
                ctx.strokeStyle = '#CBD5E1';
                ctx.strokeRect((r.x - r.r) | 0, (r.y - r.r) | 0, r.r * 2, r.r * 2);
            }
            ctx.fillStyle = '#F2B705';
            for (const s of this.shots) ctx.fillRect((s.x | 0) - 1, (s.y | 0) - 1, 3, 3);
            if (this.p.inv % 4 < 2) {
                const p = this.p;
                ctx.fillStyle = '#F8FAFC';
                ctx.fillRect((p.x | 0) - 4, (p.y | 0) - 4, 8, 8);
                ctx.fillStyle = '#E60012';
                ctx.fillRect((p.x + Math.cos(p.ang) * 6) | 0, (p.y + Math.sin(p.ang) * 6) | 0, 3, 3);
            }
            this.fx.draw(ctx);
            this.host.drawHudBar(ctx, [
                `SCORE ${String(this.score).padStart(6, '0')}`,
                `SECTOR ${this.stage}/3`,
                `HP ${'♥'.repeat(Math.max(0, this.lives))}`
            ]);
        }
    }

    registerGame('asteroids', {
        cls: VectorMeteorGame,
        title: 'Vector Meteor Storm',
        genre: 'Shooter',
        kw: ['meteor', 'vector', 'asteroid']
    });
})(window);
