#pragma once

// Protocolo de comunicação entre os três microcontroladores:
//
//   ESP32-C3 (carrinho) --BLE--> ESP32 (servidor) --UART--> Arduino Mega
//        telemetria: "Tempo:<s>", "Encoder:<mm>", "Bateria:<V>"
//
//   Arduino Mega --UART--> ESP32 (servidor) --BLE--> ESP32-C3 (carrinho)
//        velocidade: PWM do motor ("-1" na UART = parar)
//
// Qualquer mudança aqui exige regravar os três firmwares.

#include <Arduino.h>
#include <string.h>

namespace protocolo {

// ---------------------------------------------------------------- BLE
constexpr const char* kNomeServidorBle = "ESP32_Server";
constexpr const char* kUuidServico = "4fafc201-1fb5-459e-8fcc-c5c9c331914b";
constexpr const char* kUuidCaracteristica = "beb5483e-36e1-4688-b7f5-ea07361b26a8";

// ---------------------------------------------------------------- UART
constexpr unsigned long kBaudUart = 9600;

// ---------------------------------------------------------------- Mensagens
constexpr const char* kChaveTempo = "Tempo";
constexpr const char* kChaveEncoder = "Encoder";
constexpr const char* kChaveBateria = "Bateria";
constexpr const char* kChaveVelocidade = "Velocidade";

constexpr char kSeparadorValor = ':';      // chave:valor
constexpr char kSeparadorCampoBle = '\n';  // campos no BLE
constexpr char kSeparadorCampoUart = '!';  // campos na UART
constexpr char kFimQuadroUart = '@';       // fim de quadro na UART

constexpr int kComandoMotorParado = -1;

struct Telemetria {
  unsigned long tempoLigadoS = 0;
  unsigned long distanciaMm = 0;
  float bateriaV = 0;
};

// Percorre uma mensagem "chave:valor<sep>chave:valor...", chamando
// tratar(chave, valor) para cada campo. Modifica `mensagem` (usa strtok).
template <typename Tratador>
void paraCadaCampo(char* mensagem, char separador, Tratador tratar) {
  const char separadores[] = {separador, '\0'};
  for (char* campo = strtok(mensagem, separadores); campo != nullptr;
       campo = strtok(nullptr, separadores)) {
    char* divisor = strchr(campo, kSeparadorValor);
    if (divisor == nullptr) continue;
    *divisor = '\0';
    tratar(campo, divisor + 1);
  }
}

// Atualiza apenas os campos presentes na mensagem.
// Retorna true se ao menos um campo foi reconhecido.
inline bool lerTelemetria(char* mensagem, char separador, Telemetria& telemetria) {
  bool reconhecida = false;
  paraCadaCampo(mensagem, separador, [&](const char* chave, const char* valor) {
    if (strcmp(chave, kChaveTempo) == 0) {
      telemetria.tempoLigadoS = strtoul(valor, nullptr, 10);
    } else if (strcmp(chave, kChaveEncoder) == 0) {
      telemetria.distanciaMm = strtoul(valor, nullptr, 10);
    } else if (strcmp(chave, kChaveBateria) == 0) {
      telemetria.bateriaV = atof(valor);
    } else {
      return;
    }
    reconhecida = true;
  });
  return reconhecida;
}

// BLE:  "Tempo:12\nEncoder:345\nBateria:3.90"
inline String formatarTelemetriaBle(const Telemetria& t) {
  String s;
  s += String(kChaveTempo) + kSeparadorValor + String(t.tempoLigadoS) + kSeparadorCampoBle;
  s += String(kChaveEncoder) + kSeparadorValor + String(t.distanciaMm) + kSeparadorCampoBle;
  s += String(kChaveBateria) + kSeparadorValor + String(t.bateriaV);
  return s;
}

// UART: "Tempo:12!Encoder:345!Bateria:3.90!@\n"
inline String formatarTelemetriaUart(const Telemetria& t) {
  String s;
  s += String(kChaveTempo) + kSeparadorValor + String(t.tempoLigadoS) + kSeparadorCampoUart;
  s += String(kChaveEncoder) + kSeparadorValor + String(t.distanciaMm) + kSeparadorCampoUart;
  s += String(kChaveBateria) + kSeparadorValor + String(t.bateriaV) + kSeparadorCampoUart;
  s += kFimQuadroUart;
  s += '\n';
  return s;
}

// BLE:  "Velocidade:211.00"
inline String formatarVelocidadeBle(float velocidade) {
  return String(kChaveVelocidade) + kSeparadorValor + String(velocidade);
}

}  // namespace protocolo
