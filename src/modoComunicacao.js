// Escolhe automaticamente como o site recebe os dados do sistema físico:
//   - ArduinoOPCServer aberto  -> modo Plant Simulation (este servidor solta a porta COM)
//   - OPC fechado + Mega na USB -> modo serial direto
//   - nenhum dos dois           -> sem dados (como quando o Plant Simulation está desligado)
const { execFile } = require('child_process');
const config = require('./config');
const state = require('./state');
const mega = require('./arduinoSerial');
const controle = require('./controleProducao');

let verificando = false;

function opcServerAberto() {
  return new Promise((resolve) => {
    execFile('tasklist', ['/FI', `IMAGENAME eq ${config.OPC_SERVER_EXE}`, '/NH'], { windowsHide: true }, (err, stdout) => {
      resolve(!err && stdout.toLowerCase().includes(config.OPC_SERVER_EXE.toLowerCase()));
    });
  });
}

function mudarModo(novo, detalhe) {
  if (state.modoComunicacao === novo) return;
  state.modoComunicacao = novo;
  const textos = {
    plantsim: 'OPC detectado: usando o Plant Simulation (porta COM liberada)',
    serial: `Modo serial direto${detalhe ? ` (${detalhe})` : ''}`,
    nenhum: 'Sem conexão com o sistema físico (OPC fechado e Mega não encontrado)',
  };
  console.log(`[Mega] ${textos[novo]}`);
}

async function verificar() {
  if (verificando) return;
  verificando = true;
  try {
    if (await opcServerAberto()) {
      if (mega.conectado()) {
        controle.pararProducao();
        await mega.fechar();
        state.receivedData = {};
      }
      mudarModo('plantsim');
      return;
    }

    if (mega.conectado()) return; // já em modo serial

    const caminho = await mega.encontrarPorta();
    if (!caminho) {
      mudarModo('nenhum');
      return;
    }
    try {
      await mega.abrir(caminho);
      mudarModo('serial', caminho);
      controle.loopLeitura();
    } catch (err) {
      // Porta ocupada por outro programa ou Mega desconectado no meio
      await mega.fechar();
      if (state.modoComunicacao !== 'nenhum') console.error(`[Mega] Não foi possível abrir ${caminho}:`, err.message);
      mudarModo('nenhum');
    }
  } finally {
    verificando = false;
  }
}

function iniciarDeteccao() {
  if (!config.MEGA_SERIAL_HABILITADO) return;
  verificar();
  setInterval(verificar, config.MEGA_PERIODO_DETECCAO_MS);
}

module.exports = { iniciarDeteccao };
