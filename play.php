<?php
require_once 'config/db.php';

// Wajib login sebagai Player untuk masuk ke ruang Arcade
$player = require_role($pdo, 'player');

$gameId = isset($_GET['id']) ? (int)$_GET['id'] : 0;
if ($gameId <= 0) {
    // Jika klik Arcade tanpa parameter ?id, lanjutkan game terakhir yang dimainkan
    $gameId = (int)($_SESSION['last_played_game_id'] ?? ($player['last_played_game_id'] ?? 0));
}

if ($gameId <= 0) {
    set_flash('info', 'Pilih game dari Koleksi terlebih dahulu untuk mulai bermain di Arcade.');
    header('Location: library.php');
    exit;
}

$stmt = $pdo->prepare("
    SELECT g.*, d.studio_name, c.category_name, c.slug AS category_slug,
           l.library_id, l.total_playtime_mins
    FROM games g
    INNER JOIN developers d ON g.developer_id = d.developer_id
    INNER JOIN categories c ON g.category_id = c.category_id
    LEFT JOIN libraries l ON l.game_id = g.game_id AND l.user_id = ?
    WHERE g.game_id = ?
");
$stmt->execute([$player['id'], $gameId]);
$game = $stmt->fetch();

if (!$game) {
    set_flash('error', 'Game tidak ditemukan.');
    header('Location: library.php');
    exit;
}

if (!$game['library_id']) {
    if ((int)$game['price_coins'] === 0) {
        $pdo->prepare("INSERT IGNORE INTO libraries (user_id, game_id, total_playtime_mins) VALUES (?, ?, 0)")
            ->execute([$player['id'], $gameId]);
    } else {
        set_flash('error', 'Silakan beli atau masukkan game ini ke Koleksi terlebih dahulu.');
        header("Location: game.php?id=$gameId");
        exit;
    }
}

// Simpan game terakhir yang dimainkan di sesi & database MySQL
// sehingga jika keluar dari Arcade lalu klik Arcade lagi, tetap di posisi game terakhir!
$_SESSION['last_played_game_id'] = (int)$game['game_id'];
try {
    $pdo->prepare("UPDATE users SET last_played_game_id = ? WHERE user_id = ?")
        ->execute([(int)$game['game_id'], $player['id']]);
} catch (Throwable $e) {
}

$canSavePlaytime = true;
$currentPlayerName = $player['name'];
$pageTitle = $game['title'] . ' — Arcade VOXCADE';
$activeNav = 'hardware';
require_once 'includes/header.php';
?>

<div class="section-head" style="margin-top:0;">
    <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
        <h2 class="section-title" id="cabinetTitle"><?= e($game['title']) ?></h2>
        <span class="chip" id="cabinetGenre"><?= e($game['category_name']) ?></span>
        <a href="library.php" class="btn btn-outline btn-sm">Ganti Game di Koleksi</a>
    </div>

    <!-- UKURAN LAYAR -->
    <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
        <div class="size-segmented" role="group" aria-label="Ukuran Layar Game">
            <button type="button" class="size-seg-btn active" id="sizeBtn-normal" onclick="setScreenSize('normal')">Normal</button>
            <button type="button" class="size-seg-btn" id="sizeBtn-wide" onclick="setScreenSize('wide')">Lebar</button>
            <button type="button" class="size-seg-btn" id="sizeBtn-cinema" onclick="setScreenSize('cinema')">Bioskop</button>
            <button type="button" class="size-seg-btn" onclick="toggleFullscreen()" title="Layar Penuh Monitor">
                <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4"/>
                </svg>
                <span>Penuh</span>
            </button>
        </div>
    </div>
</div>

<div class="arcade-layout" id="arcadeLayout">
    <!-- KOLOM KIRI: LAYAR GAME + VOXCADE CONTROLLER + PAPAN SKOR PEMAIN -->
    <div>
        <div class="crt-cabinet">
            <!-- TOPBAR BERSIH TANPA DROPDOWN GANTI GAME -->
            <div class="crt-topbar">
                <div style="display:flex; gap:14px; align-items:center;">
                    <span>SKOR <strong id="scoreVal" style="color:var(--sfc-red);">000000</strong></span>
                    <span>REKOR SESI <strong id="bestVal" style="color:var(--cyan);">000000</strong></span>
                </div>
                <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
                    <button type="button" class="btn btn-sm" id="btnMute" onclick="toggleAudio()">Musik: ON</button>
                    <button type="button" class="btn btn-sm" id="btnScanline" onclick="toggleScanlines()">CRT: ON</button>
                    <button type="button" class="btn btn-yellow btn-sm" onclick="cabinet.restart()">Ulang</button>
                </div>
            </div>

            <div id="crtFrame" class="crt-screen-frame crt-scanlines">
                <canvas id="arcadeCanvas" width="320" height="180"></canvas>

                <!-- TOMBOL PEMBESAR VISUAL LANGSUNG DI SUDUT KANAN BAWAH LAYAR GAME -->
                <div class="screen-corner-controls">
                    <button type="button" class="screen-overlay-btn" id="cornerSizeBtn" onclick="cycleScreenSize()" title="Ubah Ukuran Layar">
                        <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2">
                            <rect x="2" y="3" width="12" height="10" rx="1"/>
                        </svg>
                        <span id="cornerSizeLabel">Perbesar</span>
                    </button>
                    <button type="button" class="screen-overlay-btn" id="cornerFsBtn" onclick="toggleFullscreen()" title="Layar Penuh">
                        <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4"/>
                        </svg>
                        <span id="cornerFsLabel">Layar Penuh</span>
                    </button>
                </div>
            </div>

            <!-- VOXCADE CONTROLLER -->
            <div class="sfc-controller-shell" aria-label="Voxcade Controller">
                <div class="dpad-recess">
                    <div class="dpad-cluster">
                        <div></div>
                        <button type="button" class="pad-btn" data-vox-btn="up">▲</button>
                        <div></div>
                        <button type="button" class="pad-btn" data-vox-btn="left">◀</button>
                        <div class="pad-center"></div>
                        <button type="button" class="pad-btn" data-vox-btn="right">▶</button>
                        <div></div>
                        <button type="button" class="pad-btn" data-vox-btn="down">▼</button>
                        <div></div>
                    </div>
                </div>

                <div class="deck-center-controls">
                    <div class="voxcade-controller-plate">
                        <div class="voxcade-controller-dots">
                            <span style="background:#107C10;"></span>
                            <span style="background:#E60012;"></span>
                            <span style="background:#0078D7;"></span>
                            <span style="background:#F2B705;"></span>
                        </div>
                        <div class="sfc-center-brand">VOXCADE CONTROLLER</div>
                    </div>
                    <div class="rubber-btns">
                        <div class="rubber-pill-wrap">
                            <button type="button" class="start-pill-btn" onclick="cabinet.restart()" title="Ulang Permainan"></button>
                            <span class="rubber-label">BACK</span>
                        </div>
                        <div class="rubber-pill-wrap">
                            <button type="button" class="start-pill-btn" data-vox-btn="start" title="Pause / Start"></button>
                            <span class="rubber-label">START</span>
                        </div>
                    </div>
                </div>

                <div class="sfc-face-bezel">
                    <button type="button" class="sfc-btn sfc-btn-y" data-vox-btn="y" title="Y">Y</button>
                    <button type="button" class="sfc-btn sfc-btn-x" data-vox-btn="x" title="X">X</button>
                    <button type="button" class="sfc-btn sfc-btn-b" data-vox-btn="b" title="B">B</button>
                    <button type="button" class="sfc-btn sfc-btn-a" data-vox-btn="a" title="A">A</button>
                </div>
            </div>
        </div>

        <!-- SATU PAPAN SKOR BERSIH DI BAWAH VIDEO GAME -->
        <section class="leaderboard-panel" aria-label="Papan Skor">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; margin-bottom:12px;">
                <h3 style="margin:0; font-size:1.05rem;">Papan Skor</h3>
                <button type="button" class="btn btn-primary btn-sm" id="btnSaveScore" onclick="submitCurrentScoreManual()">Catat Skor</button>
            </div>

            <div class="table-wrap">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th style="width:70px;">#</th>
                            <th>Pemain</th>
                            <th>Skor</th>
                            <th style="text-align:right;">Waktu</th>
                        </tr>
                    </thead>
                    <tbody id="leaderboardBody">
                        <tr><td colspan="4" style="text-align:center; color:var(--soft);">Memuat...</td></tr>
                    </tbody>
                </table>
            </div>
        </section>
    </div>

    <!-- PANEL SAMPING: PENGATURAN KONEKSI VOXCADE CONTROLLER -->
    <aside class="hw-dock">
        <div style="display:flex; justify-content:space-between; align-items:center;">
            <strong style="font-size:0.94rem;">Voxcade Controller</strong>
            <span class="hw-led standby" id="dockLed"></span>
        </div>

        <div class="hw-tabs">
            <button type="button" class="hw-tab-btn active" onclick="switchHwTab('serial', this)">Kabel USB</button>
            <button type="button" class="hw-tab-btn" onclick="switchHwTab('wireless', this)">Stik / Wi-Fi</button>
            <button type="button" class="hw-tab-btn" onclick="switchHwTab('remap', this)">Tombol</button>
        </div>

        <!-- TAB 1: USB -->
        <div id="hwTab-serial" class="hw-tab-pane">
            <div style="display:grid; grid-template-columns:1fr 1.2fr; gap:6px; margin-bottom:10px;">
                <select id="baudSelect" class="form-control" style="height:32px; padding:0 8px; font-size:0.78rem;">
                    <option value="115200" selected>115200</option>
                    <option value="9600">9600</option>
                    <option value="57600">57600</option>
                </select>
                <button type="button" id="btnConnectSerial" class="btn btn-cyan btn-sm" style="height:32px;" onclick="handleSerialConnect()">
                    Hubungkan
                </button>
            </div>

            <div class="form-group" style="margin-bottom:8px;">
                <select id="csvPresetSelect" class="form-control" style="height:32px; padding:0 8px; font-size:0.78rem;" onchange="updateCsvPreset(this.value)">
                    <option value="4btn_arcade">4-Tombol (Kiri, Kanan, A, B)</option>
                    <option value="4btn_abxy">4-Tombol Warna (A, B, X, Y)</option>
                    <option value="4btn_dpad">4-Tombol Arah (D-Pad)</option>
                </select>
            </div>

            <label style="display:flex; align-items:center; gap:7px; font-size:0.76rem; color:var(--muted); cursor:pointer; margin-bottom:10px;">
                <input type="checkbox" id="pullupToggle" onchange="togglePullup(this.checked)">
                <span>Mode Pull-Up (0 = Tekan)</span>
            </label>

            <div class="serial-monitor" id="serialLog">Siap dihubungkan...</div>
            <div style="display:flex; justify-content:space-between; align-items:center; margin-top:8px;">
                <span id="pktCounter" style="font-family:var(--font-mono); font-size:0.7rem; color:var(--soft);">0 pkt</span>
                <button type="button" class="btn btn-outline btn-sm" onclick="document.getElementById('firmwareModal').classList.add('open')">
                    Kode Controller
                </button>
            </div>
        </div>

        <!-- TAB 2: STIK USB/BLE & WI-FI -->
        <div id="hwTab-wireless" class="hw-tab-pane" style="display:none;">
            <div id="gamepadNameLabel" style="padding:10px; background:var(--sfc-inset); border-radius:var(--radius-xs); font-size:0.78rem; color:var(--muted); margin-bottom:10px;">
                Tekan tombol pada stik USB / Bluetooth untuk deteksi otomatis.
            </div>
            <div class="form-group" style="margin-bottom:0;">
                <label>Alamat Wi-Fi Controller</label>
                <div style="display:flex; gap:6px;">
                    <input type="text" id="wsUrlInput" class="form-control" value="ws://192.168.4.1:81" style="height:32px; font-size:0.78rem;">
                    <button type="button" id="btnConnectWs" class="btn btn-cyan btn-sm" style="height:32px;" onclick="handleWsConnect()">Konek</button>
                </div>
            </div>
        </div>

        <!-- TAB 3: ATUR SEMUA TOMBOL INDEPENDEN (TERMASUK A, B, X, Y) -->
        <div id="hwTab-remap" class="hw-tab-pane" style="display:none;">
            <div class="remap-grid" id="remapGrid">
                <button type="button" class="remap-btn" onclick="beginRemap('left', this)"><span>Kiri</span><strong id="bind-left">← / A</strong></button>
                <button type="button" class="remap-btn" onclick="beginRemap('right', this)"><span>Kanan</span><strong id="bind-right">→ / D</strong></button>
                <button type="button" class="remap-btn" onclick="beginRemap('up', this)"><span>Atas</span><strong id="bind-up">↑ / W</strong></button>
                <button type="button" class="remap-btn" onclick="beginRemap('down', this)"><span>Bawah</span><strong id="bind-down">↓ / S</strong></button>
                <button type="button" class="remap-btn" onclick="beginRemap('a', this)"><span style="color:#16A34A;">Tombol A</span><strong id="bind-a">SPACE/J</strong></button>
                <button type="button" class="remap-btn" onclick="beginRemap('b', this)"><span style="color:var(--sfc-red);">Tombol B</span><strong id="bind-b">SHIFT/K</strong></button>
                <button type="button" class="remap-btn" onclick="beginRemap('x', this)"><span style="color:#0078D7;">Tombol X</span><strong id="bind-x">C / U</strong></button>
                <button type="button" class="remap-btn" onclick="beginRemap('y', this)"><span style="color:var(--amber);">Tombol Y</span><strong id="bind-y">V / I</strong></button>
                <button type="button" class="remap-btn" style="grid-column:span 2;" onclick="beginRemap('start', this)"><span>Start / Pause</span><strong id="bind-start">ENTER</strong></button>
            </div>
            <button type="button" class="btn btn-outline btn-sm btn-block" style="margin-top:8px;" onclick="resetBindings()">
                Reset Default
            </button>
        </div>

        <?php if (!empty($game['game_id'])): ?>
            <hr style="border:none; border-top:1px solid var(--border); margin:14px 0;">
            <a href="game.php?id=<?= (int)$game['game_id'] ?>" class="btn btn-outline btn-sm btn-block">Detail &amp; Ulasan</a>
        <?php endif; ?>
    </aside>
</div>

<!-- MODAL KODE VOXCADE CONTROLLER (MENDUKUNG A, B, X, Y INDEPENDEN) -->
<div class="modal-backdrop" id="firmwareModal" onclick="if(event.target===this)this.classList.remove('open')">
    <div class="modal-card">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
            <strong style="font-size:1rem;">Kode Firmware Voxcade Controller (.ino)</strong>
            <button type="button" class="btn btn-sm" onclick="document.getElementById('firmwareModal').classList.remove('open')">Tutup</button>
        </div>
<pre class="sql-box" id="inoCodeBox" style="max-height:300px;">// Firmware Voxcade Controller (4 Tombol Warna Independen A, B, X, Y + Joystick)
#define PIN_LEFT   18
#define PIN_RIGHT  19
#define PIN_BTN_A  21  // Hijau  (Bawah) : Tombol A
#define PIN_BTN_B  22  // Merah  (Kanan) : Tombol B
#define PIN_BTN_X  26  // Biru   (Kiri)  : Tombol X
#define PIN_BTN_Y  27  // Kuning (Atas)  : Tombol Y
#define PIN_START  25
#define PIN_BUZZER 23

const bool USE_ANALOG_STICK = false;
#define PIN_JOY_X  34
#define PIN_JOY_Y  35

void setup() {
  Serial.begin(115200);
  pinMode(PIN_LEFT,  INPUT_PULLUP);
  pinMode(PIN_RIGHT, INPUT_PULLUP);
  pinMode(PIN_BTN_A, INPUT_PULLUP);
  pinMode(PIN_BTN_B, INPUT_PULLUP);
  pinMode(PIN_BTN_X, INPUT_PULLUP);
  pinMode(PIN_BTN_Y, INPUT_PULLUP);
  pinMode(PIN_START, INPUT_PULLUP);
  pinMode(PIN_BUZZER, OUTPUT);
}

void loop() {
  int l = !digitalRead(PIN_LEFT);
  int r = !digitalRead(PIN_RIGHT);
  int a = !digitalRead(PIN_BTN_A);
  int b = !digitalRead(PIN_BTN_B);
  int x = !digitalRead(PIN_BTN_X);
  int y = !digitalRead(PIN_BTN_Y);
  int s = !digitalRead(PIN_START);

  if (USE_ANALOG_STICK) {
    Serial.printf("JX:%d,JY:%d,A:%d,B:%d,BTN_X:%d,BTN_Y:%d,START:%d\n",
                  analogRead(PIN_JOY_X), analogRead(PIN_JOY_Y), a, b, x, y, s);
  } else {
    Serial.printf("L:%d,R:%d,A:%d,B:%d,BTN_X:%d,BTN_Y:%d,START:%d\n", l, r, a, b, x, y, s);
  }

  if (Serial.available()) {
    String cmd = Serial.readStringUntil('\n');
    cmd.trim();
    if (cmd == "COIN") { digitalWrite(PIN_BUZZER, HIGH); delay(25); digitalWrite(PIN_BUZZER, LOW); }
    else if (cmd == "HIT") { digitalWrite(PIN_BUZZER, HIGH); delay(80); digitalWrite(PIN_BUZZER, LOW); }
  }
  delay(16);
}</pre>
        <div style="text-align:right;">
            <button type="button" class="btn btn-primary btn-sm" onclick="copyInoSketch(this)">Salin Kode</button>
        </div>
    </div>
</div>

<?php
$voxGameModules = [
    // Mesin Inti Berbasis Asset Gambar PNG
    'games/engine/png-loader.js',
    'games/engine/audio-bgm.js',
    'games/engine/fx-pool.js',
    // Genre 1: Platformer (5 Folder Game + Asset PNG)
    'games/platformer/super-vox-bros/game.js',
    'games/platformer/cyber-dungeon/game.js',
    'games/platformer/kong-vines/game.js',
    'games/platformer/frost-peak-climber/game.js',
    'games/platformer/chrono-gravity-flip/game.js',
    // Genre 2: Horror (5 Folder Game + Asset PNG)
    'games/horror/haunted-manor/game.js',
    'games/horror/midnight-zombie-ward/game.js',
    'games/horror/cursed-crypt/game.js',
    'games/horror/vhs-tape-anomaly/game.js',
    'games/horror/crimson-survivors/game.js',
    // Genre 3: Fighter (4 Folder Game + Asset PNG)
    'games/fighter/street-dojo-fighter/game.js',
    'games/fighter/iron-fist-alley/game.js',
    'games/fighter/samurai-bushido-duel/game.js',
    'games/fighter/knockout-ring/game.js',
    // Genre 4: Shooter (7 Folder Game + Asset PNG)
    'games/shooter/galactic-crt-blaster/game.js',
    'games/shooter/contra-commando/game.js',
    'games/shooter/steel-tank-1990/game.js',
    'games/shooter/sky-viper-1943/game.js',
    'games/shooter/vector-meteor-storm/game.js',
    'games/shooter/moon-patrol-buggy/game.js',
    'games/shooter/deep-sea-sub-hunt/game.js',
    // Genre 5: Racing (2 Folder Game + Asset PNG)
    'games/racing/turbo-pixel-drift/game.js',
    'games/racing/excite-moto-stunt/game.js',
    // Genre 6: Arcade (6 Folder Game + Asset PNG)
    'games/arcade/neon-coin-catcher/game.js',
    'games/arcade/super-brick-breaker/game.js',
    'games/arcade/chomp-maze-84/game.js',
    'games/arcade/pixel-river-hopper/game.js',
    'games/arcade/dynablaster-maze/game.js',
    'games/arcade/cyber-ouroboros/game.js',
    // Genre 7: Puzzle (1 Folder Game + Asset PNG)
    'games/puzzle/vox-block-stacker/game.js',
    // Runner Kabinet Utama
    'games/engine/cabinet-engine.js',
];
foreach ($voxGameModules as $modPath): ?>
<script src="<?= e($modPath) ?>?v=12"></script>
<?php endforeach; ?>
<script>
const gameId = <?= (int)$game['game_id'] ?>;
const gameTitle = <?= json_encode($game['title']) ?>;
const playerName = <?= json_encode($currentPlayerName) ?>;
const canSavePlaytime = <?= $canSavePlaytime ? 'true' : 'false' ?>;
const csrfToken = <?= json_encode(csrf_token()) ?>;
const initialCart = VoxArcadeCabinet.detectCartridge(
    gameTitle,
    <?= json_encode($game['category_slug'] ?? $game['category_name']) ?>
);

let latestScore = 0;
let bestSessionScore = 0;

const cabinet = new VoxArcadeCabinet(document.getElementById('arcadeCanvas'), {
    cartridge: initialCart,
    onScore: (sc, best) => {
        latestScore = sc;
        bestSessionScore = best;
        document.getElementById('scoreVal').textContent = String(sc).padStart(6, '0');
        document.getElementById('bestVal').textContent = String(best).padStart(6, '0');
    },
    onHint: () => {},
    onGameOver: (cartId, title, finalScore) => {
        if (finalScore > 0) {
            postScoreToLeaderboard(finalScore);
        }
    }
});

// --- PAPAN SKOR BERSIH DENGAN FOTO PROFIL USER ---
function renderLeaderboardRows(rows) {
    const tbody = document.getElementById('leaderboardBody');
    if (!tbody) return;
    if (!rows || !rows.length) {
        tbody.innerHTML = '<tr><td colspan="4" style="text-align:center;color:var(--soft);">Belum ada skor.</td></tr>';
        return;
    }
    tbody.innerHTML = rows.map((r, idx) => {
        const rank = idx + 1;
        const rkClass = rank <= 3 ? 'rank-' + rank : '';
        const isMe = String(r.username || '').toLowerCase() === String(playerName || '').toLowerCase();
        const av = escapeHtml(r.avatar || 'assets/img/avatars/avatar-1.svg');
        return `<tr class="${isMe ? 'me-row' : ''}">
            <td><span class="rank-badge ${rkClass}">#${rank}</span></td>
            <td>
                <span class="user-cell-flex">
                    <img src="${av}" alt="${escapeHtml(r.username)}" class="user-avatar-sm">
                    <strong>${escapeHtml(r.username)}</strong>
                </span>
            </td>
            <td style="font-family:var(--font-mono);font-weight:800;color:var(--sfc-red);">${Number(r.score || 0).toLocaleString('id-ID')}</td>
            <td style="text-align:right;font-family:var(--font-mono);font-size:0.75rem;color:var(--soft);">${escapeHtml(r.played_at || '-')}</td>
        </tr>`;
    }).join('');
}

function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
}

