/**
 * 27. PIXEL RIVER HOPPER (Seberangi Jalan Raya & Sungai Kayu, Isi 5 Sarang Teratai — Tamat!)
 * Perbaikan penuh:
 *  - Perbaikan rumus wrap modulo agar mobil & batang kayu bergerak mulus (tidak teleport/berkedip).
 *  - Tata letak 9 baris presisi: Rumput Awal (r=9), Jalan Aspal 3 Lajur (r=6..8),
 *    Pulau Tengah Aman (r=5), Sungai 3 Lajur Kayu Panjang (r=2..4), & 5 Sarang Teratai (r=1).
 *  - Menggunakan asset gambar .png asli (bg.png, frog.png, carRed.png, carBlue.png, tiles.png).
 *  - A / Atas: Lompat Maju | B: Lompat Kanan Cepat | X: Lompat Kiri Cepat | Y: Lompat Super 2 Baris
 */
(function (global) {
    'use strict';

    const { W, H, BaseGame, clamp, registerGame } = global.VoxCore;
    const A = () => global.VoxAssets;
    const SFX = () => global.VoxSFX;

    const TOP_Y = 24;
    const ROW_H = 15;
    const HOME_X = [22, 84, 146, 208, 270];
    const HOME_W = 28;

    class RiverHopperGame extends BaseGame {
        constructor(host) {
            super(host);
            this.assetDir = 'games/arcade/pixel-river-hopper/assets';
            A().preloadFolder(this.assetDir);
            this.reset();
        }

        reset() {
            this.resetBase(1);
            this.lives = 3;
            this.homes = [false, false, false, false, false];
            this.lanes = [
                // Sungai (Baris 2, 3, 4) — 3 kayu panjang berjarak seimbang agar selalu logis diseberangi
                { r: 2, log: true,  spd: 0.62,  items: [0,  132, 264], w: 76 },
                { r: 3, log: true,  spd: -0.72, items: [36, 168, 300], w: 78 },
                { r: 4, log: true,  spd: 0.78,  items: [12, 144, 276], w: 74 },
                // Jalan Raya (Baris 6, 7, 8) — Mobil dengan jarak aman
                { r: 6, log: false, spd: -0.92, items: [36, 176, 304], w: 22, sprite: 'carBlue' },
                { r: 7, log: false, spd: 1.08,  items: [24, 188],      w: 22, sprite: 'carRed' },
                { r: 8, log: false, spd: -0.82, items: [72, 232],      w: 22, sprite: 'carBlue' }
            ];
            this._spawnFrog();
        }

        _spawnFrog() {
            this.f = { x: 153, r: 9, inv: 18, hopCd: 0 };
        }

        _rowY(r) {
            return TOP_Y + (r - 1) * ROW_H;
        }

        update(inp, just) {
            if (this.checkEndRestart(just)) return;

            const f = this.f;
            if (f.inv > 0) f.inv--;
            if (f.hopCd > 0) f.hopCd--;

            // 1. Gerakkan seluruh batang kayu & mobil dengan wrap modulo positif yang mulus
            for (const ln of this.lanes) {
                const span = W + ln.w;
                for (let i = 0; i < ln.items.length; i++) {
                    ln.items[i] = (((ln.items[i] + ln.w + ln.spd) % span) + span) % span - ln.w;
                }
            }

            // 2. Kontrol Lompatan Kodok (D-Pad + Tombol A, B, X, Y)
            if (f.hopCd === 0) {
                if (just.up || just.a) {
                    f.r = Math.max(1, f.r - 1);
                    f.hopCd = 5;
                    this.score += 15;
                    SFX().jump();
                } else if (just.down && f.r < 9) {
                    f.r++;
                    f.hopCd = 5;
                    SFX().jump();
                } else if (just.left) {
                    f.x = clamp(f.x - 16, 8, W - 22);
                    f.hopCd = 4;
                    SFX().jump();
                } else if (just.right) {
                    f.x = clamp(f.x + 16, 8, W - 22);
                    f.hopCd = 4;
                    SFX().jump();
                } else if (just.x) {
                    f.x = clamp(f.x - 30, 8, W - 22);
                    f.hopCd = 5;
                    this.fx.burst(f.x + 8, this._rowY(f.r) + 7, '#38BDF8', 5, 1.4);
                    SFX().jump();
                } else if (just.b) {
                    f.x = clamp(f.x + 30, 8, W - 22);
                    f.hopCd = 5;
                    this.fx.burst(f.x + 4, this._rowY(f.r) + 7, '#F2B705', 5, 1.4);
                    SFX().jump();
                } else if (just.y && f.r > 1) {
                    f.r = Math.max(1, f.r - 2);
                    f.hopCd = 8;
                    this.score += 30;
                    this.fx.burst(f.x + 6, this._rowY(f.r) + 10, '#4ADE80', 7, 1.6);
                    SFX().boost();
                }
            }

            // 3. Cek Sarang Teratai di Tepian Atas (r === 1)
            if (f.r === 1) {
                const frogCenter = f.x + 7;
                let landedSlot = -1;
                for (let i = 0; i < 5; i++) {
                    if (frogCenter >= HOME_X[i] - 5 && frogCenter <= HOME_X[i] + HOME_W + 5) {
                        landedSlot = i;
                        break;
                    }
                }
                if (landedSlot >= 0 && !this.homes[landedSlot]) {
                    this.homes[landedSlot] = true;
                    this.score += 250;
                    this.fx.burst(HOME_X[landedSlot] + 14, TOP_Y + 7, '#F2B705', 14, 2.2);
                    this.fx.popup(HOME_X[landedSlot] + 2, TOP_Y + 4, '+250', '#FEF08A');
                    SFX().coin();

                    if (this.homes.every(Boolean)) {
                        this.winDirect(1000);
                        return;
                    }
                    this._spawnFrog();
                    return;
                } else {
                    // Jika melompat ke semak atau sarang yang sudah terisi, pantulkan aman kembali ke baris 2
                    f.r = 2;
                    SFX().stomp();
                }
            }

            // 4. Interaksi Sungai (harus di atas batang kayu) & Jalan Raya (hindari mobil)
            for (const ln of this.lanes) {
                if (f.r !== ln.r) continue;
                if (ln.log) {
                    const onLog = ln.items.some((ix) => f.x + 12 >= ix - 3 && f.x + 2 <= ix + ln.w + 3);
                    if (onLog) {
                        f.x += ln.spd;
                        if (f.x < 2 || f.x > W - 14) {
                            f.x = clamp(f.x, 4, W - 16);
                        }
                    } else if (f.inv === 0) {
                        this.fx.burst(f.x + 6, this._rowY(f.r) + 7, '#38BDF8', 10, 1.8);
                        this._die();
                        return;
                    }
                } else if (f.inv === 0) {
                    const hitCar = ln.items.some((ix) => f.x + 11 > ix + 2 && f.x + 3 < ix + ln.w - 2);
                    if (hitCar) {
                        this.fx.burst(f.x + 6, this._rowY(f.r) + 7, '#E60012', 10, 2.0);
                        this._die();
                        return;
                    }
                }
            }

            this.fx.update();
            this.host.reportScore(this.score);
        }

        _die() {
            this.fx.shake = 6;
            if (--this.lives <= 0) {
                this.failGame();
            } else {
                SFX().hit();
                this._spawnFrog();
            }
        }

        draw(ctx, tick) {
            A().drawBg(ctx, this.assetDir, '#0F172A');

            // Tepian Semak Atas (r = 1)
            ctx.fillStyle = '#14532D';
            ctx.fillRect(0, this._rowY(1), W, ROW_H);

            // Air Sungai Biru Mengalir (r = 2, 3, 4)
            ctx.fillStyle = '#0369A1';
            ctx.fillRect(0, this._rowY(2), W, ROW_H * 3);
            ctx.fillStyle = 'rgba(186, 230, 253, 0.18)';
            for (let rx = 0; rx < 8; rx++) {
                const wx = ((rx * 44 + ((tick * 0.6) | 0)) % (W + 20)) - 10;
                ctx.fillRect(wx, this._rowY(2) + 5, 16, 2);
                ctx.fillRect(W - wx - 16, this._rowY(3) + 7, 14, 2);
                ctx.fillRect(wx, this._rowY(4) + 6, 16, 2);
            }

            // Pulau Rumput Tengah Aman (r = 5)
            ctx.fillStyle = '#15803D';
            ctx.fillRect(0, this._rowY(5), W, ROW_H);
            ctx.fillStyle = '#22C55E';
            ctx.fillRect(0, this._rowY(5), W, 2);

            // Jalan Raya Aspal 3 Lajur (r = 6, 7, 8)
            ctx.fillStyle = '#1E293B';
            ctx.fillRect(0, this._rowY(6), W, ROW_H * 3);
            ctx.fillStyle = '#94A3B8';
            for (let mx = 8; mx < W; mx += 26) {
                ctx.fillRect(mx, this._rowY(7) - 1, 12, 1);
                ctx.fillRect(mx, this._rowY(8) - 1, 12, 1);
            }

            // Rumput Awal Aman (r = 9 sampai bawah)
            ctx.fillStyle = '#166534';
            ctx.fillRect(0, this._rowY(9), W, H - this._rowY(9));
            ctx.fillStyle = '#4ADE80';
            ctx.fillRect(0, this._rowY(9), W, 2);

            // 5 Teluk Sarang Teratai di r = 1
            for (let i = 0; i < 5; i++) {
                const hx = HOME_X[i];
                const hy = this._rowY(1) + 1;
                ctx.fillStyle = '#0284C7';
                ctx.fillRect(hx, hy, HOME_W, ROW_H - 2);
                // Daun Teratai Hijau
                ctx.fillStyle = this.homes[i] ? '#22C55E' : '#16A34A';
                ctx.fillRect(hx + 4, hy + 2, HOME_W - 8, ROW_H - 6);
                if (this.homes[i]) {
                    A().draw(ctx, 'frog', hx + 7, hy + 1, 1.05);
                } else {
                    ctx.fillStyle = '#86EFAC';
                    ctx.fillRect(hx + 11, hy + 5, 6, 3);
                }
            }

            // Gambar Batang Kayu Sungai & Mobil Jalan Raya (Sprite PNG)
            for (const ln of this.lanes) {
                const y = this._rowY(ln.r);
                for (const ix of ln.items) {
                    const px = Math.round(ix);
                    if (ln.log) {
                        ctx.fillStyle = '#78350F';
                        ctx.fillRect(px, y + 2, ln.w, ROW_H - 4);
                        ctx.fillStyle = '#B45309';
                        ctx.fillRect(px + 2, y + 3, ln.w - 4, 3);
                        ctx.fillStyle = '#451A03';
                        for (let k = 8; k < ln.w - 8; k += 16) {
                            ctx.fillRect(px + k, y + 7, 8, 2);
                        }
                    } else {
                        A().draw(ctx, ln.sprite || 'carRed', px, y + 1, 1.25, ln.spd < 0);
                    }
                }
            }

            // Gambar Kodok Pemain (Sprite PNG)
            if (this.f.inv % 4 < 3) {
                A().draw(ctx, 'frog', this.f.x, this._rowY(this.f.r) + 1, 1.15);
            }

            this.fx.draw(ctx);
            this.host.drawHudBar(ctx, [
                `SCORE ${String(this.score).padStart(6, '0')}`,
                `TERATAI ${this.homes.filter(Boolean).length}/5`,
                `HP ${'♥'.repeat(Math.max(0, this.lives))}`
            ]);
        }
    }

    registerGame('frogger', {
        cls: RiverHopperGame,
        title: 'Pixel River Hopper',
        genre: 'Arcade',
        kw: ['river', 'hopper', 'frog']
    });
})(window);
