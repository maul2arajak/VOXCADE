/**
 * 16. CONTRA FORCE COMMANDO (Serbu & Hancurkan Inti Bunker Musuh — Tamat)
 * A: Senapan Serbu | B: Lompat | X: Tembakan Diagonal Atas | Y: Granat Peledak
 */
(function (global) {
    'use strict';

    const { W, H, BaseGame, registerGame } = global.VoxCore;
    const A = () => global.VoxAssets;
    const SFX = () => global.VoxSFX;

    class ContraCommandoGame extends BaseGame {
        constructor(host) {
            super(host);
            this.assetDir = 'games/shooter/contra-commando/assets';
            A().preloadFolder(this.assetDir);
            this.reset();
        }

        reset() {
            this.resetBase(1);
            this.lives = 3;
            this.camX = 0;
            this.p = { x: 40, y: 134, vx: 0, vy: 0, facing: 1, onG: true, cd: 0, inv: 0 };
            this.ledges = [];
            this.troops = [];
            this.bullets = [];
            this.ebullets = [];

            for (let x = 140; x < 1650; x += 130) {
                const ly = (x % 260 === 0) ? 98 : 114;
                this.ledges.push({ x, y: ly, w: 68 });
                this.troops.push({ x: x + 32, y: ly - 16, hp: 2, cd: 55 });
            }
            // Inti Bunker Musuh di Ujung Peta (Objektif Logis!)
            this.bunker = { x: 1740, y: 92, w: 32, h: 58, hp: 20, cd: 45 };
        }

        update(inp, just) {
            if (this.checkEndRestart(just)) return;

            const p = this.p;
            p.vx = inp.left ? (p.facing = -1, -2.05) : (inp.right ? (p.facing = 1, 2.05) : 0);
            if ((just.b || just.up) && p.onG) {
                p.vy = -5.0;
                p.onG = false;
                SFX().jump();
            }
            if (p.cd > 0) p.cd--;
            if (p.inv > 0) p.inv--;

            if (inp.a && !p.cd) {
                p.cd = 8;
                this.bullets.push(
                    { x: p.x + 8, y: p.y + 6, vx: p.facing * 4.8, vy: 0 },
                    { x: p.x + 8, y: p.y + 6, vx: p.facing * 4.5, vy: -0.8 }
                );
                SFX().laser();
            }
            if (just.x && !p.cd) {
                p.cd = 10;
                this.bullets.push(
                    { x: p.x + 6, y: p.y, vx: 0, vy: -4.6 },
                    { x: p.x + 6, y: p.y, vx: p.facing * 2.5, vy: -3.8 }
                );
                SFX().laser();
            }
            if (just.y && !p.cd) {
                p.cd = 28;
                const gx = p.x + p.facing * 54;
                this.fx.burst(gx, p.y + 8, '#F97316', 16, 2.5);
                SFX().boom();
                for (let j = this.troops.length - 1; j >= 0; j--) {
                    if (Math.abs(this.troops[j].x - gx) < 42) {
                        this.score += 120;
                        this.troops.splice(j, 1);
                    }
                }
                if (Math.abs(this.bunker.x - gx) < 48) {
                    this.bunker.hp -= 4;
                }
            }

            const py = p.y;
            p.vy = Math.min(5, p.vy + 0.22);
            p.x = Math.max(this.camX + 8, Math.min(this.bunker.x - 18, p.x + p.vx));
            p.y += p.vy;
            p.onG = false;

            if (!inp.down && p.vy >= 0) {
                for (const l of this.ledges) {
                    if (p.x + 12 > l.x && p.x + 2 < l.x + l.w && py + 16 <= l.y + 4 && p.y + 16 >= l.y) {
                        p.y = l.y - 16;
                        p.vy = 0;
                        p.onG = true;
                    }
                }
            }
            if (p.y >= 134) {
                p.y = 134;
                p.vy = 0;
                p.onG = true;
            }
            this.camX = Math.max(this.camX, Math.min(this.bunker.x - W + 48, p.x - 95));

            for (let i = this.bullets.length - 1; i >= 0; i--) {
                const b = this.bullets[i];
                b.x += b.vx;
                b.y += b.vy;
                if (b.x < this.camX - 10 || b.x > this.camX + W + 10 || b.y < 0) {
                    this.bullets.splice(i, 1);
                    continue;
                }
                if (b.x >= this.bunker.x && b.x <= this.bunker.x + this.bunker.w && b.y >= this.bunker.y && b.y <= this.bunker.y + this.bunker.h) {
                    this.bullets.splice(i, 1);
                    this.bunker.hp--;
                    this.score += 40;
                    this.fx.burst(b.x, b.y, '#F2B705', 5, 1.5);
                    SFX().hit();
                    continue;
                }
                for (let j = this.troops.length - 1; j >= 0; j--) {
                    const t = this.troops[j];
                    if (Math.abs(b.x - (t.x + 8)) < 11 && Math.abs(b.y - (t.y + 8)) < 12) {
                        this.bullets.splice(i, 1);
                        if (--t.hp <= 0) {
                            this.score += 120;
                            this.fx.burst(t.x + 8, t.y + 8, '#F2B705', 10, 2);
                            this.troops.splice(j, 1);
                            SFX().boom();
                        }
                        break;
                    }
                }
            }

            if (this.bunker.hp <= 0) {
                this.fx.burst(this.bunker.x + 12, this.bunker.y + 24, '#F97316', 24, 3);
                this.winDirect(1000);
                return;
            }

            if (this.bunker.x - this.camX < W && --this.bunker.cd <= 0) {
                this.bunker.cd = 45;
                this.ebullets.push(
                    { x: this.bunker.x, y: 112, vx: -2.4, vy: -0.4 },
                    { x: this.bunker.x, y: 132, vx: -2.5, vy: 0.2 }
                );
            }

            for (const t of this.troops) {
                if (t.x > this.camX && t.x < this.camX + W && --t.cd <= 0) {
                    t.cd = 65;
                    const a = Math.atan2(p.y - t.y, p.x - t.x);
                    this.ebullets.push({ x: t.x + 6, y: t.y + 6, vx: Math.cos(a) * 2, vy: Math.sin(a) * 2 });
                }
            }

            for (let i = this.ebullets.length - 1; i >= 0; i--) {
                const eb = this.ebullets[i];
                eb.x += eb.vx;
                eb.y += eb.vy;
                if (!p.inv && Math.abs(eb.x - (p.x + 7)) < 7 && Math.abs(eb.y - (p.y + 8)) < 9) {
                    this.ebullets.splice(i, 1);
                    this.lives--;
                    p.inv = 70;
                    if (this.lives <= 0) {
                        this.failGame();
                        return;
                    }
                    SFX().hit();
                    continue;
                }
                if (eb.x < this.camX - 10 || eb.x > this.camX + W + 10 || eb.y > H) {
                    this.ebullets.splice(i, 1);
                }
            }

            this.fx.update();
            this.host.reportScore(this.score);
        }

        draw(ctx, tick) {
            A().drawBg(ctx, this.assetDir, '#0F1D26');
            ctx.fillStyle = '#14532D';
            ctx.fillRect(0, 92, W, 58);
            ctx.fillStyle = '#94A3B8';
            ctx.fillRect(0, 150, W, 6);
            ctx.fillStyle = '#005BAC';
            ctx.fillRect(0, 156, W, 24);

            const cx = this.camX | 0;
            for (const l of this.ledges) {
                if (l.x - cx > -80 && l.x - cx < W + 20) {
                    ctx.fillStyle = '#009944';
                    ctx.fillRect(l.x - cx, l.y, l.w, 4);
                    ctx.fillStyle = '#78350F';
                    ctx.fillRect(l.x - cx, l.y + 4, l.w, 4);
                }
            }

            const bx = this.bunker.x - cx;
            if (bx < W + 20) {
                ctx.fillStyle = '#475569';
                ctx.fillRect(bx, this.bunker.y, this.bunker.w, this.bunker.h);
                ctx.fillStyle = (tick % 16 < 8) ? '#E60012' : '#F2B705';
                ctx.fillRect(bx + 6, this.bunker.y + 18, 12, 22);
            }

            for (const t of this.troops) {
                if (t.x - cx > -20 && t.x - cx < W + 20) {
                    A().draw(ctx, 'fighterR', t.x - cx, t.y, 1.4, true);
                }
            }
            ctx.fillStyle = '#F2B705';
            for (const b of this.bullets) ctx.fillRect((b.x - cx) | 0, b.y | 0, 4, 3);
            ctx.fillStyle = '#FF4D5A';
            for (const eb of this.ebullets) ctx.fillRect((eb.x - cx) | 0, eb.y | 0, 3, 3);
            if (this.p.inv % 4 < 2) {
                A().draw(ctx, 'hero2', this.p.x - cx, this.p.y, 1.3, this.p.facing < 0);
            }
            this.fx.draw(ctx, cx);
            this.host.drawHudBar(ctx, [
                `SCORE ${String(this.score).padStart(6, '0')}`,
                `BASE HP ${Math.max(0, this.bunker.hp)}`,
                `HP ${'♥'.repeat(Math.max(0, this.lives))}`
            ]);
        }
    }

    registerGame('commando', {
        cls: ContraCommandoGame,
        title: 'Contra Force Commando',
        genre: 'Shooter',
        kw: ['contra', 'commando']
    });
})(window);
