#pragma once

// Pinagem, calibração e parâmetros do Arduino Mega.

#include <Arduino.h>

namespace config {

// true: a ordem de produção é digitada no monitor serial (só para testes de bancada).
// false: a ordem chega pela Serial USB (OPC/Plant Simulation ou servidor do site).
constexpr bool kModoLocal = false;

// Mensagens de depuração na Serial USB. Deve ficar false em operação: a mesma porta
// é usada pelo OPC e pelo servidor do site, e o log se misturaria às respostas.
constexpr bool kLogSerial = false;
constexpr bool kDiagnostico = false;  // imprime os sensores periodicamente
constexpr unsigned long kPeriodoDiagnosticoMs = 2000;

constexpr unsigned long kBaudUsb = 9600;

namespace pino {
constexpr uint8_t kHabilitaEsp32 = A2;

constexpr uint8_t kServoAlimentador = A8;
constexpr uint8_t kServoComporta = A7;

constexpr uint8_t kSensorBolinha1 = A10;
constexpr uint8_t kSensorBolinha2 = A12;

constexpr uint8_t kSensorAzul1 = A9;
constexpr uint8_t kSensorAzul2 = A14;
constexpr uint8_t kSensorAzul3 = A11;
constexpr uint8_t kSensorLaranja = A13;
constexpr uint8_t kSensorVerde = A15;
}  // namespace pino

namespace servo {
constexpr int kAlimentadorFechado = 0;
constexpr int kAlimentadorAberto = 75;
constexpr unsigned long kAtrasoAlimentadorMs = 4000;  // carrinho laranja ausente

constexpr int kComportaRepouso = 75;
constexpr int kComportaAcionada = 55;
}  // namespace servo

namespace bolinha {
constexpr unsigned long kDebounceSensor1Ms = 100;
constexpr unsigned long kBloqueioSensor2Ms = 1000;
constexpr unsigned long kPulsoComportaMs = 150;
constexpr int kBolasPorCiclo = 4;
}  // namespace bolinha

namespace trecho {
// Abaixo disso a passagem é tratada como ruído do sensor.
constexpr unsigned long kDuracaoMinimaMs = 2000;

// Comprimento de cada trecho, usado no cálculo da velocidade.
constexpr float kComprimentoAzul1 = 77.82;
constexpr float kComprimentoAzul2 = 153.87;
constexpr float kComprimentoAzul3 = 114.45;
constexpr float kComprimentoLaranja = 74.40;
constexpr float kComprimentoVerde = 161.95;
}  // namespace trecho

namespace velocidade {
constexpr float kPadrao = 20;
constexpr float kMinima = 20;
constexpr float kMaxima = 25;

// PWM = a + v * (b - c * v)  (curva de calibração do motor)
constexpr float kCoefA = 46.3;
constexpr float kCoefB = 9.04;
constexpr float kCoefC = 0.0976;
}  // namespace velocidade

namespace planejamento {
constexpr int kTempoCicloS = 50;
constexpr float kPercursoPadrao = 74.4;
constexpr float kPercursoVariavel = 508.09;
constexpr float kFatorCorrecao = 2.2;
}  // namespace planejamento

namespace uart {
constexpr unsigned long kTimeoutQuadroMs = 100;
constexpr size_t kTamanhoBuffer = 128;
}  // namespace uart

}  // namespace config
