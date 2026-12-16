/**
 * 20. MOON PATROL BUGGY (Capai Pangkalan Bulan 1500M — Tamat)
 * A: Meriam Depan+Atas | B: Lompat Kawah | X: Rudal Anti-UFO | Y: Lompat Roket Tinggi
 */
(function (global) {
    'use strict';

    const { W, H, BaseGame, registerGame } = global.VoxCore;
    const A = () => global.VoxAssets;
    const SFX = () => global.VoxSFX;

    class MoonBuggyGame extends BaseGame {
        constructor(host) {
            super(host);
            this.assetDir = 'games/shooter/moon-patrol-buggy/assets';
            A().preloadFolder(this.assetDir);
            this.reset();
        }

        reset() {
            this.resetBase(1);
            this.lives = 3;
            this.dist = 0;
            this.targetDist = 1500;
            this.p = { x: 64, y: 136, vy: 0, onG: true, cd: 0, inv: 0 };
            this.craters = [];
            this.rocks = [];
            this.ufos = [];
            this.shots = [];
            this.bombs = [];
            this.spawnT = 30;
            this.ufoT = 60;
        }

        update(inp, just) {
            if (this.checkEndRestart(just)) return;

            const p = this.p;
            const spd = inp.right ? 2.6 : (inp.left ? 1.5 : 2.0);
            if ((just.b || just.up) && p.onG) {
                p.vy = -4.6;
                p.onG = false;
                SFX().jump();
            }
            if (just.y && p.onG) {
                p.vy = -5.7;
                p.onG = false;
                this.fx.burst(p.x + 8, p.y + 12, '#F2B705', 8, 1.8);
                SFX().jump();
            }
            if (p.cd > 0) p.cd--;
            if (p.inv > 0) p.inv--;

            if (just.a && !p.cd) {
                p.cd = 13;
                SFX().laser();
                this.shots.push({ x: p.x + 18, y: p.y + 5, vx: 4.6, vy: 0 }, { x: p.x + 8, y: p.y - 2, vx: 0, vy: -4.2 });
            }
            if (just.x && !p.cd) {
                p.cd = 11;
                SFX().laser();
                this.shots.push({ x: p.x + 8, y: p.y - 2, vx: 0, vy: -4.6 }, { x: p.x + 8, y: p.y - 2, vx: 2.3, vy: -4.0 });
            }

            p.vy += 0.21;
            p.y += p.vy;
            if (p.y >= 136) {
                p.y = 136;
                p.vy = 0;
                p.onG = true;
            }
            this.dist += spd * 0.65;
            this.score++;

            if (--this.spawnT <= 0 && this.dist < this.targetDist - 90) {
                this.spawnT = 68; // Jarak aman antar rintangan agar selalu bisa dilompati
                if (Math.random() < 0.5) this.craters.push({ x: W + 10, w: 24 });
                else this.rocks.push({ x: W + 10, hp: 2 });
            }
            if (--this.ufoT <= 0) {
                this.ufoT = 110;
                this.ufos.push({ x: W + 10, y: 36 + Math.random() * 24, vx: -1.4, cd: 45 });
            }

            for (let i = this.craters.length - 1; i >= 0; i--) {
                const c = this.craters[i];
                c.x -= spd;
                if (!p.inv && p.onG && p.x + 12 > c.x && p.x + 4 < c.x + c.w) this._hurt();
                if (c.x < -30) this.craters.splice(i, 1);
            }
            for (let i = this.rocks.length - 1; i >= 0; i--) {
                const r = this.rocks[i];
                r.x -= spd;
                if (!p.inv && Math.abs(r.x - (p.x + 8)) < 11 && p.y > 124) {
                    this._hurt();
                    this.rocks.splice(i, 1);
                    continue;
                }
                if (r.x < -20) this.rocks.splice(i, 1);
            }
            for (let i = this.ufos.length - 1; i >= 0; i--) {
                const u = this.ufos[i];
                u.x += u.vx;
                if (--u.cd <= 0) {
                    u.cd = 55;
                    this.bombs.push({ x: u.x + 8, y: u.y + 8 });
                }
                if (u.x < -24) this.ufos.splice(i, 1);
            }
            for (let i = this.bombs.length - 1; i >= 0; i--) {
                this.bombs[i].y += 2.2;
                this.bombs[i].x -= spd * 0.4;
                if (!p.inv && Math.abs(this.bombs[i].x - (p.x + 9)) < 9 && Math.abs(this.bombs[i].y - (p.y + 6)) < 9) {
                    this.bombs.splice(i, 1);
                    this._hurt();
                    continue;
                }
                if (this.bombs[i].y > 148) this.bombs.splice(i, 1);
            }
            for (let i = this.shots.length - 1; i >= 0; i--) {
                const s = this.shots[i];
                s.x += s.vx;
                s.y += s.vy;
                if (s.x > W || s.y < 14) {
                    this.shots.splice(i, 1);
                    continue;
                }
                let hit = false;
                for (let j = this.rocks.length - 1; j >= 0; j--) {
                    if (Math.abs(s.x - (this.rocks[j].x + 6)) < 10 && s.y > 126) {
                        hit = true;
                        if (--this.rocks[j].hp <= 0) {
                            this.score += 100;
                            this.rocks.splice(j, 1);
                            SFX().boom();
                        }
                        break;
                    }
                }
                for (let j = this.ufos.length - 1; j >= 0 && !hit; j--) {
                    if (Math.abs(s.x - (this.ufos[j].x + 8)) < 12 && Math.abs(s.y - (this.ufos[j].y + 5)) < 9) {
                        hit = true;
                        this.score += 200;
                        this.fx.burst(this.ufos[j].x, this.ufos[j].y, '#009944', 10, 2);
                        this.ufos.splice(j, 1);
                        SFX().boom();
                        break;
                    }
                }
                if (hit) this.shots.splice(i, 1);
            }

            if (this.gameOver) return;
            if (this.dist >= this.targetDist) {
                this.winDirect(900);
                return;
            }

            this.fx.update();
            this.host.reportScore(this.score);
        }

        _hurt() {
            this.lives--;
            this.p.inv = 70;
            this.fx.shake = 7;
            if (this.lives <= 0) this.failGame();
            else SFX().hit();
        }

        draw(ctx) {
            A().drawBg(ctx, this.assetDir, '#0B0D18');
            ctx.fillStyle = '#C2410C';
            ctx.fillRect(0, 148, W, 32);

            const rem = (this.targetDist - this.dist) * 1.5;
            if (rem < W) {
                ctx.fillStyle = '#22C55E';
                ctx.fillRect((rem | 0) + 64, 110, 14, 38);
            }

            for (const c of this.craters) {
                ctx.fillStyle = '#0B0D18';
                ctx.fillRect(c.x | 0, 148, c.w, 16);
            }
            for (const r of this.rocks) {
                ctx.fillStyle = '#94A3B8';
                ctx.fillRect(r.x | 0, 136, 12, 12);
            }
            for (const u of this.ufos) A().draw(ctx, 'ufo', u.x, u.y, 1.5);
            ctx.fillStyle = '#F2B705';
            for (const s of this.shots) ctx.fillRect(s.x | 0, s.y | 0, 4, 3);
            ctx.fillStyle = '#FF4D5A';
            for (const b of this.bombs) ctx.fillRect(b.x | 0, b.y | 0, 3, 4);
            if (this.p.inv % 4 < 2) A().draw(ctx, 'buggy', this.p.x, this.p.y, 1.5);
            this.fx.draw(ctx);
            this.host.drawHudBar(ctx, [
                `SCORE ${String(this.score).padStart(6, '0')}`,
                `${Math.min(this.targetDist, this.dist | 0)}/${this.targetDist}M`,
                `ROVER ${'♥'.repeat(Math.max(0, this.lives))}`
            ]);
        }
    }

    registerGame('moonbuggy', {
        cls: MoonBuggyGame,
        title: 'Moon Patrol Buggy',
        genre: 'Shooter',
        kw: ['moon', 'patrol', 'buggy']
    });
})(window);
