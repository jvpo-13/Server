#include "Motor.h"

#include "Config.h"

namespace motor {

void iniciar() {
  pinMode(config::pino::kHabilitaMotor, OUTPUT);
  pinMode(config::pino::kPwmMotor, OUTPUT);
  pinMode(config::pino::kGndMotor, OUTPUT);
  digitalWrite(config::pino::kGndMotor, LOW);
  definirPwm(0);
}

void definirPwm(int pwm) {
  analogWrite(config::pino::kPwmMotor, pwm);
  digitalWrite(config::pino::kHabilitaMotor, pwm != 0 ? HIGH : LOW);
}

}  // namespace motor
