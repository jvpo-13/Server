#include "Producao.h"

#include <ProjetoThomas.h>

#include "Config.h"
#include "Cronometro.h"
#include "Estado.h"
#include "LinkEsp32.h"

namespace producao {
namespace {

constexpr unsigned long kIntervaloAvisoLocalMs = 5000;

void atualizarRestantes() {
  estado::nBolasRestantes = max(0, estado::nBolas - estado::nBolasDepositadas);
}

void atualizarTempoRestante() {
  if (estado::tempoTotalS <= 0) return;
  const unsigned long decorridoS = (millis() - estado::inicioProducaoMs) / 1000;
  estado::tempoRestanteS = estado::tempoTotalS - static_cast<int>(decorridoS);
}

// Velocidade necessária para completar `ciclos` voltas em `tempoS` segundos.
float calcularVelocidade(int ciclos, int tempoS) {
  using namespace config::planejamento;
  const float percursoTotal = kPercursoPadrao + kPercursoVariavel;
  return (percursoTotal * percursoTotal * ciclos / tempoS -
          config::velocidade::kPadrao * kPercursoPadrao) /
         kPercursoVariavel;
}

// Volta completa: recalcula o que falta e decide se a ordem terminou.
void aoCompletarVolta() {
  atualizarRestantes();
  logserial::linha(F("Bolas restantes: "), estado::nBolasRestantes);

  if (estado::nBolasRestantes <= 0) {
    encerrar();
    logserial::linha(F("Fim de produção, aguardando nova ordem..."));
    return;
  }

  atualizarTempoRestante();
  estado::velocidadeCarro = estado::velocidadeAlvo;
  logserial::linha(F("Tempo Restante: "), estado::tempoRestanteS);
  logserial::linha(F("Velocidade Calculada: "), estado::velocidadeAlvo);
  linkEsp32::enviarVelocidade();
}

}  // namespace

void lerOrdemLocal() {
  static unsigned long ultimoAvisoMs = 0;
  static bool avisou = false;

  if (estado::nBolas != 0) return;

  if (Serial.available() > 0) {
    const int leitura = Serial.parseInt();
    if (leitura <= 0) return;

    if (leitura % config::bolinha::kBolasPorCiclo != 0) {
      logserial::linha(F("Erro! "), leitura,
                       F(" é um valor invalido. Escolha um multiplo de quatro"));
    } else {
      estado::nBolas = leitura;
      logserial::linha(F("Quantidade de bolas desejadas: "), estado::nBolas);
      return;
    }
  }

  if (!avisou || millis() - ultimoAvisoMs >= kIntervaloAvisoLocalMs) {
    logserial::linha(F("\nDigite o numero de bolinhas desejadas"));
    ultimoAvisoMs = millis();
    avisou = true;
  }
}

void planejar() {
  if (estado::nBolas == 0) estado::tempoTotalS = 0;
  if (estado::nBolas <= 0 || estado::tempoTotalS != 0) return;

  atualizarRestantes();
  const int ciclosCompletos = estado::nBolasRestantes / config::bolinha::kBolasPorCiclo;
  estado::tempoTotalS = ciclosCompletos * config::planejamento::kTempoCicloS;
  if (estado::tempoTotalS == 0) return;  // nada a produzir

  estado::inicioProducaoMs = millis();
  estado::tempoRestanteS = estado::tempoTotalS;
  logserial::linha(F("\nIniciando..."));
  logserial::linha(F("Tempo Total: "), estado::tempoTotalS);

  if (config::kModoLocal) {
    const float ciclosParciais =
        static_cast<float>(estado::nBolasRestantes) / config::bolinha::kBolasPorCiclo;
    const int ciclos = round(ciclosParciais + 0.25);
    estado::velocidadeAlvo = calcularVelocidade(ciclos, estado::tempoTotalS);
    logserial::linha(F("Velocidade calculada: "), estado::velocidadeAlvo);
    estado::velocidadeAlvo *= config::planejamento::kFatorCorrecao;
    logserial::linha(F("Velocidade corrigida: "), estado::velocidadeAlvo);
  }

  estado::velocidadeCarro = estado::velocidadeAlvo;
  linkEsp32::enviarVelocidade();
}

void sincronizarDepositadas() {
  if (!carrinhos::passouPeloAzul3()) return;
  if (estado::nBolasDepositadas == estado::contagemBolinha2) return;

  estado::nBolasDepositadas = estado::contagemBolinha2;
  linkEsp32::enviarVelocidade();
}

void aoConcluirTrecho(carrinhos::Posicao posicao) {
  switch (posicao) {
    case carrinhos::kAzul1:
      estado::velocidadeCarro = config::velocidade::kPadrao;
      linkEsp32::enviarVelocidade();
      break;
    case carrinhos::kAzul3:
      aoCompletarVolta();
      break;
    case carrinhos::kLaranja:
      estado::velocidadeCarro = estado::velocidadeAlvo;
      break;
    default:
      break;
  }
}

void encerrar() {
  cronometro::zerarVelocidades();

  estado::nBolasRestantes = 0;
  estado::nBolasDepositadas = estado::nBolas;
  estado::contagemBolinha2 = estado::nBolasDepositadas;
  estado::contagemBolinha1 = estado::contagemBolinha2;

  estado::velocidadeAlvo = 0;
  estado::velocidadeCarro = 0;
  linkEsp32::enviarVelocidade();

  // No modo local não há OPC para reiniciar: libera a próxima ordem.
  if (config::kModoLocal) limpar();
}

void limpar() {
  cronometro::zerarVelocidades();

  estado::nBolasDepositadas = 0;
  estado::contagemBolinha2 = 0;
  estado::contagemBolinha1 = 0;
  estado::nBolas = 0;
  estado::tempoTotalS = 0;

  estado::velocidadeAlvo = 0;
  estado::velocidadeCarro = 0;
  linkEsp32::enviarVelocidade();

  estado::start = false;
}

}  // namespace producao
