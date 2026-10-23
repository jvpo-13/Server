#pragma once

// Servidor BLE para o carrinho (ESP32-C3).

#include <ProjetoThomas.h>

namespace servidorBle {

void iniciar();

// Copia a última telemetria recebida do carrinho, se houver uma nova.
bool lerTelemetria(protocolo::Telemetria& telemetria);

// Notifica o carrinho quando a velocidade muda e após cada reconexão.
void publicarVelocidade(float velocidade);

}  // namespace servidorBle
