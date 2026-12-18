// Configurações centrais do servidor (caminhos, portas, endereços)
const path = require('path');

// Pasta raiz do projeto (onde ficam public/, thomas/, DataSafeMV/ etc.)
const ROOT = path.join(__dirname, '..');

module.exports = {
  ROOT,
  DOMAIN: 'hd2d.fem.unicamp.br',

  // Pastas servidas
  PUBLIC_PATH: path.join(ROOT, 'public'),
  THOMAS_PATH: path.join(ROOT, 'thomas'),
  PIPEFA_PATH: path.join(ROOT, 'pipefa'),
  NODE_MODULES_PATH: path.join(ROOT, 'node_modules'),
  DATASAFE_PATH: path.join(ROOT, 'DataSafeMV'),
  LOG_FILE_PATH: path.join(ROOT, 'operation_log.xlsx'),

  // Portas
  HTTPS_PORT: 443,
  HTTP_PORT: 80,
  TCP_PORT: 30000,
  HOST: '0.0.0.0',

  // Certificados (Let's Encrypt / Certbot)
  CERT_DIR: 'C:/Certbot/live/hd2d.fem.unicamp.br',
  ACME_WEBROOT: 'C:/Certbot/webroot', // usada pelo Certbot (modo webroot)
  CERTBOT_EXE: 'C:/Program Files/Certbot/bin/certbot.exe',

  // Token da comunicação TCP com o Plant Simulation
  TCP_TOKEN: '123456',

  // Serviços externos
  CHAT_API_URL: 'http://143.106.61.220:1234/v1/chat/completions',
  CHAT_WS_TARGET: 'ws://localhost:1234',
  VIDEO_TARGET: 'http://localhost:5000',
  BRACO_ROBOTICO_TARGET: 'http://143.106.61.229:80/',

  // Tempo sem atividade para liberar o sistema / remover observador
  INACTIVITY_MS: 11 * 1000,
};
