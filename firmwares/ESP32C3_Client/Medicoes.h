#pragma once

// Encoder da roda e nível da bateria.

namespace medicoes {

void iniciar();

// Deve ser chamada com frequência para não perder transições do encoder.
void atualizarEncoder();

unsigned long distanciaMm();
float tensaoBateriaV();

}  // namespace medicoes