async function fetchLeaderboard() {
    try {
        const url = 'api/leaderboard.php?game_id=' + encodeURIComponent(gameId) + '&title=' + encodeURIComponent(gameTitle);
        const res = await fetch(url);
        const data = await res.json();
        if (data.ok) renderLeaderboardRows(data.leaderboard);
    } catch (e) {}
}

async function postScoreToLeaderboard(scoreVal) {
    const sc = Number(scoreVal) || 0;
    if (sc <= 0) return;
    const btn = document.getElementById('btnSaveScore');
    try {
        const res = await fetch('api/leaderboard.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                game_id: gameId,
                username: playerName,
                score: sc,
                input_mode: VoxController.getConnectionSummary().mode,
                csrf_token: csrfToken
            })
        });
        const data = await res.json();
        if (data.ok) {
            renderLeaderboardRows(data.leaderboard);
            if (btn) {
                const old = btn.textContent;
                btn.textContent = 'Tersimpan!';
                setTimeout(() => { btn.textContent = old; }, 1600);
            }
        }
    } catch (e) {}
}

function submitCurrentScoreManual() {
    const sc = Math.max(latestScore, bestSessionScore);
    if (sc <= 0) return;
    postScoreToLeaderboard(sc);
}

fetchLeaderboard();

// --- Visual Multi-Level Screen Size & Fullscreen Controls ---
let currentSizeMode = 'normal';

