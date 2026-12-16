/**
 * 15. GALACTIC CRT BLASTER (Hancurkan 3 Gelombang Armada Alien — Tamat)
 * A: Laser Ganda | B: Bom EMP | X: Plasma 3-Arah | Y: Perisai Deflektor
 */
(function (global) {
    'use strict';

    const { W, H, BaseGame, clamp, registerGame } = global.VoxCore;
    const A = () => global.VoxAssets;
    const SFX = () => global.VoxSFX;

    class GalacticShooterGame extends BaseGame {
        constructor(host) {
            super(host);
            this.assetDir = 'games/shooter/galactic-crt-blaster/assets';
            A().preloadFolder(this.assetDir);
            this.reset();
        }

        reset() {
            this.resetBase(3);
            this.lives = 3;
            this.bombs = 2;
            this.ship = { x: W / 2 - 9, y: 146, inv: 0, cd: 0 };
            this.bullets = [];
            this.ebullets = [];
            this.enemies = [];
            this.stars = Array.from({ length: 34 }, () => ({ x: Math.random() * W, y: Math.random() * H, s: 0.5 + Math.random() * 1.4 }));
            this._spawnWave(1);
        }

        _spawnWave(st) {
            this.enemies = [];
            this.ebullets = [];
            for (let r = 0; r < 3; r++) {
                for (let c = 0; c < 7; c++) {
                    this.enemies.push({
                        x: 34 + c * 38,
                        y: 24 + r * 18,
                        vx: 0.65 + st * 0.12,
                        hp: r === 0 ? 2 : 1,
                        k: r === 0 ? 'alienB' : 'alienA'
                    });
                }
            }
        }

        update(inp, just) {
            if (this.checkEndRestart(just)) return;

            for (const s of this.stars) {
                s.y += s.s;
                if (s.y > H) { s.y = 0; s.x = Math.random() * W; }
            }

            const sh = this.ship;
            if (inp.left)  sh.x -= 2.4;
            if (inp.right) sh.x += 2.4;
            if (inp.up)    sh.y -= 1.8;
            if (inp.down)  sh.y += 1.8;
            sh.x = clamp(sh.x, 8, W - 26);
            sh.y = clamp(sh.y, 92, 158);

            if (sh.inv > 0) sh.inv--;
            if (sh.cd > 0) sh.cd--;

            if (inp.a && !sh.cd) {
                sh.cd = 8;
                this.bullets.push({ x: sh.x + 3, y: sh.y, vx: 0 }, { x: sh.x + 13, y: sh.y, vx: 0 });
                SFX().laser();
            }
            if (just.x && !sh.cd) {
                sh.cd = 11;
                this.bullets.push(
                    { x: sh.x + 8, y: sh.y, vx: -1.4 },
                    { x: sh.x + 8, y: sh.y, vx: 0 },
                    { x: sh.x + 8, y: sh.y, vx: 1.4 }
                );
                SFX().laser();
            }
            if (just.y && !sh.inv) {
                sh.inv = 36;
                this.ebullets = this.ebullets.filter((eb) => Math.hypot(eb.x - (sh.x + 8), eb.y - sh.y) > 54);
                this.fx.burst(sh.x + 8, sh.y + 6, '#38BDF8', 10, 2);
                SFX().powerup();
            }
            if (just.b && this.bombs > 0) {
                this.bombs--;
                this.ebullets = [];
                this.enemies.splice(0, 6);
                this.score += 300;
                SFX().boom();
            }

            for (let i = this.bullets.length - 1; i >= 0; i--) {
                const b = this.bullets[i];
                b.x += b.vx;
                b.y -= 4.6;
                if (b.y < -6 || b.x < 0 || b.x > W) {
                    this.bullets.splice(i, 1);
                    continue;
                }
                for (let j = this.enemies.length - 1; j >= 0; j--) {
                    const e = this.enemies[j];
                    if (b.x >= e.x && b.x <= e.x + 18 && b.y >= e.y && b.y <= e.y + 13) {
                        this.bullets.splice(i, 1);
                        if (--e.hp <= 0) {
                            this.score += 100;
                            this.fx.burst(e.x + 8, e.y + 6, '#E60012', 8, 2);
                            this.enemies.splice(j, 1);
                            SFX().boom();
                        }
                        break;
                    }
                }
            }

            let flip = false;
            for (const e of this.enemies) {
                e.x += e.vx;
                if (e.x < 12 || e.x > W - 28) flip = true;
                if (Math.random() < 0.0045) this.ebullets.push({ x: e.x + 8, y: e.y + 12 });
            }
            if (flip) {
                for (const e of this.enemies) {
                    e.vx = -e.vx;
                    e.y = Math.min(118, e.y + 4);
                }
            }

            for (let i = this.ebullets.length - 1; i >= 0; i--) {
                this.ebullets[i].y += 2.1;
                if (!sh.inv && Math.abs(this.ebullets[i].x - (sh.x + 8)) < 8 && Math.abs(this.ebullets[i].y - (sh.y + 7)) < 8) {
                    this.ebullets.splice(i, 1);
                    this.lives--;
                    sh.inv = 65;
                    if (this.lives <= 0) {
                        this.failGame();
                        return;
                    }
                    SFX().hit();
                    continue;
                }
                if (this.ebullets[i].y > H) this.ebullets.splice(i, 1);
            }

            if (!this.enemies.length) {
                this.completeStageOrWin(600, (next) => this._spawnWave(next));
                return;
            }

            this.fx.update();
            this.host.reportScore(this.score);
        }

        draw(ctx) {
            A().drawBg(ctx, this.assetDir, '#070910');
            A().drawStarfield(ctx, this.stars);
            for (const e of this.enemies) A().draw(ctx, e.k, e.x, e.y, 1.4);
            ctx.fillStyle = '#F2B705';
            for (const b of this.bullets) ctx.fillRect(b.x | 0, b.y | 0, 2, 6);
            ctx.fillStyle = '#FF4D5A';
            for (const eb of this.ebullets) ctx.fillRect(eb.x | 0, eb.y | 0, 3, 3);
            if (this.ship.inv % 4 < 2) A().draw(ctx, 'ship', this.ship.x, this.ship.y, 1.5);
            this.fx.draw(ctx);
            this.host.drawHudBar(ctx, [
                `SCORE ${String(this.score).padStart(6, '0')}`,
                `WAVE ${this.stage}/3`,
                `EMP ${this.bombs}`,
                `HP ${'♥'.repeat(Math.max(0, this.lives))}`
            ]);
        }
    }

    registerGame('shooter', {
        cls: GalacticShooterGame,
        title: 'Galactic CRT Blaster',
        genre: 'Shooter',
        kw: ['galactic', 'blaster']
    });
})(window);
