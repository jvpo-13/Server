#pragma once

// UART com o Arduino Mega (Serial1).

#include <ProjetoThomas.h>

namespace linkArduino {

void iniciar();

// Lê os comandos de velocidade recebidos. Retorna true e preenche
// `velocidade` se chegou um comando válido ("-1" = parar -> 0).
bool receberVelocidade(float& velocidade);

void enviarTelemetria(const protocolo::Telemetria& telemetria);

}  // namespace linkArduino
