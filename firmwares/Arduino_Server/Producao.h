#pragma once

// Ordem de produção: planejamento da velocidade, acompanhamento das bolas
// depositadas e encerramento.

#include "Carrinhos.h"

namespace producao {

// Modo local: lê a quantidade de bolas digitada no monitor serial.
void lerOrdemLocal();

// Ao receber uma nova ordem, calcula o tempo total e a velocidade inicial.
void planejar();

// Atualiza as bolas depositadas quando o carrinho passa pelo azul 3.
void sincronizarDepositadas();

void aoConcluirTrecho(carrinhos::Posicao posicao);

// Fim da ordem: para o carrinho e marca todas as bolas como depositadas.
void encerrar();

// Zera a ordem de produção e as contagens.
void limpar();

}  // namespace producao
