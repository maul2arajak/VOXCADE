/**
 * 07. MIDNIGHT ZOMBIE WARD (Bersihkan 3 Bangsal Koridor sampai Evakuasi — Tamat)
 * A: Shotgun | B: Roll Menghindar | X: Dorong Popor + Isi Peluru | Y: Granat Api
 */
(function (global) {
    'use strict';

    const { W, H, BaseGame, clamp, registerGame } = global.VoxCore;
    const A = () => global.VoxAssets;
    const SFX = () => global.VoxSFX;

    class ZombieWardGame extends BaseGame {
        constructor(host) {
            super(host);
            this.assetDir = 'games/horror/midnight-zombie-ward/assets';
            A().preloadFolder(this.assetDir);
            this.reset();
        }

        reset() {
            this.resetBase(3);
            this.hp = 4;
            this.shells = 6;
            this.reloadT = 0;
            this.kills = 0;
            this.targetKills = 8;
            this.p = { x: W / 2, facing: 1, rollT: 0, cd: 0, inv: 0 };
            this.zombies = [];
            this.blastT = 0;
            this.spawnT = 16;
        }

        _nextWard(st) {
            this.kills = 0;
            this.targetKills = 6 + st * 3;
            this.shells = 6;
            this.reloadT = 0;
            this.zombies = [];
        }

        update(inp, just) {
            if (this.checkEndRestart(just)) return;

            const p = this.p;
            const spd = p.rollT > 0 ? 3.8 : 1.95;
            if (inp.left) {
                p.x -= spd;
                if (!p.rollT) p.facing = -1;
            }
            if (inp.right) {
                p.x += spd;
                if (!p.rollT) p.facing = 1;
            }
            p.x = clamp(p.x, 16, W - 30);

            if (p.rollT > 0) p.rollT--;
            if (p.cd > 0) p.cd--;
            if (p.inv > 0) p.inv--;
            if (this.blastT > 0) this.blastT--;
            if (this.reloadT > 0 && --this.reloadT === 0) this.shells = 6;

            if (just.b && !p.rollT) {
                p.rollT = 16;
                p.inv = 20;
                SFX().jump();
            }
            if (just.x && p.cd === 0) {
                p.cd = 15;
                this.shells = Math.min(6, this.shells + 2);
                this.reloadT = 0;
                SFX().punch();
                for (let i = this.zombies.length - 1; i >= 0; i--) {
                    const z = this.zombies[i];
                    if (Math.abs(z.x - (p.x + p.facing * 16)) < 24) {
                        z.x += p.facing * 26;
                        if (--z.hp <= 0) this._killZombie(i);
                    }
                }
            }
            if (just.y && p.cd === 0) {
                p.cd = 28;
                const gx = clamp(p.x + p.facing * 56, 20, W - 20);
                this.fx.burst(gx, 138, '#F97316', 16, 2.5);
                SFX().boom();
                for (let i = this.zombies.length - 1; i >= 0; i--) {
                    if (Math.abs(this.zombies[i].x - gx) < 34) {
                        this._killZombie(i);
                    }
                }
            }
            if (just.a && p.cd === 0 && this.shells > 0) {
                this.shells--;
                p.cd = 14;
                this.blastT = 5;
                this.fx.shake = 5;
                SFX().boom();
                if (!this.shells) this.reloadT = 36;
                for (let i = this.zombies.length - 1; i >= 0; i--) {
                    const z = this.zombies[i];
                    const d = (z.x - p.x) * p.facing;
                    if (d > -6 && d < 86) {
                        z.hp -= d < 46 ? 2 : 1;
                        z.x += p.facing * 14;
                        if (z.hp <= 0) this._killZombie(i);
                    }
                }
            }

            if (--this.spawnT <= 0 && this.zombies.length < 6) {
                this.spawnT = Math.max(26, 40 - this.stage * 4);
                const big = Math.random() < 0.25;
                this.zombies.push({
                    x: Math.random() < 0.5 ? -12 : W + 6,
                    hp: big ? 3 : 1,
                    spd: big ? 0.58 : 0.95,
                    b: big
                });
            }

            for (const z of this.zombies) {
                z.x += Math.sign(p.x - z.x) * z.spd;
                if (p.inv === 0 && Math.abs(z.x - p.x) < 11) {
                    this.hp--;
                    p.inv = 60;
                    this.fx.shake = 8;
                    if (this.hp <= 0) {
                        this.failGame();
                        return;
                    }
                    SFX().hit();
                }
            }

            if (this.kills >= this.targetKills) {
                this.completeStageOrWin(550, (next) => this._nextWard(next));
                return;
            }

            this.fx.update();
            this.host.reportScore(this.score);
        }

        _killZombie(idx) {
            this.score += 110;
            this.kills++;
            this.fx.burst(this.zombies[idx].x + 6, 136, '#84CC16', 9, 2);
            this.zombies.splice(idx, 1);
        }

        draw(ctx, tick) {
            A().drawBg(ctx, this.assetDir, (tick % 80 < 16) ? '#230D12' : '#110D12');
            ctx.fillStyle = '#272A33';
            ctx.fillRect(0, 150, W, 30);
            ctx.fillStyle = '#E60012';
            ctx.fillRect(0, 150, W, 2);
            if (this.blastT > 0) {
                ctx.fillStyle = 'rgba(254, 240, 138, 0.5)';
                ctx.fillRect(this.p.facing > 0 ? this.p.x + 14 : this.p.x - 76, 132, 76, 10);
            }
            for (const z of this.zombies) {
                A().draw(ctx, 'zombie', z.x, z.b ? 124 : 134, z.b ? 2 : 1.5, z.x > this.p.x);
            }
            if (this.p.inv % 4 < 2) {
                A().draw(ctx, 'hero2', this.p.x, 134, 1.3, this.p.facing < 0);
            }
            this.fx.draw(ctx);
            this.host.drawHudBar(ctx, [
                `SCORE ${String(this.score).padStart(6, '0')}`,
                `WARD ${this.stage}/3 (${this.kills}/${this.targetKills})`,
                this.reloadT > 0 ? 'RELOAD..' : `AMMO ${this.shells}`,
                `HP ${'♥'.repeat(Math.max(0, this.hp))}`
            ]);
        }
    }

    registerGame('zombie', {
        cls: ZombieWardGame,
        title: 'Midnight Zombie Ward',
        genre: 'Horror',
        kw: ['zombie', 'ward']
    });
})(window);
