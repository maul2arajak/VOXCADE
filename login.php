<?php
require_once 'config/db.php';

$tab = isset($_GET['tab']) && in_array($_GET['tab'], ['player', 'developer', 'admin'], true) ? $_GET['tab'] : 'player';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!verify_csrf($_POST['csrf_token'] ?? '')) {
        set_flash('error', 'Token keamanan tidak valid.');
        header("Location: login.php?tab=$tab");
        exit;
    }

    $role = $_POST['role'] ?? 'player';
    $identifier = trim($_POST['identifier'] ?? '');
    $password = (string)($_POST['password'] ?? '');

    if ($role === 'player') {
        $stmt = $pdo->prepare("SELECT * FROM users WHERE username = ? OR email = ? LIMIT 1");
        $stmt->execute([$identifier, $identifier]);
        $u = $stmt->fetch();
        if ($u && verify_demo_or_hash($password, $u['password_hash'])) {
            if ($u['account_status'] === 'blocked') {
                set_flash('error', 'Akun ini sedang ditangguhkan oleh moderator.');
            } else {
                $_SESSION['actor_role'] = 'player';
                $_SESSION['actor_id'] = (int)$u['user_id'];
                set_flash('success', "Selamat datang kembali, {$u['username']}!");
                header('Location: index.php');
                exit;
            }
        } else {
            set_flash('error', 'Username/Email atau kata sandi salah.');
        }
    } elseif ($role === 'developer') {
        $stmt = $pdo->prepare("SELECT * FROM developers WHERE email = ? OR studio_name = ? LIMIT 1");
        $stmt->execute([$identifier, $identifier]);
        $d = $stmt->fetch();
        if ($d && verify_demo_or_hash($password, $d['password_hash'])) {
            if ($d['status'] === 'suspended') {
                set_flash('error', 'Akun studio ini sedang ditangguhkan.');
            } else {
                $_SESSION['actor_role'] = 'developer';
                $_SESSION['actor_id'] = (int)$d['developer_id'];
                set_flash('success', "Masuk sebagai Studio: {$d['studio_name']}");
                header('Location: developer.php');
                exit;
            }
        } else {
            set_flash('error', 'Email/Studio atau kata sandi salah.');
        }
    } elseif ($role === 'admin') {
        $stmt = $pdo->prepare("SELECT * FROM admins WHERE username = ? OR email = ? LIMIT 1");
        $stmt->execute([$identifier, $identifier]);
        $a = $stmt->fetch();
        if ($a && verify_demo_or_hash($password, $a['password_hash'])) {
            $_SESSION['actor_role'] = 'admin';
            $_SESSION['actor_id'] = (int)$a['admin_id'];
            set_flash('success', "Masuk ke Panel Kurasi sebagai {$a['username']} ({$a['role_level']}).");
            header('Location: admin.php');
            exit;
        } else {
            set_flash('error', 'Username/Email atau kata sandi kurator salah.');
        }
    }

    header("Location: login.php?tab=" . urlencode($role));
    exit;
}

$pageTitle = 'Masuk Akun — VOXCADE';
$activeNav = '';
require_once 'includes/header.php';
?>

<div style="max-width:540px; margin:16px auto;">
    <div class="panel">
        <div class="section-eyebrow">Portal Akses VOXCADE</div>
        <h2 style="margin:0 0 16px; font-family:var(--font-pixel); font-size:1.22rem;">Masuk ke Akun</h2>

        <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:8px; margin-bottom:20px;">
            <a href="login.php?tab=player" class="btn btn-sm <?= $tab === 'player' ? 'btn-primary' : 'btn-outline' ?>">Player</a>
            <a href="login.php?tab=developer" class="btn btn-sm <?= $tab === 'developer' ? 'btn-primary' : 'btn-outline' ?>">Studio Dev</a>
            <a href="login.php?tab=admin" class="btn btn-sm <?= $tab === 'admin' ? 'btn-primary' : 'btn-outline' ?>">Kurator</a>
        </div>

        <form method="POST">
            <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
            <input type="hidden" name="role" value="<?= e($tab) ?>">

            <div class="form-group">
                <label>
                    <?php if ($tab === 'developer'): ?>Email atau Nama Studio
                    <?php else: ?>Username atau Email<?php endif; ?>
                </label>
                <input type="text" name="identifier" id="identifierInput" class="form-control" required
                       placeholder="<?= $tab === 'developer' ? 'dev@pixelforge.id' : ($tab === 'admin' ? 'admin_maul' : 'maulana') ?>">
            </div>

            <div class="form-group">
                <label>Password</label>
                <input type="password" name="password" id="passwordInput" class="form-control" required placeholder="••••••••">
            </div>

            <button type="submit" class="btn btn-primary btn-lg btn-block">Masuk (<?= e(strtoupper($tab)) ?>)</button>
        </form>

        <div style="margin-top:20px; padding-top:16px; border-top:1px solid var(--border); font-size:0.8rem; color:var(--soft);">
            <strong style="color:var(--teal); font-family:var(--font-mono);">AKUN DEMO (Sandi: <code>voxcade123</code>)</strong>
            <div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:10px;">
                <?php if ($tab === 'player'): ?>
                    <button type="button" class="btn btn-outline btn-sm" onclick="fillDemo('maulana')">maulana</button>
                    <button type="button" class="btn btn-outline btn-sm" onclick="fillDemo('bintang')">bintang</button>
                    <button type="button" class="btn btn-outline btn-sm" onclick="fillDemo('lintar')">lintar</button>
                <?php elseif ($tab === 'developer'): ?>
                    <button type="button" class="btn btn-outline btn-sm" onclick="fillDemo('dev@pixelforge.id')">PixelForge Indie</button>
                    <button type="button" class="btn btn-outline btn-sm" onclick="fillDemo('hello@retrowave.io')">RetroWave Labs</button>
                    <button type="button" class="btn btn-outline btn-sm" onclick="fillDemo('team@bitcraft.id')">BitCraft Nusantara</button>
                <?php else: ?>
                    <button type="button" class="btn btn-outline btn-sm" onclick="fillDemo('admin_maul')">admin_maul</button>
                    <button type="button" class="btn btn-outline btn-sm" onclick="fillDemo('kurator_sari')">kurator_sari</button>
                <?php endif; ?>
            </div>
        </div>

        <?php if ($tab === 'player'): ?>
            <p style="text-align:center; margin:18px 0 0; font-size:0.85rem; color:var(--muted);">
                Belum terdaftar? <a href="register.php" style="color:var(--amber); font-weight:700;">Buat Akun Player (+1.500 Koin Dingdong)</a>
            </p>
        <?php endif; ?>
    </div>
</div>

<script>
function fillDemo(id) {
    document.getElementById('identifierInput').value = id;
    document.getElementById('passwordInput').value = 'voxcade123';
}
</script>

<?php require_once 'includes/footer.php'; ?>
