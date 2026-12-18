// Páginas HTML do site
const path = require('path');
const config = require('../config');
const { requireUser } = require('./auth');

function registerPages(app) {
  /**
   * @swagger
   * /thomas:
   *   get:
   *     summary: Página principal do sistema Thomas
   *     tags: [Navegação]
   *     responses:
   *       200:
   *         description: Retorna a página Thomas
   *         content:
   *           text/html:
   *             schema:
   *               type: string
   */
  app.get('/thomas', requireUser, async (req, res) => {
    return res.sendFile(path.join(config.THOMAS_PATH, 'thomas.html'));
  });

  /**
   * @swagger
   * /pipefa:
   *   get:
   *     summary: Página do sistema Pipefa
   *     tags: [Navegação]
   *     responses:
   *       200:
   *         description: Retorna a página Pipefa
   *         content:
   *           text/html:
   *             schema:
   *               type: string
   */
  app.get('/pipefa', async (req, res) => {
    return res.sendFile(path.join(config.PIPEFA_PATH, 'pipefa.html'));
  });

  /**
   * @swagger
   * /home:
   *   get:
   *     summary: Página inicial pública
   *     tags: [Navegação]
   *     responses:
   *       200:
   *         description: Retorna a página home
   *         content:
   *           text/html:
   *             schema:
   *               type: string
   */
  app.get('/home', async (req, res) => {
    return res.sendFile(path.join(config.PUBLIC_PATH, 'home.html'));
  });
}

function registerCameraPage(app) {
  app.get('/camera', async (req, res) => {
    return res.sendFile(path.join(config.PUBLIC_PATH, 'camera.html'));
  });
}

module.exports = { registerPages, registerCameraPage };