function setScreenSize(mode) {
    currentSizeMode = mode;
    const layout = document.getElementById('arcadeLayout');
    layout.classList.remove('size-wide', 'size-cinema');
    if (mode === 'wide') layout.classList.add('size-wide');
    if (mode === 'cinema') layout.classList.add('size-cinema');

    ['normal', 'wide', 'cinema'].forEach((m) => {
        const b = document.getElementById('sizeBtn-' + m);
        if (b) b.classList.toggle('active', m === mode);
    });

    const cornerLbl = document.getElementById('cornerSizeLabel');
    if (cornerLbl) {
        cornerLbl.textContent = mode === 'normal' ? 'Perbesar' : (mode === 'wide' ? 'Bioskop' : 'Normal');
    }
    try { localStorage.setItem('vox_screen_size', mode); } catch (e) {}
}

function cycleScreenSize() {
    if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
        return;
    }
    const next = currentSizeMode === 'normal' ? 'wide' : (currentSizeMode === 'wide' ? 'cinema' : 'normal');
    setScreenSize(next);
}

try {
    const savedSize = localStorage.getItem('vox_screen_size');
    if (savedSize === 'wide' || savedSize === 'cinema') setScreenSize(savedSize);
} catch (e) {}

function toggleFullscreen() {
    const frame = document.getElementById('crtFrame');
    if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
    } else if (frame.requestFullscreen) {
        frame.requestFullscreen().catch(() => {});
    }
}

