#pragma once

// Sensores de posição dos carrinhos na pista.

#include <Arduino.h>

namespace carrinhos {

enum Posicao : uint8_t {
  kAzul1,
  kAzul2,
  kAzul3,
  kLaranja,
  kVerde,
  kNumPosicoes
};

void iniciar();
void atualizar();

// Sinal lógico da posição: true = carrinho presente (ou ainda não chegou à
// próxima posição azul). Os trechos são cronometrados entre sinal false e true.
bool sinal(Posicao posicao);

// true depois que um carrinho chega ao azul 3, até ele chegar ao azul 1.
bool passouPeloAzul3();

}  // namespace carrinhos
