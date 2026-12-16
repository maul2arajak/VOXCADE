/**
 * Firmware Resmi Voxcade Controller (USB Serial / Joystick + 4 Tombol Xbox A, B, X, Y)
 * Lokasi: voxcade_store/controller/voxcade_firmware.ino
 */
#define PIN_LEFT   18
#define PIN_RIGHT  19
#define PIN_BTN_A  21  // Hijau  (Bawah) : Tombol A
#define PIN_BTN_B  22  // Merah  (Kanan) : Tombol B
#define PIN_BTN_X  26  // Biru   (Kiri)  : Tombol X
#define PIN_BTN_Y  27  // Kuning (Atas)  : Tombol Y
#define PIN_START  25
#define PIN_BUZZER 23

const bool USE_ANALOG_STICK = false;
#define PIN_JOY_X  34
#define PIN_JOY_Y  35

void setup() {
  Serial.begin(115200);
  pinMode(PIN_LEFT,  INPUT_PULLUP);
  pinMode(PIN_RIGHT, INPUT_PULLUP);
  pinMode(PIN_BTN_A, INPUT_PULLUP);
  pinMode(PIN_BTN_B, INPUT_PULLUP);
  pinMode(PIN_BTN_X, INPUT_PULLUP);
  pinMode(PIN_BTN_Y, INPUT_PULLUP);
  pinMode(PIN_START, INPUT_PULLUP);
  pinMode(PIN_BUZZER, OUTPUT);
}

void loop() {
  int l = !digitalRead(PIN_LEFT);
  int r = !digitalRead(PIN_RIGHT);
  int a = !digitalRead(PIN_BTN_A);
  int b = !digitalRead(PIN_BTN_B);
  int x = !digitalRead(PIN_BTN_X);
  int y = !digitalRead(PIN_BTN_Y);
  int s = !digitalRead(PIN_START);

  if (USE_ANALOG_STICK) {
    Serial.printf("JX:%d,JY:%d,A:%d,B:%d,BTN_X:%d,BTN_Y:%d,START:%d\n",
                  analogRead(PIN_JOY_X), analogRead(PIN_JOY_Y), a, b, x, y, s);
  } else {
    Serial.printf("L:%d,R:%d,A:%d,B:%d,BTN_X:%d,BTN_Y:%d,START:%d\n", l, r, a, b, x, y, s);
  }

  if (Serial.available()) {
    String cmd = Serial.readStringUntil('\n');
    cmd.trim();
    if (cmd == "COIN") { digitalWrite(PIN_BUZZER, HIGH); delay(25); digitalWrite(PIN_BUZZER, LOW); }
    else if (cmd == "HIT") { digitalWrite(PIN_BUZZER, HIGH); delay(80); digitalWrite(PIN_BUZZER, LOW); }
  }
  delay(16);
}
