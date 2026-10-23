#pragma once

// Cronometra cada trecho da pista e calcula a velocidade do carrinho.

#include "Carrinhos.h"

namespace cronometro {

// Ao concluir um trecho chama producao::aoConcluirTrecho().
void atualizar();

void zerarVelocidades();

}  // namespace cronometro
