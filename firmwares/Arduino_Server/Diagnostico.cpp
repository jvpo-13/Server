#include "Diagnostico.h"

#include <ProjetoThomas.h>

#include "Carrinhos.h"
#include "Config.h"
#include "Estado.h"

namespace diagnostico {

void atualizar() {
  static unsigned long ultimaImpressaoMs = 0;

  if (!config::kDiagnostico) return;
  if (millis() - ultimaImpressaoMs <= config::kPeriodoDiagnosticoMs) return;
  ultimaImpressaoMs = millis();

  using carrinhos::sinal;
  logserial::linha(F("Bolinhas 1: "), estado::contagemBolinha1);
  logserial::linha(F("Bolinhas 2: "), estado::contagemBolinha2);
  logserial::linha(F("CA1 : "), sinal(carrinhos::kAzul1));
  logserial::linha(F("CA2 : "), sinal(carrinhos::kAzul2));
  logserial::linha(F("CA3 : "), sinal(carrinhos::kAzul3));
  logserial::linha(F("CL : "), sinal(carrinhos::kLaranja));
  logserial::linha(F("CV : "), sinal(carrinhos::kVerde));
  logserial::linha();
}

}  // namespace diagnostico
