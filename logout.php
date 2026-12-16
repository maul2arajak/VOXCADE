<?php
require_once 'config/db.php';
session_destroy();
session_start();
set_flash('info', 'Anda telah keluar dari sesi.');
header('Location: index.php');
exit;
