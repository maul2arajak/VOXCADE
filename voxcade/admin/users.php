<?php
require_once '../config/db.php';

if (!isset($_SESSION['user_id']) || $_SESSION['role'] !== 'admin') {
    header("Location: ../public/index.php");
    exit;
}

check_user_active($pdo);
$msg = "";

// Proses Aksi Admin (Blokir / Buka Blokir / Tambah Saldo / Tambah & Hapus Game)
if ($_SERVER['REQUEST_METHOD'] === 'POST' && verify_csrf($_POST['csrf_token'] ?? '')) {
    if (isset($_POST['toggle_status_user_id'])) {
        $uid = (int)$_POST['toggle_status_user_id'];
        $newStatus = $_POST['new_status'] === 'blocked' ? 'blocked' : 'active';
        $pdo->prepare("UPDATE users SET status = ? WHERE id = ? AND role != 'admin'")->execute([$newStatus, $uid]);
        $msg = "Status akun user #$uid berhasil diubah menjadi " . strtoupper($newStatus) . ".";
    } elseif (isset($_POST['gift_user_id'])) {
        $uid = (int)$_POST['gift_user_id'];
        $pdo->prepare("UPDATE users SET saldo = saldo + 1000 WHERE id = ?")->execute([$uid]);
        $msg = "Berhasil menambahkan +1.000 Arcade Coin ke user #$uid.";
    } elseif (isset($_POST['add_game'])) {
        $title = trim($_POST['title']);
        $slug  = trim($_POST['slug']);
        $genre = trim($_POST['genre']);
        $price = (int)$_POST['price'];
        $cover = trim($_POST['cover']);
        $desc  = trim($_POST['description']);
        $pdo->prepare("INSERT INTO games (title, slug, genre, description, price, cover) VALUES (?, ?, ?, ?, ?, ?)")
            ->execute([$title, $slug, $genre, $desc, $price, $cover]);
        $msg = "Game '$title' berhasil ditambahkan ke katalog VOXCADE!";
    } elseif (isset($_POST['delete_game_id'])) {
        $gid = (int)$_POST['delete_game_id'];
        $pdo->prepare("DELETE FROM games WHERE id = ?")->execute([$gid]);
        $msg = "Game #$gid telah dihapus dari katalog.";
    }
}

$users = $pdo->query("SELECT * FROM users ORDER BY id ASC")->fetchAll();
$games = $pdo->query("SELECT * FROM games ORDER BY id ASC")->fetchAll();
$totalSaves = $pdo->query("SELECT COUNT(*) FROM saves")->fetchColumn();
$blockedCount = $pdo->query("SELECT COUNT(*) FROM users WHERE status = 'blocked'")->fetchColumn();
?>
<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Admin Panel - VOXCADE</title>
    <link rel="icon" type="image/png" href="../assets/img/favicon.png">
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
    <link href="../assets/css/voxcade.css" rel="stylesheet">
