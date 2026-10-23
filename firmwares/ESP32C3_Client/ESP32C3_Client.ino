// XIAO ESP32-C3: carrinho.
//
// Recebe a velocidade do ESP32 servidor por BLE, aciona o motor e envia
// periodicamente a telemetria (tempo ligado, distância e bateria).
//
// Módulos:
//   Config      pinagem e calibração
//   Motor       driver do motor
//   Medicoes    encoder e bateria
//   ClienteBle  conexão com o servidor

#include <ProjetoThomas.h>

#include "ClienteBle.h"
#include "Config.h"
#include "Medicoes.h"
#include "Motor.h"

void pararMotor() { motor::definirPwm(0); }

void setup() {
  motor::iniciar();
  medicoes::iniciar();

  Serial.begin(config::kBaudUsb);
  logserial::linha("Iniciando Cliente BLE...");

  clienteBle::iniciar(motor::definirPwm, pararMotor);
}

void enviarTelemetria() {
  protocolo::Telemetria telemetria;
  telemetria.tempoLigadoS = millis() / 1000;
  telemetria.distanciaMm = medicoes::distanciaMm();
  telemetria.bateriaV = medicoes::tensaoBateriaV();
  clienteBle::enviarTelemetria(telemetria);
}

void loop() {
  static unsigned long ultimoEnvioMs = 0;
  static bool estavaConectado = false;

  medicoes::atualizarEncoder();
  clienteBle::manterConexao();

  const bool conectado = clienteBle::conectado();
  const bool reconectou = conectado && !estavaConectado;
  estavaConectado = conectado;

  // Envia logo após (re)conectar e depois a cada intervalo.
  if (conectado && (reconectou || millis() - ultimoEnvioMs >= config::kIntervaloTelemetriaMs)) {
    enviarTelemetria();
    ultimoEnvioMs = millis();
  }
}
