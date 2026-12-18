// Comunicação TCP com o Plant Simulation (porta 30000)
const net = require('net');
const config = require('./config');
const state = require('./state');

function startTcpServer() {
  // Cria servidor TCP para comunicação com Plant Simulation
  const tcpServer = net.createServer((socket) => {
    const connectionId = `${socket.remoteAddress}:${socket.remotePort}`;
    state.tcpConnections.set(connectionId, socket);
    console.log('Plant Simulation connected:', socket.remoteAddress, socket.remotePort);

    // Configura codificação
    socket.setEncoding('utf8');

    // Handler de dados recebidos
    socket.on('data', (data) => {
      try {
        const rawData = data.toString().trim();
        console.log('Dados brutos recebidos:', rawData);

        // Parseia JSON
        state.receivedData = JSON.parse(rawData);
        console.log('Dados recebidos:', state.receivedData);

        // Valida token
        if(state.receivedData.token !== config.TCP_TOKEN) {
            return socket.write(JSON.stringify({
                status: 401,
                message: 'Token inválido!'
            }) + '\n');
        }
      } catch (error) {
          console.error('Erro no processamento:', error);
      }
    });

    // Handler de desconexão
    socket.on('end', () => {
      state.tcpConnections.delete(connectionId);
      console.log('Plant Simulation disconnected');
    });
  });

  // Inicia servidor TCP na porta 30000
  tcpServer.listen(config.TCP_PORT, config.HOST, () => {
    console.log('TCP Server listening on ', config.HOST,': ', config.TCP_PORT);
  });

  return tcpServer;
}

// Envia um comando JSON para todas as conexões TCP abertas
function sendToAll(command) {
  state.tcpConnections.forEach((socket) => {
    socket.write(JSON.stringify(command) + '\n');
  });
}

module.exports = { startTcpServer, sendToAll };
