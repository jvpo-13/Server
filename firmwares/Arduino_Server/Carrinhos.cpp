#include "Carrinhos.h"

#include "Config.h"

namespace carrinhos {
namespace {

constexpr uint8_t kNumAzuis = 3;

constexpr uint8_t kPinos[kNumPosicoes] = {
    config::pino::kSensorAzul1,   config::pino::kSensorAzul2,
    config::pino::kSensorAzul3,   config::pino::kSensorLaranja,
    config::pino::kSensorVerde,
};

bool sinais[kNumPosicoes] = {true, true, true, false, false};
bool passou[kNumAzuis] = {false, false, false};

bool detectado(uint8_t posicao) {
  return digitalRead(kPinos[posicao]) == LOW;
}

// As posições azuis formam o circuito Azul1 -> Azul2 -> Azul3 -> Azul1.
// Quando o carrinho sai de uma delas o sinal vai a false e só volta a true
// quando ele alcança a próxima, delimitando o trecho cronometrado.
void atualizarAzul(uint8_t i) {
  if (detectado(i)) {
    sinais[i] = true;
    passou[i] = true;
  } else if (passou[i]) {
    sinais[i] = false;
  }

  const uint8_t proxima = (i + 1) % kNumAzuis;
  if (passou[proxima]) {
    sinais[i] = true;
    passou[i] = false;
  }
}

}  // namespace

void iniciar() {
  for (uint8_t pino : kPinos) pinMode(pino, INPUT);
}

void atualizar() {
  sinais[kVerde] = detectado(kVerde);
  for (uint8_t i = 0; i < kNumAzuis; i++) atualizarAzul(i);
  sinais[kLaranja] = detectado(kLaranja);
}

bool sinal(Posicao posicao) { return sinais[posicao]; }

bool passouPeloAzul3() { return passou[kAzul3]; }

}  // namespace carrinhos
