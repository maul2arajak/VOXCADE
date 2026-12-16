/**
 * VOXCADE Pure PNG Image Asset Loader & Sprite Sheet Renderer
 * Lokasi: games/engine/png-loader.js
 * Memuat dan me-render file gambar .png asli (tanpa matriks karakter ASCII di kode JS).
 */
(function (global) {
    'use strict';

    const imgCache = {};

    function getImage(src) {
        if (imgCache[src]) return imgCache[src];
        if (typeof Image === 'undefined') {
            imgCache[src] = { complete: false, naturalWidth: 0, src };
            return imgCache[src];
        }
        const img = new Image();
        img.decoding = 'async';
        img.src = src;
        imgCache[src] = img;
        return img;
    }

    function isReady(img) {
        return !!(img && img.complete && img.naturalWidth > 0);
    }

    function preloadFolder(folderPath) {
        const files = ['bg.png', 'player.png', 'enemy.png', 'tiles.png'];
        for (const f of files) {
            getImage(`${folderPath}/${f}`);
        }
    }

    function drawPng(ctx, src, x, y, w, h, flipX = false) {
        const img = getImage(src);
        if (!isReady(img) || !ctx.drawImage) return false;
        const px = Math.round(x);
        const py = Math.round(y);
        const dw = Math.round(w || img.naturalWidth);
        const dh = Math.round(h || img.naturalHeight);
        if (flipX) {
            ctx.save();
            ctx.translate(px + dw, py);
            ctx.scale(-1, 1);
            ctx.drawImage(img, 0, 0, dw, dh);
            ctx.restore();
        } else {
            ctx.drawImage(img, px, py, dw, dh);
        }
        return true;
    }

    function drawSheetFrame(ctx, src, frameIdx, totalFrames, x, y, w, h, flipX = false) {
        const img = getImage(src);
        if (!isReady(img) || !ctx.drawImage) return false;
        const fw = Math.floor(img.naturalWidth / Math.max(1, totalFrames));
        const fh = img.naturalHeight;
        const sx = ((frameIdx % totalFrames) + totalFrames) % totalFrames * fw;
        const px = Math.round(x);
        const py = Math.round(y);
        const dw = Math.round(w || fw);
        const dh = Math.round(h || fh);
        if (flipX) {
            ctx.save();
            ctx.translate(px + dw, py);
            ctx.scale(-1, 1);
            ctx.drawImage(img, sx, 0, fw, fh, 0, 0, dw, dh);
            ctx.restore();
        } else {
            ctx.drawImage(img, sx, 0, fw, fh, px, py, dw, dh);
        }
        return true;
    }

    function drawBg(ctx, folderPath, fallbackColor = '#0E111A') {
        if (!drawPng(ctx, `${folderPath}/bg.png`, 0, 0, 320, 180, false)) {
            ctx.fillStyle = fallbackColor;
            ctx.fillRect(0, 0, 320, 180);
        }
    }

    // Render sprite .png asli dari games/engine/sprites/<name>.png
    function draw(ctx, spriteName, x, y, scale = 1.5, flipX = false) {
        const src = `games/engine/sprites/${spriteName}.png`;
        const img = getImage(src);
        const s = Math.max(1, Number(scale) || 1);
        if (isReady(img) && ctx.drawImage) {
            const dw = Math.round(img.naturalWidth * s);
            const dh = Math.round(img.naturalHeight * s);
            drawPng(ctx, src, x, y, dw, dh, flipX);
        }
    }

    function drawBrickTile(ctx, x, y, w = 16, h = 16, main = '#B45309') {
        const isSteel = main === '#CBD5E1' || main === '#64748B' || main === '#94A3B8';
        const src = isSteel ? 'games/engine/common/steel_brick.png' : 'games/engine/common/brick.png';
        if (!drawPng(ctx, src, x, y, w, h, false)) {
            ctx.fillStyle = main;
            ctx.fillRect(x | 0, y | 0, w, h);
        }
    }

    function drawQuestionTile(ctx, x, y, used = false) {
        const frame = used ? 1 : 0;
        if (!drawSheetFrame(ctx, 'games/engine/common/qblock.png', frame, 2, x, y, 16, 16, false)) {
            ctx.fillStyle = used ? '#64748B' : '#F2B705';
            ctx.fillRect(x | 0, y | 0, 16, 16);
        }
    }

    function drawCoin(ctx, x, y, tick = 0) {
        const frame = ((tick / 6) | 0) % 4;
        if (!drawSheetFrame(ctx, 'games/engine/common/coin.png', frame, 4, (x | 0) - 3, (y | 0) - 2, 14, 14, false)) {
            ctx.fillStyle = '#F2B705';
            ctx.fillRect(x | 0, y | 0, 8, 10);
        }
    }

    function drawPipe(ctx, x, y, w, h) {
        if (!drawPng(ctx, 'games/engine/common/pipe.png', x, y, w, h, false)) {
            ctx.fillStyle = '#009944';
            ctx.fillRect(x | 0, y | 0, w, h);
        }
    }

    function drawStarfield(ctx, stars) {
        for (const s of stars) {
            ctx.fillStyle = s.s > 1.2 ? '#F8FAFC' : (s.s > 0.8 ? '#94A3B8' : '#475569');
            ctx.fillRect(s.x | 0, s.y | 0, s.s > 1.3 ? 2 : 1, s.s > 1.3 ? 2 : 1);
        }
    }

    // Preload common PNG tiles & coins
    [
        'games/engine/common/brick.png',
        'games/engine/common/steel_brick.png',
        'games/engine/common/qblock.png',
        'games/engine/common/coin.png',
        'games/engine/common/pipe.png'
    ].forEach(getImage);

    global.VoxAssets = {
        getImage,
        preloadFolder,
        drawPng,
        drawSheetFrame,
        drawBg,
        draw,
        drawBrickTile,
        drawQuestionTile,
        drawCoin,
        drawPipe,
        drawStarfield
    };
})(window);
