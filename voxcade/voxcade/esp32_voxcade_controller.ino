/* ============================================================================
   VOXCADE - ESP32 4-Button Dual-Mode Controller (Bluetooth BLE + USB Serial)
   Kompatibel dengan Bluetooth ("maul gamepad") & Kabel USB (CP2102 115200)
   ============================================================================ */
#include <Arduino.h>
#include <BleGamepad.h>

// Definisi 4 Pin Push Button sesuai rangkaian kamu
#define BUTTON_PIN1 12  // GPIO 12 -> Gerak Kiri (BUTTON_1)
#define BUTTON_PIN2 14  // GPIO 14 -> Gerak Kanan (BUTTON_2)
#define BUTTON_PIN3 27  // GPIO 27 -> Lompat / Jump (BUTTON_4)
#define BUTTON_PIN4 26  // GPIO 26 -> Dash / Tembak (BUTTON_5)

#define NUM_BUTTONS 4

BleGamepad bleGamepad("maul gamepad", "Tech Talkies", 100);

int buttonPins[NUM_BUTTONS] = { BUTTON_PIN1, BUTTON_PIN2, BUTTON_PIN3, BUTTON_PIN4 };
int buttons[NUM_BUTTONS]    = { BUTTON_1, BUTTON_2, BUTTON_4, BUTTON_5 };
int prevState[NUM_BUTTONS]  = { HIGH, HIGH, HIGH, HIGH };

void setup() {
  Serial.begin(115200);

  for (int i = 0; i < NUM_BUTTONS; i++) {
    pinMode(buttonPins[i], INPUT_PULLUP);
  }

  bleGamepad.begin();
  Serial.println("VOXCADE ESP32 Controller (BLE + USB Serial) Siap!");
}

void loop() {
  bool changed = false;
  int currentPressed[NUM_BUTTONS];

  for (int i = 0; i < NUM_BUTTONS; i++) {
    int state = digitalRead(buttonPins[i]);
    currentPressed[i] = (state == LOW) ? 1 : 0;

    if (state != prevState[i]) {
      changed = true;
      prevState[i] = state;
    }

    if (bleGamepad.isConnected()) {
      if (state == LOW) {
        bleGamepad.press(buttons[i]);
      } else {
        bleGamepad.release(buttons[i]);
      }
    }
  }

  // Kirim juga status tombol via USB Serial agar bisa dimainkan lewat kabel USB di Chrome!
  if (changed) {
    Serial.print("B:");
    Serial.print(currentPressed[0]); Serial.print(",");
    Serial.print(currentPressed[1]); Serial.print(",");
    Serial.print(currentPressed[2]); Serial.print(",");
    Serial.println(currentPressed[3]);
  }

  delay(10);
}
