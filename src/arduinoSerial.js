// Comunicação direta com o Arduino Mega pela USB (sem Plant Simulation).
//
// O Mega usa a biblioteca OPC (OPCSerial), que fala um protocolo de texto simples:
//   ler:     "Item\r"        -> o Mega responde com o valor numa linha ("22.50\r\n")
//   escrever "Item=valor\r"  -> sem resposta
// Só um programa pode abrir a porta COM por vez: ou o ArduinoOPCServer, ou este servidor.
const { SerialPort } = require('serialport');
const { ReadlineParser } = require('@serialport/parser-readline');
const config = require('./config');

// Itens lidos em cada ciclo (nomes do firmware atual, firmwares/Arduino_Server/Opc.cpp)
const ITENS_LEITURA = [
  'OPC_CV', 'OPC_CL', 'OPC_CA1', 'OPC_CA2', 'OPC_CA3',
  'Servo', 'OPC_Bola1', 'OPC_Bola2',
  'Velocidade', 'Tempo_Ligado', 'Distancia_Percorrida', 'Nivel_Bateria',
  'N_Bolas', 'Bolas_Restantes', 'Tempo_Restante', 'Start',
];

const TIMEOUT_RESPOSTA_MS = 500;
const ESPERA_BOOT_MS = 2500;      // abrir a porta reinicia o Mega
const PAUSA_APOS_LEITURA_MS = 20; // a biblioteca OPC ignora uma escrita logo após uma leitura no mesmo ciclo

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

let porta = null;
let parser = null;
let pronto = false;
let fila = Promise.resolve();
let aguardando = null; // { resolve, reject, timer }

// Procura o Arduino Mega entre as portas USB (ou usa a porta fixa do config)
async function encontrarPorta() {
  if (config.MEGA_PORT) return config.MEGA_PORT;
  const lista = await SerialPort.list();
  const mega = lista.find((p) => {
    const vid = (p.vendorId || '').toLowerCase();
    const fabricante = (p.manufacturer || '').toLowerCase();
    return vid === '2341' || vid === '2a03' || vid === '1a86' || fabricante.includes('arduino');
  });
  return mega ? mega.path : null;
}

function conectado() {
  return porta !== null && pronto;
}

async function abrir(caminho) {
  if (porta) return;
  porta = new SerialPort({ path: caminho, baudRate: config.MEGA_BAUD, autoOpen: false });
  await new Promise((resolve, reject) => porta.open((err) => (err ? reject(err) : resolve())));

  parser = porta.pipe(new ReadlineParser({ delimiter: '\n' }));
  parser.on('data', (linha) => {
    if (!aguardando) return; // linha não solicitada (ex.: log do firmware)
    const { resolve, timer } = aguardando;
    aguardando = null;
    clearTimeout(timer);
    resolve(linha.trim());
  });
  porta.on('close', () => {
    console.log('[Mega] Porta serial fechada.');
    limpar();
  });
  porta.on('error', (err) => console.error('[Mega] Erro na porta serial:', err.message));

  await esperar(ESPERA_BOOT_MS);
  pronto = true;
  console.log(`[Mega] Conectado em ${caminho}.`);
}

function limpar() {
  pronto = false;
  porta = null;
  parser = null;
  if (aguardando) {
    clearTimeout(aguardando.timer);
    aguardando.reject(new Error('porta fechada'));
    aguardando = null;
  }
}

async function fechar() {
  if (!porta) return;
  const p = porta;
  pronto = false;
  await new Promise((resolve) => (p.isOpen ? p.close(() => resolve()) : resolve()));
  limpar();
}

// Coloca a operação na fila: o Mega atende um comando por vez
function enfileirar(operacao) {
  const resultado = fila.then(operacao);
  fila = resultado.catch(() => {});
  return resultado;
}

function lerItem(item) {
  return enfileirar(() => new Promise((resolve, reject) => {
    if (!conectado()) return reject(new Error('Mega desconectado'));
    const timer = setTimeout(() => {
      aguardando = null;
      reject(new Error(`sem resposta para ${item}`));
    }, TIMEOUT_RESPOSTA_MS);
    aguardando = { resolve, reject, timer };
    porta.write(item + '\r');
  }));
}

function escreverItem(item, valor) {
  return enfileirar(async () => {
    if (!conectado()) throw new Error('Mega desconectado');
    await esperar(PAUSA_APOS_LEITURA_MS);
    if (typeof valor === 'boolean') valor = valor ? 1 : 0;
    porta.write(`${item}=${valor}\r`);
    await new Promise((r) => porta.drain(r));
    await esperar(PAUSA_APOS_LEITURA_MS);
  });
}

// Lê todos os itens; devolve { item: número }
async function lerTodos() {
  const valores = {};
  for (const item of ITENS_LEITURA) {
    const texto = await lerItem(item);
    const numero = Number(texto);
    if (Number.isNaN(numero)) throw new Error(`resposta inválida para ${item}: "${texto}"`);
    valores[item] = numero;
  }
  return valores;
}

module.exports = { encontrarPorta, abrir, fechar, conectado, lerTodos, escreverItem, ITENS_LEITURA };
