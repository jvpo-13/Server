// Servidor do Laboratório Multiusuário (Thomas HD2D)
// O código fica organizado em src/ (veja src/app.js para a ordem das rotas).
const config = require('./src/config');
const { createApp } = require('./src/app');
const { createServers } = require('./src/https');
const { startTcpServer } = require('./src/plantSimulation');
const { iniciarDeteccao } = require('./src/modoComunicacao');

const app = createApp();
const { httpServer, server, renewCertsOnStartup } = createServers(app);

// Servidor TCP para o Plant Simulation (porta 30000)
startTcpServer();

// Comunicação direta com o Mega quando o ArduinoOPCServer não está aberto
iniciarDeteccao();

server.listen(config.HTTPS_PORT, config.HOST, () => {
  console.log(`HTTPS Server listening on port ${config.HTTPS_PORT}`);
});

httpServer.listen(config.HTTP_PORT, config.HOST, () => {
  console.log(`HTTP Server listening on port ${config.HTTP_PORT}`);
  renewCertsOnStartup();
});
