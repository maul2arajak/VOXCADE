/**
 * 02. CYBER DUNGEON 88 (Katana Castle Action — Bersihkan 3 Chamber sampai Tamat)
 * A: Tebas Katana | B: Lompat | X: Shuriken | Y: Shadow Dash Kebal
 */
(function (global) {
    'use strict';

    const { W, H, BaseGame, clamp, registerGame } = global.VoxCore;
    const A = () => global.VoxAssets;
    const SFX = () => global.VoxSFX;

    class CyberDungeonGame extends BaseGame {
        constructor(host) {
            super(host);
            this.assetDir = 'games/platformer/cyber-dungeon/assets';
            A().preloadFolder(this.assetDir);
            this.reset();
        }

        reset() {
            this.resetBase(3);
            this.hp = 4;
            this.killsInRoom = 0;
            this.targetKills = 7;
            this.hero = { x: 148, y: 138, vx: 0, vy: 0, facing: 1, onG: true, slashT: 0, cd: 0, inv: 0 };
            this.plats = [
                { x: 32,  y: 114, w: 72 },
                { x: 216, y: 114, w: 72 },
                { x: 116, y: 82,  w: 88 }
            ];
            this.foes = [];
            this.orbs = [];
            this.stars = [];
            this.spawnCd = 16;
        }

        _setupNextChamber(st) {
            this.killsInRoom = 0;
            this.targetKills = 6 + st * 2;
            this.foes = [];
            this.orbs = [];
            this.spawnCd = 20;
        }

        update(inp, just) {
            if (this.checkEndRestart(just)) return;

            const h = this.hero;
            if (inp.left) {
                h.vx = -2.15;
                h.facing = -1;
            } else if (inp.right) {
                h.vx = 2.15;
                h.facing = 1;
            } else {
                h.vx *= 0.72;
            }

            if ((just.b || just.up) && h.onG) {
                h.vy = -5.0;
                h.onG = false;
                SFX().jump();
            }
            if (h.cd > 0) h.cd--;
            if (h.slashT > 0) h.slashT--;

            if (just.a && h.cd === 0) {
                h.slashT = 10;
                h.cd = 13;
                SFX().slash();
            }
            if (just.x && this.stars.length < 3) {
                this.stars.push({ x: h.x + 8, y: h.y + 6, vx: h.facing * 4.5 });
                SFX().laser();
            }
            if (just.y && h.inv === 0) {
                h.x = clamp(h.x + h.facing * 38, 12, W - 28);
                h.inv = 22;
                this.fx.burst(h.x + 8, h.y + 8, '#38BDF8', 10, 2);
                SFX().boost();
            }

            h.vy = Math.min(5, h.vy + 0.23);
            h.x = clamp(h.x + h.vx, 10, W - 26);
            const py = h.y;
            h.y += h.vy;
            h.onG = false;

            if (!inp.down && h.vy >= 0) {
                for (const pl of this.plats) {
                    if (h.x + 12 > pl.x && h.x + 2 < pl.x + pl.w && py + 16 <= pl.y + 4 && h.y + 16 >= pl.y) {
                        h.y = pl.y - 16;
                        h.vy = 0;
                        h.onG = true;
                    }
                }
            }
            if (h.y + 16 >= 154) {
                h.y = 138;
                h.vy = 0;
                h.onG = true;
            }
            if (h.inv > 0) h.inv--;

            const sx = h.facing > 0 ? h.x + 12 : h.x - 26;
            if (--this.spawnCd <= 0 && this.foes.length < 5) {
                this.spawnCd = Math.max(28, 66 - this.stage * 8);
                const bat = Math.random() < 0.38;
                const sideX = h.x > W / 2 ? 10 : W - 26;
                this.foes.push({ x: sideX, y: bat ? 64 : 136, hp: bat ? 1 : 2, bat, cd: 80 });
            }

            for (let i = this.foes.length - 1; i >= 0; i--) {
                const f = this.foes[i];
                const dir = h.x > f.x ? 1 : -1;
                f.x += dir * (f.bat ? 1.0 : 0.78);
                if (f.bat) f.y += Math.sign(h.y - f.y) * 0.35;
                if (--f.cd <= 0) {
                    f.cd = 95;
                    this.orbs.push({ x: f.x + 8, y: f.y + 6, vx: dir * 1.8 });
                }
                if (h.slashT > 0 && f.x + 14 > sx && f.x < sx + 28 && Math.abs(f.y - h.y) < 17) {
                    f.x += h.facing * 12;
                    if (--f.hp <= 0) {
                        this._onEnemyKilled(f, i);
                        continue;
                    }
                }
                if (h.inv === 0 && Math.abs(f.x - h.x) < 10 && Math.abs(f.y - h.y) < 12) {
                    this._damageHero();
                }
            }

            for (let i = this.stars.length - 1; i >= 0; i--) {
                const st = this.stars[i];
                st.x += st.vx;
                let hit = st.x < -10 || st.x > W + 10;
                for (let j = this.foes.length - 1; j >= 0 && !hit; j--) {
                    const f = this.foes[j];
                    if (Math.abs(st.x - (f.x + 8)) < 12 && Math.abs(st.y - (f.y + 8)) < 13) {
                        hit = true;
                        if (--f.hp <= 0) {
                            this._onEnemyKilled(f, j);
                        }
                    }
                }
                if (hit) this.stars.splice(i, 1);
            }

            for (let i = this.orbs.length - 1; i >= 0; i--) {
                const o = this.orbs[i];
                o.x += o.vx;
                if (h.slashT > 0 && o.x >= sx && o.x <= sx + 28 && Math.abs(o.y - (h.y + 8)) < 14) {
                    this.score += 30;
                    this.orbs.splice(i, 1);
                    SFX().coin();
                    continue;
                }
                if (h.inv === 0 && Math.abs(o.x - (h.x + 8)) < 8 && Math.abs(o.y - (h.y + 8)) < 10) {
                    this.orbs.splice(i, 1);
                    this._damageHero();
                    continue;
                }
                if (o.x < -10 || o.x > W + 10) this.orbs.splice(i, 1);
            }

            if (this.killsInRoom >= this.targetKills) {
                this.completeStageOrWin(500, (next) => this._setupNextChamber(next));
                return;
            }

            this.fx.update();
            this.host.reportScore(this.score);
        }

        _onEnemyKilled(f, idx) {
            this.score += 120;
            this.killsInRoom++;
            this.fx.burst(f.x + 8, f.y + 8, '#E60012', 12, 2.2);
            this.foes.splice(idx, 1);
            SFX().boom();
        }

        _damageHero() {
            this.hp--;
            this.hero.inv = 60;
            this.fx.shake = 6;
            if (this.hp <= 0) this.failGame();
            else SFX().hit();
        }

        draw(ctx, tick) {
            A().drawBg(ctx, this.assetDir, '#12101B');
            for (let gx = 0; gx < W; gx += 16) {
                A().drawBrickTile(ctx, gx, 154, 16, 26, '#334155', '#64748B', '#0F172A');
            }
            for (const pl of this.plats) {
                ctx.fillStyle = '#38BDF8';
                ctx.fillRect(pl.x, pl.y, pl.w, 2);
                ctx.fillStyle = '#475569';
                ctx.fillRect(pl.x, pl.y + 2, pl.w, 4);
            }
            for (const f of this.foes) {
                A().draw(ctx, f.bat ? (((tick / 8) | 0) % 2 ? 'bat1' : 'bat2') : 'skeleton', f.x, f.y, 1.5);
            }
            ctx.fillStyle = '#E60012';
            for (const o of this.orbs) ctx.fillRect((o.x | 0) - 2, (o.y | 0) - 2, 4, 4);
            ctx.fillStyle = '#38BDF8';
            for (const st of this.stars) ctx.fillRect((st.x | 0) - 3, (st.y | 0) - 2, 6, 4);

            const h = this.hero;
            if (h.inv % 4 < 2) A().draw(ctx, 'knight', h.x, h.y + 1, 1.5, h.facing < 0);
            if (h.slashT > 0) {
                ctx.fillStyle = '#38BDF8';
                ctx.fillRect(h.facing > 0 ? (h.x | 0) + 14 : (h.x | 0) - 22, (h.y | 0) + 4, 22, 5);
            }
            this.fx.draw(ctx);
            this.host.drawHudBar(ctx, [
                `SCORE ${String(this.score).padStart(6, '0')}`,
                `ROOM ${this.stage}/3 (${this.killsInRoom}/${this.targetKills})`,
                `HP ${'♥'.repeat(Math.max(0, this.hp))}`
            ]);
        }
    }

    registerGame('dungeon', {
        cls: CyberDungeonGame,
        title: 'Cyber Dungeon 88',
        genre: 'Platformer',
        kw: ['dungeon']
    });
})(window);
