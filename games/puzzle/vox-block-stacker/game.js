/**
 * 30. VOX BLOCK STACKER (Bersihkan Target 15 Baris Balok — Tamat)
 * A: Putar Kanan | B: Jatuhkan Langsung | X: Putar Kiri | Y: Tukar Balok NEXT
 */
(function (global) {
    'use strict';

    const { W, H, BaseGame, registerGame } = global.VoxCore;
    const A = () => global.VoxAssets;
    const SFX = () => global.VoxSFX;

    class BlockStackerGame extends BaseGame {
        constructor(host) {
            super(host);
            this.assetDir = 'games/puzzle/vox-block-stacker/assets';
            A().preloadFolder(this.assetDir);
            this.reset();
        }

        reset() {
            this.resetBase(1);
            this.lines = 0;
            this.targetLines = 15;
            this.level = 1;
            this.cols = 10;
            this.rows = 16;
            this.board = Array.from({ length: this.rows }, () => Array(this.cols).fill(null));
            this.shapes = [
                { m: [[1, 1, 1, 1]],             c: '#38BDF8' },
                { m: [[1, 1], [1, 1]],           c: '#F2B705' },
                { m: [[0, 1, 0], [1, 1, 1]],     c: '#E60012' },
                { m: [[1, 0, 0], [1, 1, 1]],     c: '#005BAC' },
                { m: [[0, 0, 1], [1, 1, 1]],     c: '#F97316' },
                { m: [[0, 1, 1], [1, 1, 0]],     c: '#009944' },
                { m: [[1, 1, 0], [0, 1, 1]],     c: '#E60012' }
            ];
            this.next = this._randomPiece();
            this._spawnPiece();
            this.dropT = 0;
            this.dasT = 0;
        }

        _randomPiece() {
            const s = this.shapes[(Math.random() * 7) | 0];
            return { m: s.m.map((r) => r.slice()), c: s.c, x: 3, y: 0 };
        }

        _spawnPiece() {
            this.cur = this.next;
            this.cur.x = 3;
            this.cur.y = 0;
            this.next = this._randomPiece();
            if (this._col(this.cur.m, 3, 0)) {
                this.failGame();
            }
        }

        _col(m, px, py) {
            for (let r = 0; r < m.length; r++) {
                for (let c = 0; c < m[r].length; c++) {
                    if (!m[r][c]) continue;
                    const x = px + c;
                    const y = py + r;
                    if (x < 0 || x >= this.cols || y >= this.rows || (y >= 0 && this.board[y][x])) {
                        return true;
                    }
                }
            }
            return false;
        }

        update(inp, just) {
            if (this.checkEndRestart(just)) return;

            const p = this.cur;
            if (just.left) {
                if (!this._col(p.m, p.x - 1, p.y)) p.x--;
                this.dasT = 12;
            } else if (just.right) {
                if (!this._col(p.m, p.x + 1, p.y)) p.x++;
                this.dasT = 12;
            } else if ((inp.left || inp.right) && --this.dasT <= 0) {
                const d = inp.left ? -1 : 1;
                if (!this._col(p.m, p.x + d, p.y)) p.x += d;
                this.dasT = 4;
            }

            if (just.a || just.up) {
                const rot = p.m[0].map((_, i) => p.m.map((row) => row[i]).reverse());
                for (const k of [0, -1, 1, -2]) {
                    if (!this._col(rot, p.x + k, p.y)) {
                        p.m = rot;
                        p.x += k;
                        SFX().stomp();
                        break;
                    }
                }
            }
            if (just.x) {
                const rot = p.m[0].map((_, i) => p.m.map((row) => row[row.length - 1 - i]));
                for (const k of [0, 1, -1, 2]) {
                    if (!this._col(rot, p.x + k, p.y)) {
                        p.m = rot;
                        p.x += k;
                        SFX().stomp();
                        break;
                    }
                }
            }
            if (just.y) {
                const tmp = this.next;
                if (!this._col(tmp.m, p.x, p.y)) {
                    this.next = { m: p.m, c: p.c, x: 3, y: 0 };
                    p.m = tmp.m;
                    p.c = tmp.c;
                    SFX().coin();
                }
            }
            if (just.b) {
                while (!this._col(p.m, p.x, p.y + 1)) {
                    p.y++;
                    this.score += 2;
                }
                this._lock();
                return;
            }

            if (++this.dropT >= (inp.down ? 3 : Math.max(8, 34 - this.level * 3))) {
                this.dropT = 0;
                if (!this._col(p.m, p.x, p.y + 1)) p.y++;
                else this._lock();
            }

            this.host.reportScore(this.score);
        }

        _lock() {
            const p = this.cur;
            for (let r = 0; r < p.m.length; r++) {
                for (let c = 0; c < p.m[r].length; c++) {
                    if (p.m[r][c] && p.y + r >= 0) {
                        this.board[p.y + r][p.x + c] = p.c;
                    }
                }
            }
            let cl = 0;
            for (let r = this.rows - 1; r >= 0; r--) {
                if (this.board[r].every(Boolean)) {
                    this.board.splice(r, 1);
                    this.board.unshift(Array(this.cols).fill(null));
                    cl++;
                    r++;
                }
            }
            if (cl > 0) {
                this.lines += cl;
                this.score += [0, 100, 300, 500, 800][cl] * this.level;
                this.level = 1 + ((this.lines / 5) | 0);
                if (this.lines >= this.targetLines) {
                    this.winDirect(900);
                    return;
                }
                SFX().clear();
            } else {
                SFX().punch();
            }
            this._spawnPiece();
        }

        draw(ctx) {
            A().drawBg(ctx, this.assetDir, '#141720');
            const ts = 9;
            const ox = 110;
            const oy = 22;
            ctx.fillStyle = '#090B10';
            ctx.fillRect(ox - 2, oy - 2, 94, 148);

            for (let r = 0; r < this.rows; r++) {
                for (let c = 0; c < this.cols; c++) {
                    if (this.board[r][c]) {
                        ctx.fillStyle = this.board[r][c];
                        ctx.fillRect(ox + c * ts, oy + r * ts, 8, 8);
                    }
                }
            }
            if (this.cur) {
                let gy = this.cur.y;
                while (!this._col(this.cur.m, this.cur.x, gy + 1)) gy++;
                ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
                for (let r = 0; r < this.cur.m.length; r++) {
                    for (let c = 0; c < this.cur.m[r].length; c++) {
                        if (this.cur.m[r][c]) ctx.fillRect(ox + (this.cur.x + c) * ts, oy + (gy + r) * ts, 8, 8);
                    }
                }
                ctx.fillStyle = this.cur.c;
                for (let r = 0; r < this.cur.m.length; r++) {
                    for (let c = 0; c < this.cur.m[r].length; c++) {
                        if (this.cur.m[r][c]) ctx.fillRect(ox + (this.cur.x + c) * ts, oy + (this.cur.y + r) * ts, 8, 8);
                    }
                }
            }
            ctx.fillStyle = '#090B10';
            ctx.fillRect(216, 30, 56, 46);
            ctx.fillStyle = '#DCDFE4';
            ctx.font = 'bold 8px monospace';
            ctx.fillText('NEXT', 232, 41);
            if (this.next) {
                ctx.fillStyle = this.next.c;
                for (let r = 0; r < this.next.m.length; r++) {
                    for (let c = 0; c < this.next.m[r].length; c++) {
                        if (this.next.m[r][c]) ctx.fillRect(228 + c * 8, 48 + r * 8, 7, 7);
                    }
                }
            }
            this.host.drawHudBar(ctx, [
                `SCORE ${String(this.score).padStart(6, '0')}`,
                `LINES ${this.lines}/${this.targetLines}`,
                `LV ${this.level}`
            ]);
        }
    }

    registerGame('blocks', {
        cls: BlockStackerGame,
        title: 'Vox Block Stacker',
        genre: 'Puzzle',
        kw: ['block', 'stacker', 'tetris']
    });
})(window);
