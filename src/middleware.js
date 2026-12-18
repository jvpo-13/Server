// Middlewares gerais: compressão, cabeçalhos, CORS, arquivos estáticos e sessão
const path = require('path');
const express = require('express');
const compression = require('compression');
const cors = require('cors');
const session = require('express-session');
const fs = require('fs');
const config = require('./config');
const state = require('./state');

// ======== CONFIGURAÇÃO DE COMPRESSÃO E CABEÇALHOS ======== //
function registerCompressionAndHeaders(app) {
  app.use(compression({
    level: 9, // Nível de compressão (1-9)
    threshold: 0, // Comprime todos os recursos
    filter: (req, res) => {
      // Habilita compressão para CSS/JS mesmo se houver outros middlewares
      return /text|javascript|css/.test(res.getHeader('Content-Type'));
    }
  }));

  app.use((req, res, next) => {
    res.setHeader(
      "Permissions-Policy",
      "geolocation=(), camera=(), microphone=(), payment=()"
    );
    res.setHeader("X-Content-Type-Options", "nosniff");
    next();
  });
}

// ======== CORS E CONTENT-TYPE ======== //
function registerCors(app) {
  /*
  app.use(cors({
    origin: 'https://hd2d.fem.unicamp.br',
    credentials: true,
    methods: ['GET', 'POST', 'PUT']
  }));
  */

  app.use(cors({
    origin: ['https://hd2d.fem.unicamp.br', 'http://143.106.61.229:80'],
    credentials: true,
    methods: ['GET', 'POST', 'PUT'],
    exposedHeaders: ['Content-Encoding', 'Cache-Control', 'Content-Type'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Cookie', 'Accept', 'Sec-WebSocket-Protocol']
  }));

  // Garante o Content-Type correto de .css/.js enviados com res.send
  app.use((req, res, next) => {
    const originalSend = res.send;
    res.send = function (body) {
      if (typeof body === 'string') {
        const ext = path.extname(req.path);
        if (ext === '.css') this.set('Content-Type', 'text/css');
        if (ext === '.js') this.set('Content-Type', 'application/javascript');
      }
      originalSend.call(this, body);
    };
    next();
  });
}

// ======== ARQUIVOS ESTÁTICOS ======== //
function registerStatic(app) {
  app.use('/', express.static(config.PUBLIC_PATH, {
    immutable: true, // Para versões com hash no nome do arquivo
    maxAge: '1y', // 31536000 segundos
    setHeaders: (res, path) => {
      res.setHeader(
        'Cache-Control',
        path.endsWith('.css') || path.endsWith('.js')
          ? 'public, max-age=31536000, immutable'
          : 'public, max-age=604800' // 1 semana para outros arquivos
      );
    }
  }));
  app.use('/', express.static(config.THOMAS_PATH));
  app.use('/', express.static(config.NODE_MODULES_PATH));
  app.use(express.json());
}

// ======== SESSÃO (HTTPS) ======== //
function registerSession(app) {
  app.use(session({
    secret: 'your-secret-key', // Chave secreta para criptografar a sessão
    resave: false,
    saveUninitialized: true,
    cookie: {
      secure: true, // Deve ser true se usar HTTPS
      httpOnly: true, // Evita acesso do lado do cliente
      sameSite: 'none', // Permite envio de cookies em contextos de terceiros
      domain: '.fem.unicamp.br', // Ajuste para seu domínio
      maxAge: 15 * 60 * 1000 // Sessão expira em 15 minutos
    },
    //sessão do observer seja persistida
    name: 'labSession',
    rolling: true
  }));
}

// ======== IP ======== //
// Guarda o IP da última requisição (usado no e-mail de login e no log do /User)
function registerIpLogger(app) {
  app.use((req, res, next) => {
    state.ip = req.headers['x-forwarded-for'] || req.connection.remoteAddress;
    console.log('Endereço IP:', state.ip);
    next();
  });
}

// ======== 404 (SEMPRE o último middleware!!!!!) ======== //
function registerNotFound(app) {
  app.use((req, res, next) => {
    // Verificação adicional para arquivos estáticos
    const filePath = path.join(config.PUBLIC_PATH, req.path);

    fs.access(filePath, fs.constants.F_OK, (err) => {
        if(err) {
            // Arquivo realmente não existe
            res.status(404).sendFile(path.join(config.PUBLIC_PATH, 'errors', '404.html'));
        } else {
            // Se o arquivo existe mas não foi capturado, passa adiante
            next();
        }
    });
  });
}

module.exports = {
  registerCompressionAndHeaders,
  registerCors,
  registerStatic,
  registerSession,
  registerIpLogger,
  registerNotFound,
};
