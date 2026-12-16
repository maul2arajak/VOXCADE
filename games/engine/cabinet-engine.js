/**
 * VOXCADE Core Module 4 — Arcade Cabinet 60fps Engine, HUD & Victory/Game-Over Overlays
 * Lokasi: games/engine/cabinet-engine.js
 */
(function (global) {
    'use strict';

    const { W, H, REGISTRY } = global.VoxCore;
    const SFX = () => global.VoxSFX;

    class VoxArcadeCabinet {
        constructor(canvas, options = {}) {
            this.canvas = canvas;
            this.ctx = canvas.getContext('2d');
            this.canvas.width = W;
            this.canvas.height = H;
            this.ctx.imageSmoothingEnabled = false;

            this.onScore = options.onScore || (() => {});
            this.onHint = options.onHint || (() => {});
            this.onGameOver = options.onGameOver || null;

            this.paused = false;
            this.tick = 0;
            this.bestScore = 0;
            this.currentCartId = null;
            this.game = null;
            this._reportedEnd = false;

            this.loadCartridge(options.cartridge || 'voxbros');
            this._loop();
        }

        static getCatalogList() {
            return Object.keys(REGISTRY).map((id) => ({
                id,
                title: REGISTRY[id].title,
                genre: REGISTRY[id].genre
            }));
        }

        static detectCartridge(title = '', categorySlug = '') {
            const exactTitle = String(title || '').trim().toLowerCase();
            if (exactTitle) {
                for (const [id, info] of Object.entries(REGISTRY)) {
                    if (String(info.title || '').trim().toLowerCase() === exactTitle) {
                        return id;
                    }
                }
            }
            const t = (exactTitle + ' ' + String(categorySlug || '').toLowerCase()).trim();
            for (const [id, info] of Object.entries(REGISTRY)) {
                if ((info.kw || []).some((k) => t.includes(k))) {
                    return id;
                }
            }
            if (t.includes('horror')) return 'manor';
            if (t.includes('fighter')) return 'fighter';
            if (t.includes('shooter')) return 'commando';
            if (t.includes('racing')) return 'drift';
            if (t.includes('puzzle')) return 'blocks';
            return 'voxbros';
        }

        loadCartridge(cartId) {
            const fallbackId = Object.keys(REGISTRY)[0];
            const id = REGISTRY[cartId] ? cartId : fallbackId;
            const entry = REGISTRY[id];
            if (!entry) return;

            this.currentCartId = id;
            this.game = new entry.cls(this);
            this.paused = false;
            this._reportedEnd = false;
            SFX().setTrack(id);
            this.onHint(this.game.controlsHint || '');
            this.reportScore(0);
        }

        restart() {
            if (!this.game) return;
            this.game.reset();
            this.paused = false;
            this._reportedEnd = false;
            SFX().setTrack(this.currentCartId);
        }

        toggleMute() {
            const s = SFX();
            s.muted = !s.muted;
            return s.muted;
        }

        reportScore(sc) {
            if (sc > this.bestScore) {
                this.bestScore = sc;
            }
            this.onScore(sc, this.bestScore);
        }

        feedback(cmd) {
            if (global.VoxController) {
                global.VoxController.sendFeedback(cmd);
            }
        }

        drawHudBar(ctx, items) {
            ctx.fillStyle = 'rgba(10, 12, 18, 0.90)';
            ctx.fillRect(0, 0, W, 14);
            ctx.fillStyle = '#323640';
            ctx.fillRect(0, 13, W, 1);
            ctx.font = 'bold 8px monospace';
            const step = Math.floor(W / items.length);
            items.forEach((txt, idx) => {
                ctx.fillStyle = idx === 0 ? '#F2B705' : (idx === items.length - 1 ? '#FF4D5A' : '#F4F5F7');
                ctx.fillText(txt, 8 + idx * step, 10);
            });
        }

        _loop() {
            const step = () => {
                this.tick++;
                const ctrl = global.VoxController;
                const raw = ctrl
                    ? ctrl.state
                    : { left: false, right: false, up: false, down: false, a: false, b: false, x: false, y: false, start: false };

                const just = {
                    left:  ctrl ? ctrl.consumePress('left')  : false,
                    right: ctrl ? ctrl.consumePress('right') : false,
                    up:    ctrl ? ctrl.consumePress('up')    : false,
                    down:  ctrl ? ctrl.consumePress('down')  : false,
                    a:     ctrl ? ctrl.consumePress('a')     : false,
                    b:     ctrl ? ctrl.consumePress('b')     : false,
                    x:     ctrl ? ctrl.consumePress('x')     : false,
                    y:     ctrl ? ctrl.consumePress('y')     : false,
                    start: ctrl ? ctrl.consumePress('start') : false
                };

                const inp = {
                    left: raw.left,
                    right: raw.right,
                    up: raw.up,
                    down: raw.down,
                    a: raw.a,
                    b: raw.b,
                    x: raw.x,
                    y: raw.y,
                    start: raw.start
                };

                if (just.start && this.game && !this.game.gameOver && !this.game.victory) {
                    this.paused = !this.paused;
                }
                if (just.a || just.b || just.x || just.y || just.left || just.right || just.up || just.down || just.start) {
                    SFX()._ensure();
                }

                const isPlaying = !!(this.game && !this.paused && !this.game.gameOver && !this.game.victory);
                SFX().tickBgm(isPlaying);

                if (this.game && !this.paused) {
                    const wasEnded = !!(this.game.gameOver || this.game.victory);
                    this.game.update(inp, just);
                    const nowEnded = !!(this.game.gameOver || this.game.victory);

                    if (nowEnded && !wasEnded && !this._reportedEnd) {
                        this._reportedEnd = true;
                        if (this.onGameOver) {
                            const title = REGISTRY[this.currentCartId] ? REGISTRY[this.currentCartId].title : '';
                            this.onGameOver(this.currentCartId, title, this.game.score || 0);
                        }
                    }
                    if (!nowEnded) {
                        this._reportedEnd = false;
                    }
                }

                this.ctx.save();
                if (this.game && this.game.fx && this.game.fx.shake > 0) {
                    const s = this.game.fx.shake;
                    this.ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
                }
                if (this.game) {
                    this.game.draw(this.ctx, this.tick);
                }
                this.ctx.restore();

                if (this.game && this.game.stageBannerT > 0 && !this.game.gameOver && !this.game.victory) {
                    this._drawStagePill(`STAGE ${this.game.stage}/${this.game.maxStage}`);
                }

                if (this.paused) {
                    this._drawOverlay('PAUSED', '', '#38BDF8');
                } else if (this.game && this.game.victory) {
                    this._drawOverlay('TAMAT! MENANG!', `Skor Akhir: ${this.game.score}`, '#22C55E');
                } else if (this.game && this.game.gameOver) {
                    this._drawOverlay('GAME OVER', `Skor: ${this.game.score}`, '#E60012');
                }

                requestAnimationFrame(step);
            };
            requestAnimationFrame(step);
        }

        _drawStagePill(text) {
            const ctx = this.ctx;
            ctx.fillStyle = 'rgba(10, 14, 24, 0.78)';
            ctx.fillRect(114, 24, 92, 16);
            ctx.fillStyle = '#F2B705';
            ctx.fillRect(114, 24, 92, 2);
            ctx.textAlign = 'center';
            ctx.font = 'bold 8px monospace';
            ctx.fillStyle = '#FEF08A';
            ctx.fillText(text, W / 2, 35);
            ctx.textAlign = 'left';
        }

        _drawOverlay(title, sub, accentColor = '#E60012') {
            const ctx = this.ctx;
            ctx.fillStyle = 'rgba(8, 10, 14, 0.86)';
            ctx.fillRect(0, 48, W, 84);
            ctx.fillStyle = accentColor;
            ctx.fillRect(0, 48, W, 2);
            ctx.fillRect(0, 130, W, 2);
            ctx.textAlign = 'center';
            ctx.font = 'bold 16px monospace';
            ctx.fillStyle = accentColor;
            ctx.fillText(title, W / 2, 84);
            if (sub) {
                ctx.font = 'bold 9px monospace';
                ctx.fillStyle = '#F4F5F7';
                ctx.fillText(sub, W / 2, 106);
            }
            ctx.textAlign = 'left';
        }
    }

    global.VoxArcadeCabinet = VoxArcadeCabinet;
})(window);
