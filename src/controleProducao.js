// Modo serial direto: faz o papel que o modelo do Plant Simulation fazia.
// Cada parte indica o método original do Plant Simulation (C:\Export_Metodos).
const fs = require('fs');
const path = require('path');
const XLSX = require('xlsx');
const config = require('./config');
const state = require('./state');
const mega = require('./arduinoSerial');

// ---------- Ajuste de velocidade (método "OPC") ----------
const P_PADRAO = 74.4;
const P_VARIAVEL = 508.09;
const P = P_PADRAO + P_VARIAVEL;
const VELOCIDADE_PADRAO = 20;
const FCOR = 2.2;
const VEL_MAX = 25;
const VEL_MIN = 20;

function calcularVelocidade(tempoRestante, bolasRestantes) {
  let vel = 0;
  if (bolasRestantes !== 0) {
    if (tempoRestante !== 0) {
      const ciclos = Math.round(bolasRestantes / 4 + 0.25);
      vel = (P * P * ciclos / tempoRestante - VELOCIDADE_PADRAO * P_PADRAO) / P_VARIAVEL;
      vel *= FCOR;
      if (vel < 0) vel = 30;
    }
  }
  if (vel !== 0) {
    if (vel < VEL_MIN) vel = VEL_MIN;
    if (vel > VEL_MAX) vel = VEL_MAX;
  }
  return Math.round(vel * 100) / 100;
}

// ---------- JSON para o site (método "SendData") ----------
function montarDadosSite(v) {
  return {
    token: config.TCP_TOKEN,
    CV: v.OPC_CV === 1,
    CL: v.OPC_CL === 1,
    CA1: v.OPC_CA1 === 1,
    CA2: v.OPC_CA2 === 1,
    CA3: v.OPC_CA3 === 1,
    Servo: v.Servo === 1,
    Contagem_de_Bolas_1: v.OPC_Bola1,
    Contagem_de_Bolas_2: v.OPC_Bola2,
    Velocidade: String(v.Velocidade),
    Tempo_Ligado: String(v.Tempo_Ligado),
    Distancia_Percorrida: String(Math.round(v.Distancia_Percorrida / 1000 * 100) / 100), // mm -> m
    Nivel_Bateria: String(v.Nivel_Bateria),
    Active: v.N_Bolas > 0 && v.Bolas_Restantes === 0, // produção concluída
  };
}

// ---------- Tabela de dados da produção (métodos "UpdateTable" e "Save") ----------
let producao = null; // { operador, inicioMs, linhas: [], ultima: '', emAndamento }

function registrarLinha(v, velocidadeCalculada) {
  if (!producao) return;
  const linha = {
    TimeStamp: Math.round((Date.now() - producao.inicioMs) / 10) / 100, // segundos desde o início
    CV: v.OPC_CV ? 0 : 1, // o Plant Simulation gravava os sensores invertidos
    CL: v.OPC_CL ? 0 : 1,
    CA1: v.OPC_CA1 ? 0 : 1,
    CA2: v.OPC_CA2 ? 0 : 1,
    CA3: v.OPC_CA3 ? 0 : 1,
    Servo: v.Servo,
    OPC_Bola1: v.OPC_Bola1,
    OPC_Bola2: v.OPC_Bola2,
    Velocidade: v.Velocidade,
    Tempo_Ligado: v.Tempo_Ligado,
    Distancia_Percorrida: Math.round(v.Distancia_Percorrida / 1000 * 100) / 100,
    Nivel_Bateria: v.Nivel_Bateria,
    BolasCarregadas: v.N_Bolas - v.Bolas_Restantes,
    VelocidadeCalculada: velocidadeCalculada,
  };
  // Grava só quando algo mudou (fora o TimeStamp)
  const { TimeStamp, ...semTempo } = linha;
  const chave = JSON.stringify(semTempo);
  if (chave === producao.ultima) return;
  producao.ultima = chave;
  producao.linhas.push(linha);
}

