[readme_md (1).md](https://github.com/user-attachments/files/35751781/readme_md.1.md)
# 🕹️ VOXCADE — Where Retro Lives Forever

> **Open-Source Retro Web Arcade & Digital Game Store Platform**

**VOXCADE** is a *Steam*-inspired digital game distribution platform focused on preserving, publishing, and playing browser-based retro games (*Web Arcade*). Built with **Native PHP (PDO)**, **MySQL**, and **HTML5 Canvas**, it combines a full virtual storefront economy with instant in-browser gameplay, cloud auto-saving, and community features.

This project is open to indie game developers, web engineers, and retro gaming enthusiasts interested in building or extending lightweight web-based game stores and browser arcades.

## 🎨 Visual Identity & Color Palette

VOXCADE embraces a high-contrast 1990s arcade cabinet aesthetic:

| Color Name | Hex Code | Visual Role |
| :--- | :--- | :--- |
| **Midnight** | `#17152B` | Primary dark arcade background and screen canvas |
| **Arcade Purple** | `#7652D6` | Brand identity, UI borders, and card accents |
| **CRT Cyan** | `#36D6D0` | Interactive elements, primary action buttons, and active HUD highlights |
| **Neon Pink** | `#FF5C9A` | Special highlights, notifications, and synthwave accents |

## ✨ Key Features

### 1. Digital Storefront & User Library (`public/dashboard.php`)
* **Game Catalog & Genre Filtering:** Instant search and filtering across multiple retro genres (*Platformer, Arcade, Shooter*).
* **Virtual Currency (`Arcade Coin`):** Simulated storefront economy allowing users to claim free titles or purchase games using virtual coins, with all transactions logged in MySQL.
* **Personal Library & Playtime Tracker:** Tracks owned titles alongside accumulated playtime in minutes for each user.

### 2. In-Browser Retro Game Engine (`public/play.php`)
* **3 Built-in HTML5 Canvas Games:**
  * **Super Vox Bros DX:** Classic retro *platformer* featuring mystery `?` blocks, collectible coins, enemies, warp pipes, stage-clear flagpoles, and a lives system.
  * **Neon Coin Catcher:** Fast-paced *arcade* reflex game for catching falling neon coins.
  * **Galactic CRT Blaster:** Retro CRT-styled vertical *space shooter*.
* **Responsive Controls:** Plug-and-play support for standard PC keyboards (`WASD` / Arrow Keys / `Space` / `Shift`) as well as standard USB/Bluetooth PC gamepads via the browser's native *Gamepad API*.
* **8-Bit Chiptune Web Audio Synthesizer:** Generates procedural retro sound effects directly in the browser via the Web Audio API with zero external audio assets (`.mp3`/`.wav`) required.
* **Cloud Auto-Save & Top 5 Leaderboard (`api/save.php`):** Periodically persists player scores, coins, and stage progress to MySQL via a JSON `fetch()` API and renders a live global leaderboard.
* **Community Reviews & Ratings:** Allows players to submit star ratings (1–5) and written reviews on each game page.

### 3. Admin Control Panel (`admin/users.php`)
* **User Management & Moderation:** View registered accounts, grant bonus coin balances, and **Block / Unblock Users** in real time.
* **Game Catalog CRUD:** Add new titles, set Arcade Coin pricing, assign game engines, and manage active store listings.

### 4. Application Security
* Password hashing using `password_hash()` (Bcrypt) and `password_verify()`.
* SQL injection protection via **PDO Prepared Statements** across all database queries.
* **CSRF Token** validation on `POST` forms and XSS output sanitization using `htmlspecialchars()`.
* Real-time user block enforcement across active sessions.

## 📁 Project Directory Structure

```text
voxcade/
├── index.php                     # Entry point (auto-redirects to public/index.php)
├── README.md                     # Project documentation
├── database/
│   └── voxcade.sql               # MySQL schema & seed data (users, games, library, saves, reviews, transactions)
├── config/
│   └── db.php                    # PDO database configuration (auto-detects port 3307/3306), CSRF & session helpers
├── api/
│   └── save.php                  # REST API endpoint for persisting game progress & playtime
├── admin/
│   └── users.php                 # Admin dashboard (analytics, user ban/unban, coin top-up, game CRUD)
├── public/
│   ├── index.php                 # Authentication gateway (Login & Register)
│   ├── dashboard.php             # Store catalog, genre filter, coin top-up & user library
│   ├── play.php                  # CRT game canvas, leaderboard & community reviews
│   └── logout.php                # Session termination handler
└── assets/
    ├── css/
    │   └── voxcade.css           # Pixel-retro stylesheet & CRT bezel styling
    └── img/                      # Pixel art assets (logo, favicon, hero banner, game covers, retro icons)
```

## 🚀 Installation & Setup Guide

### Prerequisites
* Local web server (**XAMPP / Laragon**) or shared hosting running **PHP 8.0+** and **MySQL / MariaDB**.
* A modern web browser (**Google Chrome / Microsoft Edge / Firefox**) with HTML5 Canvas & Web Audio support.

### Local Setup (XAMPP)
1. **Clone or Extract the Repository:**
   Place the project folder inside your `htdocs` directory (e.g., `C:\xampp\htdocs\voxcade`).
2. **Import the Database:**
   * Start **Apache** and **MySQL** in the XAMPP Control Panel.
   * Open `http://localhost/phpmyadmin` and create a new database named **`voxcade`**.
   * Go to the **Import** tab and upload `database/voxcade.sql`.
3. **Configure Database Connection (`config/db.php`):**
   By default, `config/db.php` auto-detects MySQL on port `3307` or `3306` using `root` with an empty password. Update `$host`, `$db`, `$user`, and `$pass` if your local setup differs.
4. **Launch the Application:**
   Open your browser and navigate to `http://localhost/voxcade/`.

### Deploying to Live Hosting
1. Upload and extract the project files into your hosting account's `public_html` directory.
2. Create a MySQL database and database user in cPanel, then import `database/voxcade.sql` via phpMyAdmin.
3. Update the database credentials in `config/db.php`.
4. **Enable SSL (`https://`):** Activate AutoSSL / Let's Encrypt in cPanel so all API calls, session cookies, and browser APIs run securely in production.

## 🔑 Demo Accounts

The following pre-seeded accounts are included in `database/voxcade.sql` for testing each user role:

| Role | Email | Password | Notes |
| :--- | :--- | :--- | :--- |
| **Administrator** | `admin@voxcade.com` | `password` | Full access to the Admin Panel (`admin/users.php`) |
| **Player (Active)** | `maulana@voxcade.com` | `password` | Starts with 2,500 Arcade Coins + default library titles |
| **User (Blocked)** | `blocked@voxcade.com` | `password` | Simulates an account suspended by an administrator |

## 🤝 Contributing & Roadmap

Contributions from fellow web and indie game developers are welcome! Ideas for future enhancements include:
* Adding new stages, power-ups, or a built-in level editor to `public/play.php`.
* Expanding the store with a shopping cart, wishlist, and achievement badges.
* Porting Python Pygame retro titles to WebAssembly using `pygbag` and embedding them into the arcade catalog.

1. *Fork* the repository.
2. Create a feature branch (`git checkout -b feature/your-feature`).
3. Commit your changes (`git commit -m 'Add your feature'`).
4. Push to the branch (`git push origin feature/your-feature`) and open a **Pull Request**.
