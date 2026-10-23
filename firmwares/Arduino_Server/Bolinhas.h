#pragma once

// Contagem de bolinhas, comporta do sensor 2 e servo alimentador.

namespace bolinhas {

void iniciar();

// Conta as bolinhas nos sensores 1 e 2 e pulsa a comporta.
void atualizarContagem();

// Libera bolinhas enquanto a contagem 1 estiver à frente da 2 e o
// carrinho laranja estiver ausente há algum tempo.
void atualizarAlimentador();

}  // namespace bolinhas
