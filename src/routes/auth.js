// Login de usuário, login de observador, redirecionamento HTTPS e controle de ocupação
const path = require('path');
const bcrypt = require('bcrypt');
const config = require('../config');
const state = require('../state');
const { sendLoginNotification } = require('../email');

const saltRounds = 10;

// Carrega usuários do .env
const loadUsers = () => {
  try {
    return JSON.parse(process.env.USERS || '{}');
  } catch (error) {
    console.error('Erro ao carregar usuários:', error);
    return {};
  }
};

// Permite usuários e observadores; senão devolve a tela de login
const requireUser = (req, res, next) => {
  if (req.session.user || req.session.observer) return next(); // Permite usuários e observadores
  res.status(403).sendFile(path.join(config.THOMAS_PATH, 'login.html'));
};

//################################  Login de Usuário ################################//
function registerLogin(app) {
  app.get('/login', async (req, res) => {
    return res.sendFile(path.join(config.THOMAS_PATH, 'login.html'));
  });

  /**
   * @swagger
   * /login:
   *   post:
   *     summary: Autenticação de usuário
   *     tags: [Autenticação]
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             properties:
   *               username:
   *                 type: string
   *               password:
   *                 type: string
   *     responses:
   *       200:
   *         description: Login bem-sucedido
   *       401:
   *         description: Credenciais inválidas
   *       403:
   *         description: Sistema em uso
   *       500:
   *         description: Erro no servidor
   */
  app.post('/login', (req, res) => {
    const { username, password } = req.body;
    const users = loadUsers();

    try {
      if (!username || !password) {
        return res.status(401).json({ message: 'Credenciais inválidas!' });
      }

      // Verifica se o usuário existe e compara a senha
      if (users[username] && bcrypt.compareSync(password, users[username])) {
        if (state.isOccupied) {
          return res.status(403).json({ message: 'Sistema em uso. Acesse como observador.' });
        }

        state.isOccupied = true;
        state.lastActiveTime = Date.now();
        req.session.user = username;

        var datetime = "LastSync: " + new Date().today() + " @ " + new Date().timeNow();
        console.log(datetime,' User Name:', req.session.user);  // Printa o nome do usuário no console do servidor
        sendLoginNotification(req.session.user, datetime, state.ip);

        return res.status(200).json({ message: 'Login bem-sucedido!' });
      }

      return res.status(401).json({ message: 'Credenciais inválidas!' });

    } catch (error) {
      console.error('Erro no login:', error);
      return res.status(500).json({ message: 'Erro no servidor' });
    }
  });
}

//################################  HTTPS e atividade do observador ################################//
function registerSecureRedirect(app) {
  app.use((req, res, next) => {
    if (req.path === '/robots.txt')
      return res.sendFile(path.join(config.PUBLIC_PATH, 'robots.txt'));
    else if (req.path === '/sitemap.xml')
      return res.sendFile(path.join(config.PUBLIC_PATH, 'sitemap.xml'));
    else{
      if (!req.secure) {
        //HTTPS:
        console.log('Requisição insegura. Redirecionando para HTTPS...');
        return res.redirect(301,`https://${config.DOMAIN}${req.url}`);
      } else {
        res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
        res.setHeader('Permissions-Policy', 'geolocation=()');
      }

      // Atualizar timestamp do observador
      if (req.session?.observer && state.activeObservers.has(req.sessionID)) {
        state.activeObservers.set(req.sessionID, Date.now());
      }

      if (req.session?.user || req.session?.observer) {
        return next();
      }
      next();
    }
  });
}

//################################  Página inicial ################################//
function registerHome(app) {
  /**
   * @swagger
   * /:
   *   get:
   *     summary: Página inicial com autenticação automática
   *     tags: [Autenticação]
   *     parameters:
   *       - in: query
   *         name: username
   *         schema:
   *           type: string
   *       - in: query
   *         name: password
   *         schema:
   *           type: string
   *       - in: query
   *         name: page
   *         schema:
   *           type: string
   *     responses:
   *       302:
   *         description: Redirecionamento baseado nas credenciais
   *       500:
   *         description: Erro interno
   */
  app.get('/', async (req, res) => {
    if (req.path === '/robots.txt')
      return res.sendFile(path.join(config.PUBLIC_PATH, 'robots.txt'));
    else if (req.path === '/sitemap.xml')
      return res.sendFile(path.join(config.PUBLIC_PATH, 'sitemap.xml'));
    else{
      const { username, password, page } = req.query; // Captura credenciais enviadas na query string
      // Valide as credenciais (exemplo básico)
      if (username === 'admin' && password === 'admin'){
        // Cria a sessão para o usuário
        req.session.user = username;
        console.log(`Login automático realizado para o usuário: ${username}`);
        return res.redirect('/thomas');
      }
      res.sendFile(path.join(config.PUBLIC_PATH, 'home.html'));
    }
  });
}