document.addEventListener('fullscreenchange', () => {
    const isFs = !!document.fullscreenElement;
    const fsLbl = document.getElementById('cornerFsLabel');
    const sizeBtn = document.getElementById('cornerSizeBtn');
    if (fsLbl) fsLbl.textContent = isFs ? 'Keluar Penuh' : 'Layar Penuh';
    if (sizeBtn) sizeBtn.style.display = isFs ? 'none' : 'inline-flex';
});

function toggleAudio() {
    const muted = cabinet.toggleMute();
    document.getElementById('btnMute').textContent = muted ? 'Musik: OFF' : 'Musik: ON';
}

function toggleScanlines() {
    const frame = document.getElementById('crtFrame');
    frame.classList.toggle('crt-scanlines');
    const on = frame.classList.contains('crt-scanlines');
    document.getElementById('btnScanline').textContent = on ? 'CRT: ON' : 'CRT: OFF';
}

document.querySelectorAll('[data-vox-btn]').forEach((btn) => {
    const act = btn.getAttribute('data-vox-btn');
    const press = (e) => { e.preventDefault(); VoxController.setTouchAction(act, true); };
    const release = (e) => { e.preventDefault(); VoxController.setTouchAction(act, false); };
    btn.addEventListener('pointerdown', press);
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointerleave', release);
    btn.addEventListener('pointercancel', release);
});

