// Estado compartilhado entre os módulos (antes eram variáveis globais do server.js)
module.exports = {
  // Ocupação do sistema (um usuário controlando por vez)
  isOccupied: false,
  lastActiveTime: null,

  // Observadores: sessionID -> timestamp da última atividade
  activeObservers: new Map(),
  observerCount: 0,

  // Último IP visto pelo middleware de IP
  ip: '',

  // Dados recebidos do Plant Simulation e conexões TCP abertas
  receivedData: {},
  tcpConnections: new Map(),

  // Origem dos dados: 'plantsim', 'serial' ou 'nenhum' (definido por modoComunicacao.js)
  modoComunicacao: null,
};
