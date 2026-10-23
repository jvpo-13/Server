#pragma once

// Cliente BLE que se conecta ao ESP32 servidor.

#include <ProjetoThomas.h>

namespace clienteBle {

using AoReceberVelocidade = void (*)(int pwm);
using AoDesconectar = void (*)();

// Procura o servidor (bloqueia até encontrá-lo) e se conecta.
void iniciar(AoReceberVelocidade aoReceberVelocidade, AoDesconectar aoDesconectar);

// Tenta reconectar se a conexão caiu.
void manterConexao();

bool conectado();

bool enviarTelemetria(const protocolo::Telemetria& telemetria);

}  // namespace clienteBle