document.getElementById('pullupToggle').checked = !!VoxController.config.invertPullup;
document.getElementById('csvPresetSelect').value = VoxController.config.csvPreset || '4btn_arcade';

function switchHwTab(tab, btnEl) {
    document.querySelectorAll('.hw-tab-pane').forEach((p) => p.style.display = 'none');
    document.querySelectorAll('.hw-tab-btn').forEach((b) => b.classList.remove('active'));
    document.getElementById('hwTab-' + tab).style.display = 'block';
    btnEl.classList.add('active');
}

async function handleSerialConnect() {
    if (VoxController.serialConnected) {
        await VoxController.disconnectSerial();
        return;
    }
    try {
        const baud = Number(document.getElementById('baudSelect').value) || 115200;
        await VoxController.connectSerial(baud);
    } catch (err) {
        document.getElementById('serialLog').textContent = err.message;
    }
}

function handleWsConnect() {
    if (VoxController.wsConnected) {
        VoxController.disconnectWebSocket();
        return;
    }
    try {
        VoxController.connectWebSocket(document.getElementById('wsUrlInput').value);
    } catch (err) {
        alert(err.message);
    }
}

function togglePullup(val) {
    VoxController.config.invertPullup = !!val;
    VoxController.saveConfig();
}

function updateCsvPreset(val) {
    VoxController.config.csvPreset = val;
    VoxController.saveConfig();
}

