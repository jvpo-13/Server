#pragma once

// UART com o ESP32 servidor (Serial1): recebe a telemetria do carrinho e
// envia o comando de velocidade.

namespace linkEsp32 {

void iniciar();

// Lê os quadros de telemetria recebidos e atualiza o estado.
void receber();

// Aplica os limites a estado::velocidadeCarro e envia o PWM correspondente.
void enviarVelocidade();

}  // namespace linkEsp32
