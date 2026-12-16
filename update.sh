#!/bin/bash

# Target folder program Anda
TARGET_DIR="/m/basis data akhir/VOXCADE_Store_BasisData_v2/voxcade_store"

echo "==============================================="
echo " PROSES UPDATE PROGRAM VOXCADE KE GITHUB"
echo "==============================================="

# Pindah ke folder target
cd "$TARGET_DIR" || { echo "Gagal masuk ke folder target!"; exit 1; }

# Inisialisasi jika belum ada git
if [ ! -d ".git" ]; then
    git init
    echo "✔ Git diinisialisasi baru"
fi

# Set remote origin ke repo GitHub Anda
git remote remove origin 2>/dev/null
git remote add origin https://github.com/maul2arajak/VOXCADE.git
echo "✔ Remote origin diatur ke maul2arajak/VOXCADE"

# Set branch ke main
git branch -M main

# Masukkan semua file baru
echo "➡ Memproses file program baru..."
git add .

# Commit perubahan
git commit -m "Replace old program with new version"

# Force push ke GitHub (menghapus yang lama & memasang yang baru)
echo "⚡ Mengunggah program baru dan menimpa yang lama di GitHub..."
git push -u origin main --force

echo "==============================================="
echo " SELESAI! Program baru sudah terpasang di GitHub"
echo "==============================================="