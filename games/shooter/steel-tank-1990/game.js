/**
 * 17. STEEL TANK 1990 (Hancurkan Kuota 12 Tank Musuh & Lindungi Markas — Tamat)
 * A: Meriam | B: Perisai Markas | X: Peluru Penembus Baja | Y: Pulsa EMP
 */
(function (global) {
    'use strict';

    const { W, H, BaseGame, registerGame } = global.VoxCore;
    const A = () => global.VoxAssets;
    const SFX = () => global.VoxSFX;

    class SteelTankGame extends BaseGame {
        constructor(host) {
            super(host);
            this.assetDir = 'games/shooter/steel-tank-1990/assets';
            A().preloadFolder(this.assetDir);
            this.reset();
        }

        reset() {
            this.resetBase(1);
            this.lives = 3;
            this.shieldT = 0;
            this.shields = 2;
            this.destroyed = 0;
            this.targetTanks = 12;
            this.p = { x: 124, y: 156, dir: 0, cd: 0, inv: 30 };
            this.bricks = [];
            this.shots = [];
            this.etanks = [];
            this.spawnT = 15;

            for (const [bx, by] of [[140, 160], [140, 148], [152, 148], [164, 148], [176, 148], [176, 160]]) {
                this.bricks.push({ x: bx, y: by, w: 12, h: 12, steel: false });
            }
            for (let r = 0; r < 4; r++) {
                for (let c = 0; c < 6; c++) {
                    this.bricks.push({
                        x: 34 + c * 46,
                        y: 44 + r * 26,
                        w: 22,
                        h: 12,
                        steel: r === 2 && (c === 1 || c === 4)
                    });
                }
            }
        }

        _col(nx, ny) {
            return (
                nx < 16 ||
                nx > W - 30 ||
                ny < 20 ||
                ny > H - 16 ||
                this.bricks.some((b) => nx < b.x + b.w && nx + 12 > b.x && ny < b.y + b.h && ny + 12 > b.y)
            );
        }

        update(inp, just) {
            if (this.checkEndRestart(just)) return;

            const p = this.p;
            const D = [[0, -1.45], [1.45, 0], [0, 1.45], [-1.45, 0]];
            const mv = inp.up ? 0 : (inp.down ? 2 : (inp.left ? 3 : (inp.right ? 1 : -1)));

            if (mv >= 0) {
                p.dir = mv;
                if (!this._col(p.x + D[mv][0], p.y + D[mv][1])) {
                    p.x += D[mv][0];
                    p.y += D[mv][1];
                } else {
                    // Corner-assist kecil agar tank tidak menyangkut 1px di tepi bata
                    for (const nudge of [-2, 2]) {
                        const ax = D[mv][0] === 0 ? nudge : D[mv][0];
                        const ay = D[mv][1] === 0 ? nudge : D[mv][1];
                        if (!this._col(p.x + ax, p.y + ay)) {
                            p.x += ax * 0.5;
                            p.y += ay * 0.5;
                            break;
                        }
                    }
                }
            }

            if (p.cd > 0) p.cd--;
            if (p.inv > 0) p.inv--;
            if (this.shieldT > 0) this.shieldT--;

            if (just.a && !p.cd) {
                p.cd = 16;
                this.shots.push({ x: p.x + 6, y: p.y + 6, vx: D[p.dir][0] * 2.5, vy: D[p.dir][1] * 2.5, e: false, ap: false });
                SFX().laser();
            }
            if (just.x && !p.cd) {
                p.cd = 24;
                this.shots.push({ x: p.x + 6, y: p.y + 6, vx: D[p.dir][0] * 2.8, vy: D[p.dir][1] * 2.8, e: false, ap: true });
                SFX().laser();
            }
            if (just.b && this.shields > 0) {
                this.shields--;
                this.shieldT = 220;
                SFX().powerup();
            }
            if (just.y && !p.cd) {
                p.cd = 32;
                this.fx.burst(p.x + 6, p.y + 6, '#38BDF8', 16, 2.5);
                SFX().boom();
                for (let j = this.etanks.length - 1; j >= 0; j--) {
                    if (Math.hypot(this.etanks[j].x - p.x, this.etanks[j].y - p.y) < 48) {
                        this.score += 150;
                        this.destroyed++;
                        this.etanks.splice(j, 1);
                    }
                }
            }

            const remainingToSpawn = this.targetTanks - this.destroyed - this.etanks.length;
            if (--this.spawnT <= 0 && this.etanks.length < 4 && remainingToSpawn > 0) {
                this.spawnT = 66;
                this.etanks.push({
                    x: [24, 152, 276][(Math.random() * 3) | 0],
                    y: 24,
                    dir: 2,
                    cd: 35,
                    t: 30
                });
            }

            for (const et of this.etanks) {
                const d = D[et.dir];
                if (--et.t <= 0 || this._col(et.x + d[0] * 0.75, et.y + d[1] * 0.75)) {
                    et.dir = [0, 1, 2, 2, 3][(Math.random() * 5) | 0];
                    et.t = 35;
                } else {
                    et.x += d[0] * 0.75;
                    et.y += d[1] * 0.75;
                }
                if (--et.cd <= 0) {
                    et.cd = 58;
                    this.shots.push({ x: et.x + 6, y: et.y + 6, vx: D[et.dir][0] * 2.1, vy: D[et.dir][1] * 2.1, e: true, ap: false });
                }
            }

            for (let i = this.shots.length - 1; i >= 0; i--) {
                const s = this.shots[i];
                s.x += s.vx;
                s.y += s.vy;
                if (s.x < 12 || s.x > W - 12 || s.y < 16 || s.y > H) {
                    this.shots.splice(i, 1);
                    continue;
                }
                let hit = false;
                for (let b = this.bricks.length - 1; b >= 0; b--) {
                    const br = this.bricks[b];
                    if (s.x >= br.x && s.x <= br.x + br.w && s.y >= br.y && s.y <= br.y + br.h) {
                        hit = true;
                        if (!br.steel || s.ap) this.bricks.splice(b, 1);
                        break;
                    }
                }
                if (hit) {
                    this.shots.splice(i, 1);
                    continue;
                }
                if (!this.shieldT && s.x >= 150 && s.x <= 168 && s.y >= 158) {
                    this.failGame();
                    return;
                }
                if (!s.e) {
                    for (let j = this.etanks.length - 1; j >= 0; j--) {
                        if (Math.abs(s.x - (this.etanks[j].x + 7)) < 9 && Math.abs(s.y - (this.etanks[j].y + 7)) < 9) {
                            this.score += 150;
                            this.destroyed++;
                            this.fx.burst(this.etanks[j].x + 6, this.etanks[j].y + 6, '#F2B705', 10, 2);
                            this.etanks.splice(j, 1);
                            this.shots.splice(i, 1);
                            SFX().boom();
                            break;
                        }
                    }
                } else if (!p.inv && Math.abs(s.x - (p.x + 7)) < 8 && Math.abs(s.y - (p.y + 7)) < 8) {
                    this.shots.splice(i, 1);
                    this.lives--;
                    p.inv = 70;
                    p.x = 124;
                    p.y = 156;
                    if (this.lives <= 0) {
                        this.failGame();
                        return;
                    }
                    SFX().hit();
                }
            }

            if (this.destroyed >= this.targetTanks) {
                this.winDirect(900);
                return;
            }

            this.fx.update();
            this.host.reportScore(this.score);
        }

        _tank(ctx, x, y, d, isEnemy) {
            const tx = x | 0;
            const ty = y | 0;
            const sheet = isEnemy ? `${this.assetDir}/enemy.png` : `${this.assetDir}/player.png`;
            if (!A().drawSheetFrame(ctx, sheet, d & 1, 2, tx, ty, 14, 14, d === 3)) {
                ctx.fillStyle = isEnemy ? '#E60012' : '#F2B705';
                ctx.fillRect(tx + 1, ty + 1, 12, 12);
            }
            ctx.fillStyle = '#FEF08A';
            if (d === 0) ctx.fillRect(tx + 6, ty - 3, 2, 6);
            else if (d === 2) ctx.fillRect(tx + 6, ty + 11, 2, 6);
            else if (d === 3) ctx.fillRect(tx - 3, ty + 6, 6, 2);
            else ctx.fillRect(tx + 11, ty + 6, 6, 2);
        }

        draw(ctx) {
            A().drawBg(ctx, this.assetDir, '#090A0D');
            for (const b of this.bricks) {
                A().drawBrickTile(ctx, b.x, b.y, b.w, b.h, b.steel ? '#CBD5E1' : '#B45309', b.steel ? '#FFFFFF' : '#F59E0B', '#1E293B');
            }
            ctx.fillStyle = this.shieldT > 0 ? '#38BDF8' : '#F2B705';
            ctx.fillRect(152, 162, 16, 14);
            if (this.p.inv % 4 < 2) this._tank(ctx, this.p.x, this.p.y, this.p.dir, false);
            for (const et of this.etanks) this._tank(ctx, et.x, et.y, et.dir, true);
            for (const s of this.shots) {
                ctx.fillStyle = s.ap ? '#38BDF8' : '#FFFFFF';
                ctx.fillRect((s.x | 0) - 1, (s.y | 0) - 1, 3, 3);
            }
            this.fx.draw(ctx);
            this.host.drawHudBar(ctx, [
                `SCORE ${String(this.score).padStart(6, '0')}`,
                `ENEMY ${Math.max(0, this.targetTanks - this.destroyed)}`,
                `SHIELD ${this.shields}`,
                `TANK ${'♥'.repeat(Math.max(0, this.lives))}`
            ]);
        }
    }

    registerGame('tank', {
        cls: SteelTankGame,
        title: 'Steel Tank 1990',
        genre: 'Shooter',
        kw: ['tank', '1990']
    });
})(window);
