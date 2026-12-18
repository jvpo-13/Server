// Servidores HTTP/HTTPS, certificados Let's Encrypt e renovação automática
const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const child_process = require('child_process');
const config = require('./config');

const ACME_PREFIX = '/.well-known/acme-challenge/';

function loadCerts() {
  return {
    key: fs.readFileSync(path.join(config.CERT_DIR, 'privkey.pem')),
    cert: fs.readFileSync(path.join(config.CERT_DIR, 'fullchain.pem')),
  };
}

function createServers(app) {
  const options = loadCerts();

  // Responde ao desafio do Certbot antes de qualquer middleware/redirecionamento
  const httpServer = http.createServer((req, res) => {
    if (req.url && req.url.startsWith(ACME_PREFIX)) {
      const token = req.url.slice(ACME_PREFIX.length).split('?')[0];
      if (!/^[A-Za-z0-9_-]+$/.test(token)) {
        res.writeHead(404); return res.end();
      }
      return fs.readFile(path.join(config.ACME_WEBROOT, '.well-known', 'acme-challenge', token), (err, data) => {
        if (err) { res.writeHead(404); return res.end(); }
        res.writeHead(200, { 'Content-Type': 'text/plain' });
        res.end(data);
      });
    }
    app(req, res);
  });
  const server = https.createServer(options, app);

  // Recarrega o certificado automaticamente quando o Certbot renova (sem reiniciar)
  let certReloadTimer = null;
  function reloadCerts() {
    try {
      server.setSecureContext(loadCerts());
      console.log('[HTTPS] Certificado recarregado com sucesso.');
    } catch (err) {
      console.error('[HTTPS] Falha ao recarregar certificado:', err.message);
    }
  }
  try {
    fs.watch(config.CERT_DIR, () => {
      clearTimeout(certReloadTimer);
      certReloadTimer = setTimeout(reloadCerts, 5000);
    });
  } catch (err) {
    console.error('[HTTPS] Não foi possível monitorar', config.CERT_DIR, err.message);
  }
  // Garantia extra: recarrega a cada 12h (fs.watch pode falhar com links simbólicos)
  setInterval(reloadCerts, 12 * 60 * 60 * 1000);

  // Ao ligar, tenta renovar o certificado (cobre o caso do servidor ficar meses desligado).
  // O Certbot só renova se faltar menos de 30 dias ou se já estiver vencido.
  function renewCertsOnStartup() {
    if (!fs.existsSync(config.CERTBOT_EXE)) return;
    setTimeout(() => {
      console.log('[HTTPS] Verificando renovação do certificado...');
      child_process.execFile(config.CERTBOT_EXE, ['renew', '--quiet'], { windowsHide: true }, (err, stdout, stderr) => {
        if (err) {
          console.error('[HTTPS] Falha na renovação (o servidor precisa rodar como administrador):', (stderr || err.message).trim());
          return;
        }
        reloadCerts();
      });
    }, 10000);
  }

  return { httpServer, server, reloadCerts, renewCertsOnStartup };
}

module.exports = { createServers };
