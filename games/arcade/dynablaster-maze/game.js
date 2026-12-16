/**
 * 28. DYNABLASTER MAZE (Kalahkan Seluruh Monster Labirin di 2 Stage — Tamat)
 * A: Pasang Bom | B: Ledakkan Bom | X: Tendang Bom Maju | Y: Langkah Cepat
 */
(function (global) {
    'use strict';

    const { W, H, BaseGame, registerGame } = global.VoxCore;
    const A = () => global.VoxAssets;
    const SFX = () => global.VoxSFX;

    class DynablasterGame extends BaseGame {
        constructor(host) {
            super(host);
            this.assetDir = 'games/arcade/dynablaster-maze/assets';
            A().preloadFolder(this.assetDir);
            this.reset();
        }

        reset() {
            this.resetBase(2);
            this.lives = 3;
            this.range = 2;
            this._buildMaze(1);
        }

        _buildMaze(st) {
            this.cw = 17;
            this.ch = 9;
            this.ts = 16;
            this.ox = 24;
            this.oy = 22;
            this.map = Array.from({ length: this.ch }, (_, r) =>
                Array.from({ length: this.cw }, (_, c) => {
                    if (r % 2 === 1 && c % 2 === 1) return 2;
                    if (r < 2 && c < 2) return 0; // Ruang L aman di awal permainan
                    return Math.random() < 0.34 ? 1 : 0;
                })
            );
            this.p = { x: 0, y: 0, fx: 1, fy: 0, inv: 40 };
            this.bombs = [];
            this.flames = [];
            this.foes = [];
            const count = 3 + st;
            for (let i = 0; i < count; i++) {
                const cx = Math.max(2, this.cw - 1 - i * 2);
                this.map[this.ch - 1][cx] = 0;
                this.foes.push({ x: cx, y: this.ch - 1, t: 20 });
            }
            this.moveCd = 0;
        }

        update(inp, just) {
            if (this.checkEndRestart(just)) return;

            if (this.p.inv > 0) this.p.inv--;
            if (just.y) this.moveCd = 0;

            if (this.moveCd > 0) {
                this.moveCd--;
            } else {
                let dx = 0;
                let dy = 0;
                if (inp.left) dx = -1;
                else if (inp.right) dx = 1;
                else if (inp.up) dy = -1;
                else if (inp.down) dy = 1;

                if (dx || dy) {
                    this.p.fx = dx;
                    this.p.fy = dy;
                    const nx = this.p.x + dx;
                    const ny = this.p.y + dy;
                    const hasBombThere = this.bombs.some((b) => b.x === nx && b.y === ny);
                    if (nx >= 0 && nx < this.cw && ny >= 0 && ny < this.ch && this.map[ny][nx] === 0 && !hasBombThere) {
                        this.p.x = nx;
                        this.p.y = ny;
                        this.moveCd = 7;
                    }
                }
            }

            if (just.a && this.bombs.length < 2 && !this.bombs.some((b) => b.x === this.p.x && b.y === this.p.y)) {
                this.bombs.push({ x: this.p.x, y: this.p.y, t: 95 });
                SFX().stomp();
            }
            if (just.b && this.bombs.length) {
                this.bombs[0].t = 1;
            }
            // Tombol X: Tendang / lempar bom maju 2 petak ke arah hadap
            if (just.x && this.bombs.length) {
                const b = this.bombs[this.bombs.length - 1];
                for (let step = 0; step < 2; step++) {
                    const nx = b.x + this.p.fx;
                    const ny = b.y + this.p.fy;
                    if (nx >= 0 && nx < this.cw && ny >= 0 && ny < this.ch && this.map[ny][nx] === 0) {
                        b.x = nx;
                        b.y = ny;
                    }
                }
                SFX().boost();
            }

            for (let i = this.bombs.length - 1; i >= 0; i--) {
                const b = this.bombs[i];
                if (--b.t <= 0) {
                    this.bombs.splice(i, 1);
                    SFX().boom();
                    this.flames.push({ x: b.x, y: b.y, t: 18 });
                    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
                        for (let s = 1; s <= this.range; s++) {
                            const fx = b.x + dx * s;
                            const fy = b.y + dy * s;
                            if (fx < 0 || fx >= this.cw || fy < 0 || fy >= this.ch || this.map[fy][fx] === 2) break;
                            this.flames.push({ x: fx, y: fy, t: 18 });
                            if (this.map[fy][fx] === 1) {
                                this.map[fy][fx] = 0;
                                this.score += 30;
                                if (Math.random() < 0.25) this.range = Math.min(4, this.range + 1);
                                break;
                            }
                        }
                    }
                }
            }

            for (let i = this.flames.length - 1; i >= 0; i--) {
                const fl = this.flames[i];
                if (!this.p.inv && fl.x === this.p.x && fl.y === this.p.y) {
                    this.lives--;
                    this.p.inv = 70;
                    if (this.lives <= 0) {
                        this.failGame();
                        return;
                    }
                    SFX().hit();
                }
                for (let j = this.foes.length - 1; j >= 0; j--) {
                    if (this.foes[j].x === fl.x && this.foes[j].y === fl.y) {
                        this.score += 200;
                        this.foes.splice(j, 1);
                        SFX().coin();
                    }
                }
                if (--fl.t <= 0) this.flames.splice(i, 1);
            }

            for (const f of this.foes) {
                if (--f.t <= 0) {
                    f.t = 22;
                    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter((d) => {
                        const nx = f.x + d[0];
                        const ny = f.y + d[1];
                        return (
                            nx >= 0 &&
                            nx < this.cw &&
                            ny >= 0 &&
                            ny < this.ch &&
                            this.map[ny][nx] === 0 &&
                            !this.bombs.some((b) => b.x === nx && b.y === ny)
                        );
                    });
                    if (dirs.length) {
                        const pk = dirs[(Math.random() * dirs.length) | 0];
                        f.x += pk[0];
                        f.y += pk[1];
                    }
                }
                if (!this.p.inv && f.x === this.p.x && f.y === this.p.y) {
                    this.lives--;
                    this.p.inv = 70;
                    if (this.lives <= 0) {
                        this.failGame();
                        return;
                    }
                    SFX().hit();
                }
            }

            if (!this.foes.length) {
                this.completeStageOrWin(600, (next) => this._buildMaze(next));
                return;
            }

            this.fx.update();
            this.host.reportScore(this.score);
        }

        draw(ctx, tick) {
            A().drawBg(ctx, this.assetDir, '#14532D');
            for (let r = 0; r < this.ch; r++) {
                for (let c = 0; c < this.cw; c++) {
                    const x = this.ox + c * 16;
                    const y = this.oy + r * 16;
                    if (this.map[r][c] === 2) A().drawBrickTile(ctx, x, y, 16, 16, '#64748B', '#CBD5E1', '#1E293B');
                    else if (this.map[r][c] === 1) A().drawBrickTile(ctx, x, y, 16, 16);
                }
            }
            for (const b of this.bombs) {
                ctx.fillStyle = '#090B10';
                ctx.fillRect(this.ox + b.x * 16 + 3, this.oy + b.y * 16 + 3, 10, 10);
                ctx.fillStyle = (tick % 6 < 3) ? '#E60012' : '#FEF08A';
                ctx.fillRect(this.ox + b.x * 16 + 7, this.oy + b.y * 16 + 1, 3, 3);
            }
            for (const fl of this.flames) {
                ctx.fillStyle = '#F2B705';
                ctx.fillRect(this.ox + fl.x * 16 + 1, this.oy + fl.y * 16 + 1, 14, 14);
            }
            for (const f of this.foes) {
                A().draw(ctx, ((tick / 10) | 0) % 2 ? 'slime2' : 'slime1', this.ox + f.x * 16 + 2, this.oy + f.y * 16 + 3, 1);
            }
            if (this.p.inv % 4 < 2) {
                A().draw(ctx, 'bomber', this.ox + this.p.x * 16 + 2, this.oy + this.p.y * 16 + 2, 1.1);
            }
            this.fx.draw(ctx);
            this.host.drawHudBar(ctx, [
                `SCORE ${String(this.score).padStart(6, '0')}`,
                `MAZE ${this.stage}/2 (FOE ${this.foes.length})`,
                `FIRE +${this.range}`,
                `HP ${'♥'.repeat(Math.max(0, this.lives))}`
            ]);
        }
    }

    registerGame('bomber', {
        cls: DynablasterGame,
        title: 'Dynablaster Maze',
        genre: 'Arcade',
        kw: ['dynablaster', 'bomber']
    });
})(window);
