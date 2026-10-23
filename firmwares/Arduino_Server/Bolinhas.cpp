#include "Bolinhas.h"

#include <ProjetoThomas.h>
#include <Servo.h>

#include "Carrinhos.h"
#include "Config.h"
#include "Estado.h"

namespace bolinhas {
namespace {

Servo alimentador;
Servo comporta;

bool sensor1Bloqueado = false;
unsigned long ultimaBolinha1Ms = 0;
unsigned long ultimaBolinha2Ms = 0;
unsigned long laranjaPresenteMs = 0;

void contarSensor1() {
  const unsigned long agora = millis();
  const bool presente = digitalRead(config::pino::kSensorBolinha1) == HIGH;

  if (!presente) sensor1Bloqueado = false;

  if (presente && !sensor1Bloqueado &&
      agora - ultimaBolinha1Ms > config::bolinha::kDebounceSensor1Ms) {
    ultimaBolinha1Ms = agora;
    sensor1Bloqueado = true;
    estado::contagemBolinha1++;
    logserial::linha(F("Bolinhas1: "), estado::contagemBolinha1);
  }
}

void contarSensor2() {
  const unsigned long agora = millis();
  const unsigned long decorrido = agora - ultimaBolinha2Ms;

  if (decorrido > config::bolinha::kPulsoComportaMs) {
    comporta.write(config::servo::kComportaRepouso);
  }

  if (decorrido > config::bolinha::kBloqueioSensor2Ms &&
      digitalRead(config::pino::kSensorBolinha2) == HIGH) {
    ultimaBolinha2Ms = agora;
    estado::contagemBolinha2++;
    comporta.write(config::servo::kComportaAcionada);
    logserial::linha(F("Bolinhas2: "), estado::contagemBolinha2);
  }
}

}  // namespace

void iniciar() {
  pinMode(config::pino::kSensorBolinha1, INPUT);
  pinMode(config::pino::kSensorBolinha2, INPUT);

  alimentador.attach(config::pino::kServoAlimentador);
  alimentador.write(config::servo::kAlimentadorFechado);

  comporta.attach(config::pino::kServoComporta);
  comporta.write(config::servo::kComportaRepouso);
}

void atualizarContagem() {
  contarSensor1();
  contarSensor2();
}

void atualizarAlimentador() {
  if (estado::contagemBolinha1 <= estado::contagemBolinha2) {
    estado::alimentadorAberto = false;
    alimentador.write(config::servo::kAlimentadorFechado);
    return;
  }

  if (carrinhos::sinal(carrinhos::kLaranja)) {
    laranjaPresenteMs = millis();
  } else if (millis() - laranjaPresenteMs > config::servo::kAtrasoAlimentadorMs) {
    estado::alimentadorAberto = true;
    alimentador.write(config::servo::kAlimentadorAberto);
  }
}

}  // namespace bolinhas
