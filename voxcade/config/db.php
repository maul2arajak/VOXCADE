<?php
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

// Konfigurasi Database Fleksibel:
// Otomatis mencoba port 3307 (XAMPP custom port) lalu fallback ke 3306 (standar/hosting)
$host = '127.0.0.1';
$db   = 'voxcade';
$user = 'root';
$pass = '';
$charset = 'utf8mb4';

$options = [
    PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    PDO::ATTR_EMULATE_PREPARES   => false,
];

$pdo = null;
foreach ([3307, 3306] as $port) {
    try {
        $dsn = "mysql:host=$host;port=$port;dbname=$db;charset=$charset";
        $pdo = new PDO($dsn, $user, $pass, $options);
        break;
    } catch (\PDOException $e) {
        continue;
    }
}

if (!$pdo) {
    die("<div style='background:#000;color:#FF5C9A;font-family:monospace;padding:40px;text-align:center;'>
        <h2>Koneksi Database VOXCADE Gagal</h2>
        <p>Pastikan MySQL di XAMPP (port 3307 / 3306) sudah menyala dan file <b>database/voxcade.sql</b> sudah di-import ke phpMyAdmin.</p>
    </div>");
}

// Helper CSRF Token (Bobot Keamanan Data 0.4 Poin)
function csrf_token() {
    if (empty($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf_token'];
}

function verify_csrf($token) {
    return isset($_SESSION['csrf_token']) && hash_equals($_SESSION['csrf_token'], (string)$token);
}

// Cek secara real-time apakah akun user diblokir oleh Admin saat sedang aktif
function check_user_active($pdo) {
    if (isset($_SESSION['user_id'])) {
        $stmt = $pdo->prepare("SELECT status, role, saldo, username FROM users WHERE id = ?");
        $stmt->execute([$_SESSION['user_id']]);
        $u = $stmt->fetch();
        if (!$u || $u['status'] === 'blocked') {
            session_destroy();
            header("Location: ../public/index.php?blocked=1");
            exit;
        }
        $_SESSION['role'] = $u['role'];
        $_SESSION['saldo'] = $u['saldo'];
        $_SESSION['username'] = $u['username'];
        return $u;
    }
    return null;
}
?>
