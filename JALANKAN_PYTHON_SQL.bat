@echo off
title VOXCADE - Python + MySQL SQL Client (db_voxcade_uas)
color 0B
echo ======================================================================
echo   VOXCADE STORE - PYTHON + MYSQL RELATIONAL SQL (db_voxcade_uas)
echo   Pastikan MySQL di XAMPP sudah berstatus START sebelum menjalankan!
echo ======================================================================
echo.

cd /d "%~dp0"
if exist "C:\Python315\python.exe" (
    "C:\Python315\python.exe" "python_sql\voxcade_mysql.py"
) else (
    python "python_sql\voxcade_mysql.py"
)

echo.
pause
