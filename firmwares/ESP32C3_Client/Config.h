#pragma once

// Pinagem e parâmetros do carrinho (Seeed XIAO ESP32-C3).

#include <Arduino.h>

namespace config {

constexpr unsigned long kBaudUsb = 115200;
constexpr unsigned long kIntervaloTelemetriaMs = 10000;
constexpr uint32_t kDuracaoScanS = 5;

namespace pino {
constexpr uint8_t kBateria = A0;
constexpr uint8_t kEncoder = A1;
constexpr uint8_t kHabilitaMotor = D4;
constexpr uint8_t kPwmMotor = D5;
constexpr uint8_t kGndMotor = D6;
}  // namespace pino

namespace encoder {
// Histerese do sensor óptico (faixas preta/branca na roda).
constexpr uint32_t kLimiarAltoMv = 2400;
constexpr uint32_t kLimiarBaixoMv = 1500;
constexpr float kRaioRodaMm = 28.8;
constexpr int kTransicoesPorVolta = 8;
}  // namespace encoder

namespace bateria {
constexpr int kAmostras = 16;
constexpr float kFatorDivisor = 2.0;  // divisor resistivo na entrada
}  // namespace bateria

}  // namespace config
