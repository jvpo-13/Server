// Registro da operação em planilha (operation_log.xlsx)
const fs = require('fs');
const XLSX = require('xlsx');
const config = require('./config');
const state = require('./state');

let isLogging = false;
let logData = [];
let logInterval;
const logFilePath = config.LOG_FILE_PATH;

// 1. Lista de campos a serem excluídos do log
const EXCLUDED_FIELDS = ['token', 'status']; // Adicione outros campos conforme necessário

// 2. Variável para armazenar o último estado registrado
let lastLoggedData = {};

function initializeLogFile(user) {
  const workbook = XLSX.utils.book_new();

  // Filtra os campos relevantes
  const filteredData = filterData(state.receivedData);

  // Cria planilha de metadados
  const metadataSheet = XLSX.utils.aoa_to_sheet([
    ["Usuário", user],
    ["Início", new Date().toISOString()],
    ["Campos Registrados", Object.keys(filteredData).join(", ")]
  ]);
  XLSX.utils.book_append_sheet(workbook, metadataSheet, "Metadados");

  // Cria planilha principal com cabeçalhos filtrados
  const header = ["timestamp", ...Object.keys(filteredData)];
  const dataSheet = XLSX.utils.json_to_sheet([], { header });
  XLSX.utils.book_append_sheet(workbook, dataSheet, "Dados Operacionais");

  XLSX.writeFile(workbook, logFilePath);
}

// Função para filtrar dados
function filterData(data) {
  const filtered = {...data};
  EXCLUDED_FIELDS.forEach(field => delete filtered[field]);
  return filtered;
}

// Função para comparar dados
function hasChanges(newData, lastData) {
  const keys = Object.keys(newData);
  if (keys.length !== Object.keys(lastData).length) return true;

  return keys.some(key =>
    newData[key] !== lastData[key] &&
    key !== 'timestamp' // Ignora o timestamp na comparação
  );
}

function startLogging(user) {
  if (fs.existsSync(logFilePath)) fs.unlinkSync(logFilePath);
  initializeLogFile(user);
  lastLoggedData = {}; // Reseta o último estado

  logInterval = setInterval(async () => {
    if (isLogging && Object.keys(state.receivedData).length > 0) {
      const filteredData = filterData(state.receivedData);
      const newEntry = {
        timestamp: new Date().toISOString(),
        ...filteredData
      };

      // Verifica mudanças
      if (hasChanges(filteredData, lastLoggedData)) {
        const workbook = XLSX.readFile(logFilePath);
        const worksheet = workbook.Sheets["Dados Operacionais"];

        XLSX.utils.sheet_add_json(worksheet, [newEntry], {
          skipHeader: true,
          origin: -1
        });

        XLSX.writeFile(workbook, logFilePath);
        lastLoggedData = filteredData; // Atualiza último estado
      }
    }
  }, 100);
}

// Reinicia o registro para uma nova operação (chamado pelo /StartSystem)
function restartLogging(user) {
  isLogging = true;
  //isLogging = false;
  if (logInterval) clearInterval(logInterval);
  logData = [];
  startLogging(user);
}

module.exports = { restartLogging, logFilePath };
