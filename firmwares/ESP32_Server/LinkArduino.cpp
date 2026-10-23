#include "LinkArduino.h"

#include "Config.h"

namespace linkArduino {
namespace {

char linha[config::kTamanhoBufferUart];
size_t tamanhoLinha = 0;

// Converte uma linha recebida em velocidade. Linhas vazias, ilegíveis ou "0"
// são ignoradas; valores negativos significam parar.
bool interpretar(const char* texto, float& velocidade) {
  const float valor = atof(texto);
  if (valor == 0) return false;
  velocidade = valor < 0 ? 0 : valor;
  return true;
}

}  // namespace

void iniciar() {
  Serial1.begin(protocolo::kBaudUart, SERIAL_8N1, config::pino::kRxArduino,
                config::pino::kTxArduino);
}

bool receberVelocidade(float& velocidade) {
  bool recebeu = false;

  while (Serial1.available() > 0) {
    const char c = Serial1.read();
    if (c == '\r') continue;

    if (c == '\n') {
      linha[tamanhoLinha] = '\0';
      tamanhoLinha = 0;
      if (interpretar(linha, velocidade)) {
        recebeu = true;
        logserial::linha("Velocidade recebida do Arduino: ", velocidade);
      }
    } else if (tamanhoLinha < sizeof(linha) - 1) {
      linha[tamanhoLinha++] = c;
    }
  }
  return recebeu;
}

void enviarTelemetria(const protocolo::Telemetria& telemetria) {
  const String mensagem = protocolo::formatarTelemetriaUart(telemetria);
  Serial1.print(mensagem);
  logserial::imprimir("Dados enviados ao Arduino:\n", mensagem);
}

}  // namespace linkArduino
