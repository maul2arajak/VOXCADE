<?php
require_once 'config/db.php';

$pageTitle = 'VOXCADE — Retro Game Store';
$activeNav = 'store';

$selectedCat = isset($_GET['cat']) ? trim($_GET['cat']) : '';
$searchQuery = isset($_GET['q']) ? trim($_GET['q']) : '';
$sort        = isset($_GET['sort']) ? trim($_GET['sort']) : 'newest';

$categories = $pdo->query("
    SELECT c.*, COUNT(g.game_id) AS total_games
    FROM categories c
    LEFT JOIN games g ON g.category_id = c.category_id AND g.status = 'published'
    GROUP BY c.category_id
    ORDER BY c.category_id ASC
")->fetchAll();

// Ambil 10 game unggulan lintas genre untuk Steam-Style Featured Carousel
$featuredGames = $pdo->query("
    SELECT g.*, d.studio_name, c.category_name, c.slug AS category_slug,
           COALESCE(ROUND(AVG(r.rating), 1), 4.8) AS avg_rating,
           COUNT(DISTINCT r.review_id) AS review_count
    FROM games g
    INNER JOIN developers d ON g.developer_id = d.developer_id
    INNER JOIN categories c ON g.category_id = c.category_id
    LEFT JOIN reviews r ON g.game_id = r.game_id
    WHERE g.status = 'published'
    GROUP BY g.game_id, d.studio_name, c.category_name, c.slug
    ORDER BY FIELD(g.title,
        'Super Vox Bros DX',
        'Street Dojo Fighter II',
        'VHS Tape Anomaly',
        'Crimson Moon Survivors',
        'Samurai Bushido Duel',
        'Contra Force Commando',
        'Turbo Pixel Drift',
        'Steel Tank 1990',
        'Dynablaster Maze',
        'Vox Block Stacker'
    ) DESC, g.game_id ASC
    LIMIT 10
")->fetchAll();

$sql = "
    SELECT g.*, d.studio_name, c.category_name, c.slug AS category_slug,
           COALESCE(ROUND(AVG(r.rating), 1), 0) AS avg_rating,
           COUNT(DISTINCT r.review_id) AS review_count,
           COUNT(DISTINCT t.transaction_id) AS sales_count
    FROM games g
    INNER JOIN developers d ON g.developer_id = d.developer_id
    INNER JOIN categories c ON g.category_id = c.category_id
    LEFT JOIN reviews r ON g.game_id = r.game_id
    LEFT JOIN transactions t ON g.game_id = t.game_id
    WHERE g.status = 'published'
";
$params = [];

if ($selectedCat !== '') {
    $sql .= " AND c.slug = ? ";
    $params[] = $selectedCat;
}
if ($searchQuery !== '') {
    $sql .= " AND (g.title LIKE ? OR d.studio_name LIKE ? OR c.category_name LIKE ?) ";
    $like = '%' . $searchQuery . '%';
    $params[] = $like;
    $params[] = $like;
    $params[] = $like;
}

$sql .= " GROUP BY g.game_id, d.studio_name, c.category_name, c.slug ";

switch ($sort) {
    case 'price_asc':  $sql .= " ORDER BY g.price_coins ASC "; break;
    case 'price_desc': $sql .= " ORDER BY g.price_coins DESC "; break;
    case 'rating':     $sql .= " ORDER BY avg_rating DESC, review_count DESC "; break;
    default:           $sql .= " ORDER BY g.game_id ASC "; break;
}

$stmt = $pdo->prepare($sql);
$stmt->execute($params);
$games = $stmt->fetchAll();

$ownedIds = [];
$actor = current_actor($pdo);
if ($actor && $actor['role'] === 'player') {
    $oStmt = $pdo->prepare("SELECT game_id FROM libraries WHERE user_id = ?");
    $oStmt->execute([$actor['id']]);
    $ownedIds = array_column($oStmt->fetchAll(), 'game_id');
}

require_once 'includes/header.php';
?>

<!-- BANNER UTAMA PC + STIK TERGABUNG DALAM STEAM-STYLE AUTO-SLIDING CAROUSEL -->
<?php if (!empty($featuredGames) && $selectedCat === '' && $searchQuery === ''): ?>
<section class="steam-carousel" id="featuredCarousel" aria-label="Banner Utama & Game Unggulan">
    <button type="button" class="steam-arrow prev" onclick="moveSlide(-1)" aria-label="Sebelumnya">&lsaquo;</button>
    <button type="button" class="steam-arrow next" onclick="moveSlide(1)" aria-label="Berikutnya">&rsaquo;</button>

    <!-- SLIDE 0: BANNER PERTAMA (KOLEKSI 30 GAME + ILUSTRASI PC & STIK XBOX-LAYOUT) -->
    <div class="steam-slide steam-hero-slide active" data-slide-idx="0">
        <div class="steam-slide-info" style="justify-content:center; padding:28px 34px 28px 54px;">
            <div>
                <span class="chip chip-cyan" style="margin-bottom:10px;">Super Retro Console</span>
                <h1 class="steam-slide-title" style="font-size:1.78rem; margin:6px 0 10px;">
                    Koleksi &amp; Mainkan 30 Game Retro Klasik
                </h1>
                <p style="margin:0 0 18px; color:var(--muted); font-size:0.9rem; line-height:1.5;">
                    30 game arkade, horor, fighter, shooter, dan puzzle siap dimainkan langsung di browser.
                </p>
                <div style="display:flex; gap:10px; flex-wrap:wrap;">
                    <a href="#katalog" class="btn btn-primary btn-lg">Lihat 30 Game</a>
                    <?php if ($actor && $actor['role'] === 'player'): ?>
                        <a href="library.php" class="btn btn-cyan btn-lg">Buka Koleksi</a>
                    <?php else: ?>
                        <a href="login.php?tab=player" class="btn btn-cyan btn-lg">Masuk untuk Bermain</a>
                    <?php endif; ?>
                </div>
            </div>
        </div>

        <div class="steam-hero-art" aria-hidden="true">
            <div class="hero-art-topbar">
                <span style="background:#E60012;"></span>
                <span style="background:#F2B705;"></span>
                <span style="background:#107C10;"></span>
                <span style="background:#0078D7;"></span>
            </div>
            <svg viewBox="0 0 420 220" width="100%" height="100%" style="max-height:255px; display:block;">
                <!-- Kabel Stik ke Monitor PC -->
                <path d="M188 140 C216 140, 214 78, 245 78 L245 106" fill="none" stroke="#1F232B" stroke-width="4.5" stroke-linecap="round"/>

                <!-- Monitor PC / CRT Retro -->
                <rect x="24" y="24" width="172" height="128" rx="12" fill="#CFD3DA" stroke="#8C93A0" stroke-width="3"/>
                <rect x="36" y="35" width="148" height="92" rx="5" fill="#131926"/>
                <!-- Adegan Game Platformer + Koin Dingdong di Layar PC -->
                <rect x="48" y="54" width="28" height="6" rx="2" fill="#3B4866"/>
                <circle cx="110" cy="52" r="6" fill="#F2B705"/>
                <text x="110" y="55" text-anchor="middle" font-size="8" font-weight="900" fill="#181A20" font-family="monospace">D</text>
                <rect x="86" y="68" width="16" height="16" fill="#C85A17"/>
                <rect x="103" y="68" width="16" height="16" fill="#F2B705"/>
                <rect x="120" y="68" width="16" height="16" fill="#C85A17"/>
                <!-- Karakter Retro -->
                <rect x="64" y="92" width="14" height="8" fill="#E60012"/>
                <rect x="65" y="100" width="12" height="7" fill="#FAD390"/>
                <rect x="63" y="107" width="16" height="9" fill="#0078D7"/>
                <!-- Pipa Hijau & Lantai -->
                <rect x="150" y="96" width="22" height="20" fill="#107C10"/>
                <rect x="147" y="92" width="28" height="6" fill="#16A34A"/>
                <rect x="36" y="116" width="148" height="4" fill="#16A34A"/>
                <rect x="36" y="120" width="148" height="7" fill="#232733"/>
                <!-- Indikator Warna Monitor -->
                <circle cx="44" cy="139" r="3.5" fill="#E60012"/>
                <circle cx="55" cy="139" r="3.5" fill="#F2B705"/>
                <circle cx="66" cy="139" r="3.5" fill="#107C10"/>
                <circle cx="77" cy="139" r="3.5" fill="#0078D7"/>
                <rect x="150" y="136" width="32" height="6" rx="3" fill="#8C93A0"/>

                <!-- Dek Konsol / CPU PC di Bawah Monitor -->
                <rect x="46" y="160" width="128" height="36" rx="9" fill="#E5E8EE" stroke="#0078D7" stroke-width="2.2"/>
                <rect x="66" y="172" width="88" height="12" rx="6" fill="#FFFFFF" stroke="#E60012" stroke-width="2"/>

                <!-- Stik Voxcade Controller (Layout Tombol Xbox: Y Kuning Atas, X Biru Kiri, B Merah Kanan, A Hijau Bawah) -->
                <rect x="215" y="92" width="60" height="12" rx="5" fill="#9FA6B2"/>
                <rect x="328" y="92" width="60" height="12" rx="5" fill="#9FA6B2"/>
                <rect x="200" y="98" width="202" height="92" rx="46" fill="#D5D8DF" stroke="#8C93A0" stroke-width="3"/>
                <!-- Lingkaran D-Pad Kiri -->
                <circle cx="248" cy="144" r="28" fill="#C4C8D1"/>
                <rect x="241" y="126" width="14" height="36" rx="3" fill="#2B303B"/>
                <rect x="230" y="137" width="36" height="14" rx="3" fill="#2B303B"/>
                <!-- Logo 4-Warna Xbox Diamond di Tengah Stik -->
                <circle cx="301" cy="121" r="3.3" fill="#F2B705"/>
                <circle cx="295" cy="127" r="3.3" fill="#0078D7"/>
                <circle cx="307" cy="127" r="3.3" fill="#E60012"/>
                <circle cx="301" cy="133" r="3.3" fill="#107C10"/>
                <!-- Tombol View / Menu -->
                <rect x="284" y="152" width="14" height="6" rx="3" transform="rotate(-24 284 152)" fill="#4B505C"/>
                <rect x="303" y="152" width="14" height="6" rx="3" transform="rotate(-24 303 152)" fill="#4B505C"/>
                <!-- Bezel Kanan: 4 Tombol Xbox (Y Kuning Atas, X Biru Kiri, B Merah Kanan, A Hijau Bawah) -->
                <circle cx="355" cy="144" r="33" fill="#7D8390"/>
                <!-- Y Atas Kuning -->
                <circle cx="355" cy="123" r="8.8" fill="#F2B705" stroke="#1F232B" stroke-width="1.5"/>
                <text x="355" y="126.5" text-anchor="middle" font-size="9.5" font-weight="900" fill="#181A20" font-family="sans-serif">Y</text>
                <!-- X Kiri Biru -->
                <circle cx="334" cy="144" r="8.8" fill="#0078D7" stroke="#1F232B" stroke-width="1.5"/>
                <text x="334" y="147.5" text-anchor="middle" font-size="9.5" font-weight="900" fill="#FFFFFF" font-family="sans-serif">X</text>
                <!-- B Kanan Merah -->
                <circle cx="376" cy="144" r="8.8" fill="#E60012" stroke="#1F232B" stroke-width="1.5"/>
                <text x="376" y="147.5" text-anchor="middle" font-size="9.5" font-weight="900" fill="#FFFFFF" font-family="sans-serif">B</text>
                <!-- A Bawah Hijau -->
                <circle cx="355" cy="165" r="8.8" fill="#107C10" stroke="#1F232B" stroke-width="1.5"/>
                <text x="355" y="168.5" text-anchor="middle" font-size="9.5" font-weight="900" fill="#FFFFFF" font-family="sans-serif">A</text>
            </svg>
        </div>
    </div>

    <?php foreach ($featuredGames as $idx => $fg): ?>
        <?php
            $slideIdx = $idx + 1;
            $fCover = resolve_game_cover($fg);
            $fOwned = in_array($fg['game_id'], $ownedIds, true);
        ?>
        <div class="steam-slide" data-slide-idx="<?= $slideIdx ?>">
            <a href="game.php?id=<?= (int)$fg['game_id'] ?>" class="steam-slide-media">
                <img src="<?= e($fCover) ?>" alt="<?= e($fg['title']) ?>">
            </a>
            <div class="steam-slide-info">
                <div>
                    <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
                        <span class="chip chip-cyan">Unggulan #<?= $idx + 1 ?></span>
                        <span class="chip"><?= e($fg['category_name']) ?></span>
                    </div>
                    <h2 class="steam-slide-title">
                        <a href="game.php?id=<?= (int)$fg['game_id'] ?>"><?= e($fg['title']) ?></a>
                    </h2>
                    <div style="font-size:0.84rem; color:var(--muted); margin-bottom:12px;">
                        Studio: <strong><?= e($fg['studio_name']) ?></strong>
                    </div>

                    <div class="steam-mini-previews">
                        <div class="steam-mini-box">
                            <span> Penilaian</span>
                            <strong><?= render_stars((float)$fg['avg_rating']) ?></strong>
                        </div>
                        <div class="steam-mini-box">
                            <span>Versi Rilis</span>
                            <strong>v<?= e($fg['version']) ?></strong>
                        </div>
                    </div>
                </div>

                <div>
                    <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; padding-top:12px; border-top:1px solid var(--border);">
                        <span class="price-tag <?= (int)$fg['price_coins'] === 0 ? 'free' : '' ?>" style="font-size:1.25rem;">
                            <?= format_coins((int)$fg['price_coins']) ?>
                        </span>
                        <div style="display:flex; gap:8px;">
                            <?php if ($fOwned): ?>
                                <a href="library.php" class="btn btn-cyan">Buka di Koleksi</a>
                            <?php else: ?>
                                <a href="game.php?id=<?= (int)$fg['game_id'] ?>" class="btn btn-primary">Lihat &amp; Koleksi</a>
                            <?php endif; ?>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    <?php endforeach; ?>

    <div class="steam-carousel-bar">
        <div class="steam-thumbs">
            <button type="button"
                    class="steam-thumb-btn steam-thumb-console active"
                    onclick="goToSlide(0)"
                    title="Banner Utama PC & Voxcade Controller">
                <span>PC+STIK</span>
            </button>
            <?php foreach ($featuredGames as $idx => $fg): ?>
                <button type="button"
                        class="steam-thumb-btn"
                        onclick="goToSlide(<?= $idx + 1 ?>)"
                        title="<?= e($fg['title']) ?>">
                    <img src="<?= e(resolve_game_cover($fg)) ?>" alt="<?= e($fg['title']) ?>">
                </button>
            <?php endforeach; ?>
        </div>
        <span id="slideCounter" style="font-family:var(--font-mono); font-size:0.76rem; color:var(--muted); font-weight:700;">
            1 / <?= count($featuredGames) + 1 ?>
        </span>
    </div>
</section>

<script>
(function(){
    const carousel = document.getElementById('featuredCarousel');
    if (!carousel) return;
    const slides = carousel.querySelectorAll('.steam-slide');
    const thumbs = carousel.querySelectorAll('.steam-thumb-btn');
    const counter = document.getElementById('slideCounter');
    let cur = 0;
    let timer = null;

    window.goToSlide = function(idx) {
        cur = (idx + slides.length) % slides.length;
        slides.forEach((s, i) => s.classList.toggle('active', i === cur));
        thumbs.forEach((t, i) => t.classList.toggle('active', i === cur));
        if (counter) counter.textContent = (cur + 1) + ' / ' + slides.length;
    };

    window.moveSlide = function(step) {
        window.goToSlide(cur + step);
        restartAuto();
    };

    function restartAuto() {
        if (timer) clearInterval(timer);
        timer = setInterval(() => window.goToSlide(cur + 1), 4200);
    }

    carousel.addEventListener('mouseenter', () => { if (timer) clearInterval(timer); });
    carousel.addEventListener('mouseleave', restartAuto);
    restartAuto();
})();
</script>
<?php endif; ?>

<!-- KATEGORI RINGKAS -->
<div class="section-head">
    <h2 class="section-title">Kategori</h2>
    <?php if ($selectedCat !== '' || $searchQuery !== ''): ?>
        <a href="index.php" class="btn btn-outline btn-sm">Reset</a>
    <?php endif; ?>
</div>

<section class="cat-grid">
    <?php foreach ($categories as $idx => $cat): ?>
        <?php
            $tileClass = 'cat-' . (($idx % 4) + 1);
            $isActiveCat = ($selectedCat === $cat['slug']) ? 'active-cat' : '';
        ?>
        <a href="index.php?cat=<?= urlencode($cat['slug']) ?>#katalog" class="cat-tile <?= $tileClass ?> <?= $isActiveCat ?>">
            <h3><?= e($cat['category_name']) ?></h3>
            <span class="chip"><?= (int)$cat['total_games'] ?></span>
        </a>
    <?php endforeach; ?>
</section>

<!-- KATALOG GAME -->
<div class="section-head" id="katalog">
    <h2 class="section-title">
        <?php if ($selectedCat !== ''): ?>
            <?= e(ucfirst($selectedCat)) ?>
        <?php elseif ($searchQuery !== ''): ?>
            "<?= e($searchQuery) ?>"
        <?php else: ?>
            Katalog Semua Game (<?= count($games) ?>)
        <?php endif; ?>
    </h2>

    <form method="GET" action="index.php#katalog">
        <?php if ($selectedCat !== ''): ?><input type="hidden" name="cat" value="<?= e($selectedCat) ?>"><?php endif; ?>
        <?php if ($searchQuery !== ''): ?><input type="hidden" name="q" value="<?= e($searchQuery) ?>"><?php endif; ?>
        <select name="sort" class="form-control" style="width:auto; height:34px; padding:0 10px; font-size:0.82rem; font-weight:700;" onchange="this.form.submit()">
            <option value="newest" <?= $sort === 'newest' ? 'selected' : '' ?>>Urutan Katalog</option>
            <option value="rating" <?= $sort === 'rating' ? 'selected' : '' ?>>Rating Tertinggi</option>
            <option value="price_asc" <?= $sort === 'price_asc' ? 'selected' : '' ?>>Termurah</option>
            <option value="price_desc" <?= $sort === 'price_desc' ? 'selected' : '' ?>>Termahal</option>
        </select>
    </form>
</div>

<?php if (empty($games)): ?>
    <div class="panel" style="text-align:center; padding:36px;">
        <h3 style="margin-top:0;">Game tidak ditemukan</h3>
        <a href="index.php" class="btn btn-primary">Lihat Semua Game</a>
    </div>
<?php else: ?>
    <section class="game-grid">
        <?php foreach ($games as $g): ?>
            <?php
                $isOwned = in_array($g['game_id'], $ownedIds, true);
                $coverUrl = resolve_game_cover($g);
            ?>
            <article class="game-card">
                <a href="game.php?id=<?= (int)$g['game_id'] ?>" class="game-cover-wrap">
                    <img src="<?= e($coverUrl) ?>" alt="<?= e($g['title']) ?>">
                    <span class="game-badge"><?= e($g['category_name']) ?></span>
                </a>
                <div class="game-body">
                    <h3 class="game-title">
                        <a href="game.php?id=<?= (int)$g['game_id'] ?>"><?= e($g['title']) ?></a>
                    </h3>
                    <div class="game-meta">
                        <span><?= e($g['studio_name']) ?></span>
                        <span><?= render_stars((float)$g['avg_rating']) ?></span>
                    </div>
                    <div class="game-footer">
                        <span class="price-tag <?= (int)$g['price_coins'] === 0 ? 'free' : '' ?>">
                            <?= format_coins((int)$g['price_coins']) ?>
                        </span>
                        <div style="display:flex; gap:6px;">
                            <?php if ($isOwned): ?>
                                <a href="library.php" class="btn btn-cyan btn-sm">Koleksi</a>
                            <?php else: ?>
                                <a href="game.php?id=<?= (int)$g['game_id'] ?>" class="btn btn-buy btn-sm"><?= (int)$g['price_coins'] === 0 ? 'Klaim' : 'Beli' ?></a>
                            <?php endif; ?>
                        </div>
                    </div>
                </div>
            </article>
        <?php endforeach; ?>
    </section>
<?php endif; ?>

<?php require_once 'includes/footer.php'; ?>
