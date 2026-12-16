/**
 * 01. SUPER VOX BROS DX (Platformer — 3 Stage sampai Tiang Bendera)
 * A: Lompat | B: Lari & Dash | X: Bola Api | Y: Spin-Jump Tinggi / Hentak Bawah
 */
(function (global) {
    'use strict';

    const { W, H, BaseGame, registerGame } = global.VoxCore;
    const A = () => global.VoxAssets;
    const SFX = () => global.VoxSFX;

    class VoxBrosGame extends BaseGame {
        constructor(host) {
            super(host);
            this.assetDir = 'games/platformer/super-vox-bros/assets';
            A().preloadFolder(this.assetDir);
            this.reset();
        }

        reset() {
            this.resetBase(3);
            this.lives = 3;
            this.coins = 0;
            this._buildStage(1);
        }

        _buildStage(st) {
            this.camX = 0;
            this.player = {
                x: 32,
                y: 120,
                vx: 0,
                vy: 0,
                w: 12,
                h: 16,
                onGround: false,
                facing: 1,
                invuln: 0,
                coyote: 0,
                jumpBuf: 0,
                anim: 0,
                fireCd: 0
            };
            this.blocks = [];
            this.pipes = [];
            this.pits = [];
            this.pickups = [];
            this.enemies = [];
            this.fireballs = [];

            let cur = 150;
            const chunks = 6 + st * 2;
            for (let i = 0; i < chunks; i++) {
                const mode = (i + st) % 4;
                if (mode === 0) {
                    const bx = cur + 24;
                    this.blocks.push(
                        { x: bx,      y: 98, w: 16, h: 16, type: 'brick', bump: 0 },
                        { x: bx + 16, y: 98, w: 16, h: 16, type: 'q', used: false, bump: 0 },
                        { x: bx + 32, y: 98, w: 16, h: 16, type: 'brick', bump: 0 },
                        { x: bx + 48, y: 98, w: 16, h: 16, type: 'q', used: false, bump: 0 }
                    );
                    this.enemies.push({
                        x: bx + 76,
                        y: 138,
                        vx: -0.65,
                        w: 14,
                        h: 12,
                        minX: cur + 8,
                        maxX: cur + 144,
                        kind: 'slime',
                        alive: true,
                        t: i
                    });
                } else if (mode === 1) {
                    const ph = (i % 2 === 0) ? 22 : 28;
                    const px = cur + 48;
                    this.pipes.push({ x: px, y: 152 - ph, w: 24, h: ph });
                    this.pickups.push(
                        { x: px - 10, y: 152 - ph - 18, c: false },
                        { x: px + 8,  y: 152 - ph - 28, c: false },
                        { x: px + 26, y: 152 - ph - 18, c: false }
                    );
                    this.enemies.push({
                        x: px + 68,
                        y: 138,
                        vx: -0.7,
                        w: 14,
                        h: 12,
                        minX: px + 30,
                        maxX: cur + 150,
                        kind: 'slime',
                        alive: true,
                        t: i
                    });
                } else if (mode === 2) {
                    // Lubang selalu memiliki pijakan aman di kiri & kanan
                    this.pits.push({ x: cur + 52, w: 26 });
                    this.pickups.push(
                        { x: cur + 55, y: 112, c: false },
                        { x: cur + 69, y: 112, c: false }
                    );
                } else {
                    const sx = cur + 24;
                    this.blocks.push(
                        { x: sx,      y: 122, w: 16, h: 16, type: 'brick', bump: 0 },
                        { x: sx + 16, y: 122, w: 16, h: 16, type: 'brick', bump: 0 },
                        { x: sx + 44, y: 96,  w: 16, h: 16, type: 'q', used: false, bump: 0 }
                    );
                    this.enemies.push({
                        x: sx + 92,
                        y: 94,
                        vx: -0.75,
                        w: 14,
                        h: 10,
                        minX: cur + 24,
                        maxX: cur + 148,
                        kind: 'bat',
                        baseY: 94,
                        alive: true,
                        t: i
                    });
                }
                cur += 166;
            }
            this.flagX = cur + 52;
            this.levelLen = this.flagX + 120;
        }

        _overPit(px, pw) {
            return this.pits.some((p) => px + 3 >= p.x && px + pw - 3 <= p.x + p.w);
        }

        update(inp, just) {
            if (this.checkEndRestart(just)) return;

            const p = this.player;
            const maxS = inp.b ? 2.65 : 1.95;
            const acc = p.onGround ? 0.34 : 0.24;

            if (just.b) {
                p.vx = p.facing * 2.85;
                this.fx.burst(p.x + 6, p.y + 12, '#E60012', 5, 1.4);
            }

            if (inp.left) {
                p.vx = Math.max(-maxS, p.vx - acc);
                p.facing = -1;
                p.anim += 0.22;
            } else if (inp.right) {
                p.vx = Math.min(maxS, p.vx + acc);
                p.facing = 1;
                p.anim += 0.22;
            } else {
                p.vx *= 0.78;
                if (Math.abs(p.vx) < 0.05) p.vx = 0;
            }

            if (p.onGround) p.coyote = 8;
            else if (p.coyote > 0) p.coyote--;

            if (just.a || just.up) p.jumpBuf = 8;
            else if (p.jumpBuf > 0) p.jumpBuf--;

            if (p.jumpBuf > 0 && p.coyote > 0) {
                p.vy = -5.45;
                p.onGround = false;
                p.coyote = 0;
                p.jumpBuf = 0;
                SFX().jump();
            }

            // Tombol Y: Spin-Jump Tinggi di tanah, atau Ground-Pound tajam di udara
            if (just.y) {
                if (p.onGround || p.coyote > 0) {
                    p.vy = -6.25;
                    p.onGround = false;
                    p.coyote = 0;
                    this.fx.burst(p.x + 6, p.y + 15, '#F2B705', 8, 1.8);
                    SFX().jump();
                } else {
                    p.vy = 5.5;
                    this.fx.burst(p.x + 6, p.y + 8, '#F2B705', 6, 1.5);
                    SFX().stomp();
                }
            }

            // Tombol X: Tembak Bola Api Memantul
            if (p.fireCd > 0) p.fireCd--;
            if (just.x && p.fireCd === 0 && this.fireballs.length < 3) {
                p.fireCd = 13;
                this.fireballs.push({
                    x: p.x + (p.facing > 0 ? 12 : -4),
                    y: p.y + 6,
                    vx: p.facing * 3.8,
                    vy: 1.1,
                    life: 80
                });
                SFX().laser();
            }

            if (!(inp.a || inp.up || inp.y) && p.vy < -2.1) {
                p.vy *= 0.68;
            }
            p.vy = Math.min(5.2, p.vy + 0.22);

            const solids = [...this.pipes, ...this.blocks];
            p.x = Math.max(4, p.x + p.vx);
            for (const s of solids) {
                if (p.x < s.x + s.w && p.x + p.w > s.x && p.y + 2 < s.y + s.h && p.y + p.h - 2 > s.y) {
                    p.x = p.vx > 0 ? s.x - p.w : s.x + s.w;
                    p.vx = 0;
                }
            }

            const prevB = p.y + p.h;
            p.y += p.vy;
            p.onGround = false;
            for (const b of this.blocks) {
                if (b.bump > 0) b.bump--;
            }

            for (const s of solids) {
                if (p.x + 1 < s.x + s.w && p.x + p.w - 1 > s.x && p.y < s.y + s.h && p.y + p.h > s.y) {
                    if (p.vy >= 0 && prevB <= s.y + 7) {
                        p.y = s.y - p.h;
                        p.vy = 0;
                        p.onGround = true;
                    } else if (p.vy < 0) {
                        p.y = s.y + s.h;
                        p.vy = 0.5;
                        if (s.type === 'q' && !s.used) {
                            s.used = true;
                            s.bump = 5;
                            this.score += 100;
                            this.coins++;
                            this.fx.burst(s.x + 8, s.y - 4, '#F2B705', 10, 2);
                            this.fx.popup(s.x, s.y - 10, '+100');
                            SFX().coin();
                            this.host.feedback('COIN');
                        } else if (s.type === 'brick') {
                            s.bump = 4;
                            SFX().stomp();
                        }
                    }
                }
            }

            if (p.y + p.h >= 152 && prevB <= 159 && p.vy >= 0 && !this._overPit(p.x, p.w)) {
                p.y = 152 - p.h;
                p.vy = 0;
                p.onGround = true;
            }
            if (p.y > H + 20) {
                this._hurt(true);
            }
            if (p.invuln > 0) p.invuln--;

            for (const c of this.pickups) {
                if (!c.c && Math.abs((p.x + 6) - (c.x + 4)) < 11 && Math.abs((p.y + 8) - (c.y + 5)) < 12) {
                    c.c = true;
                    this.coins++;
                    this.score += 50;
                    SFX().coin();
                    this.host.feedback('COIN');
                }
            }

            for (const e of this.enemies) {
                if (!e.alive) continue;
                e.t += 0.08;
                e.x += e.vx;
                if (e.x <= e.minX || e.x >= e.maxX) e.vx = -e.vx;
                if (e.kind === 'bat') {
                    e.y = e.baseY + Math.sin(e.t) * 10;
                }
                if (p.x < e.x + e.w - 2 && p.x + p.w > e.x + 2 && p.y < e.y + e.h && p.y + p.h > e.y) {
                    if (p.vy > 0 || p.y + p.h <= e.y + 8) {
                        e.alive = false;
                        p.vy = -4.2;
                        this.score += 200;
                        this.fx.burst(e.x + 7, e.y + 6, '#E60012', 12, 2.2);
                        this.fx.popup(e.x, e.y - 4, '+200', '#38BDF8');
                        SFX().stomp();
                    } else if (p.invuln === 0) {
                        this._hurt(false);
                    }
                }
            }

            for (let i = this.fireballs.length - 1; i >= 0; i--) {
                const fb = this.fireballs[i];
                fb.x += fb.vx;
                fb.y += fb.vy;
                fb.vy += 0.22;
                if (fb.y >= 147 && !this._overPit(fb.x, 4)) {
                    fb.y = 147;
                    fb.vy = -2.4;
                }
                let hit = --fb.life <= 0;
                for (const s of this.pipes) {
                    if (!hit && fb.x >= s.x && fb.x <= s.x + s.w && fb.y >= s.y) hit = true;
                }
                for (const e of this.enemies) {
                    if (!hit && e.alive && Math.abs(fb.x - (e.x + 7)) < 11 && Math.abs(fb.y - (e.y + 6)) < 11) {
                        e.alive = false;
                        hit = true;
                        this.score += 150;
                        this.fx.burst(e.x + 7, e.y + 6, '#F97316', 10, 2);
                        SFX().boom();
                    }
                }
                if (hit) this.fireballs.splice(i, 1);
            }

            if (p.x + p.w >= this.flagX) {
                this.completeStageOrWin(600, (nextStage) => this._buildStage(nextStage));
                return;
            }

            this.camX += (Math.max(0, Math.min(this.levelLen - W, p.x - 104)) - this.camX) * 0.18;
            this.fx.update();
            this.host.reportScore(this.score);
        }

        _hurt(fell) {
            this.lives--;
            this.fx.shake = 7;
            if (this.lives <= 0) {
                this.failGame();
                return;
            }
            SFX().hit();
            this.host.feedback('HIT');
            if (fell) {
                let sx = Math.max(24, this.player.x - 46);
                while (this._overPit(sx, this.player.w) && sx > 24) {
                    sx -= 18;
                }
                this.player.x = sx;
                this.player.y = 76;
                this.player.vx = 0;
                this.player.vy = 0;
            }
            this.player.invuln = 75;
        }

        draw(ctx, tick) {
            A().drawBg(ctx, this.assetDir, '#2563EB');
            ctx.fillStyle = '#3B82F6';
            ctx.fillRect(0, 70, W, 82);

            ctx.fillStyle = '#FFFFFF';
            for (let i = 0; i < 4; i++) {
                const cx0 = ((i * 110 - (this.camX * 0.2) % 440) + 440) % 440 - 40;
                ctx.fillRect(cx0, 30 + (i % 2) * 14, 28, 8);
                ctx.fillRect(cx0 + 6, 25 + (i % 2) * 14, 16, 6);
            }

            ctx.fillStyle = '#15803D';
            for (let i = -1; i < 5; i++) {
                const hx = Math.round(i * 120 - (this.camX * 0.35) % 120);
                ctx.fillRect(hx, 130, 64, 22);
                ctx.fillRect(hx + 12, 118, 40, 12);
            }

            const cx = Math.round(this.camX);
            ctx.fillStyle = '#009944';
            ctx.fillRect(0, 152, W, 4);
            for (let gx = -(cx % 16); gx < W; gx += 16) {
                A().drawBrickTile(ctx, gx, 156, 16, 24);
            }
            for (const pit of this.pits) {
                ctx.fillStyle = '#1D4ED8';
                ctx.fillRect(pit.x - cx, 152, pit.w, 28);
            }

            const fx = this.flagX - cx;
            ctx.fillStyle = '#F8FAFC';
            ctx.fillRect(fx + 6, 52, 3, 100);
            ctx.fillStyle = '#F2B705';
            ctx.fillRect(fx + 5, 48, 5, 5);
            ctx.fillStyle = '#22C55E';
            ctx.fillRect(fx + 9, 54, 18, 11);

            for (const pipe of this.pipes) {
                if (pipe.x - cx > -30 && pipe.x - cx < W + 10) {
                    A().drawPipe(ctx, pipe.x - cx, pipe.y, pipe.w, pipe.h);
                }
            }
            for (const b of this.blocks) {
                const bx = b.x - cx;
                if (bx < -20 || bx > W + 20) continue;
                if (b.type === 'q') A().drawQuestionTile(ctx, bx, b.y - b.bump, b.used, tick);
                else A().drawBrickTile(ctx, bx, b.y - b.bump, 16, 16);
            }
            for (const c of this.pickups) {
                if (!c.c && c.x - cx > -12 && c.x - cx < W + 12) {
                    A().drawCoin(ctx, c.x - cx, c.y, tick);
                }
            }
            for (const e of this.enemies) {
                if (!e.alive || e.x - cx < -24 || e.x - cx > W + 24) continue;
                const sp = e.kind === 'bat'
                    ? (((tick / 8) | 0) % 2 ? 'bat1' : 'bat2')
                    : (((tick / 10) | 0) % 2 ? 'slime1' : 'slime2');
                A().draw(ctx, sp, e.x - cx, e.y - 2, 1, e.vx > 0);
            }

            for (const fb of this.fireballs) {
                ctx.fillStyle = '#F97316';
                ctx.fillRect((fb.x - cx) | 0, fb.y | 0, 5, 5);
                ctx.fillStyle = '#FEF08A';
                ctx.fillRect(((fb.x - cx) | 0) + 1, (fb.y | 0) + 1, 3, 3);
            }

            const p = this.player;
            if (p.invuln % 4 < 2) {
                A().draw(ctx, (!p.onGround || ((p.anim | 0) % 2)) ? 'hero2' : 'hero1', p.x - cx, p.y + 3, 1, p.facing < 0);
            }
            this.fx.draw(ctx, cx);
            this.host.drawHudBar(ctx, [
                `SCORE ${String(this.score).padStart(6, '0')}`,
                `DINGDONG ${this.coins}`,
                `W1-${this.stage}`,
                `HP ${'♥'.repeat(Math.max(0, this.lives))}`
            ]);
        }
    }

    registerGame('voxbros', {
        cls: VoxBrosGame,
        title: 'Super Vox Bros DX',
        genre: 'Platformer',
        kw: ['vox bros', 'mario']
    });
})(window);
