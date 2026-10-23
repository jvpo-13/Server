// Arduino Mega: controle da linha de produção.
//
// Lê os sensores da pista e das bolinhas, cronometra os carrinhos, calcula a
// velocidade e a envia ao carrinho (via ESP32). Expõe o estado pelo OPC.
//
// Módulos:
//   Config       pinagem e calibração
//   Estado       variáveis de processo (itens OPC)
//   Carrinhos    sensores de posição
//   Bolinhas     contagem, comporta e alimentador
//   Cronometro   tempo e velocidade de cada trecho
//   Producao     ordem de produção
//   LinkEsp32    UART com o ESP32 servidor
//   Opc          itens OPC
//   Diagnostico  impressão periódica dos sensores

#include <ProjetoThomas.h>

#include "Bolinhas.h"
#include "Carrinhos.h"
#include "Config.h"
#include "Cronometro.h"
#include "Diagnostico.h"
#include "LinkEsp32.h"
#include "Opc.h"
#include "Producao.h"

void setup() {
  Serial.begin(config::kBaudUsb);
  logserial::habilitado() = config::kLogSerial;

  linkEsp32::iniciar();
  carrinhos::iniciar();
  bolinhas::iniciar();
  opc::iniciar();

  producao::limpar();
}

void loop() {
  diagnostico::atualizar();
  linkEsp32::receber();
  if (config::kModoLocal) producao::lerOrdemLocal();

  bolinhas::atualizarContagem();
  carrinhos::atualizar();
  producao::sincronizarDepositadas();

  cronometro::atualizar();
  producao::planejar();

  opc::processar();
  bolinhas::atualizarAlimentador();
}
