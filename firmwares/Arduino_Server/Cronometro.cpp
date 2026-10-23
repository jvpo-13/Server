#include "Cronometro.h"

#include <ProjetoThomas.h>

#include "Config.h"
#include "Estado.h"
#include "Producao.h"

using carrinhos::Posicao;

namespace cronometro {
namespace {

struct Trecho {
  const float comprimento;
  bool emCurso;
  unsigned long inicioMs;
  float duracaoS;
  float velocidade;  // comprimento / s
};

Trecho trechos[carrinhos::kNumPosicoes] = {
    {config::trecho::kComprimentoAzul1, false, 0, 0, 0},
    {config::trecho::kComprimentoAzul2, false, 0, 0, 0},
    {config::trecho::kComprimentoAzul3, false, 0, 0, 0},
    {config::trecho::kComprimentoLaranja, false, 0, 0, 0},
    {config::trecho::kComprimentoVerde, false, 0, 0, 0},
};

// Imprime o resumo uma vez por volta, depois que o trecho azul 3 é medido.
void imprimirResumoDaVolta() {
  Trecho& azul3 = trechos[carrinhos::kAzul3];
  if (azul3.velocidade == 0) return;

  float somaVelocidades = 0;
  float duracaoVolta = 0;
  for (const Trecho& t : trechos) {
    somaVelocidades += t.velocidade;
    duracaoVolta += t.duracaoS;
  }
  estado::velocidadeMedia = somaVelocidades / carrinhos::kNumPosicoes;

  const Trecho* t = trechos;
  logserial::linha(F("TA1: "), t[0].duracaoS, F(" s   TA2: "), t[1].duracaoS,
                   F(" s   TA3: "), t[2].duracaoS, F(" s   TL: "), t[3].duracaoS,
                   F(" s   TV: "), t[4].duracaoS, F(" s   TCiclo: "), duracaoVolta,
                   F(" s"));
  logserial::linha(F("VA1: "), t[0].velocidade, F(" mm/s   VA2: "), t[1].velocidade,
                   F(" mm/s   VA3: "), t[2].velocidade, F(" mm/s   VL: "),
                   t[3].velocidade, F(" mm/s   VV: "), t[4].velocidade,
                   F(" mm/s   VMed: "), estado::velocidadeMedia, F(" mm/s"));
  logserial::linha(F("Fim de ciclo\n"));

  azul3.velocidade = 0;
}

// O trecho começa quando o sinal cai e termina quando volta, desde que tenha
// durado mais que o mínimo (passagens curtas são descartadas como ruído).
void atualizarTrecho(Posicao posicao) {
  Trecho& trecho = trechos[posicao];
  const bool sinal = carrinhos::sinal(posicao);

  if (!sinal && !trecho.emCurso) {
    trecho.emCurso = true;
    trecho.inicioMs = millis();
  }

  const unsigned long decorridoMs = millis() - trecho.inicioMs;
  if (!sinal) return;

  if (decorridoMs < config::trecho::kDuracaoMinimaMs) {
    trecho.emCurso = false;
  } else if (trecho.emCurso && decorridoMs > config::trecho::kDuracaoMinimaMs) {
    trecho.emCurso = false;
    trecho.duracaoS = decorridoMs / 1000.0;
    trecho.velocidade = trecho.comprimento / trecho.duracaoS;
    imprimirResumoDaVolta();
    producao::aoConcluirTrecho(posicao);
  }
}

}  // namespace

void atualizar() {
  for (uint8_t i = 0; i < carrinhos::kNumPosicoes; i++) {
    atualizarTrecho(static_cast<Posicao>(i));
  }
}

void zerarVelocidades() {
  for (Trecho& t : trechos) t.velocidade = 0;
}

}  // namespace cronometro
