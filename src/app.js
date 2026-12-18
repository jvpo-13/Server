// Monta o app Express.
// ATENÇÃO: a ORDEM abaixo importa (o Express executa middlewares/rotas na ordem
// em que são registrados). Ela é a mesma do server.js original.
require('dotenv').config();
require('./utils/date'); // new Date().today() / .timeNow()

const express = require('express');
const middleware = require('./middleware');
const { registerSwagger } = require('./swagger');
const auth = require('./routes/auth');
const pages = require('./routes/pages');
const proxies = require('./routes/proxies');
const data = require('./routes/data');

function createApp() {
  const app = express();

  middleware.registerCompressionAndHeaders(app); // compressão + cabeçalhos de segurança
  registerSwagger(app);                          // /api-docs
  middleware.registerCors(app);                  // CORS + Content-Type de .css/.js
  middleware.registerStatic(app);                // public/, thomas/, node_modules/ + JSON
  middleware.registerSession(app);               // cookie labSession

  auth.registerLogin(app);                       // GET/POST /login
  auth.registerSecureRedirect(app);              // redireciona HTTP -> HTTPS
  auth.registerHome(app);                        // GET /
  auth.registerObserverLogin(app);               // POST /loginObserver

  proxies.registerChat(app);                     // POST /api/chat, /chat-ws
  pages.registerPages(app);                      // /thomas, /pipefa, /home
  proxies.registerVideo(app);                    // /video
  pages.registerCameraPage(app);                 // /camera

  data.registerGetAllData(app);                  // GET /getAllData
  proxies.registerGirafinhaAndBraco(app);        // /girafinha, /bracorobotico
  data.registerControlAndDownloads(app);         // /StartSystem, /download-log, /download-files

  middleware.registerIpLogger(app);              // registra o IP
  auth.registerUserCookie(app);                  // PUT /User
  auth.registerSessionTracking(app);             // /check-session, /observer-count, inatividade

  middleware.registerNotFound(app);              // 404 (SEMPRE o último!)

  return app;
}

module.exports = { createApp };
