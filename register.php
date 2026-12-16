<?php
require_once 'config/db.php';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!verify_csrf($_POST['csrf_token'] ?? '')) {
        set_flash('error', 'Token keamanan tidak valid.');
        header('Location: register.php');
        exit;
    }

    $username = trim($_POST['username'] ?? '');
    $email    = trim($_POST['email'] ?? '');
    $password = (string)($_POST['password'] ?? '');

    if ($username === '' || $email === '' || strlen($password) < 4) {
        set_flash('error', 'Lengkapi username, email, dan password minimal 4 karakter.');
        header('Location: register.php');
        exit;
    }

    try {
        $pdo->beginTransaction();

        $hash = password_hash($password, PASSWORD_BCRYPT);
        $stmt = $pdo->prepare("INSERT INTO users (username, email, password_hash, account_status) VALUES (?, ?, ?, 'active')");
        $stmt->execute([$username, $email, $hash]);
        $newUserId = (int)$pdo->lastInsertId();

        $wStmt = $pdo->prepare("INSERT INTO user_wallets (user_id, coin_balance, vip_tier, last_topup_at) VALUES (?, 1500, 'silver', NOW())");
        $wStmt->execute([$newUserId]);

        $pdo->commit();

        $_SESSION['actor_role'] = 'player';
        $_SESSION['actor_id'] = $newUserId;
        set_flash('success', "Selamat datang, $username! Dompet Koin Dingdong Anda telah aktif dengan saldo awal 1.500 Dingdong.");
        header('Location: profile.php');
        exit;
    } catch (Throwable $ex) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        set_flash('error', 'Pendaftaran gagal (username atau email sudah terdaftar): ' . $ex->getMessage());
        header('Location: register.php');
        exit;
    }
}

$pageTitle = 'Daftar Player Baru — VOXCADE';
$activeNav = '';
require_once 'includes/header.php';
?>

<div style="max-width:520px; margin:16px auto;">
    <div class="panel">
        <h2 style="margin:0 0 8px; font-size:1.25rem;">Daftar Akun Baru</h2>
        <p style="color:var(--soft); font-size:0.85rem; margin-top:0;">
            Bonus saldo awal <strong>1.500 Dingdong</strong> langsung aktif.
        </p>

        <form method="POST">
            <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
            <div class="form-group">
                <label>Username</label>
                <input type="text" name="username" class="form-control" required placeholder="Contoh: arkade_99">
            </div>
            <div class="form-group">
                <label>Alamat Email</label>
                <input type="email" name="email" class="form-control" required placeholder="nama@voxcade.com">
            </div>
            <div class="form-group">
                <label>Password</label>
                <input type="password" name="password" class="form-control" required minlength="4" placeholder="Minimal 4 karakter">
            </div>
            <button type="submit" class="btn btn-primary btn-lg btn-block">Daftar &amp; Aktifkan 1.500 Koin Dingdong</button>
        </form>

        <p style="text-align:center; margin:16px 0 0; font-size:0.85rem; color:var(--muted);">
            Sudah punya akun? <a href="login.php?tab=player" style="color:var(--amber); font-weight:700;">Masuk di sini</a>
        </p>
    </div>
</div>

<?php require_once 'includes/footer.php'; ?>
