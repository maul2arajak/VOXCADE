@echo off
title VOXCADE Retro Store ^& MySQL Server (localhost:8000)
cd /d "%~dp0"

echo ============================================================
echo   VOXCADE - Retro Game Store ^& MySQL Database (db_voxcade_uas)
echo ============================================================
echo.

if not exist "C:\xampp\php\php.exe" (
    echo [ERROR] C:\xampp\php\php.exe tidak ditemukan.
    echo Pastikan XAMPP sudah terpasang di C:\xampp.
    pause
    exit /b 1
)

REM Cek apakah MySQL sudah punya database db_voxcade_uas (port 3306 atau 3307)
if exist "C:\xampp\mysql\bin\mysql.exe" (
    "C:\xampp\mysql\bin\mysql.exe" -u root --port=3306 -e "USE db_voxcade_uas;" >nul 2>&1
    if errorlevel 1 (
        "C:\xampp\mysql\bin\mysql.exe" -u root --port=3307 -e "USE db_voxcade_uas;" >nul 2>&1
        if errorlevel 1 (
            echo [INFO] Mengimpor database db_voxcade_uas.sql ke MySQL...
            "C:\xampp\mysql\bin\mysql.exe" -u root --port=3306 < "database\db_voxcade_uas.sql" >nul 2>&1
            if errorlevel 1 (
                "C:\xampp\mysql\bin\mysql.exe" -u root --port=3307 < "database\db_voxcade_uas.sql" >nul 2>&1
            )
        )
    )
)

set PHP_CLI_SERVER_WORKERS=4

echo [OK] Menjalankan server web di http://localhost:8000/index.php
echo [INFO] Pastikan MySQL di XAMPP Control Panel sudah berstatus START (hijau).
echo [INFO] Jangan tutup jendela ini selama bermain. Tekan Ctrl+C untuk berhenti.
echo.

start "" "http://localhost:8000/index.php"
"C:\xampp\php\php.exe" -S localhost:8000 router.php
pause