</head>
<body>
    <nav class="navbar navbar-expand-lg navbar-dark navbar-vox px-4 py-3">
        <a class="navbar-brand d-flex align-items-center" href="../public/dashboard.php">
            <img src="../assets/img/logo.png" alt="VOXCADE" height="44">
            <span class="badge bg-danger ms-3 pixel-font" style="font-size: 10px;">ADMIN CONTROL</span>
        </a>
        <div class="ms-auto d-flex gap-2">
            <a href="../public/dashboard.php" class="btn btn-sm btn-cyan">🏠 Lihat Store User</a>
            <a href="../public/logout.php" class="btn btn-sm btn-outline-light">Logout</a>
        </div>
    </nav>

    <div class="container py-4">
        <?php if($msg): ?>
            <div class="alert alert-success border-0 shadow-sm fw-bold"><?= htmlspecialchars($msg) ?></div>
        <?php endif; ?>

        <!-- Ringkasan Statistik -->
        <div class="row g-3 mb-4">
            <div class="col-md-3">
                <div class="card-vox p-3" style="border-color: var(--crt-cyan);">
                    <div class="small text-secondary">TOTAL AKUN USER</div>
                    <div class="h3 fw-bold mb-0" style="color: var(--crt-cyan);"><?= count($users) ?> Akun</div>
                </div>
            </div>
            <div class="col-md-3">
                <div class="card-vox p-3" style="border-color: var(--neon-pink);">
                    <div class="small text-secondary">AKUN DIBLOKIR</div>
                    <div class="h3 fw-bold mb-0" style="color: var(--neon-pink);"><?= $blockedCount ?> Blocked</div>
                </div>
            </div>
            <div class="col-md-3">
                <div class="card-vox p-3" style="border-color: var(--gold);">
                    <div class="small text-secondary">KATALOG GAME</div>
                    <div class="h3 fw-bold mb-0" style="color: var(--gold);"><?= count($games) ?> Game</div>
                </div>
            </div>
            <div class="col-md-3">
                <div class="card-vox p-3" style="border-color: var(--arcade-purple);">
                    <div class="small text-secondary">CLOUD SAVE DATA</div>
                    <div class="h3 fw-bold mb-0 text-white"><?= $totalSaves ?> Progres</div>
                </div>
            </div>
        </div>

        <!-- Tabel Manajemen & Blokir User -->
        <div class="card-vox p-4 mb-4">
            <h5 class="pixel-font mb-3" style="color: var(--crt-cyan); font-size: 14px;">MANAJEMEN AKUN USER (LIHAT AKUN, SALDO & BLOKIR USER)</h5>
            <div class="table-responsive">
                <table class="table table-dark table-hover align-middle mb-0" style="background: transparent;">
                    <thead>
                        <tr style="border-bottom: 2px solid var(--arcade-purple);">
                            <th>ID</th>
                            <th>Username</th>
                            <th>Email</th>
                            <th>Role</th>
                            <th>Saldo Coin</th>
                            <th>Status Akun</th>
                            <th>Aksi Admin (Blokir / Saldo)</th>
                        </tr>
                    </thead>
                    <tbody>
                        <?php foreach($users as $u): ?>
                        <tr>
                            <td>#<?= $u['id'] ?></td>
                            <td class="fw-bold"><?= htmlspecialchars($u['username']) ?></td>
                            <td><?= htmlspecialchars($u['email']) ?></td>
                            <td><span class="badge <?= $u['role']==='admin'?'bg-danger':'bg-secondary' ?>"><?= strtoupper($u['role']) ?></span></td>
                            <td style="color: var(--gold); font-weight: bold;">🪙 <?= number_format($u['saldo']) ?></td>
                            <td>
                                <span class="badge <?= $u['status']==='active'?'bg-success':'bg-danger' ?>">
                                    <?= strtoupper($u['status']) ?>
                                </span>
                            </td>
                            <td>
                                <?php if($u['role'] !== 'admin'): ?>
                                <div class="d-flex gap-2">
                                    <form method="POST" class="d-inline">
                                        <input type="hidden" name="csrf_token" value="<?= csrf_token() ?>">
                                        <input type="hidden" name="toggle_status_user_id" value="<?= $u['id'] ?>">
                                        <?php if($u['status'] === 'active'): ?>
                                            <input type="hidden" name="new_status" value="blocked">
                                            <button type="submit" class="btn btn-sm btn-pink" onclick="return confirm('Blokir akun <?= htmlspecialchars($u['username']) ?>?')">🚫 Blokir User</button>
                                        <?php else: ?>
                                            <input type="hidden" name="new_status" value="active">
                                            <button type="submit" class="btn btn-sm btn-cyan">✅ Buka Blokir</button>
                                        <?php endif; ?>
                                    </form>
                                    <form method="POST" class="d-inline">
                                        <input type="hidden" name="csrf_token" value="<?= csrf_token() ?>">
                                        <input type="hidden" name="gift_user_id" value="<?= $u['id'] ?>">
                                        <button type="submit" class="btn btn-sm btn-purple">+1000 Coin</button>
                                    </form>
                                </div>
                                <?php else: ?>
                                    <span class="text-secondary small">Admin Utama (Protected)</span>
                                <?php endif; ?>
                            </td>
                        </tr>
                        <?php endforeach; ?>
                    </tbody>
                </table>
            </div>
        </div>

        <!-- Kelola Game (CRUD) -->
        <div class="row g-4">
            <div class="col-md-5">
                <div class="card-vox p-4">
                    <h6 class="pixel-font mb-3" style="color: var(--neon-pink); font-size: 12px;">+ TAMBAH GAME KE KATALOG</h6>
                    <form method="POST">
                        <input type="hidden" name="csrf_token" value="<?= csrf_token() ?>">
                        <div class="mb-2">
                            <label class="small text-secondary">Judul Game</label>
                            <input type="text" name="title" class="form-control form-control-vox" required>
                        </div>
                        <div class="row g-2 mb-2">
                            <div class="col-6">
                                <label class="small text-secondary">Genre</label>
                                <input type="text" name="genre" class="form-control form-control-vox" value="Platformer" required>
                            </div>
                            <div class="col-6">
                                <label class="small text-secondary">Harga (Coin)</label>
                                <input type="number" name="price" class="form-control form-control-vox" value="0" required>
                            </div>
                        </div>
                        <div class="mb-2">
                            <label class="small text-secondary">Engine Game</label>
                            <select name="slug" class="form-select form-control-vox">
                                <option value="super-vox-bros">Super Vox Bros Engine (Platformer)</option>
                                <option value="pixel-catcher">Neon Coin Catcher Engine (Arcade)</option>
                                <option value="galactic-blaster">Galactic Blaster Engine (Shooter)</option>
                            </select>
                        </div>
                        <div class="mb-2">
                            <label class="small text-secondary">Cover Gambar</label>
                            <select name="cover" class="form-select form-control-vox">
                                <option value="../assets/img/cover-mario.png">cover-mario.png</option>
                                <option value="../assets/img/cover-catcher.png">cover-catcher.png</option>
                                <option value="../assets/img/cover-shooter.png">cover-shooter.png</option>
                            </select>
                        </div>
                        <div class="mb-3">
                            <label class="small text-secondary">Deskripsi</label>
                            <textarea name="description" class="form-control form-control-vox" rows="2" required></textarea>
                        </div>
                        <button type="submit" name="add_game" class="btn btn-cyan w-100">Simpan Game Baru</button>
                    </form>
                </div>
            </div>
            <div class="col-md-7">
                <div class="card-vox p-4">
                    <h6 class="pixel-font mb-3" style="color: var(--crt-cyan); font-size: 12px;">DAFTAR GAME DI KATALOG</h6>
                    <div class="table-responsive">
                        <table class="table table-dark align-middle mb-0" style="background: transparent;">
                            <thead>
                                <tr>
                                    <th>Judul</th>
                                    <th>Genre</th>
                                    <th>Harga</th>
                                    <th>Aksi</th>
                                </tr>
                            </thead>
                            <tbody>
                                <?php foreach($games as $g): ?>
                                <tr>
                                    <td class="fw-bold"><?= htmlspecialchars($g['title']) ?></td>
                                    <td><span class="badge" style="background: var(--arcade-purple);"><?= htmlspecialchars($g['genre']) ?></span></td>
                                    <td style="color: var(--gold);"><?= $g['price'] == 0 ? 'GRATIS' : $g['price'].' Coin' ?></td>
                                    <td>
                                        <form method="POST" class="d-inline">
                                            <input type="hidden" name="csrf_token" value="<?= csrf_token() ?>">
                                            <input type="hidden" name="delete_game_id" value="<?= $g['id'] ?>">
                                            <button type="submit" class="btn btn-sm btn-outline-danger" onclick="return confirm('Hapus game ini?')">Hapus</button>
                                        </form>
                                    </td>
                                </tr>
                                <?php endforeach; ?>
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    </div>
</body>
</html>
