<?php
require_once '../config/db.php';

if (!isset($_SESSION['user_id'])) {
    header("Location: index.php");
    exit;
}

$currentUser = check_user_active($pdo);
$user_id = (int)$_SESSION['user_id'];
$game_id = isset($_GET['id']) ? (int)$_GET['id'] : 1;

// Pastikan game ada
$stmt = $pdo->prepare("SELECT * FROM games WHERE id = ?");
$stmt->execute([$game_id]);
$game = $stmt->fetch();
if (!$game) {
    header("Location: dashboard.php");
    exit;
}

// Auto-grant jika gratis dan belum ada di library
$chk = $pdo->prepare("SELECT id FROM library WHERE user_id = ? AND game_id = ?");
$chk->execute([$user_id, $game_id]);
if (!$chk->fetch() && $game['price'] == 0) {
    $pdo->prepare("INSERT INTO library (user_id, game_id) VALUES (?, ?)")->execute([$user_id, $game_id]);
}

// Tambah Ulasan / Review
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['submit_review'])) {
    if (verify_csrf($_POST['csrf_token'] ?? '')) {
        $rating = max(1, min(5, (int)$_POST['rating']));
        $comment = trim($_POST['comment']);
        if ($comment !== '') {
            $pdo->prepare("INSERT INTO reviews (user_id, game_id, rating, comment) VALUES (?, ?, ?, ?)")
                ->execute([$user_id, $game_id, $rating, $comment]);
            header("Location: play.php?id=$game_id");
            exit;
        }
    }
}

// Ambil Save Data terakhir
$sStmt = $pdo->prepare("SELECT save_data, high_score FROM saves WHERE user_id = ? AND game_id = ?");
$sStmt->execute([$user_id, $game_id]);
$savedRow = $sStmt->fetch();
$savedJson = $savedRow ? $savedRow['save_data'] : 'null';

