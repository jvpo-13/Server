#include "LinkEsp32.h"

#include <ProjetoThomas.h>

#include "Config.h"
#include "Estado.h"

namespace linkEsp32 {
namespace {

char quadro[config::uart::kTamanhoBuffer];
size_t tamanhoQuadro = 0;
unsigned long ultimoByteMs = 0;
protocolo::Telemetria telemetria;

int converterParaPwm(float velocidade) {
  using namespace config::velocidade;
  return kCoefA + velocidade * (kCoefB - kCoefC * velocidade);
}

void processarQuadro() {
  quadro[tamanhoQuadro] = '\0';
  logserial::linha(F("\nMensagem completa recebida:\n"), quadro);

  if (protocolo::lerTelemetria(quadro, protocolo::kSeparadorCampoUart, telemetria)) {
    estado::tempoLigadoS = telemetria.tempoLigadoS;
    estado::distanciaPercorridaMm = telemetria.distanciaMm;
    estado::nivelBateriaV = telemetria.bateriaV;
    logserial::linha(F("Tempo: "), telemetria.tempoLigadoS);
    logserial::linha(F("Encoder: "), telemetria.distanciaMm);
    logserial::linha(F("Bateria: "), telemetria.bateriaV);
  }
  tamanhoQuadro = 0;
}

}  // namespace

void iniciar() {
  Serial1.begin(protocolo::kBaudUart);
  pinMode(config::pino::kHabilitaEsp32, OUTPUT);
  digitalWrite(config::pino::kHabilitaEsp32, HIGH);
}

void receber() {
  while (Serial1.available() > 0) {
    const char c = Serial1.read();
    ultimoByteMs = millis();

    if (c == protocolo::kFimQuadroUart) {
      processarQuadro();
    } else if (c != '\r' && c != '\n' && tamanhoQuadro < sizeof(quadro) - 1) {
      quadro[tamanhoQuadro++] = c;
    }
  }

  if (tamanhoQuadro > 0 && millis() - ultimoByteMs > config::uart::kTimeoutQuadroMs) {
    tamanhoQuadro = 0;
    logserial::linha(F("Timeout na recepção!"));
  }
}

void enviarVelocidade() {
  float& velocidade = estado::velocidadeCarro;

  if (velocidade == 0) {
    estado::comandoMotor = protocolo::kComandoMotorParado;
  } else {
    velocidade = constrain(velocidade, config::velocidade::kMinima,
                           config::velocidade::kMaxima);
    estado::comandoMotor = converterParaPwm(velocidade);
  }

  Serial1.println(estado::comandoMotor);
  logserial::linha(F("Velocidade enviada: "), velocidade);
  logserial::linha(F("Vel Motor: "), estado::comandoMotor);
}

}  // namespace linkEsp32