//################################  Login Observador ################################//
function registerObserverLogin(app) {
  /**
   * @swagger
   * /loginObserver:
   *   post:
   *     summary: Login como observador
   *     tags: [Autenticação]
   *     responses:
   *       200:
   *         description: Login observador realizado
   *         content:
   *           application/json:
   *             schema:
   *               type: object
   *               properties:
   *                 message:
   *                   type: string
   *                 redirect:
   *                   type: string
   *       403:
   *         description: Sistema disponível para login completo
   *       500:
   *         description: Erro interno
   */
  app.post('/loginObserver', (req, res) => {
    try {
      if (state.isOccupied) {
        req.session.observer = true;

        // Salvar sessão antes de responder
        req.session.save(err => {
          if (err) {
            console.error('Erro na sessão:', err);
            return res.status(500).json({message: 'Erro interno'});
          }

          // Registrar observador
          state.activeObservers.set(req.sessionID, Date.now());
          state.observerCount = state.activeObservers.size;

          console.log('Observador conectado:', req.sessionID);
          return res.json({
            message: 'Login observador realizado',
            redirect: '/thomas?observer=true' // Adicione um parâmetro para identificação
          });
        });

      } else {
        return res.status(403).json({
          message: 'Sistema disponível. Faça login completo para controle'
        });
      }
    } catch (error) {
      console.error('Erro no endpoint:', error);
      return res.status(500).json({message: 'Erro interno no servidor'});
    }
  });
}

//################################  Registro de usuário (cookie) ################################//
function registerUserCookie(app) {
  /**
   * @swagger
   * /User:
   *   put:
   *     summary: Registrar usuário
   *     tags: [Autenticação]
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             properties:
   *               value:
   *                 type: string
   *     responses:
   *       200:
   *         description: Usuário registrado
   *       400:
   *         description: Nome inválido
   *       500:
   *         description: Erro interno
   */
  app.put('/User', async (req, res) => {
    try {
      let { value } = req.body;  // Extrai o nome do usuário

      if (!value || typeof value !== 'string') {  // Verifica se "value" é uma string válida
        return res.status(400).json({ error: 'Nome inválido' });
      }
      var datetime = "LastSync: " + new Date().today() + " @ " + new Date().timeNow();
      console.log('Endereço IP:', state.ip, datetime,' Cookie User Name:', value);  // Printa o nome do usuário no console do servidor
      res.json({ message: 'User logged successfully' });
    } catch (error) {
      console.error('Error performing PUT request:', error);
      res.status(500).send('Error performing PUT request');
    }
  });
}

//################################  Ocupação e observadores ################################//
function registerSessionTracking(app) {
  app.get('/check-session', (req, res) => {
    res.json({
      user: req.session.user,
      observer: req.session.observer
    });
  });

  // Atualizar última atividade
  app.use((req, res, next) => {
    if (req.session.user) state.lastActiveTime = Date.now();
    next();
  });

  // Verificar inatividade a cada segundo
  setInterval(() => {
    if (state.isOccupied && (Date.now() - state.lastActiveTime) > config.INACTIVITY_MS) {
      state.isOccupied = false;
      console.log('Sistema liberado por inatividade');
    }
  }, 1000);

  /**
   * @swagger
   * /observer-count:
   *   get:
   *     summary: Contagem de observadores ativos
   *     tags: [Monitoramento]
   *     responses:
   *       200:
   *         description: Dados de contagem
   *         content:
   *           application/json:
   *             schema:
   *               type: object
   *               properties:
   *                 count:
   *                   type: integer
   *                 maxCapacity:
   *                   type: integer
   */
  app.get('/observer-count', (req, res) => {
    res.json({
      count: state.observerCount,
      maxCapacity: 50 // Defina o limite máximo desejado
    });
  });

  // Verificar observadores inativos a cada segundo
  setInterval(() => {
    const now = Date.now();
    state.activeObservers.forEach((timestamp, sessionID) => {
      if (now - timestamp > config.INACTIVITY_MS) { // 11 segundo de inatividade
        state.activeObservers.delete(sessionID);
        state.observerCount = state.activeObservers.size;
        console.log(`Observador removido. Total: ${state.observerCount}`);
      }
    });
  }, 1000);
}

module.exports = {
  requireUser,
  loadUsers,
  saltRounds,
  registerLogin,
  registerSecureRedirect,
  registerHome,
  registerObserverLogin,
  registerUserCookie,
  registerSessionTracking,
};