// Ambil Top 5 Leaderboard
$lbStmt = $pdo->prepare("
    SELECT u.username, s.high_score, s.updated_at 
    FROM saves s JOIN users u ON u.id = s.user_id 
    WHERE s.game_id = ? ORDER BY s.high_score DESC LIMIT 5
");
$lbStmt->execute([$game_id]);
$leaderboard = $lbStmt->fetchAll();

// Ambil Daftar Review
$revStmt = $pdo->prepare("
    SELECT r.*, u.username FROM reviews r 
    JOIN users u ON u.id = r.user_id 
    WHERE r.game_id = ? ORDER BY r.created_at DESC LIMIT 8
");
$revStmt->execute([$game_id]);
$reviews = $revStmt->fetchAll();
?>
<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Play <?= htmlspecialchars($game['title']) ?> - VOXCADE</title>
    <link rel="icon" type="image/png" href="../assets/img/favicon.png">
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
    <link href="../assets/css/voxcade.css" rel="stylesheet">
    <style>
        canvas {
            background: #100e26;
            border: 3px solid var(--crt-cyan);
            border-radius: 8px;
            display: block;
            width: 100%;
            max-width: 800px;
            height: auto;
            image-rendering: pixelated;
        }
    </style>
</head>
<body>
    <!-- Top Bar -->
    <nav class="navbar navbar-dark navbar-vox px-4 py-2">
        <a href="dashboard.php" class="btn btn-sm btn-outline-info">← Store & Library</a>
        <span class="pixel-font text-white" style="font-size: 13px;"><?= htmlspecialchars($game['title']) ?></span>
        <div class="d-flex align-items-center gap-2">
            <span id="bleBadge" class="badge bg-secondary">BLE Gamepad: Menunggu Input</span>
            <button id="usbSerialBtn" class="btn btn-sm btn-purple" title="Gunakan jika ESP32 dicolok kabel USB CP2102">🔌 Hubungkan USB ESP32</button>
        </div>
    </nav>

    <div class="container py-4">
        <div class="row g-4">
            <!-- Kolom Kiri: Layar CRT Game Canvas -->
            <div class="col-lg-8">
                <div class="crt-monitor-box">
                    <canvas id="gameCanvas" width="800" height="440"></canvas>
                    
                    <div class="d-flex flex-wrap justify-content-between align-items-center mt-3 px-1 gap-2">
                        <div class="small text-secondary">
                            <span style="color: var(--crt-cyan);">Keyboard:</span> <b>A / D / Panah</b> (Kiri/Kanan), <b>W / Spasi</b> (Lompat), <b>Shift / J</b> (Dash/Tembak)
                        </div>
                        <div class="d-flex gap-2">
                            <button id="muteBtn" class="btn btn-sm btn-outline-light">🔊 8-Bit Audio: ON</button>
                            <button id="saveBtn" class="btn btn-sm btn-cyan">💾 Simpan Skor ke Cloud</button>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Kolom Kanan: Monitor 4 Tombol ESP32 ("maul gamepad") & Leaderboard -->
            <div class="col-lg-4">
                <div class="card-vox p-3 mb-4">
                    <div class="d-flex justify-content-between align-items-center mb-2">
                        <h6 class="pixel-font mb-0" style="color: var(--crt-cyan); font-size: 11px;">ESP32 4-BUTTON MONITOR</h6>
                        <span class="badge" style="background: var(--arcade-purple);">maul gamepad</span>
                    </div>
                    <p class="small text-secondary mb-3" style="font-size: 12px;">
                        Otomatis memetakan ke-4 pin push button ESP32 kamu (baik lewat Bluetooth <code>BleGamepad</code> maupun kabel USB <code>CP2102</code>):
                    </p>
                    <div class="d-grid gap-2">
                        <div id="padBtn0" class="esp-pad-indicator d-flex justify-content-between align-items-center">
                            <span><b>PIN 12</b> (BUTTON_1 / Idx 0)</span>
                            <span class="badge bg-dark">◀ GERAK KIRI</span>
                        </div>
                        <div id="padBtn1" class="esp-pad-indicator d-flex justify-content-between align-items-center">
                            <span><b>PIN 14</b> (BUTTON_2 / Idx 1)</span>
                            <span class="badge bg-dark">▶ GERAK KANAN</span>
                        </div>
                        <div id="padBtn2" class="esp-pad-indicator d-flex justify-content-between align-items-center">
                            <span><b>PIN 27</b> (BUTTON_4 / Idx 3)</span>
                            <span class="badge bg-dark">▲ LOMPAT (JUMP)</span>
                        </div>
                        <div id="padBtn3" class="esp-pad-indicator d-flex justify-content-between align-items-center">
                            <span><b>PIN 26</b> (BUTTON_5 / Idx 4)</span>
                            <span class="badge bg-dark">⚡ DASH / ACTION</span>
                        </div>
                    </div>
                </div>

                <!-- Top Leaderboard -->
                <div class="card-vox p-3">
                    <h6 class="pixel-font mb-3" style="color: var(--gold); font-size: 11px;">🏆 TOP 5 LEADERBOARD</h6>
                    <ul class="list-group list-group-flush">
                        <?php foreach($leaderboard as $idx => $lb): ?>
                        <li class="list-group-item bg-transparent text-light border-secondary d-flex justify-content-between px-0 py-2">
                            <span>#<?= $idx + 1 ?> <b><?= htmlspecialchars($lb['username']) ?></b></span>
                            <span class="fw-bold" style="color: var(--crt-cyan);"><?= number_format($lb['high_score']) ?> PTS</span>
                        </li>
                        <?php endforeach; ?>
                        <?php if(empty($leaderboard)): ?>
                        <li class="list-group-item bg-transparent text-secondary border-0 px-0">Belum ada skor tercatat. Jadilah yang pertama!</li>
                        <?php endif; ?>
                    </ul>
                </div>
            </div>
        </div>

        <!-- Bagian Review & Komentar Pemain -->
        <div class="card-vox p-4 mt-4">
            <div class="row g-4">
                <div class="col-md-5">
                    <h6 class="pixel-font mb-3" style="color: var(--neon-pink); font-size: 12px;">BERI RATING & ULASAN</h6>
                    <form method="POST">
                        <input type="hidden" name="csrf_token" value="<?= csrf_token() ?>">
                        <div class="mb-2">
                            <label class="small text-secondary">Rating Bintang</label>
                            <select name="rating" class="form-select form-control-vox">
                                <option value="5">★★★★★ (5/5 Sempurna)</option>
                                <option value="4">★★★★☆ (4/5 Sangat Seru)</option>
                                <option value="3">★★★☆☆ (3/5 Bagus)</option>
                                <option value="2">★★☆☆☆ (2/5 Cukup)</option>
                                <option value="1">★☆☆☆☆ (1/5 Kurang)</option>
                            </select>
                        </div>
                        <div class="mb-3">
                            <label class="small text-secondary">Komentar Kamu</label>
                            <textarea name="comment" class="form-control form-control-vox" rows="2" placeholder="Tulis pengalaman bermain dengan kontroler ESP32..." required></textarea>
                        </div>
                        <button type="submit" name="submit_review" class="btn btn-pink w-100">+ Kirim Ulasan</button>
                    </form>
                </div>
                <div class="col-md-7">
                    <h6 class="pixel-font mb-3" style="color: var(--crt-cyan); font-size: 12px;">ULASAN KOMUNITAS VOXCADE</h6>
                    <div style="max-height: 210px; overflow-y: auto;">
                        <?php foreach($reviews as $rv): ?>
                        <div class="p-2 mb-2 rounded" style="background: #17152B; border-left: 3px solid var(--crt-cyan);">
                            <div class="d-flex justify-content-between small">
                                <strong class="text-white"><?= htmlspecialchars($rv['username']) ?></strong>
                                <span style="color: var(--gold);"><?= str_repeat('★', (int)$rv['rating']) ?></span>
                            </div>
                            <div class="small text-light mt-1"><?= htmlspecialchars($rv['comment']) ?></div>
                        </div>
                        <?php endforeach; ?>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <script>
        const GAME_ID = <?= $game_id ?>;
        const GAME_SLUG = <?= json_encode($game['slug']) ?>;
        const SAVED_STATE = <?= $savedJson ?>;

        const canvas = document.getElementById('gameCanvas');
        const ctx = canvas.getContext('2d');
        const bleBadge = document.getElementById('bleBadge');

        // =====================================================================
        // 8-BIT CHIPTUNE WEB AUDIO SYNTHESIZER (Tanpa File MP3 Eksternal)
        // =====================================================================
        let audioEnabled = true;
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        let actx = null;

        function playTone(freq, type, duration, slideFreq = null) {
            if (!audioEnabled) return;
            try {
                if (!actx) actx = new AudioCtx();
                const osc = actx.createOscillator();
                const gain = actx.createGain();
                osc.type = type;
                osc.frequency.setValueAtTime(freq, actx.currentTime);
                if (slideFreq) {
                    osc.frequency.exponentialRampToValueAtTime(slideFreq, actx.currentTime + duration);
                }
                gain.gain.setValueAtTime(0.12, actx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + duration);
                osc.connect(gain);
                gain.connect(actx.destination);
                osc.start();
                osc.stop(actx.currentTime + duration);
            } catch(e) {}
        }

        const sfx = {
            jump: () => playTone(180, 'square', 0.18, 520),
            coin: () => { playTone(987, 'square', 0.08); setTimeout(() => playTone(1318, 'square', 0.22), 70); },
            stomp: () => playTone(400, 'triangle', 0.15, 110),
            clear: () => { [523, 659, 783, 1046].forEach((f, i) => setTimeout(() => playTone(f, 'square', 0.16), i * 110)); },
            hurt: () => playTone(220, 'sawtooth', 0.3, 70)
        };

        document.getElementById('muteBtn').onclick = function() {
            audioEnabled = !audioEnabled;
            this.innerText = audioEnabled ? '🔊 8-Bit Audio: ON' : '🔇 8-Bit Audio: OFF';
        };

        // =====================================================================
        // DUAL-MODE ESP32 CONTROLLER: BLE GAMEPAD ("maul gamepad") + USB SERIAL
        // =====================================================================
        let gamepadIndex = null;
        let keys = {};
        let usbButtons = [false, false, false, false]; // Pin 12, 14, 27, 26 via USB Serial

        window.addEventListener('keydown', e => {
            if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key)) e.preventDefault();
            keys[e.key.toLowerCase()] = true;
        });
        window.addEventListener('keyup', e => keys[e.key.toLowerCase()] = false);

        window.addEventListener('gamepadconnected', e => {
            gamepadIndex = e.gamepad.index;
            bleBadge.innerText = `🎮 BLE Connected: ${e.gamepad.id.substring(0, 22)}`;
            bleBadge.className = 'badge bg-success';
        });

        window.addEventListener('gamepaddisconnected', () => {
            gamepadIndex = null;
            bleBadge.innerText = 'BLE Gamepad: Terputus';
            bleBadge.className = 'badge bg-danger';
        });

        // Dukungan Kabel USB Langsung (Web Serial API untuk CP2102 ESP32)
        document.getElementById('usbSerialBtn').addEventListener('click', async () => {
            if (!('serial' in navigator)) {
                alert('Browser ini belum mendukung Web Serial API. Gunakan Google Chrome atau Microsoft Edge.');
                return;
            }
            try {
                const port = await navigator.serial.requestPort();
                await port.open({ baudRate: 115200 });
                document.getElementById('usbSerialBtn').innerText = '✅ USB ESP32 Aktif';
                document.getElementById('usbSerialBtn').className = 'btn btn-sm btn-success';

                const decoder = new TextDecoderStream();
                port.readable.pipeTo(decoder.writable);
                const reader = decoder.readable.getReader();
                let buffer = '';
                while (true) {
                    const { value, done } = await reader.read();
                    if (done) break;
                    buffer += value;
                    let lines = buffer.split('\n');
                    buffer = lines.pop();
                    for (let line of lines) {
                        line = line.trim();
                        // Format dari ESP32 Serial: "B:1,0,1,0" (Pin 12, 14, 27, 26)
                        if (line.startsWith('B:')) {
                            const parts = line.substring(2).split(',');
                            if (parts.length >= 4) {
                                usbButtons = parts.map(v => v === '1');
                            }
                        }
                    }
                }
            } catch (err) {
                console.log('Serial dibatalkan:', err);
            }
        });

        // Pembacaan Input Terpadu (ESP32 4 Tombol + Gamepad Standar + Keyboard)
        function getInputs() {
            let left  = keys['arrowleft'] || keys['a'] || usbButtons[0];
            let right = keys['arrowright'] || keys['d'] || usbButtons[1];
            let jump  = keys['arrowup'] || keys['w'] || keys[' '] || usbButtons[2];
            let dash  = keys['shift'] || keys['j'] || keys['z'] || usbButtons[3];

            // Scan semua gamepad jika sudah ditekan
            const pads = navigator.getGamepads ? navigator.getGamepads() : [];
            const gp = (gamepadIndex !== null && pads[gamepadIndex]) ? pads[gamepadIndex] : pads[0];

            if (gp) {
                if (gamepadIndex === null) {
                    gamepadIndex = gp.index;
                    bleBadge.innerText = `🎮 BLE Connected: ${gp.id.substring(0, 22)}`;
                    bleBadge.className = 'badge bg-success';
                }
                // Pemetaan Spesifik Sketch "maul gamepad":
                // BUTTON_PIN1 (GPIO 12) -> BUTTON_1 -> gp.buttons[0] (Kiri)
                // BUTTON_PIN2 (GPIO 14) -> BUTTON_2 -> gp.buttons[1] (Kanan)
                // BUTTON_PIN3 (GPIO 27) -> BUTTON_4 -> gp.buttons[3] (Lompat)
                // BUTTON_PIN4 (GPIO 26) -> BUTTON_5 -> gp.buttons[4] (Dash / Action)
                if (gp.buttons[0]?.pressed || gp.buttons[14]?.pressed || (gp.axes[0] && gp.axes[0] < -0.3)) left = true;
                if (gp.buttons[1]?.pressed || gp.buttons[15]?.pressed || (gp.axes[0] && gp.axes[0] > 0.3))  right = true;
                if (gp.buttons[3]?.pressed || gp.buttons[2]?.pressed || gp.buttons[12]?.pressed)             jump = true;
                if (gp.buttons[4]?.pressed || gp.buttons[5]?.pressed)                                        dash = true;
            }

            // Update Visual Indicator 4 Tombol di Panel Kanan
            document.getElementById('padBtn0').classList.toggle('active', !!left);
            document.getElementById('padBtn1').classList.toggle('active', !!right);
            document.getElementById('padBtn2').classList.toggle('active', !!jump);
            document.getElementById('padBtn3').classList.toggle('active', !!dash);

            return { left, right, jump, dash };
        }

        function saveProgress(stateObj) {
            fetch('../api/save.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ game_id: GAME_ID, state: stateObj })
            })
            .then(r => r.json())
            .then(d => {
                if (d.success) {
                    const b = document.getElementById('saveBtn');
                    b.innerText = '✅ Tersimpan di Cloud!';
                    setTimeout(() => b.innerText = '💾 Simpan Skor ke Cloud', 1800);
                }
            }).catch(() => {});
        }

        // =====================================================================
        // ENGINE 1: SUPER VOX BROS DX (Mario Bros Custom Pixel Platformer)
        // =====================================================================
        if (GAME_SLUG === 'super-vox-bros') {
            let score = SAVED_STATE?.score || 0;
            let coinsCount = SAVED_STATE?.coins || 0;
            let stage = SAVED_STATE?.level || 1;
            let lives = 3;
            let gameOver = false;
            let stageClear = false;

            const gravity = 0.58;
            const player = { x: 70, y: 260, w: 30, h: 40, vx: 0, vy: 0, grounded: false, facing: 1 };
            let particles = [];
            let cameraX = 0;

            let platforms = [];
            let mysteryBlocks = [];
            let coins = [];
            let enemies = [];
            let flagX = 2450;

            function buildStage(lvl) {
                player.x = 70; player.y = 260; player.vx = 0; player.vy = 0;
                cameraX = 0; gameOver = false; stageClear = false;

                platforms = [
                    { x: 0, y: 380, w: 560, h: 60, type: 'ground' },
                    { x: 640, y: 380, w: 520, h: 60, type: 'ground' },
                    { x: 1240, y: 380, w: 620, h: 60, type: 'ground' },
                    { x: 1940, y: 380, w: 720, h: 60, type: 'ground' },
                    // Bricks & Pipes
                    { x: 420, y: 305, w: 54, h: 75, type: 'pipe' },
                    { x: 980, y: 290, w: 54, h: 90, type: 'pipe' },
                    { x: 1680, y: 290, w: 54, h: 90, type: 'pipe' },
                    { x: 740, y: 255, w: 140, h: 26, type: 'brick' },
                    { x: 1350, y: 245, w: 160, h: 26, type: 'brick' },
                    { x: 1560, y: 175, w: 130, h: 26, type: 'brick' }
                ];

                mysteryBlocks = [
                    { x: 210, y: 250, w: 36, h: 36, used: false, bounce: 0 },
                    { x: 248, y: 250, w: 36, h: 36, used: false, bounce: 0 },
                    { x: 286, y: 250, w: 36, h: 36, used: false, bounce: 0 },
                    { x: 790, y: 155, w: 36, h: 36, used: false, bounce: 0 },
                    { x: 1410, y: 145, w: 36, h: 36, used: false, bounce: 0 }
                ];

                coins = [
                    { x: 435, y: 255, taken: false }, { x: 765, y: 215, taken: false },
                    { x: 815, y: 215, taken: false }, { x: 1380, y: 205, taken: false },
                    { x: 1440, y: 205, taken: false }, { x: 1600, y: 135, taken: false },
                    { x: 2050, y: 330, taken: false }, { x: 2100, y: 330, taken: false }
                ];

                const spd = 1.5 + (lvl * 0.35);
                enemies = [
                    { x: 340, y: 348, w: 32, h: 32, vx: -spd, minX: 160, maxX: 390, alive: true },
                    { x: 860, y: 348, w: 32, h: 32, vx: -spd, minX: 660, maxX: 950, alive: true },
                    { x: 1520, y: 348, w: 32, h: 32, vx: -spd, minX: 1270, maxX: 1650, alive: true },
                    { x: 2200, y: 348, w: 32, h: 32, vx: -spd, minX: 1970, maxX: 2360, alive: true }
                ];
            }

            buildStage(stage);
            document.getElementById('saveBtn').onclick = () => saveProgress({ score, coins: coinsCount, level: stage });
            setInterval(() => saveProgress({ score, coins: coinsCount, level: stage }), 15000);

            function spawnParticles(px, py, color) {
                for (let i = 0; i < 8; i++) {
                    particles.push({
                        x: px, y: py,
                        vx: (Math.random() - 0.5) * 6,
                        vy: (Math.random() - 0.8) * 6,
                        life: 22, color
                    });
                }
            }

            function update() {
                const inp = getInputs();

                if (gameOver && inp.jump) {
                    lives = 3; score = 0; buildStage(1); return;
                }
                if (stageClear && inp.jump) {
                    stage++; buildStage(stage); return;
                }
                if (gameOver || stageClear) return;

                const moveSpeed = inp.dash ? 6.4 : 4.3;
                if (inp.left) { player.vx = -moveSpeed; player.facing = -1; }
                else if (inp.right) { player.vx = moveSpeed; player.facing = 1; }
                else { player.vx *= 0.75; }

                if (inp.jump && player.grounded) {
                    player.vy = -12.4;
                    player.grounded = false;
                    sfx.jump();
                    spawnParticles(player.x + 15, player.y + 38, '#36D6D0');
                }

                player.vy += gravity;
                player.x += player.vx;
                player.y += player.vy;
                if (player.x < 0) player.x = 0;

                player.grounded = false;

                // Cek tabrakan dengan platform & pipa
                const allSolids = [...platforms, ...mysteryBlocks];
                for (let p of allSolids) {
                    if (player.x < p.x + p.w && player.x + player.w > p.x &&
                        player.y < p.y + p.h && player.y + player.h > p.y) {
                        // Mendarat dari atas
                        if (player.vy > 0 && player.y + player.h - player.vy <= p.y + 14) {
                            player.y = p.y - player.h;
                            player.vy = 0;
                            player.grounded = true;
                        }
                        // Menyundul Mystery Block (?) dari bawah
                        else if (player.vy < 0 && player.y - player.vy >= p.y + p.h - 14) {
                            player.y = p.y + p.h;
                            player.vy = 1.5;
                            if (p.used === false) {
                                p.used = true;
                                p.bounce = 8;
                                score += 200;
                                coinsCount++;
                                sfx.coin();
                                spawnParticles(p.x + 18, p.y, '#FFD700');
                            }
                        }
                    }
                }

                // Jatuh ke jurang
                if (player.y > canvas.height + 60) {
                    lives--;
                    sfx.hurt();
                    if (lives <= 0) gameOver = true;
                    else { player.x = 70; player.y = 220; player.vy = 0; cameraX = 0; }
                }

                // Ambil koin
                for (let c of coins) {
                    if (!c.taken && player.x < c.x + 20 && player.x + player.w > c.x &&
                        player.y < c.y + 20 && player.y + player.h > c.y) {
                        c.taken = true;
                        score += 100;
                        coinsCount++;
                        sfx.coin();
                        spawnParticles(c.x + 10, c.y + 10, '#FFD700');
                    }
                }

                // Musuh
                for (let en of enemies) {
                    if (!en.alive) continue;
                    en.x += en.vx;
                    if (en.x < en.minX || en.x > en.maxX) en.vx *= -1;

                    if (player.x < en.x + en.w && player.x + player.w > en.x &&
                        player.y < en.y + en.h && player.y + player.h > en.y) {
                        if (player.vy > 0 && player.y + player.h - player.vy <= en.y + 16) {
                            en.alive = false;
                            player.vy = -9.5;
                            score += 300;
                            sfx.stomp();
                            spawnParticles(en.x + 16, en.y + 16, '#FF5C9A');
                        } else {
                            lives--;
                            sfx.hurt();
                            if (lives <= 0) gameOver = true;
                            else { player.x = Math.max(40, player.x - 120); player.vy = -7; }
                        }
                    }
                }

                // Sentuh Bendera Finish
                if (player.x + player.w >= flagX) {
                    stageClear = true;
                    score += 1000;
                    sfx.clear();
                    saveProgress({ score, coins: coinsCount, level: stage + 1 });
                }

                // Update partikel
                particles.forEach(pt => { pt.x += pt.vx; pt.y += pt.vy; pt.life--; });
                particles = particles.filter(pt => pt.life > 0);
                mysteryBlocks.forEach(mb => { if (mb.bounce > 0) mb.bounce -= 1; });

                cameraX = Math.max(0, player.x - 260);
            }

            function draw() {
                ctx.fillStyle = '#121026';
                ctx.fillRect(0, 0, canvas.width, canvas.height);

                // Parallax gunung retro
                ctx.fillStyle = '#1d193b';
                for (let i = 0; i < 6; i++) {
                    let mx = i * 420 - (cameraX * 0.3);
                    ctx.beginPath();
                    ctx.moveTo(mx, 380);
                    ctx.lineTo(mx + 180, 170);
                    ctx.lineTo(mx + 360, 380);
                    ctx.fill();
                }

                ctx.save();
                ctx.translate(-cameraX, 0);

                // Gambar Platform & Pipa
                for (let p of platforms) {
                    if (p.type === 'pipe') {
                        ctx.fillStyle = '#2ed573';
                        ctx.fillRect(p.x, p.y, p.w, p.h);
                        ctx.fillStyle = '#7bed9f';
                        ctx.fillRect(p.x - 4, p.y, p.w + 8, 16);
                    } else if (p.type === 'brick') {
                        ctx.fillStyle = '#FF5C9A';
                        ctx.fillRect(p.x, p.y, p.w, p.h);
                        ctx.strokeStyle = '#17152B';
                        ctx.strokeRect(p.x, p.y, p.w, p.h);
                    } else {
                        ctx.fillStyle = '#7652D6';
                        ctx.fillRect(p.x, p.y, p.w, p.h);
                        ctx.fillStyle = '#36D6D0';
                        ctx.fillRect(p.x, p.y, p.w, 7);
                    }
                }

                // Gambar Mystery Blocks (?)
                for (let mb of mysteryBlocks) {
                    let by = mb.y - mb.bounce;
                    ctx.fillStyle = mb.used ? '#57606f' : '#FFD700';
                    ctx.fillRect(mb.x, by, mb.w, mb.h);
                    ctx.strokeStyle = '#000';
                    ctx.lineWidth = 2;
                    ctx.strokeRect(mb.x, by, mb.w, mb.h);
                    if (!mb.used) {
                        ctx.fillStyle = '#000';
                        ctx.font = 'bold 20px monospace';
                        ctx.fillText('?', mb.x + 11, by + 25);
                    }
                }

                // Koin
                for (let c of coins) {
                    if (!c.taken) {
                        ctx.fillStyle = '#FFD700';
                        ctx.beginPath();
                        ctx.arc(c.x + 10, c.y + 10, 10, 0, Math.PI * 2);
                        ctx.fill();
                        ctx.strokeStyle = '#fff';
                        ctx.stroke();
                    }
                }

                // Musuh
                for (let en of enemies) {
                    if (!en.alive) continue;
                    ctx.fillStyle = '#ff4757';
                    ctx.fillRect(en.x, en.y, en.w, en.h);
                    ctx.fillStyle = '#fff';
                    ctx.fillRect(en.x + 5, en.y + 7, 7, 7);
                    ctx.fillRect(en.x + 20, en.y + 7, 7, 7);
                }

                // Tiang Bendera Finish
                ctx.fillStyle = '#fff';
                ctx.fillRect(flagX, 130, 8, 250);
                ctx.fillStyle = '#FF5C9A';
                ctx.beginPath();
                ctx.moveTo(flagX + 8, 130);
                ctx.lineTo(flagX + 58, 155);
                ctx.lineTo(flagX + 8, 180);
                ctx.fill();

                // Karakter Super Vox Hero
                ctx.fillStyle = '#FF5C9A'; // Topi
                ctx.fillRect(player.x + 2, player.y, 26, 8);
                ctx.fillStyle = '#ffdbac'; // Wajah
                ctx.fillRect(player.x + 5, player.y + 8, 20, 12);
                ctx.fillStyle = '#36D6D0'; // Baju
                ctx.fillRect(player.x + 3, player.y + 20, 24, 14);
                ctx.fillStyle = '#FFD700'; // Sepatu
                ctx.fillRect(player.x + 3, player.y + 34, 9, 6);
                ctx.fillRect(player.x + 18, player.y + 34, 9, 6);

                // Partikel
                for (let pt of particles) {
                    ctx.fillStyle = pt.color;
                    ctx.fillRect(pt.x, pt.y, 5, 5);
                }

                ctx.restore();

                // HUD Atas
                ctx.fillStyle = '#FFD700';
                ctx.font = 'bold 16px monospace';
                ctx.fillText(`SCORE: ${String(score).padStart(5, '0')}   COINS: ${coinsCount}   STAGE: 1-${stage}   LIVES: ${'❤️'.repeat(lives)}`, 20, 30);

                if (gameOver || stageClear) {
                    ctx.fillStyle = 'rgba(0, 0, 0, 0.82)';
                    ctx.fillRect(0, 0, canvas.width, canvas.height);
                    ctx.fillStyle = stageClear ? '#36D6D0' : '#FF5C9A';
                    ctx.font = 'bold 34px monospace';
                    ctx.fillText(stageClear ? 'STAGE CLEAR! +1000 PTS' : 'GAME OVER', stageClear ? 185 : 300, 200);
                    ctx.fillStyle = '#fff';
                    ctx.font = '16px monospace';
                    ctx.fillText('Tekan Tombol LOMPAT (PIN 27 / Spasi) untuk Lanjut', 175, 245);
                }
            }

            function loop() { update(); draw(); requestAnimationFrame(loop); }
            loop();
        }
        // =====================================================================
        // ENGINE 2: NEON COIN CATCHER & GALACTIC BLASTER
        // =====================================================================
        else {
            let score = SAVED_STATE?.score || 0;
            let px = 350;
            let items = [{ x: 200, y: 0, s: 3.5 }, { x: 520, y: -140, s: 4.2 }];
            let bullets = [];
            let cooldown = 0;

            document.getElementById('saveBtn').onclick = () => saveProgress({ score });
            setInterval(() => saveProgress({ score }), 15000);

            function update() {
                const inp = getInputs();
                const spd = inp.dash ? 10 : 6.5;
                if (inp.left) px -= spd;
                if (inp.right) px += spd;
                px = Math.max(10, Math.min(canvas.width - 90, px));

                if (cooldown > 0) cooldown--;
                if ((inp.jump || inp.dash) && cooldown === 0 && GAME_SLUG === 'galactic-blaster') {
                    bullets.push({ x: px + 36, y: canvas.height - 45 });
                    sfx.jump();
                    cooldown = 14;
                }

                bullets.forEach(b => b.y -= 9);
                bullets = bullets.filter(b => b.y > -20);

                for (let it of items) {
                    it.y += it.s;
                    if (it.y > canvas.height) {
                        it.y = -20;
                        it.x = Math.random() * (canvas.width - 40);
                    }
                    // Tangkapan paddle
                    if (it.y + 26 >= canvas.height - 35 && it.x + 26 >= px && it.x <= px + 80) {
                        score += 50;
                        sfx.coin();
                        it.y = -30;
                        it.x = Math.random() * (canvas.width - 40);
                    }
                    // Tertembak laser
                    for (let b of bullets) {
                        if (b.x > it.x - 10 && b.x < it.x + 36 && b.y < it.y + 30 && b.y > it.y) {
                            score += 100;
                            sfx.stomp();
                            it.y = -40;
                            it.x = Math.random() * (canvas.width - 40);
                            b.y = -100;
                        }
                    }
                }
            }

            function draw() {
                ctx.fillStyle = '#090814';
                ctx.fillRect(0, 0, canvas.width, canvas.height);

                ctx.fillStyle = '#36D6D0';
                ctx.fillRect(px, canvas.height - 32, 80, 18);

                ctx.fillStyle = '#FFD700';
                bullets.forEach(b => ctx.fillRect(b.x, b.y, 6, 16));

                ctx.fillStyle = '#FF5C9A';
                items.forEach(it => ctx.fillRect(it.x, it.y, 28, 28));

                ctx.fillStyle = '#FFD700';
                ctx.font = 'bold 18px monospace';
                ctx.fillText(`SCORE: ${score}`, 20, 32);
            }

            function loop() { update(); draw(); requestAnimationFrame(loop); }
            loop();
        }
    </script>
</body>
</html>
