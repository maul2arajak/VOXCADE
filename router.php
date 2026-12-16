<?php
/**
 * Router Resmi PHP Built-in Web Server untuk VOXCADE Store (localhost:8000)
 * Memastikan seluruh halaman .php dirender sebagai HTML inline (TIDAK pernah ter-download sebagai file .htm)
 * dan seluruh file asset statis (.png, .svg, .css, .js) dikirim dengan MIME Type yang tepat.
 */

$uri = urldecode(parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/');
$docRoot = __DIR__;
$filePath = realpath($docRoot . $uri);

if ($uri !== '/' && $filePath && str_starts_with($filePath, realpath($docRoot)) && is_file($filePath)) {
    $ext = strtolower(pathinfo($filePath, PATHINFO_EXTENSION));
    $staticMimes = [
        'css'  => 'text/css; charset=UTF-8',
        'js'   => 'application/javascript; charset=UTF-8',
        'png'  => 'image/png',
        'svg'  => 'image/svg+xml',
        'jpg'  => 'image/jpeg',
        'jpeg' => 'image/jpeg',
        'gif'  => 'image/gif',
        'webp' => 'image/webp',
        'ico'  => 'image/x-icon',
        'json' => 'application/json; charset=UTF-8',
        'woff' => 'font/woff',
        'woff2'=> 'font/woff2',
    ];

    if (isset($staticMimes[$ext])) {
        header('Content-Type: ' . $staticMimes[$ext]);
        header('Content-Disposition: inline');
        header('Cache-Control: public, max-age=3600');
        readfile($filePath);
        return true;
    }

    if ($ext === 'php') {
        chdir(dirname($filePath));
        require $filePath;
        return true;
    }

    return false;
}

if ($uri === '/' || $uri === '') {
    chdir($docRoot);
    require $docRoot . '/index.php';
    return true;
}

http_response_code(404);
header('Content-Type: text/html; charset=UTF-8');
header('Content-Disposition: inline');
echo "<!DOCTYPE html><html lang='id'><head><meta charset='UTF-8'><title>404 — VOXCADE</title></head><body style='background:#14161D;color:#F4F5F7;font-family:system-ui,sans-serif;padding:40px;text-align:center;'><h2>Halaman tidak ditemukan</h2><p><a href='/index.php' style='color:#38BDF8;'>Kembali ke Toko VOXCADE</a></p></body></html>";
return true;
