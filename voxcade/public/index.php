<?php
require_once '../config/db.php';

if (isset($_SESSION['user_id'])) {
    header("Location: dashboard.php");
    exit;
}

$error = isset($_GET['blocked']) ? "AKSES DITOLAK: Akun Anda telah diblokir oleh Admin VOXCADE." : "";
$success = "";

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!verify_csrf($_POST['csrf_token'] ?? '')) {
        $error = "Token keamanan CSRF tidak valid. Silakan muat ulang halaman.";
    } elseif (isset($_POST['register'])) {
        $username = trim($_POST['username']);
        $email    = trim($_POST['email']);
        $password = password_hash($_POST['password'], PASSWORD_DEFAULT);

        try {
            $stmt = $pdo->prepare("INSERT INTO users (username, email, password, saldo) VALUES (?, ?, ?, 1500)");
            $stmt->execute([$username, $email, $password]);
            $success = "Registrasi berhasil! Bonus 1.500 Arcade Coin telah ditambahkan. Silakan Login.";
        } catch (PDOException $e) {
            $error = "Email tersebut sudah terdaftar!";
        }
    } elseif (isset($_POST['login'])) {
        $email    = trim($_POST['email']);
        $password = $_POST['password'];

        $stmt = $pdo->prepare("SELECT * FROM users WHERE email = ?");
        $stmt->execute([$email]);
        $user = $stmt->fetch();

        if ($user && password_verify($password, $user['password'])) {
            if ($user['status'] === 'blocked') {
                $error = "AKSES DITOLAK: Akun Anda sedang diblokir oleh Administrator.";
            } else {
                session_regenerate_id(true);
                $_SESSION['user_id']  = $user['id'];
                $_SESSION['username'] = $user['username'];
                $_SESSION['role']     = $user['role'];
                $_SESSION['saldo']    = $user['saldo'];

                header("Location: " . ($user['role'] === 'admin' ? "../admin/users.php" : "dashboard.php"));
                exit;
            }
        } else {
            $error = "Email atau password salah!";
        }
    }
}
?>
<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>VOXCADE - Where Retro Lives Forever</title>
    <link rel="icon" type="image/png" href="../assets/img/favicon.png">
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
    <link href="../assets/css/voxcade.css" rel="stylesheet">
</head>
<body class="d-flex align-items-center py-5">
    <div class="container">
        <div class="row justify-content-center">
            <div class="col-md-6 col-lg-5">
                <div class="text-center mb-4">
                    <img src="../assets/img/logo.png" alt="VOXCADE" class="img-fluid mb-2" style="max-height: 95px;">
                </div>

                <?php if($error): ?>
                    <div class="alert alert-danger border-0 shadow-sm"><?= htmlspecialchars($error) ?></div>
                <?php endif; ?>
                <?php if($success): ?>
                    <div class="alert alert-success border-0 shadow-sm"><?= htmlspecialchars($success) ?></div>
                <?php endif; ?>

                <div class="card-vox p-4">
                    <ul class="nav nav-pills nav-fill mb-4" role="tablist">
                        <li class="nav-item">
                            <button class="nav-link active fw-bold" data-bs-toggle="tab" data-bs-target="#loginTab">LOGIN PLAYER</button>
                        </li>
                        <li class="nav-item">
                            <button class="nav-link fw-bold text-light" data-bs-toggle="tab" data-bs-target="#registerTab">REGISTER BARU</button>
                        </li>
                    </ul>

                    <div class="tab-content">
                        <div class="tab-pane fade show active" id="loginTab">
                            <form method="POST">
                                <input type="hidden" name="csrf_token" value="<?= csrf_token() ?>">
                                <div class="mb-3">
                                    <label class="small text-secondary mb-1">EMAIL AKUN</label>
                                    <input type="email" name="email" class="form-control form-control-vox" placeholder="maulana@voxcade.com" required>
                                </div>
                                <div class="mb-4">
                                    <label class="small text-secondary mb-1">PASSWORD</label>
                                    <input type="password" name="password" class="form-control form-control-vox" placeholder="••••••••" required>
                                </div>
                                <button type="submit" name="login" class="btn btn-cyan w-100 py-2 pixel-font" style="font-size: 12px;">INSERT COIN (LOGIN)</button>
                            </form>
                            <div class="mt-4 p-3 rounded" style="background: #17152B; border: 1px dashed var(--arcade-purple); font-size: 13px;">
                                <div class="fw-bold" style="color: var(--crt-cyan);">Akun Demo Pengujian Dosen:</div>
                                <div>• <b>Admin:</b> <code>admin@voxcade.com</code> / <code>password</code></div>
                                <div>• <b>Player:</b> <code>maulana@voxcade.com</code> / <code>password</code></div>
                                <div>• <b>User Diblokir:</b> <code>blocked@voxcade.com</code> / <code>password</code></div>
                            </div>
                        </div>

                        <div class="tab-pane fade" id="registerTab">
                            <form method="POST">
                                <input type="hidden" name="csrf_token" value="<?= csrf_token() ?>">
                                <div class="mb-3">
                                    <label class="small text-secondary mb-1">USERNAME ARCADE</label>
                                    <input type="text" name="username" class="form-control form-control-vox" placeholder="MaulanaPixel" required>
                                </div>
                                <div class="mb-3">
                                    <label class="small text-secondary mb-1">EMAIL</label>
                                    <input type="email" name="email" class="form-control form-control-vox" required>
                                </div>
                                <div class="mb-4">
                                    <label class="small text-secondary mb-1">PASSWORD</label>
                                    <input type="password" name="password" class="form-control form-control-vox" minlength="6" required>
                                </div>
                                <button type="submit" name="register" class="btn btn-pink w-100 py-2 pixel-font" style="font-size: 12px;">DAFTAR (+1500 KOIN GRATIS)</button>
                            </form>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>
    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/js/bootstrap.bundle.min.js"></script>
</body>
</html>
