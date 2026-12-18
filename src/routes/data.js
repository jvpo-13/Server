// Dados do sistema, comando de início e downloads
const fs = require('fs');
const path = require('path');
const archiver = require('archiver');
const config = require('../config');
const state = require('../state');
const { requireUser } = require('./auth');
const { sendToAll } = require('../plantSimulation');
const { restartLogging, logFilePath } = require('../logging');
const controleProducao = require('../controleProducao');

//################################  Requisição de Dados ################################//
function registerGetAllData(app) {
  /**
   * @swagger
   * /getAllData:
   *   get:
   *     summary: Obter todos os dados do sistema
   *     description: Retorna todos os valores de operação do sistema em formato JSON
   *     tags: [Dados]
   *     produces:
   *       - application/json
   *     responses:
   *       200:
   *         description: Dados completos do sistema
   *         content:
   *           application/json:
   *             schema:
   *               type: object
   *               properties:
   *                 CV:
   *                   type: boolean
   *                   example: true
   *                 CL:
   *                   type: boolean
   *                   example: false
   *                 CA1:
   *                   type: boolean
   *                   example: true
   *                 CA2:
   *                   type: boolean
   *                   example: false
   *                 CA3:
   *                   type: boolean
   *                   example: true
   *                 Velocidade:
   *                   type: number
   *                   format: float
   *                   example: 25.5
   *                 Tempo_Ligado:
   *                   type: number
   *                   example: 120
   *                 Distancia_Percorrida:
   *                   type: number
   *                   example: 1500
   *                 Nivel_Bateria:
   *                   type: number
   *                   example: 75
   *                 status:
   *                   type: string
   *                   example: "ativo"
   *                 timestamp:
   *                   type: integer
   *                   example: 1718901234567
   *       401:
   *         description: Não autorizado
   *       500:
   *         description: Erro interno ao buscar dados completos
   *         content:
   *           application/json:
   *             schema:
   *               type: object
   *               properties:
   *                 error:
   *                   type: string
   *                   example: "Failed to fetch complete data"
   */
  app.get('/getAllData', async (req, res) => {
    try {
      res.json(state.receivedData);
    } catch (error) {
      console.error('Error fetching data:', error);
      res.status(500).json({ error: 'Failed to fetch complete data' });
    }
  });
}

//################################  Controle e downloads ################################//
function registerControlAndDownloads(app) {
  /**
   * @swagger
   * /StartSystem:
   *   post:
   *     summary: Inicia sistema com todos os parâmetros
   *     tags: [Controle]
   *     security:
   *       - sessionCookie: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             properties:
   *               nbolas:
   *                 type: integer
   *               operator:
   *                 type: string
   *     responses:
   *       200:
   *         description: Sistema iniciado com sucesso
   *       400:
   *         description: Parâmetros inválidos
   *       500:
   *         description: Erro interno
   */
  app.post('/StartSystem', requireUser, async (req, res) => {
    try {
        const { nbolas, operator } = req.body;

        // Validações
        if (!operator || !/^[A-Za-z0-9 ]{4,24}$/.test(operator)) {
            return res.status(400).json({ error: 'Nome do operador inválido' });
        }

        if (isNaN(nbolas) || nbolas % 4 !== 0 || nbolas > 20) {
            return res.status(400).json({ error: 'Valor de NBolas inválido' });
        }

        // Envia START
        const startCommand = {
            token: config.TCP_TOKEN,
            command: 'START',
            nbolas: parseInt(nbolas),
            operator: operator
        };

        // Executa comandos no TCP (modo Plant Simulation)
        sendToAll(startCommand);

        // Modo serial direto: envia a ordem ao Mega (não faz nada se não estiver conectado)
        controleProducao.iniciarProducao(nbolas, operator)
          .catch((err) => console.error('[Mega] Falha ao iniciar produção:', err.message));

        // Registra log
        restartLogging(req.session.user);

        res.json({
            status: 'Sistema iniciado',
            nbolas,
            operator
        });

    } catch (error) {
        console.error('Erro no StartSystem:', error);
        res.status(500).send('Erro interno');
    }
  });

  /**
   * @swagger
   * /download-log:
   *   get:
   *     summary: Download do log de operação
   *     tags: [Dados]
   *     security:
   *       - sessionCookie: []
   *     responses:
   *       200:
   *         description: Arquivo XLS de log
   *         content:
   *           application/vnd.ms-excel:
   *             schema:
   *               type: string
   *       404:
   *         description: Arquivo não encontrado
   */
  app.get('/download-log', requireUser, (req, res) => {
    if (!fs.existsSync(logFilePath)) {
      res.status(404).sendFile(path.join(config.PUBLIC_PATH, 'errors', '404.html'));
    }

    const username = req.session.user || 'unknown';
    const date = new Date().toISOString().replace(/[:T]/g, '-').slice(0, 19);
    const filename = `log_${username}_${date}.xlsx`; // Nome formatado

    res.download(logFilePath, filename, (err) => {
      if (err) console.error('Erro no download:', err);
    });
  });

  /**
   * @swagger
   * /download-files:
   *   get:
   *     summary: Download de todos os arquivos em formato ZIP
   *     tags: [Dados]
   *     responses:
   *       200:
   *         description: Arquivo ZIP com todos os arquivos
   *         content:
   *           application/zip:
   *             schema:
   *               type: string
   *               format: binary
   *       500:
   *         description: Erro ao gerar o ZIP
   */
  app.get('/download-files', (req, res) => {
    try {
      // Configura o caminho da pasta com os arquivos
      const folderPath = config.DATASAFE_PATH;

      // Cria o arquivo ZIP
      const archive = archiver('zip', {
        zlib: { level: 9 } // Máxima compressão
      });

      // Configura headers da resposta
      res.attachment('Dados_do_Sistema.zip');
      archive.pipe(res);

      // Adiciona todos os arquivos da pasta ao ZIP
      archive.directory(folderPath, false);

      // Finaliza a criação do ZIP
      archive.finalize();

    } catch (error) {
      console.error('Erro ao gerar ZIP:', error);
      res.status(500).send('Erro ao gerar arquivo ZIP');
    }
  });
}

module.exports = { registerGetAllData, registerControlAndDownloads };
