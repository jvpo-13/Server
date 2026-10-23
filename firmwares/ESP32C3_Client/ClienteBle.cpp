#include "ClienteBle.h"

#include <BLEDevice.h>

#include "Config.h"

namespace clienteBle {
namespace {

const BLEUUID kUuidServico(protocolo::kUuidServico);

BLEClient* cliente = nullptr;
BLEAdvertisedDevice* servidor = nullptr;
BLERemoteCharacteristic* caracteristica = nullptr;
volatile bool estaConectado = false;

AoReceberVelocidade tratarVelocidade = nullptr;
AoDesconectar tratarDesconexao = nullptr;

class CallbacksCliente : public BLEClientCallbacks {
  void onConnect(BLEClient*) override {
    logserial::linha("Conectado ao servidor!");
    estaConectado = true;
  }

  void onDisconnect(BLEClient*) override {
    logserial::linha("Desconectado do servidor!");
    estaConectado = false;
    if (tratarDesconexao) tratarDesconexao();
  }
};

CallbacksCliente callbacks;

void aoNotificar(BLERemoteCharacteristic*, uint8_t* dados, size_t tamanho, bool) {
  char mensagem[tamanho + 1];
  memcpy(mensagem, dados, tamanho);
  mensagem[tamanho] = '\0';
  logserial::linha("Notificação recebida: ", static_cast<const char*>(mensagem));

  protocolo::paraCadaCampo(mensagem, protocolo::kSeparadorCampoBle,
                           [](const char* chave, const char* valor) {
                             if (strcmp(chave, protocolo::kChaveVelocidade) == 0 &&
                                 tratarVelocidade) {
                               tratarVelocidade(atoi(valor));
                             }
                           });
}

void procurarServidor() {
  BLEScan* scan = BLEDevice::getScan();
  scan->setActiveScan(true);

  while (servidor == nullptr) {
    BLEScanResults* resultados = scan->start(config::kDuracaoScanS);
    for (int i = 0; i < resultados->getCount(); i++) {
      BLEAdvertisedDevice dispositivo = resultados->getDevice(i);
      if (dispositivo.haveServiceUUID() && dispositivo.isAdvertisingService(kUuidServico)) {
        servidor = new BLEAdvertisedDevice(dispositivo);
        break;
      }
    }
    scan->clearResults();
  }
}

bool conectar() {
  logserial::linha("Conectando ao servidor: ", servidor->getAddress().toString());

  if (!cliente->connect(servidor)) {
    logserial::linha("Falha na conexão!");
    return false;
  }

  BLERemoteService* servico = cliente->getService(kUuidServico);
  if (servico == nullptr) {
    logserial::linha("Serviço não encontrado!");
    cliente->disconnect();
    return false;
  }

  caracteristica = servico->getCharacteristic(protocolo::kUuidCaracteristica);
  if (caracteristica == nullptr) {
    logserial::linha("Característica não encontrada!");
    cliente->disconnect();
    return false;
  }

  if (caracteristica->canNotify()) caracteristica->registerForNotify(aoNotificar);

  estaConectado = true;
  return true;
}

}  // namespace

void iniciar(AoReceberVelocidade aoReceberVelocidade, AoDesconectar aoDesconectar) {
  tratarVelocidade = aoReceberVelocidade;
  tratarDesconexao = aoDesconectar;

  BLEDevice::init("");
  cliente = BLEDevice::createClient();
  cliente->setClientCallbacks(&callbacks);

  procurarServidor();
  conectar();
}

void manterConexao() {
  if (estaConectado) return;
  logserial::linha("Tentando reconectar...");
  conectar();
}

bool conectado() { return estaConectado; }

bool enviarTelemetria(const protocolo::Telemetria& telemetria) {
  if (!estaConectado || !caracteristica->canWrite()) return false;

  String mensagem = protocolo::formatarTelemetriaBle(telemetria);
  caracteristica->writeValue(mensagem.c_str(), mensagem.length());
  logserial::linha("Enviado ao servidor:\n", mensagem, "\n");
  return true;
}

}  // namespace clienteBle
