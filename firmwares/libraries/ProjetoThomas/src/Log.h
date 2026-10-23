#pragma once

// Log no monitor serial em uma linha só:
//   logserial::linha(F("Bolas restantes: "), restantes);
// equivale a uma sequência de Serial.print(...) seguida de Serial.println().

#include <Arduino.h>

namespace logserial {

inline bool& habilitado() {
  static bool ativo = true;
  return ativo;
}

inline void imprimir() {}

template <typename Primeiro, typename... Resto>
void imprimir(const Primeiro& valor, const Resto&... resto) {
  if (!habilitado()) return;
  Serial.print(valor);
  imprimir(resto...);
}

template <typename... Valores>
void linha(const Valores&... valores) {
  if (!habilitado()) return;
  imprimir(valores...);
  Serial.println();
}

}  // namespace logserial