function nomePasta(operador) {
  return 'User_' + String(operador || 'Desconhecido').replace(/[^A-Za-z0-9 _-]/g, '_');
}

function salvarProducao() {
  if (!producao || producao.linhas.length === 0) return;
  try {
    const d = new Date(producao.inicioMs);
    const dois = (n) => String(n).padStart(2, '0');
    const sufixo = `Data_Date_${dois(d.getDate())}_${dois(d.getMonth() + 1)}_${String(d.getFullYear()).slice(2)}` +
      `_Time_${dois(d.getHours())}_${dois(d.getMinutes())}_${dois(d.getSeconds())}`;
    const base = path.join(config.DATASAFE_PATH, nomePasta(producao.operador));
    for (const sub of ['Text', 'Excel', 'HtmlReports']) fs.mkdirSync(path.join(base, sub), { recursive: true });

    const planilha = XLSX.utils.json_to_sheet(producao.linhas);
    const livro = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(livro, planilha, 'Data');

    fs.writeFileSync(path.join(base, 'Text', sufixo + '.txt'), XLSX.utils.sheet_to_csv(planilha, { FS: '\t' }));
    XLSX.writeFile(livro, path.join(base, 'Excel', sufixo + '.xls'), { bookType: 'biff8' });
    fs.writeFileSync(path.join(base, 'HtmlReports', sufixo + '.html'), XLSX.utils.sheet_to_html(planilha));
    console.log(`[Mega] Dados da produção salvos em ${base}`);
  } catch (err) {
    console.error('[Mega] Falha ao salvar dados da produção:', err.message);
  }
}

// ---------- Início da produção (métodos "ReciveData" e "OnInit") ----------
async function iniciarProducao(nbolas, operador) {
  if (!mega.conectado()) return false;
  if (producao) salvarProducao(); // produção anterior interrompida
  producao = { operador, inicioMs: Date.now(), linhas: [], ultima: '', emAndamento: false };
  ultimaVelocidadeEnviada = null;
  await mega.escreverItem('Start', true);
  await mega.escreverItem('N_Bolas', parseInt(nbolas));
  console.log(`[Mega] Produção iniciada: ${nbolas} bolas, operador ${operador}`);
  return true;
}

// ---------- Ciclo de leitura ----------
let ultimaVelocidadeEnviada = null;
let rodando = false;

async function cicloLeitura() {
  const v = await mega.lerTodos();

  // Só considera a produção iniciada depois que o Mega aceitou a nova ordem
  if (producao && v.N_Bolas > 0 && v.Bolas_Restantes > 0) producao.emAndamento = true;

  // Recalcula a velocidade quando há produção em andamento (método "OPC")
  const vel = calcularVelocidade(v.Tempo_Restante, v.Bolas_Restantes);
  if (producao && producao.emAndamento && vel !== ultimaVelocidadeEnviada) {
    await mega.escreverItem('Velocidade', vel);
    ultimaVelocidadeEnviada = vel;
    console.log(`[Mega] Velocidade ajustada: ${vel} (restam ${v.Bolas_Restantes} bolas, ${v.Tempo_Restante} s)`);
  }

  state.receivedData = montarDadosSite(v);
  if (producao && producao.emAndamento) registrarLinha(v, vel);

  // Produção concluída: salva os dados
  if (producao && producao.emAndamento && v.Bolas_Restantes === 0) {
    salvarProducao();
    producao = null;
  }
}

async function loopLeitura() {
  if (rodando) return;
  rodando = true;
  while (mega.conectado()) {
    try {
      await cicloLeitura();
    } catch (err) {
      if (mega.conectado()) console.error('[Mega] Erro na leitura:', err.message);
    }
    await new Promise((r) => setTimeout(r, config.MEGA_PERIODO_LEITURA_MS));
  }
  rodando = false;
}

function pararProducao() {
  if (producao) salvarProducao();
  producao = null;
}

module.exports = { iniciarProducao, loopLeitura, pararProducao, calcularVelocidade, montarDadosSite };
