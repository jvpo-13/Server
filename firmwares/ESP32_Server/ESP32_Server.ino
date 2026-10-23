// ESP32: ponte entre o Arduino Mega (UART) e o carrinho ESP32-C3 (BLE).
//
//   Arduino --velocidade--> ESP32 --notificação BLE--> carrinho
//   carrinho --telemetria BLE--> ESP32 --UART--> Arduino
//
// Módulos:
//   Config       pinagem e parâmetros
//   LinkArduino  UART com o Arduino Mega
//   ServidorBle  servidor BLE para o carrinho

#include <ProjetoThomas.h>

#include "Config.h"
#include "LinkArduino.h"
#include "ServidorBle.h"

float velocidade = 0;

void setup() {
  Serial.begin(config::kBaudUsb);
  logserial::linha("Iniciando Servidor BLE...");

  linkArduino::iniciar();
  servidorBle::iniciar();
}

void loop() {
  linkArduino::receberVelocidade(velocidade);
  servidorBle::publicarVelocidade(velocidade);

  protocolo::Telemetria telemetria;
  if (servidorBle::lerTelemetria(telemetria)) {
    linkArduino::enviarTelemetria(telemetria);
  }

  delay(config::kPeriodoLoopMs);
}
