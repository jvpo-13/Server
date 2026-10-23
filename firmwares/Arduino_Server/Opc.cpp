#include "Opc.h"

#include <OPC.h>

#include "Carrinhos.h"
#include "Estado.h"
#include "LinkEsp32.h"
#include "Producao.h"

namespace opc {
namespace {

OPCSerial servidor;

// Callbacks genéricos: um por variável, gerados pelo compilador.
template <typename T, T* variavel>
T leituraEscrita(const char*, const opcOperation operacao, const T valor) {
  if (operacao == opc_opwrite) *variavel = valor;
  return *variavel;
}

template <carrinhos::Posicao posicao>
bool sensorCarrinho(const char*, const opcOperation, const bool) {
  return carrinhos::sinal(posicao);
}

// Callbacks com efeito colateral.
float velocidade(const char*, const opcOperation operacao, const float valor) {
  if (operacao == opc_opwrite) {
    estado::velocidadeAlvo = valor;
    estado::velocidadeCarro = valor;
    linkEsp32::enviarVelocidade();
  }
  return estado::velocidadeAlvo;
}

// "Start" funciona como comando de reinício: escrever true limpa a ordem.
bool start(const char*, const opcOperation operacao, const bool valor) {
  if (operacao == opc_opwrite) {
    estado::start = valor;
    if (estado::start) producao::limpar();
  }
  return estado::start;
}

}  // namespace

void iniciar() {
  using namespace estado;
  servidor.setup();

  servidor.addItem("Velocidade", opc_readwrite, opc_float, velocidade);

  servidor.addItem("Tempo_Ligado", opc_readwrite, opc_int, leituraEscrita<int, &tempoLigadoS>);
  servidor.addItem("Distancia_Percorrida", opc_readwrite, opc_int, leituraEscrita<int, &distanciaPercorridaMm>);
  servidor.addItem("Nivel_Bateria", opc_readwrite, opc_float, leituraEscrita<float, &nivelBateriaV>);

  servidor.addItem("Tempo_Restante", opc_readwrite, opc_int, leituraEscrita<int, &tempoRestanteS>);
  servidor.addItem("Bolas_Restantes", opc_readwrite, opc_int, leituraEscrita<int, &nBolasRestantes>);

  servidor.addItem("N_Bolas", opc_readwrite, opc_int, leituraEscrita<int, &nBolas>);
  servidor.addItem("Tempo_Total", opc_readwrite, opc_int, leituraEscrita<int, &tempoTotalS>);

  servidor.addItem("Servo", opc_readwrite, opc_bool, leituraEscrita<bool, &alimentadorAberto>);
  servidor.addItem("Start", opc_readwrite, opc_bool, start);

  servidor.addItem("OPC_CA1", opc_read, opc_bool, sensorCarrinho<carrinhos::kAzul1>);
  servidor.addItem("OPC_CA2", opc_read, opc_bool, sensorCarrinho<carrinhos::kAzul2>);
  servidor.addItem("OPC_CA3", opc_read, opc_bool, sensorCarrinho<carrinhos::kAzul3>);
  servidor.addItem("OPC_CL", opc_read, opc_bool, sensorCarrinho<carrinhos::kLaranja>);
  servidor.addItem("OPC_CV", opc_read, opc_bool, sensorCarrinho<carrinhos::kVerde>);

  servidor.addItem("OPC_Bola1", opc_readwrite, opc_int, leituraEscrita<int, &contagemBolinha1>);
  servidor.addItem("OPC_Bola2", opc_readwrite, opc_int, leituraEscrita<int, &contagemBolinha2>);

  servidor.addItem("OPC_Velocidade_Media", opc_readwrite, opc_float, leituraEscrita<float, &velocidadeMedia>);
}

void processar() { servidor.processOPCCommands(); }

}  // namespace opc