VoxController.onTelemetry = (msg, count) => {
    const log = document.getElementById('serialLog');
    if (log) log.textContent = '> ' + msg;
    const cnt = document.getElementById('pktCounter');
    if (cnt) cnt.textContent = count + ' pkt';
};

function syncHardwareLabels(summary) {
    const led = document.getElementById('dockLed');
    if (led) led.className = 'hw-led ' + (summary.online ? 'online' : 'standby');

    const sBtn = document.getElementById('btnConnectSerial');
    if (sBtn) {
        sBtn.textContent = VoxController.serialConnected ? 'Putuskan' : 'Hubungkan';
        sBtn.className = 'btn btn-sm ' + (VoxController.serialConnected ? 'btn-danger' : 'btn-cyan');
    }

    const wBtn = document.getElementById('btnConnectWs');
    if (wBtn) {
        wBtn.textContent = VoxController.wsConnected ? 'Putus' : 'Konek';
        wBtn.className = 'btn btn-sm ' + (VoxController.wsConnected ? 'btn-danger' : 'btn-cyan');
    }

    const gpLbl = document.getElementById('gamepadNameLabel');
    if (gpLbl) {
        gpLbl.textContent = VoxController.activeGamepadName
            ? 'Terhubung: ' + VoxController.activeGamepadName
            : 'Tekan tombol pada stik USB / Bluetooth untuk deteksi otomatis.';
    }
}

