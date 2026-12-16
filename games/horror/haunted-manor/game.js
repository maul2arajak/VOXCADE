/**
 * 06. HAUNTED MANOR 1989 (Kumpulkan 5 Kunci Relik & Buka Gerbang Keluar — Tamat)
 * A: Tembak Perak | B: Flare Suci | X: Tembakan 3-Arah | Y: Langkah Hindar
 */
(function (global) {
    'use strict';

    const { W, H, BaseGame, clamp, registerGame } = global.VoxCore;
    const A = () => global.VoxAssets;
    const SFX = () => global.VoxSFX;

    class HauntedManorGame extends BaseGame {
        constructor(host) {
            super(host);
            this.assetDir = 'games/horror/haunted-manor/assets';
            A().preloadFolder(this.assetDir);
            this.reset();
        }

        reset() {
            this.resetBase(1);
            this.hp = 3;
            this.flares = 3;
            this.keys = 0;
            this.targetKeys = 5;
            this.p = { x: W / 2, y: 100, dx: 1, dy: 0, cd: 0, inv: 0, flareT: 0 };
            this.shots = [];
            this.monsters = [];
            this.relic = { x: 70, y: 60 };
            this.exitDoor = { x: W - 26, y: 84, open: false };
            this.spawnT = 20;
        }

        update(inp, just) {
            if (this.checkEndRestart(just)) return;

            const p = this.p;
            const dx = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
            const dy = (inp.down ? 1 : 0) - (inp.up ? 1 : 0);
            if (dx || dy) {
                const l = Math.hypot(dx, dy);
                p.dx = dx / l;
                p.dy = dy / l;
                p.x = clamp(p.x + p.dx * 1.85, 16, W - 24);
                p.y = clamp(p.y + p.dy * 1.85, 24, H - 24);
            }

            if (p.cd > 0) p.cd--;
            if (p.inv > 0) p.inv--;
            if (p.flareT > 0) p.flareT--;

            if (just.a && p.cd === 0) {
                p.cd = 13;
                this.shots.push({ x: p.x + 6, y: p.y + 6, vx: p.dx * 4.6, vy: p.dy * 4.6 });
                SFX().laser();
            }
            if (just.x && p.cd === 0) {
                p.cd = 20;
                const base = Math.atan2(p.dy, p.dx);
                for (const da of [-0.26, 0, 0.26]) {
                    this.shots.push({ x: p.x + 6, y: p.y + 6, vx: Math.cos(base + da) * 4.4, vy: Math.sin(base + da) * 4.4 });
                }
                SFX().laser();
            }
            if (just.y && !p.inv) {
                p.x = clamp(p.x + p.dx * 34, 16, W - 24);
                p.y = clamp(p.y + p.dy * 34, 24, H - 24);
                p.inv = 20;
                this.fx.burst(p.x + 6, p.y + 6, '#38BDF8', 8, 1.8);
                SFX().boost();
            }
            if (just.b && this.flares > 0) {
                this.flares--;
                p.flareT = 65;
                this.score += this.monsters.length * 80;
                this.monsters = [];
                SFX().powerup();
            }

            if (--this.spawnT <= 0 && this.monsters.length < 7) {
                this.spawnT = 44;
                this.monsters.push({
                    x: Math.random() < 0.5 ? -10 : W + 10,
                    y: 26 + Math.random() * 130,
                    ghost: Math.random() < 0.5,
                    hp: 2
                });
            }

            for (let i = this.shots.length - 1; i >= 0; i--) {
                const s = this.shots[i];
                s.x += s.vx;
                s.y += s.vy;
                if (s.x < 0 || s.x > W || s.y < 14 || s.y > H) {
                    this.shots.splice(i, 1);
                    continue;
                }
                for (let j = this.monsters.length - 1; j >= 0; j--) {
                    if (Math.hypot(s.x - (this.monsters[j].x + 7), s.y - (this.monsters[j].y + 7)) < 12) {
                        this.shots.splice(i, 1);
                        if (--this.monsters[j].hp <= 0) {
                            this.score += 120;
                            this.fx.burst(this.monsters[j].x + 6, this.monsters[j].y + 6, '#FEF08A', 8, 1.8);
                            this.monsters.splice(j, 1);
                            SFX().boom();
                        }
                        break;
                    }
                }
            }

            for (const m of this.monsters) {
                const ang = Math.atan2(p.y - m.y, p.x - m.x);
                const dist = Math.hypot(m.x - p.x, m.y - p.y) || 1;
                const dot = ((m.x - p.x) * p.dx + (m.y - p.y) * p.dy) / dist;
                const spd = (m.ghost && dot > 0.7) ? 0.22 : 0.84;
                m.x += Math.cos(ang) * spd;
                m.y += Math.sin(ang) * spd;
                if (p.inv === 0 && dist < 11) {
                    this.hp--;
                    p.inv = 65;
                    this.fx.shake = 8;
                    if (this.hp <= 0) {
                        this.failGame();
                        return;
                    }
                    SFX().hit();
                }
            }

            if (!this.exitDoor.open && Math.hypot(this.relic.x - p.x, this.relic.y - p.y) < 15) {
                this.keys++;
                this.score += 250;
                SFX().coin();
                if (this.keys >= this.targetKeys) {
                    this.exitDoor.open = true;
                    this.fx.popup(this.exitDoor.x - 20, this.exitDoor.y, 'EXIT OPEN!', '#22C55E');
                    SFX().clear();
                } else {
                    this.relic = { x: 34 + Math.random() * (W - 84), y: 34 + Math.random() * (H - 58) };
                }
            }

            if (this.exitDoor.open && Math.hypot(this.exitDoor.x - p.x, (this.exitDoor.y + 8) - p.y) < 18) {
                this.winDirect(800);
                return;
            }

            this.fx.update();
            this.host.reportScore(this.score);
        }

        draw(ctx) {
            A().drawBg(ctx, this.assetDir, this.p.flareT > 0 ? '#3B3322' : '#08070D');

            if (!this.exitDoor.open) {
                ctx.fillStyle = '#F2B705';
                ctx.fillRect((this.relic.x | 0) - 3, (this.relic.y | 0) - 3, 7, 7);
            } else {
                ctx.fillStyle = '#22C55E';
                ctx.fillRect(this.exitDoor.x, this.exitDoor.y, 14, 22);
                ctx.fillStyle = '#BBF7D0';
                ctx.fillRect(this.exitDoor.x + 2, this.exitDoor.y + 2, 10, 18);
            }

            for (const m of this.monsters) {
                const d = Math.hypot(m.x - this.p.x, m.y - this.p.y);
                const dot = ((m.x - this.p.x) * this.p.dx + (m.y - this.p.y) * this.p.dy) / (d || 1);
                if (this.p.flareT > 0 || d < 48 || (d < 138 && dot > 0.58)) {
                    A().draw(ctx, m.ghost ? 'ghost' : 'zombie', m.x, m.y, 1.3);
                } else {
                    ctx.fillStyle = '#E60012';
                    ctx.fillRect((m.x | 0) + 3, (m.y | 0) + 4, 2, 2);
                    ctx.fillRect((m.x | 0) + 9, (m.y | 0) + 4, 2, 2);
                }
            }

            ctx.fillStyle = '#FEF08A';
            for (const s of this.shots) ctx.fillRect((s.x | 0) - 2, (s.y | 0) - 2, 4, 4);

            if (this.p.flareT === 0) {
                ctx.save();
                ctx.fillStyle = 'rgba(254, 240, 138, 0.16)';
                ctx.beginPath();
                const px = this.p.x + 7;
                const py = this.p.y + 7;
                const ang = Math.atan2(this.p.dy, this.p.dx);
                ctx.moveTo(px, py);
                ctx.arc(px, py, 125, ang - 0.48, ang + 0.48);
                ctx.closePath();
                ctx.fill();
                ctx.restore();
            }

            if (this.p.inv % 4 < 2) A().draw(ctx, 'hero1', this.p.x, this.p.y, 1.2, this.p.dx < 0);
            this.fx.draw(ctx);
            this.host.drawHudBar(ctx, [
                `SCORE ${String(this.score).padStart(6, '0')}`,
                this.exitDoor.open ? 'KE PINTU HIJAU!' : `KEY ${this.keys}/${this.targetKeys}`,
                `FLARE ${this.flares}`,
                `HP ${'♥'.repeat(Math.max(0, this.hp))}`
            ]);
        }
    }

    registerGame('manor', {
        cls: HauntedManorGame,
        title: 'Haunted Manor 1989',
        genre: 'Horror',
        kw: ['manor', 'haunted']
    });
})(window);
