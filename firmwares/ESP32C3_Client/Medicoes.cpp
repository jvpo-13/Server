#include "Medicoes.h"

#include "Config.h"

namespace medicoes {
namespace {

constexpr float kMmPorTransicao =
    2 * PI * config::encoder::kRaioRodaMm / config::encoder::kTransicoesPorVolta;

bool faixaPreta = false;
unsigned long transicoes = 0;

}  // namespace

void iniciar() {
  pinMode(config::pino::kBateria, INPUT);
  pinMode(config::pino::kEncoder, INPUT);
}

void atualizarEncoder() {
  const uint32_t tensaoMv = analogReadMilliVolts(config::pino::kEncoder);

  if (!faixaPreta && tensaoMv >= config::encoder::kLimiarAltoMv) {
    faixaPreta = true;
    transicoes++;
  } else if (faixaPreta && tensaoMv <= config::encoder::kLimiarBaixoMv) {
    faixaPreta = false;
    transicoes++;
  }
}

unsigned long distanciaMm() { return transicoes * kMmPorTransicao; }

float tensaoBateriaV() {
  uint32_t somaMv = 0;
  for (int i = 0; i < config::bateria::kAmostras; i++) {
    somaMv += analogReadMilliVolts(config::pino::kBateria);
  }
  return somaMv / config::bateria::kAmostras / 1000.0 * config::bateria::kFatorDivisor;
}

}  // namespace medicoes
