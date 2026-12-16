/**
 * VOXCADE Universal Hardware Input Engine (ESP32 + DIY Gamepad + Keyboard)
 * Supports:
 *  1. Web Serial API (ESP32 / Arduino USB Serial @ 115200 / 9600 baud)
 *  2. WebSocket Wi-Fi (ws://<esp32-ip>:81)
 *  3. HTML5 Gamepad API (ESP32-BLE-Gamepad, USB HID Encoder, Pro Micro, Xbox/PS)
 *  4. Custom HID Keyboard + Click-to-Bind Live Remapper + On-Screen Arcade Deck
 */
(function (global) {
    'use strict';

    const STORAGE_KEY = 'voxcade_hw_mapping_v3';
    const ACTIONS = ['left', 'right', 'up', 'down', 'a', 'b', 'x', 'y', 'start'];

    const DEFAULT_CONFIG = {
        invertPullup: false,
        csvPreset: '4btn_arcade', // '4btn_arcade' (L,R,A,B) | '4btn_abxy' (A,B,X,Y) | '4btn_dpad' (L,R,U,D)
        adcCenter: 2048,
        adcMax: 4095,
        keys: {
            left: ['arrowleft', 'a'],
            right: ['arrowright', 'd'],
            up: ['arrowup', 'w'],
            down: ['arrowdown', 's'],
            a: [' ', 'z', 'j'],
            b: ['x', 'shift', 'k'],
            x: ['c', 'u', 'l'],
            y: ['v', 'i', 'o'],
            start: ['enter', 'p']
        },
        gamepadBtns: {
            a: [0],
            b: [1],
            x: [2],
            y: [3],
            start: [9, 8],
            up: [12],
            down: [13],
            left: [14],
            right: [15]
        },
        serialTokens: {
            left: ['LEFT', 'L', 'BTN_L', 'B_LEFT'],
            right: ['RIGHT', 'R', 'BTN_R', 'B_RIGHT'],
            up: ['UP', 'U', 'BTN_U', 'B_UP'],
            down: ['DOWN', 'D', 'BTN_D', 'B_DOWN'],
            a: ['A', 'JUMP', 'FIRE', 'SHOOT', 'BTN1', 'B1', 'ACTION'],
            b: ['B', 'DASH', 'ALT', 'BOMB', 'NITRO', 'BTN2', 'B2'],
            x: ['X', 'TURBO', 'RAPID', 'BTN3', 'B3'],
            y: ['Y', 'FOCUS', 'SLOW', 'BTN4', 'B4'],
            start: ['START', 'PAUSE', 'BTN_START', 'SW']
        }
    };

    function loadConfig() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return JSON.parse(JSON.stringify(DEFAULT_CONFIG));
            const parsed = JSON.parse(raw);
            return Object.assign(JSON.parse(JSON.stringify(DEFAULT_CONFIG)), parsed, {
                keys: Object.assign({}, DEFAULT_CONFIG.keys, parsed.keys || {}),
                gamepadBtns: Object.assign({}, DEFAULT_CONFIG.gamepadBtns, parsed.gamepadBtns || {}),
                serialTokens: Object.assign({}, DEFAULT_CONFIG.serialTokens, parsed.serialTokens || {})
            });
        } catch (e) {
            return JSON.parse(JSON.stringify(DEFAULT_CONFIG));
        }
    }

    class VoxControllerEngine {
        constructor() {
            this.config = loadConfig();

            // Separate source states so multiple inputs don't overwrite each other
            this.sources = {
                keyboard: this._emptyState(),
                gamepad: this._emptyState(),
                serial: this._emptyState(),
                touch: this._emptyState()
            };

            this.state = this._emptyState();
            this.prevState = this._emptyState();
            this.justPressed = this._emptyState();

            // Pulse timers for single-line serial events (when ESP32 prints "LEFT\n" without release)
            this.pulseTimers = {};

            // Connections
            this.serialPort = null;
            this.serialReader = null;
            this.serialWriter = null;
            this.serialConnected = false;
            this.serialBuffer = '';

            this.ws = null;
            this.wsConnected = false;

            this.activeGamepadName = null;
            this.listeningAction = null; // For live Click-to-Bind remapping
            this.onRemapComplete = null;
            this.onStatusChange = null;
            this.onTelemetry = null;

            this.packetCount = 0;
            this.lastRawPacket = 'Menunggu sinyal controller...';

            this._bindKeyboard();
            this._bindGamepadEvents();
            this._startPollLoop();
        }

        _emptyState() {
            return { left: false, right: false, up: false, down: false, a: false, b: false, x: false, y: false, start: false };
        }

        saveConfig() {
            try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(this.config));
            } catch (e) {}
        }

        resetConfig() {
            this.config = JSON.parse(JSON.stringify(DEFAULT_CONFIG));
            this.saveConfig();
            this._notifyStatus();
        }

        startListeningForRemap(action, callback) {
            if (!ACTIONS.includes(action)) return;
            this.listeningAction = action;
            this.onRemapComplete = callback || null;
        }

        cancelRemap() {
            this.listeningAction = null;
            this.onRemapComplete = null;
        }

        _finishRemap(type, label) {
            const act = this.listeningAction;
            const cb = this.onRemapComplete;
            this.listeningAction = null;
            this.onRemapComplete = null;
            this.saveConfig();
            if (cb) cb(act, type, label);
        }

        _bindKeyboard() {
            window.addEventListener('keydown', (e) => {
                const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
                if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

                const k = e.key.toLowerCase();

                if (this.listeningAction) {
                    e.preventDefault();
                    if (k === 'escape') {
                        this.cancelRemap();
                        return;
                    }
                    this.config.keys[this.listeningAction] = [k];
                    this._finishRemap('Keyboard/HID', k === ' ' ? 'SPACE' : k.toUpperCase());
                    return;
                }

                let matched = false;
                for (const act of ACTIONS) {
                    if ((this.config.keys[act] || []).includes(k)) {
                        if (!this.sources.keyboard[act] && !e.repeat) {
                            this.justPressed[act] = true;
                        }
                        this.sources.keyboard[act] = true;
                        matched = true;
                    }
                }
                if (matched && ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) {
                    e.preventDefault();
                }
            });

            window.addEventListener('keyup', (e) => {
                const k = e.key.toLowerCase();
                for (const act of ACTIONS) {
                    if ((this.config.keys[act] || []).includes(k)) {
                        this.sources.keyboard[act] = false;
                    }
                }
            });

            window.addEventListener('blur', () => {
                this.sources.keyboard = this._emptyState();
                this.sources.touch = this._emptyState();
            });
        }

        _bindGamepadEvents() {
            window.addEventListener('gamepadconnected', (e) => {
                this.activeGamepadName = e.gamepad.id || 'USB/BLE Gamepad';
                this._emitLog('Gamepad terdeteksi: ' + this.activeGamepadName);
                this._notifyStatus();
            });
            window.addEventListener('gamepaddisconnected', () => {
                this.activeGamepadName = null;
                this.sources.gamepad = this._emptyState();
                this._emitLog('Gamepad dilepas.');
                this._notifyStatus();
            });
        }

        _pollGamepads() {
            if (!navigator.getGamepads) return;
            const pads = navigator.getGamepads();
            let found = null;
            for (let i = 0; i < pads.length; i++) {
                if (pads[i] && pads[i].connected) {
                    found = pads[i];
                    break;
                }
            }

            if (!found) {
                if (this.activeGamepadName) {
                    this.activeGamepadName = null;
                    this._notifyStatus();
                }
                return;
            }

            if (!this.activeGamepadName) {
                this.activeGamepadName = found.id || 'Custom HID Gamepad';
                this._notifyStatus();
            }

            // Remap mode detection for physical gamepad button
            if (this.listeningAction) {
                for (let b = 0; b < found.buttons.length; b++) {
                    if (found.buttons[b] && found.buttons[b].pressed) {
                        this.config.gamepadBtns[this.listeningAction] = [b];
                        this._finishRemap('Gamepad', 'BTN_' + b);
                        return;
                    }
                }
            }

            const gp = this._emptyState();
            const ax0 = found.axes && found.axes.length > 0 ? found.axes[0] : 0;
            const ax1 = found.axes && found.axes.length > 1 ? found.axes[1] : 0;
            const DEADZONE = 0.30;

            if (ax0 < -DEADZONE) gp.left = true;
            if (ax0 > DEADZONE) gp.right = true;
            if (ax1 < -DEADZONE) gp.up = true;
            if (ax1 > DEADZONE) gp.down = true;

            for (const act of ACTIONS) {
                const mapped = this.config.gamepadBtns[act] || [];
                for (const idx of mapped) {
                    if (found.buttons[idx] && found.buttons[idx].pressed) {
                        gp[act] = true;
                    }
                }
            }

            this.sources.gamepad = gp;
        }

        // --- Touch / On-screen Microswitch Helper ---
        setTouchAction(action, pressed) {
            if (ACTIONS.includes(action)) {
                if (pressed && !this.sources.touch[action]) {
                    this.justPressed[action] = true;
                }
                this.sources.touch[action] = !!pressed;
            }
        }

        // --- ESP32 USB Web Serial Connection ---
        async connectSerial(baudRate = 115200) {
            if (!('serial' in navigator)) {
                throw new Error('Browser ini belum mendukung Web Serial API. Gunakan Chrome atau Edge berbasis Chromium.');
            }
            if (this.serialConnected) {
                await this.disconnectSerial();
            }

            const port = await navigator.serial.requestPort();
            await port.open({ baudRate: Number(baudRate) || 115200 });

            this.serialPort = port;
            this.serialConnected = true;
            this.serialBuffer = '';
            this._emitLog(`Controller USB aktif (${baudRate} baud)`);
            this._notifyStatus();

            if (port.writable) {
                try {
                    this.serialWriter = port.writable.getWriter();
                    await this.sendFeedback('HELLO_VOXCADE');
                } catch (e) {}
            }

            this._readSerialLoop();
            return true;
        }

        async _readSerialLoop() {
            const decoder = new TextDecoder();
            try {
                while (this.serialPort && this.serialPort.readable && this.serialConnected) {
                    this.serialReader = this.serialPort.readable.getReader();
                    try {
                        while (true) {
                            const { value, done } = await this.serialReader.read();
                            if (done) break;
                            if (value) {
                                this.serialBuffer += decoder.decode(value, { stream: true });
                                let lines = this.serialBuffer.split(/\r?\n/);
                                this.serialBuffer = lines.pop() || '';
                                for (const line of lines) {
                                    const trimmed = line.trim();
                                    if (trimmed) this.ingestPacket(trimmed);
                                }
                            }
                        }
                    } finally {
                        this.serialReader.releaseLock();
                        this.serialReader = null;
                    }
                }
            } catch (err) {
                this._emitLog('Serial terputus: ' + err.message);
            } finally {
                this.serialConnected = false;
                this.sources.serial = this._emptyState();
                this._notifyStatus();
            }
        }

        async disconnectSerial() {
            this.serialConnected = false;
            try {
                if (this.serialReader) await this.serialReader.cancel();
            } catch (e) {}
            try {
                if (this.serialWriter) {
                    this.serialWriter.releaseLock();
                    this.serialWriter = null;
                }
            } catch (e) {}
            try {
                if (this.serialPort) {
                    await this.serialPort.close();
                    this.serialPort = null;
                }
            } catch (e) {}
            this.sources.serial = this._emptyState();
            this._emitLog('Controller USB diputus.');
            this._notifyStatus();
        }

        // --- ESP32 Wi-Fi WebSocket Connection ---
        connectWebSocket(url) {
            if (this.ws) {
                try { this.ws.close(); } catch (e) {}
            }
            const cleanUrl = (url || '').trim();
            if (!cleanUrl.startsWith('ws://') && !cleanUrl.startsWith('wss://')) {
                throw new Error('Alamat WebSocket harus diawali ws:// (contoh: ws://192.168.4.1:81)');
            }

            this._emitLog('Menghubungkan ke ' + cleanUrl + ' ...');
            const ws = new WebSocket(cleanUrl);
            this.ws = ws;

            ws.onopen = () => {
                this.wsConnected = true;
                this._emitLog('Controller Wi-Fi terhubung!');
                this._notifyStatus();
                try { ws.send('HELLO_VOXCADE\n'); } catch (e) {}
            };

            ws.onmessage = (ev) => {
                const lines = String(ev.data || '').split(/\r?\n/);
                for (const ln of lines) {
                    if (ln.trim()) this.ingestPacket(ln.trim());
                }
            };

            ws.onerror = () => {
                this._emitLog('Gagal menghubungkan Controller Wi-Fi.');
            };

            ws.onclose = () => {
                this.wsConnected = false;
                this.sources.serial = this._emptyState();
                this._notifyStatus();
            };
        }

        disconnectWebSocket() {
            if (this.ws) {
                try { this.ws.close(); } catch (e) {}
                this.ws = null;
            }
            this.wsConnected = false;
            this.sources.serial = this._emptyState();
            this._notifyStatus();
        }

        // Send Haptic / Buzzer / LED command back to ESP32
        async sendFeedback(cmd) {
            const msg = cmd + '\n';
            if (this.serialConnected && this.serialWriter) {
                try {
                    await this.serialWriter.write(new TextEncoder().encode(msg));
                } catch (e) {}
            }
            if (this.wsConnected && this.ws && this.ws.readyState === 1) {
                try {
                    this.ws.send(msg);
                } catch (e) {}
            }
        }

        /**
         * Universal DIY ESP32 Packet Parser
         * Understands JSON, Key:Value, CSV bitmasks (4/5/6 buttons + ADC joystick), and Token strings!
         */
        ingestPacket(line) {
            this.packetCount++;
            this.lastRawPacket = line;
            if (this.onTelemetry) this.onTelemetry(line, this.packetCount);

            // If user is binding a custom serial token
            if (this.listeningAction && /^[A-Za-z0-9_+-]+$/.test(line)) {
                const tok = line.toUpperCase();
                this.config.serialTokens[this.listeningAction] = [tok];
                this._finishRemap('Controller', tok);
                return;
            }

            // 1. JSON Format: {"left":1,"right":0,"a":1,"x":2048,"y":2048}
            if (line.startsWith('{') && line.endsWith('}')) {
                try {
                    const obj = JSON.parse(line);
                    this._applyStructuredObject(obj);
                    return;
                } catch (e) {}
            }

            // 2. Key-Value pairs: "X:100,Y:2048,A:1,B:0" or "L=1 R=0 JUMP=1"
            if (/[:=]/.test(line)) {
                const pairs = line.split(/[,;\s]+/);
                const obj = {};
                let parsedAny = false;
                for (const p of pairs) {
                    const m = p.match(/^([A-Za-z0-9_]+)[:=](-?\d+)$/);
                    if (m) {
                        obj[m[1].toLowerCase()] = Number(m[2]);
                        parsedAny = true;
                    }
                }
                if (parsedAny) {
                    this._applyStructuredObject(obj);
                    return;
                }
            }

            // 3. Pure Numeric CSV: e.g. "1,0,0,1" (4-btn) or "2048,4095,1,0" (ADC + buttons)
            if (/^-?\d+(\s*,\s*-?\d+){1,7}$/.test(line)) {
                const nums = line.split(',').map((s) => Number(s.trim()));
                this._applyNumericCsv(nums);
                return;
            }

            // 4. Keyword / Token Stream: e.g. "LEFT", "JUMP", "LEFT A", "L_UP", "IDLE"
            const upper = line.toUpperCase();
            if (['IDLE', 'NONE', 'STOP', 'CENTER', 'RELEASE', '0'].includes(upper)) {
                this.sources.serial = this._emptyState();
                return;
            }

            const tokens = upper.split(/[\s,|]+/);
            for (const tok of tokens) {
                if (!tok) continue;
                // Explicit release prefix/suffix: -LEFT, !LEFT, LEFT_UP, LEFT_OFF
                if (tok.startsWith('-') || tok.startsWith('!') || tok.endsWith('_UP') || tok.endsWith('_OFF')) {
                    const clean = tok.replace(/^[-!]/, '').replace(/_(UP|OFF)$/, '');
                    const act = this._matchSerialToken(clean);
                    if (act) this.sources.serial[act] = false;
                    continue;
                }

                const clean = tok.replace(/^\+/, '').replace(/_(DOWN|ON)$/, '');
                const act = this._matchSerialToken(clean);
                if (act) {
                    this._pulseSerialAction(act, 145);
                }
            }
        }

        _matchSerialToken(token) {
            for (const act of ACTIONS) {
                const list = this.config.serialTokens[act] || [];
                if (list.includes(token)) return act;
            }
            return null;
        }

        _pulseSerialAction(act, durationMs) {
            this.sources.serial[act] = true;
            if (this.pulseTimers[act]) clearTimeout(this.pulseTimers[act]);
            this.pulseTimers[act] = setTimeout(() => {
                this.sources.serial[act] = false;
            }, durationMs);
        }

        _normBtn(val) {
            const bit = Number(val) !== 0;
            return this.config.invertPullup ? !bit : bit;
        }

        _applyAnalogXY(x, y, nextState) {
            // Auto-detect 10-bit (0..1023), 12-bit ESP32 (0..4095), or signed (-100..100)
            let normX = 0, normY = 0;
            if (x < 0 || y < 0 || (Math.abs(x) <= 100 && Math.abs(y) <= 100 && (x !== 0 || y !== 0) && x !== 1 && y !== 1)) {
                normX = x / 100;
                normY = y / 100;
            } else {
                const maxVal = (x > 1100 || y > 1100) ? 4095 : ((this.config.adcMax <= 1024 && x <= 1024 && y <= 1024) ? 1023 : 4095);
                const center = maxVal / 2;
                normX = (x - center) / center;
                normY = (y - center) / center;
            }
            const DZ = 0.32;
            if (normX < -DZ) nextState.left = true;
            if (normX > DZ) nextState.right = true;
            if (normY < -DZ) nextState.up = true;
            if (normY > DZ) nextState.down = true;
        }

        _applyStructuredObject(obj) {
            const next = Object.assign({}, this.sources.serial);
            const hasXY = ('jx' in obj || 'ax' in obj || ('x' in obj && Math.abs(Number(obj.x)) > 1));
            if (hasXY) {
                next.left = false; next.right = false; next.up = false; next.down = false;
                const x = obj.jx ?? obj.ax ?? obj.x ?? 2048;
                const y = obj.jy ?? obj.ay ?? obj.y ?? 2048;
                this._applyAnalogXY(x, y, next);
            }

            const keyMap = {
                left: ['left', 'l', 'btn_l'],
                right: ['right', 'r', 'btn_r'],
                up: ['up', 'u', 'btn_u'],
                down: ['down', 'd', 'btn_d'],
                a: ['a', 'b1', 'btn1', 'jump', 'fire', 'shoot'],
                b: ['b', 'b2', 'btn2', 'dash', 'alt', 'sw'],
                x: ['btn_x', 'b3', 'btn3', 'turbo', 'rapid'],
                y: ['btn_y', 'b4', 'btn4', 'focus', 'slow'],
                start: ['start', 'pause', 'b5', 'btn5']
            };
            if (!hasXY && 'x' in obj) next.x = this._normBtn(obj.x);
            if (!hasXY && 'y' in obj) next.y = this._normBtn(obj.y);

            for (const act of ACTIONS) {
                for (const alias of keyMap[act]) {
                    if (alias in obj) {
                        next[act] = this._normBtn(obj[alias]);
                    }
                }
            }
            this.sources.serial = next;
        }

        _applyNumericCsv(nums) {
            const next = this._emptyState();
            const looksAnalog = nums.length >= 2 && (nums[0] > 1 || nums[1] > 1 || nums[0] < 0 || nums[1] < 0);

            if (looksAnalog) {
                this._applyAnalogXY(nums[0], nums[1], next);
                if (nums.length >= 3) next.a = this._normBtn(nums[2]);
                if (nums.length >= 4) next.b = this._normBtn(nums[3]);
                if (nums.length >= 5) next.x = this._normBtn(nums[4]);
                if (nums.length >= 6) next.y = this._normBtn(nums[5]);
                if (nums.length >= 7) next.start = this._normBtn(nums[6]);
            } else if (nums.length === 4) {
                if (this.config.csvPreset === '4btn_dpad') {
                    next.left = this._normBtn(nums[0]);
                    next.right = this._normBtn(nums[1]);
                    next.up = this._normBtn(nums[2]);
                    next.down = this._normBtn(nums[3]);
                } else if (this.config.csvPreset === '4btn_abxy') {
                    next.a = this._normBtn(nums[0]);
                    next.b = this._normBtn(nums[1]);
                    next.x = this._normBtn(nums[2]);
                    next.y = this._normBtn(nums[3]);
                } else {
                    next.left = this._normBtn(nums[0]);
                    next.right = this._normBtn(nums[1]);
                    next.a = this._normBtn(nums[2]);
                    next.b = this._normBtn(nums[3]);
                }
            } else if (nums.length >= 5) {
                next.left = this._normBtn(nums[0]);
                next.right = this._normBtn(nums[1]);
                next.up = this._normBtn(nums[2]);
                next.down = this._normBtn(nums[3]);
                next.a = this._normBtn(nums[4]);
                if (nums.length >= 6) next.b = this._normBtn(nums[5]);
                if (nums.length >= 7) next.x = this._normBtn(nums[6]);
                if (nums.length >= 8) next.y = this._normBtn(nums[7]);
                if (nums.length >= 9) next.start = this._normBtn(nums[8]);
            } else if (nums.length === 2) {
                next.left = this._normBtn(nums[0]);
                next.right = this._normBtn(nums[1]);
            }

            this.sources.serial = next;
        }

        _startPollLoop() {
            this._latchAge = {};
            const tick = () => {
                this._pollGamepads();

                for (const act of ACTIONS) {
                    const now = !!(
                        this.sources.keyboard[act] ||
                        this.sources.gamepad[act] ||
                        this.sources.serial[act] ||
                        this.sources.touch[act]
                    );
                    if (now && !this.prevState[act]) {
                        this.justPressed[act] = true;
                        this._latchAge[act] = 0;
                    } else if (this.justPressed[act]) {
                        this._latchAge[act] = (this._latchAge[act] || 0) + 1;
                        if (this._latchAge[act] > 3) {
                            this.justPressed[act] = false;
                            this._latchAge[act] = 0;
                        }
                    }
                    this.state[act] = now;
                    this.prevState[act] = now;
                }

                // Sync visual microswitch highlights on screen if deck exists
                this._syncVisualDeck();
                requestAnimationFrame(tick);
            };
            requestAnimationFrame(tick);
        }

        consumePress(action) {
            if (this.justPressed[action]) {
                this.justPressed[action] = false;
                if (this._latchAge) this._latchAge[action] = 0;
                return true;
            }
            return false;
        }

        _syncVisualDeck() {
            const els = document.querySelectorAll('[data-vox-btn]');
            if (!els.length) return;
            els.forEach((el) => {
                const act = el.getAttribute('data-vox-btn');
                if (this.state[act]) {
                    el.classList.add('pressed');
                } else {
                    el.classList.remove('pressed');
                }
            });
        }

        getConnectionSummary() {
            if (this.serialConnected) return { online: true, mode: 'Controller USB' };
            if (this.wsConnected) return { online: true, mode: 'Controller Wi-Fi' };
            if (this.activeGamepadName) return { online: true, mode: 'Controller Aktif' };
            return { online: false, mode: 'Controller' };
        }

        _notifyStatus() {
            const summary = this.getConnectionSummary();
            const headerLed = document.getElementById('globalHwLed');
            const headerText = document.getElementById('globalHwText');
            if (headerLed) {
                headerLed.className = 'hw-led ' + (summary.online ? 'online' : 'standby');
            }
            if (headerText) {
                headerText.textContent = summary.mode;
            }
            if (this.onStatusChange) this.onStatusChange(summary);
        }

        _emitLog(msg) {
            this.lastRawPacket = msg;
            if (this.onTelemetry) this.onTelemetry(msg, this.packetCount);
        }
    }

    global.VoxController = new VoxControllerEngine();
})(window);
