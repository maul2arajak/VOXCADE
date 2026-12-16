/**
 * 26. CHOMP MAZE 84 (Pac-Man Klasik — Makan Habis Seluruh Titik di 2 Maze sampai Tamat!)
 * Perbaikan penuh:
 *  - Posisi spawn Pac-Man di koridor terbuka (13, 12), BUKAN di dalam tembok!
 *  - Labirin simetris 28x15 tanpa jalan buntu; 100% titik (.) & pellet (o) terjangkau.
 *  - Hantu keluar otomatis melalui pintu Ghost-Gate (==) & belokan ber-buffer halus.
 *  - A: Gerak Cepat | B: Putar Balik Instan | X: Kejut Hantu Biru | Y: Dash Maju Aman
 */
(function (global) {
    'use strict';

    const { W, H, BaseGame, registerGame } = global.VoxCore;
    const A = () => global.VoxAssets;
    const SFX = () => global.VoxSFX;

    const MAZE_TEMPLATE = [
        '############################',
        '#o...........##...........o#',
        '#.####.#####.##.#####.####.#',
        '#..........................#',
        '#.####.##.########.##.####.#',
        '#......##....##....##......#',
        '######.##### ## #####.######',
        '......       ==       ......',
        '######.## #      # ##.######',
        '######.## ######## ##.######',
        '#............##............#',
        '#.####.#####.##.#####.####.#',
        '#o...........  ...........o#',
        '#......##..........##......#',
        '############################'
    ];

    const COLS = 28;
    const ROWS = 15;

    class ChompMazeGame extends BaseGame {
        constructor(host) {
            super(host);
            this.assetDir = 'games/arcade/chomp-maze-84/assets';
            A().preloadFolder(this.assetDir);
            this.reset();
        }

        reset() {
            this.resetBase(2);
            this.lives = 3;
            this._startMaze(1);
        }

        _startMaze() {
            this.frightT = 0;
            this.flashCd = 0;
            this.grid = MAZE_TEMPLATE.map((row) => row.split(''));
            this.dots = 0;
            for (let r = 0; r < ROWS; r++) {
                for (let c = 0; c < COLS; c++) {
                    if (this.grid[r][c] === '.' || this.grid[r][c] === 'o') {
                        this.dots++;
                    }
                }
            }
            this._spawnActors();
        }

        _spawnActors() {
            // (13, 12) adalah koridor terbuka '  ' tepat di bawah rumah hantu
            this.p = { x: 13, y: 12, dx: -1, dy: 0, ndx: -1, ndy: 0, inv: 40 };
            const colors = ['#E60012', '#F472B6', '#38BDF8', '#F97316'];
            this.ghosts = colors.map((c, idx) => ({
                x: 12 + idx,
                y: 8,
                dx: idx % 2 === 0 ? 1 : -1,
                dy: 0,
                c,
                waitT: idx * 25
            }));
        }

        _tileAt(c, r) {
            if (r < 0 || r >= ROWS) return '#';
            const wc = ((c % COLS) + COLS) % COLS;
            return this.grid[r][wc];
        }

        _canPlayerWalk(c, r) {
            const ch = this._tileAt(c, r);
            return ch !== '#' && ch !== '=';
        }

        _canGhostWalk(c, r, inHouse) {
            const ch = this._tileAt(c, r);
            if (ch === '#') return false;
            if (ch === '=' && !inHouse) return false;
            return true;
        }

        update(inp, just) {
            if (this.checkEndRestart(just)) return;

            const p = this.p;
            if (p.inv > 0) p.inv--;
            if (this.frightT > 0) this.frightT--;
            if (this.flashCd > 0) this.flashCd--;

            if (inp.left)       { p.ndx = -1; p.ndy = 0; }
            else if (inp.right) { p.ndx = 1;  p.ndy = 0; }
            else if (inp.up)    { p.ndx = 0;  p.ndy = -1; }
            else if (inp.down)  { p.ndx = 0;  p.ndy = 1; }

            // Tombol B: Putar balik arah instan
            if (just.b && (p.dx !== 0 || p.dy !== 0)) {
                p.dx = -p.dx;
                p.dy = -p.dy;
                p.ndx = p.dx;
                p.ndy = p.dy;
                SFX().stomp();
            }

            // Tombol X: Pulsa Flash Fright (mengubah hantu menjadi biru)
            if (just.x && this.flashCd === 0) {
                this.frightT = Math.max(this.frightT, 140);
                this.flashCd = 240;
                this.fx.burst(20 + p.x * 10 + 5, 22 + p.y * 10 + 5, '#38BDF8', 12, 2.2);
                SFX().powerup();
            }

            // Tombol Y: Dash Maju 1 Petak Aman
            if (just.y && (p.dx !== 0 || p.dy !== 0)) {
                const tx = Math.round(p.x) + p.dx;
                const ty = Math.round(p.y) + p.dy;
                if (this._canPlayerWalk(tx, ty)) {
                    p.x = ((tx % COLS) + COLS) % COLS;
                    p.y = ty;
                    p.inv = Math.max(p.inv, 14);
                    SFX().boost();
                }
            }

            // Boleh putar balik langsung kapan saja di koridor
            if (p.ndx === -p.dx && p.ndy === -p.dy && (p.ndx !== 0 || p.ndy !== 0)) {
                p.dx = p.ndx;
                p.dy = p.ndy;
            }

            const spd = inp.a ? 0.145 : 0.11;
            const rx = Math.round(p.x);
            const ry = Math.round(p.y);
            const nearCenter = Math.abs(p.x - rx) <= 0.22 && Math.abs(p.y - ry) <= 0.22;

            if (nearCenter) {
                if ((p.ndx !== p.dx || p.ndy !== p.dy) && this._canPlayerWalk(rx + p.ndx, ry + p.ndy)) {
                    p.x = rx;
                    p.y = ry;
                    p.dx = p.ndx;
                    p.dy = p.ndy;
                } else if (!this._canPlayerWalk(rx + p.dx, ry + p.dy)) {
                    p.x = rx;
                    p.y = ry;
                    p.dx = 0;
                    p.dy = 0;
                }
            }

            p.x = (p.x + p.dx * spd + COLS) % COLS;
            p.y += p.dy * spd;

            // Makan titik (.) atau Power Pellet (o)
            const cx = ((Math.round(p.x) % COLS) + COLS) % COLS;
            const cy = Math.round(p.y);
            if (this.grid[cy] && (this.grid[cy][cx] === '.' || this.grid[cy][cx] === 'o')) {
                const isPellet = this.grid[cy][cx] === 'o';
                this.grid[cy][cx] = ' ';
                this.dots--;
                this.score += isPellet ? 50 : 10;
                if (isPellet) {
                    this.frightT = 320;
                    SFX().powerup();
                } else {
                    SFX().coin();
                }

                if (this.dots <= 0) {
                    this.completeStageOrWin(800, () => this._startMaze());
                    return;
                }
            }

            // Pergerakan 4 Hantu
            for (const g of this.ghosts) {
                if (g.waitT > 0) {
                    g.waitT--;
                    continue;
                }
                const inHouse = (g.y >= 7 && g.y <= 8.6 && g.x >= 10.5 && g.x <= 16.5);
                const gs = this.frightT > 0 ? 0.065 : (0.085 + (this.stage - 1) * 0.015);

                if (inHouse) {
                    // Pandu hantu keluar mulus lewat pintu atas (x = 13.5, y = 6)
                    if (Math.abs(g.x - 13.5) > 0.12) {
                        g.x += Math.sign(13.5 - g.x) * 0.08;
                    } else {
                        g.x = 13;
                        g.y -= 0.08;
                        if (g.y <= 6) {
                            g.y = 6;
                            g.dx = Math.random() < 0.5 ? -1 : 1;
                            g.dy = 0;
                        }
                    }
                } else {
                    const grx = Math.round(g.x);
                    const gry = Math.round(g.y);
                    if (Math.abs(g.x - grx) <= 0.14 && Math.abs(g.y - gry) <= 0.14) {
                        const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter((d) => {
                            if (d[0] === -g.dx && d[1] === -g.dy) return false;
                            return this._canGhostWalk(grx + d[0], gry + d[1], false);
                        });
                        if (dirs.length > 0) {
                            // Pilih arah mengejar Pac-Man (atau menjauh saat biru) dengan sedikit variasi
                            dirs.sort((a, b) => {
                                const da = Math.hypot((grx + a[0]) - p.x, (gry + a[1]) - p.y);
                                const db = Math.hypot((grx + b[0]) - p.x, (gry + b[1]) - p.y);
                                return this.frightT > 0 ? (db - da) : (da - db);
                            });
                            const pick = Math.random() < 0.72 ? dirs[0] : dirs[(Math.random() * dirs.length) | 0];
                            if (pick[0] !== g.dx || pick[1] !== g.dy) {
                                g.x = grx;
                                g.y = gry;
                            }
                            g.dx = pick[0];
                            g.dy = pick[1];
                        } else {
                            g.dx = -g.dx;
                            g.dy = -g.dy;
                        }
                    }
                    g.x = (g.x + g.dx * gs + COLS) % COLS;
                    g.y += g.dy * gs;
                }

                if (Math.hypot(g.x - p.x, g.y - p.y) < 0.75) {
                    if (this.frightT > 0) {
                        this.score += 200;
                        this.fx.popup(20 + g.x * 10, 22 + g.y * 10, '+200', '#38BDF8');
                        g.x = 13;
                        g.y = 8;
                        g.waitT = 40;
                        SFX().stomp();
                    } else if (p.inv === 0) {
                        this.lives--;
                        if (this.lives <= 0) {
                            this.failGame();
                            return;
                        }
                        SFX().hit();
                        this._spawnActors();
                        break;
                    }
                }
            }

            this.fx.update();
            this.host.reportScore(this.score);
        }

        draw(ctx, tick) {
            A().drawBg(ctx, this.assetDir, '#07080E');

            for (let r = 0; r < ROWS; r++) {
                for (let c = 0; c < COLS; c++) {
                    const ch = this.grid[r][c];
                    const x = 20 + c * 10;
                    const y = 22 + r * 10;
                    if (ch === '#') {
                        ctx.fillStyle = '#005BAC';
                        ctx.fillRect(x + 1, y + 1, 8, 8);
                        ctx.fillStyle = '#1D4ED8';
                        ctx.fillRect(x + 2, y + 2, 6, 2);
                    } else if (ch === '=') {
                        ctx.fillStyle = '#F472B6';
                        ctx.fillRect(x, y + 4, 10, 2);
                    } else if (ch === '.') {
                        ctx.fillStyle = '#FEF08A';
                        ctx.fillRect(x + 4, y + 4, 2, 2);
                    } else if (ch === 'o' && tick % 16 < 11) {
                        ctx.fillStyle = '#F2B705';
                        ctx.fillRect(x + 2, y + 2, 6, 6);
                    }
                }
            }

            // Gambar Pac-Man menggunakan sprite sheet PNG asli (player.png)
            if (this.p.inv % 4 < 3) {
                const px = Math.round(20 + this.p.x * 10);
                const py = Math.round(22 + this.p.y * 10);
                const frame = ((tick / 5) | 0) % 2;
                const flip = this.p.dx < 0;
                if (!A().drawSheetFrame(ctx, `${this.assetDir}/player.png`, frame, 2, px, py, 10, 10, flip)) {
                    ctx.fillStyle = '#F2B705';
                    ctx.fillRect(px + 1, py + 1, 8, 8);
                }
            }

            // Gambar 4 Hantu menggunakan sprite sheet PNG asli (enemy.png)
            for (const g of this.ghosts) {
                const gx = Math.round(20 + g.x * 10);
                const gy = Math.round(22 + g.y * 10);
                const eFrame = this.frightT > 0 ? 1 : 0;
                if (!A().drawSheetFrame(ctx, `${this.assetDir}/enemy.png`, eFrame, 2, gx, gy, 10, 10, g.dx < 0)) {
                    ctx.fillStyle = this.frightT > 0 ? '#1D4ED8' : g.c;
                    ctx.fillRect(gx + 1, gy + 1, 8, 8);
                }
            }

            this.fx.draw(ctx);
            this.host.drawHudBar(ctx, [
                `SCORE ${String(this.score).padStart(6, '0')}`,
                `MAZE ${this.stage}/2`,
                this.frightT > 0 ? 'POWER!' : `DOTS ${this.dots}`,
                `HP ${'♥'.repeat(Math.max(0, this.lives))}`
            ]);
        }
    }

    registerGame('chomp', {
        cls: ChompMazeGame,
        title: 'Chomp Maze 84',
        genre: 'Arcade',
        kw: ['chomp', 'maze 84', 'pacman']
    });
})(window);
