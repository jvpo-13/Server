#include "ServidorBle.h"

#include <BLEDevice.h>
#include <BLEServer.h>
#include <BLEUtils.h>

#include "Config.h"

namespace servidorBle {
namespace {

BLECharacteristic* caracteristica = nullptr;

// Os callbacks BLE rodam em outra tarefa do FreeRTOS: o acesso aos dados
// compartilhados com o loop() é protegido por esta seção crítica.
portMUX_TYPE trava = portMUX_INITIALIZER_UNLOCKED;
protocolo::Telemetria telemetria;
bool telemetriaNova = false;
bool reenvioPendente = true;
unsigned long conexaoMs = 0;

float ultimaVelocidade = 0;

class CallbacksServidor : public BLEServerCallbacks {
  void onConnect(BLEServer*) override {
    logserial::linha("\nCliente conectado.\n");
    portENTER_CRITICAL(&trava);
    reenvioPendente = true;
    conexaoMs = millis();
    portEXIT_CRITICAL(&trava);
  }

  void onDisconnect(BLEServer* servidor) override {
    logserial::linha("\nCliente desconectado.\n");
    servidor->startAdvertising();
    logserial::linha("\nPronto para aceitar novas conexões.\n");
  }
};

class CallbacksCaracteristica : public BLECharacteristicCallbacks {
  void onWrite(BLECharacteristic* origem) override {
    String valor = origem->getValue();
    if (valor.length() == 0) return;
    logserial::linha("Valores recebidos do cliente:\n", valor, "\n");

    // Só esta tarefa escreve em `recebida`; campos ausentes mantêm o último valor.
    static protocolo::Telemetria recebida;
    if (!protocolo::lerTelemetria(&valor[0], protocolo::kSeparadorCampoBle, recebida)) return;

    portENTER_CRITICAL(&trava);
    telemetria = recebida;
    telemetriaNova = true;
    portEXIT_CRITICAL(&trava);
  }
};

bool deveReenviar() {
  portENTER_CRITICAL(&trava);
  const bool deve = reenvioPendente && millis() - conexaoMs >= config::kAtrasoReenvioMs;
  if (deve) reenvioPendente = false;
  portEXIT_CRITICAL(&trava);
  return deve;
}

}  // namespace

void iniciar() {
  BLEDevice::init(protocolo::kNomeServidorBle);
  BLEServer* servidor = BLEDevice::createServer();
  servidor->setCallbacks(new CallbacksServidor());

  BLEService* servico = servidor->createService(protocolo::kUuidServico);
  caracteristica = servico->createCharacteristic(
      protocolo::kUuidCaracteristica, BLECharacteristic::PROPERTY_READ |
                                          BLECharacteristic::PROPERTY_WRITE |
                                          BLECharacteristic::PROPERTY_NOTIFY);
  caracteristica->setCallbacks(new CallbacksCaracteristica());
  caracteristica->setValue("Inicializado");
  servico->start();

  BLEAdvertising* anuncio = BLEDevice::getAdvertising();
  anuncio->addServiceUUID(protocolo::kUuidServico);
  anuncio->start();
  logserial::linha("Servidor BLE pronto!");
}

bool lerTelemetria(protocolo::Telemetria& destino) {
  portENTER_CRITICAL(&trava);
  const bool nova = telemetriaNova;
  if (nova) {
    destino = telemetria;
    telemetriaNova = false;
  }
  portEXIT_CRITICAL(&trava);
  return nova;
}

void publicarVelocidade(float velocidade) {
  const bool mudou = velocidade != ultimaVelocidade;
  if (!mudou && !deveReenviar()) return;

  ultimaVelocidade = velocidade;
  const String mensagem = protocolo::formatarVelocidadeBle(velocidade);
  caracteristica->setValue(mensagem.c_str());
  caracteristica->notify();
  logserial::linha("Enviado para o cliente: ", mensagem, "\n");
}

}  // namespace servidorBle