VoxController.onStatusChange = syncHardwareLabels;
syncHardwareLabels(VoxController.getConnectionSummary());

function beginRemap(action, btnEl) {
    document.querySelectorAll('.remap-btn').forEach((b) => b.classList.remove('listening'));
    btnEl.classList.add('listening');
    const targetStrong = document.getElementById('bind-' + action);
    if (targetStrong) targetStrong.textContent = '...';

    VoxController.startListeningForRemap(action, (act, srcType, label) => {
        btnEl.classList.remove('listening');
        if (targetStrong) targetStrong.textContent = label;
    });
}

function resetBindings() {
    VoxController.resetConfig();
    document.getElementById('bind-left').textContent = '← / A';
    document.getElementById('bind-right').textContent = '→ / D';
    document.getElementById('bind-up').textContent = '↑ / W';
    document.getElementById('bind-down').textContent = '↓ / S';
    document.getElementById('bind-a').textContent = 'SPACE/J';
    document.getElementById('bind-b').textContent = 'SHIFT/K';
    document.getElementById('bind-x').textContent = 'C / U';
    document.getElementById('bind-y').textContent = 'V / I';
    document.getElementById('bind-start').textContent = 'ENTER';
    document.getElementById('pullupToggle').checked = false;
}

function copyInoSketch(btn) {
    const code = document.getElementById('inoCodeBox').innerText;
    navigator.clipboard.writeText(code).then(() => {
        const old = btn.textContent;
        btn.textContent = 'Tersalin!';
        setTimeout(() => btn.textContent = old, 1500);
    });
}

async function addPlaytime(mins) {
    if (!canSavePlaytime) return;
    try {
        await fetch('api/playtime.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ game_id: gameId, minutes: mins, csrf_token: csrfToken })
        });
    } catch (err) {}
}

if (canSavePlaytime) {
    setInterval(() => addPlaytime(1), 60000);
}
</script>

<?php require_once 'includes/footer.php'; ?>
