#pragma once

// Pinagem e parâmetros do ESP32 servidor (ponte BLE <-> UART).

#include <Arduino.h>

namespace config {

constexpr unsigned long kBaudUsb = 115200;
constexpr unsigned long kPeriodoLoopMs = 50;

namespace pino {
constexpr int kRxArduino = 16;
constexpr int kTxArduino = 17;
}  // namespace pino

// Após uma (re)conexão, espera antes de reenviar a velocidade atual.
constexpr unsigned long kAtrasoReenvioMs = 1000;

constexpr size_t kTamanhoBufferUart = 32;

}  // namespace config
