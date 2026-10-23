#include "Estado.h"

namespace estado {

int nBolas = 0;
int nBolasDepositadas = 0;
int nBolasRestantes = 0;
bool start = false;

int contagemBolinha1 = 0;
int contagemBolinha2 = 0;
bool alimentadorAberto = false;

int tempoTotalS = 0;
int tempoRestanteS = 0;
unsigned long inicioProducaoMs = 0;

float velocidadeAlvo = 0;
float velocidadeCarro = 0;
int comandoMotor = 0;
float velocidadeMedia = 0;

int tempoLigadoS = 0;
int distanciaPercorridaMm = 0;
float nivelBateriaV = 0;

}  // namespace estado
