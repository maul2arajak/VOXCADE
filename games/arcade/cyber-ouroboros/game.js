/**
 * 29. CYBER OUROBOROS DX (Capai Panjang Target 20 Ruas Ular Portal — Tamat)
 * A: Langkah Cepat | B: Lompat Portal | X: Tukar Portal | Y: Magnet Makanan
 */
(function (global) {
    'use strict';

    const { W, H, BaseGame, clamp, registerGame } = global.VoxCore;
    const A = () => global.VoxAssets;
    const SFX = () => global.VoxSFX;

    class CyberSnakeGame extends BaseGame {
        constructor(host) {
            super(host);
            this.assetDir = 'games/arcade/cyber-ouroboros/assets';
            A().preloadFolder(this.assetDir);
            this.reset();
        }

        reset() {
            this.resetBase(1);
            this.gw = 28;
            this.gh = 15;
            this.targetLength = 20;
            this.snake = [
                { x: 10, y: 7 },
                { x: 9,  y: 7 },
                { x: 8,  y: 7 },
                { x: 7,  y: 7 }
            ];
            this.dx = 1;
            this.dy = 0;
            this.ndx = 1;
            this.ndy = 0;
            this.portA = { x: 4, y: 3 };
            this.portB = { x: 23, y: 11 };
            this._spawnFood();
            this.stepT = 0;
        }

        _spawnFood() {
            for (let tries = 0; tries < 30; tries++) {
                const fx = 1 + ((Math.random() * 26) | 0);
                const fy = 1 + ((Math.random() * 13) | 0);
                const onSnake = this.snake.some((s) => s.x === fx && s.y === fy);
                const onPort = (fx === this.portA.x && fy === this.portA.y) || (fx === this.portB.x && fy === this.portB.y);
                if (!onSnake && !onPort) {
                    this.food = { x: fx, y: fy };
                    return;
                }
            }
            this.food = { x: 14, y: 4 };
        }

        update(inp, just) {
            if (this.checkEndRestart(just)) return;

            if (inp.left && this.dx !== 1)       { this.ndx = -1; this.ndy = 0; }
            else if (inp.right && this.dx !== -1) { this.ndx = 1;  this.ndy = 0; }
            else if (inp.up && this.dy !== 1)     { this.ndx = 0;  this.ndy = -1; }
            else if (inp.down && this.dy !== -1)   { this.ndx = 0;  this.ndy = 1; }

            if (just.x) {
                const t = this.portA;
                this.portA = this.portB;
                this.portB = t;
                SFX().boost();
            }
            if (just.y) {
                const head = this.snake[0];
                this.food.x = clamp(this.food.x + Math.sign(head.x - this.food.x) * 2, 1, this.gw - 2);
                this.food.y = clamp(this.food.y + Math.sign(head.y - this.food.y) * 2, 1, this.gh - 2);
                SFX().coin();
            }
            if (just.b) {
                const head = this.snake[0];
                const distA = Math.hypot(head.x - this.portA.x, head.y - this.portA.y);
                const distB = Math.hypot(head.x - this.portB.x, head.y - this.portB.y);
                const exitPort = distA <= distB ? this.portB : this.portA;
                const wx = (exitPort.x + this.ndx + this.gw) % this.gw;
                const wy = (exitPort.y + this.ndy + this.gh) % this.gh;
                if (!this.snake.slice(0, -1).some((s) => s.x === wx && s.y === wy)) {
                    this.snake.unshift({ x: wx, y: wy });
                    this.snake.pop();
                    SFX().boost();
                }
            }

            const fast = inp.a;
            if (++this.stepT < (fast ? 4 : 7)) return;
            this.stepT = 0;

            this.dx = this.ndx;
            this.dy = this.ndy;
            let hx = (this.snake[0].x + this.dx + this.gw) % this.gw;
            let hy = (this.snake[0].y + this.dy + this.gh) % this.gh;

            if (hx === this.portA.x && hy === this.portA.y) {
                hx = (this.portB.x + this.dx + this.gw) % this.gw;
                hy = (this.portB.y + this.dy + this.gh) % this.gh;
                SFX().boost();
            } else if (hx === this.portB.x && hy === this.portB.y) {
                hx = (this.portA.x + this.dx + this.gw) % this.gw;
                hy = (this.portA.y + this.dy + this.gh) % this.gh;
                SFX().boost();
            }

            const willEat = (hx === this.food.x && hy === this.food.y);
            const bodyToCheck = willEat ? this.snake : this.snake.slice(0, -1);
            if (bodyToCheck.some((s) => s.x === hx && s.y === hy)) {
                this.failGame();
                return;
            }

            this.snake.unshift({ x: hx, y: hy });
            if (hx === this.food.x && hy === this.food.y) {
                this.score += fast ? 120 : 80;
                SFX().coin();
                if (this.snake.length >= this.targetLength) {
                    this.winDirect(800);
                    return;
                }
                this._spawnFood();
            } else {
                this.snake.pop();
            }

            this.fx.update();
            this.host.reportScore(this.score);
        }

        draw(ctx) {
            A().drawBg(ctx, this.assetDir, '#0B131E');
            ctx.strokeStyle = '#1E3A8A';
            ctx.strokeRect(19, 21, 282, 152);

            ctx.fillStyle = '#38BDF8';
            ctx.fillRect(20 + this.portA.x * 10, 22 + this.portA.y * 10, 9, 9);
            ctx.fillStyle = '#F2B705';
            ctx.fillRect(20 + this.portB.x * 10, 22 + this.portB.y * 10, 9, 9);
            A().drawCoin(ctx, 20 + this.food.x * 10 + 1, 22 + this.food.y * 10, 0);

            this.snake.forEach((s, i) => {
                ctx.fillStyle = i === 0 ? '#4ADE80' : '#009944';
                ctx.fillRect(20 + s.x * 10, 22 + s.y * 10, 9, 9);
            });
            this.fx.draw(ctx);
            this.host.drawHudBar(ctx, [
                `SCORE ${String(this.score).padStart(6, '0')}`,
                `LEN ${this.snake.length}/${this.targetLength}`,
                'PORTAL ACTIVE'
            ]);
        }
    }

    registerGame('snake', {
        cls: CyberSnakeGame,
        title: 'Cyber Ouroboros DX',
        genre: 'Arcade',
        kw: ['ouroboros', 'snake']
    });
})(window);
