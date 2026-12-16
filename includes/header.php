<?php
if (!headers_sent()) {
    header('Content-Type: text/html; charset=UTF-8');
    header('Content-Disposition: inline');
    header('X-Content-Type-Options: nosniff');
}
if (!isset($pageTitle)) $pageTitle = 'VOXCADE — Retro Game Store';
if (!isset($activeNav)) $activeNav = 'store';
$actor = current_actor($pdo);
$flash = get_flash();
$searchVal = isset($_GET['q']) ? trim($_GET['q']) : '';
?>
<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?= e($pageTitle) ?></title>
    <link rel="icon" type="image/svg+xml" href="assets/img/favicon.svg?v=5">
    <link rel="alternate icon" type="image/png" href="assets/img/favicon.png?v=5">
    <script>
    (function(){
        try {
            var t = localStorage.getItem('vox_theme');
            if (t === 'dark') document.documentElement.setAttribute('data-theme', 'dark');
        } catch (e) {}
    })();

    function applyThemeState(next) {
        var html = document.documentElement;
        if (next === 'dark') html.setAttribute('data-theme', 'dark');
        else html.removeAttribute('data-theme');
        try { localStorage.setItem('vox_theme', next); } catch (e) {}
        syncVoxThemeBtn();
    }

    function toggleVoxTheme(ev) {
        var html = document.documentElement;
        var next = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        var x = ev && ev.clientX ? ev.clientX : window.innerWidth - 120;
        var y = ev && ev.clientY ? ev.clientY : 28;
        var maxR = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

        if (document.startViewTransition && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            html.classList.add('theme-transitioning');
            var vt = document.startViewTransition(function() {
                applyThemeState(next);
            });
            vt.ready.then(function() {
                document.documentElement.animate(
                    {
                        clipPath: [
                            'circle(0px at ' + x + 'px ' + y + 'px)',
                            'circle(' + maxR + 'px at ' + x + 'px ' + y + 'px)'
                        ]
                    },
                    {
                        duration: 520,
                        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
                        pseudoElement: '::view-transition-new(root)'
                    }
                );
            }).finally(function() {
                setTimeout(function(){ html.classList.remove('theme-transitioning'); }, 550);
            });
        } else {
            html.classList.add('theme-fade-fallback');
            applyThemeState(next);
            setTimeout(function(){ html.classList.remove('theme-fade-fallback'); }, 350);
        }
    }

    function syncVoxThemeBtn() {
        var btn = document.getElementById('themeToggleBtn');
        if (!btn) return;
        var isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        btn.innerHTML = isDark
            ? '<svg class="theme-ico sun" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#F5C000" stroke-width="2.4"><circle cx="12" cy="12" r="5"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg><span>Terang</span>'
            : '<svg class="theme-ico moon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg><span>Gelap</span>';
    }
    document.addEventListener('DOMContentLoaded', syncVoxThemeBtn);

    // Guard Navigasi Anti-Download (.htm): memastikan klik tombol Main/Coba/Beli/Game
    // SELALU membuka halaman di browser (bahkan jika tombol Alt tidak sengaja tertahan setelah Alt+Tab).
    document.addEventListener('click', function(ev) {
        if (ev.button !== 0 || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
        var link = ev.target && ev.target.closest ? ev.target.closest('a[href]') : null;
        if (!link) return;
        if (link.hasAttribute('download')) link.removeAttribute('download');
        if (link.target && link.target !== '_self') return;
        var rawHref = link.getAttribute('href') || '';
        if (!rawHref || rawHref.charAt(0) === '#' || rawHref.indexOf('javascript:') === 0) return;
        try {
            var dest = new URL(link.href, window.location.href);
            if (dest.origin !== window.location.origin) return;
            if (dest.pathname === window.location.pathname && dest.search === window.location.search && dest.hash) return;
            ev.preventDefault();
            window.location.assign(dest.href);
        } catch (err) {}
    }, true);
    </script>
    <link rel="stylesheet" href="assets/css/store.css?v=12">
    <script src="controller/voxcade-controller.js?v=12"></script>
</head>
<body>
<div class="sfc-color-bar"></div>
<header class="site-header">
    <div class="header-top">
        <div class="container header-top-inner">
            <a href="index.php" class="brand">
                <span class="brand-mark" aria-hidden="true">
                    <svg width="22" height="22" viewBox="0 0 24 24">
                        <circle cx="12" cy="5.5" r="3.6" fill="#F2B705"/>
                        <circle cx="5.5" cy="12" r="3.6" fill="#0078D7"/>
                        <circle cx="18.5" cy="12" r="3.6" fill="#E60012"/>
                        <circle cx="12" cy="18.5" r="3.6" fill="#107C10"/>
                    </svg>
                </span>
                <span class="brand-title">VOX<span class="accent">CADE</span></span>
            </a>

            <div class="actor-bar">
                <button type="button" id="themeToggleBtn" class="theme-toggle-btn" onclick="toggleVoxTheme(event)" title="Ganti Mode Terang / Mode Gelap">
                    <span>Gelap</span>
                </button>

                <?php if ($actor && $actor['role'] === 'player'): ?>
                    <a href="profile.php" class="wallet-pill" title="Saldo Koin Dingdong">
                        <span class="coin-glyph">D</span>
                        <span><?= number_format((int)$actor['coin_balance'], 0, ',', '.') ?> Dingdong</span>
                    </a>
                    <a href="profile.php" class="nav-avatar-pill" title="Profil Saya">
                        <img src="<?= e($actor['avatar']) ?>" alt="<?= e($actor['name']) ?>" class="nav-avatar-img">
                        <span><?= e($actor['name']) ?></span>
                    </a>
                    <a href="logout.php" class="btn btn-danger btn-sm">Keluar</a>
                <?php elseif ($actor && $actor['role'] === 'developer'): ?>
                    <span class="wallet-pill">
                        <strong><?= e($actor['name']) ?></strong> &middot; <?= number_format((int)$actor['royalty_balance'], 0, ',', '.') ?> Dingdong
                    </span>
                    <a href="developer.php" class="btn btn-primary btn-sm">Studio</a>
                    <a href="logout.php" class="btn btn-danger btn-sm">Keluar</a>
                <?php elseif ($actor && $actor['role'] === 'admin'): ?>
                    <span class="wallet-pill">
                        <strong><?= e($actor['name']) ?></strong>
                    </span>
                    <a href="admin.php" class="btn btn-primary btn-sm">Admin</a>
                    <a href="logout.php" class="btn btn-danger btn-sm">Keluar</a>
                <?php else: ?>
                    <a href="login.php" class="btn btn-outline btn-sm">Masuk</a>
                    <a href="register.php" class="btn btn-primary btn-sm">Daftar</a>
                <?php endif; ?>
            </div>
        </div>
    </div>

    <div class="header-nav">
        <div class="container header-nav-inner">
            <nav class="nav-pills">
                <a href="index.php" class="nav-link <?= $activeNav === 'store' ? 'active' : '' ?>">Toko</a>
                <a href="library.php" class="nav-link <?= $activeNav === 'library' ? 'active' : '' ?>">Koleksi</a>
                <a href="profile.php" class="nav-link <?= $activeNav === 'profile' ? 'active' : '' ?>">Profil</a>
                <?php if ($actor && $actor['role'] === 'player'): ?>
                    <?php
                        $lastGameId = (int)($_SESSION['last_played_game_id'] ?? ($actor['last_played_game_id'] ?? 0));
                        $arcadeHref = $lastGameId > 0 ? "play.php?id={$lastGameId}" : "library.php";
                    ?>
                    <a href="<?= e($arcadeHref) ?>" class="nav-link hw-pill <?= $activeNav === 'hardware' ? 'active' : '' ?>" title="<?= $lastGameId > 0 ? 'Lanjutkan game terakhir di Arcade' : 'Pilih game dari Koleksi untuk bermain di Arcade' ?>">Arcade</a>
                <?php else: ?>
                    <span class="nav-link hw-pill nav-disabled" aria-disabled="true" title="Masuk sebagai Player terlebih dahulu untuk membuka Arcade">Arcade</span>
                <?php endif; ?>
                <a href="developer.php" class="nav-link <?= $activeNav === 'developer' ? 'active' : '' ?>">Studio</a>
                <a href="admin.php" class="nav-link <?= $activeNav === 'admin' ? 'active' : '' ?>">Admin</a>
            </nav>

            <form action="index.php" method="GET" class="search-box">
                <input type="text" name="q" placeholder="Cari game..." value="<?= e($searchVal) ?>">
                <button type="submit">Cari</button>
            </form>
        </div>
    </div>
</header>

<main class="main-content">
    <div class="container">
        <?php if ($flash): ?>
            <div class="alert alert-<?= e($flash['type']) ?>">
                <?= e($flash['message']) ?>
            </div>
        <?php endif; ?>
