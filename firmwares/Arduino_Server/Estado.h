#pragma once

// Variáveis de processo compartilhadas entre os módulos.
// A maioria é exposta ao supervisório pelo OPC (nome do item entre aspas).

namespace estado {

// Ordem de produção
extern int nBolas;             // "N_Bolas"
extern int nBolasDepositadas;
extern int nBolasRestantes;    // "Bolas_Restantes"
extern bool start;             // "Start" (comando de reinício)

// Contagem de bolinhas nos sensores 1 e 2
extern int contagemBolinha1;   // "OPC_Bola1"
extern int contagemBolinha2;   // "OPC_Bola2"
extern bool alimentadorAberto; // "Servo"

// Tempo de produção
extern int tempoTotalS;        // "Tempo_Total"
extern int tempoRestanteS;     // "Tempo_Restante"
extern unsigned long inicioProducaoMs;

// Velocidade
extern float velocidadeAlvo;   // "Velocidade"
extern float velocidadeCarro;  // velocidade enviada ao carrinho (após limites)
extern int comandoMotor;       // PWM enviado ao ESP32
extern float velocidadeMedia;  // "OPC_Velocidade_Media"

// Telemetria do carrinho
extern int tempoLigadoS;          // "Tempo_Ligado"
extern int distanciaPercorridaMm; // "Distancia_Percorrida"
extern float nivelBateriaV;       // "Nivel_Bateria"

}  // namespace estado
