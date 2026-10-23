#pragma once

// Driver do motor de tração.

namespace motor {

void iniciar();

// PWM 0 desliga o driver.
void definirPwm(int pwm);

}  // namespace motor
