# Firmwares

```
ESP32-C3 (carrinho) ──BLE──> ESP32 (servidor) ──UART 9600──> Arduino Mega ──USB/OPC──> supervisório
        <── velocidade ──             <── PWM ("-1" = parar) ──
        ── telemetria: Tempo, Encoder, Bateria ──>
```

| Pasta | Placa (FQBN) | Papel |
|---|---|---|
| `Arduino_Server/` | `arduino:avr:mega` | Sensores da pista, cronometragem, planejamento da produção, OPC |
| `ESP32_Server/` | `esp32:esp32:esp32` | Ponte UART ⇄ BLE |
| `ESP32C3_Client/` | `esp32:esp32:XIAO_ESP32C3` | Motor, encoder e bateria do carrinho |
| `libraries/ProjetoThomas/` | todas | Protocolo (UUIDs, chaves, formatos) e log compartilhados |

O sketchbook do Arduino IDE deve apontar para esta pasta (`firmwares/`), para que
`libraries/ProjetoThomas` seja encontrada. Qualquer mudança em `Protocolo.h`
exige regravar as três placas.

## Convenções

- Cada sketch tem um `.ino` só com `setup()`/`loop()`; a lógica fica em módulos `.h/.cpp`.
- Um módulo = um `namespace` com funções `iniciar()` / `atualizar()`; detalhes internos
  ficam em `namespace { }` no `.cpp`.
- Pinos, calibração e tempos ficam em `Config.h`, como `constexpr` (nada de `#define`).
- Constantes: `kNomeConstante`. Funções e variáveis: `camelCase`. Tipos: `PascalCase`.
- Nada de `delay()` no laço principal do Mega: temporizações usam `millis()`.
- Log via `logserial::linha(...)`; no Mega use `F("...")` para manter as strings na flash.
  Atenção: no Mega o log sai na mesma Serial do OPC (`config::kLogSerial` desliga).

## Compilar pela linha de comando

```sh
arduino-cli compile -b arduino:avr:mega Arduino_Server
arduino-cli compile -b esp32:esp32:esp32 ESP32_Server
arduino-cli compile -b esp32:esp32:XIAO_ESP32C3 ESP32C3_Client
```
