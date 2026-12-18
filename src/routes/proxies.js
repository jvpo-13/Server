// Chat com IA e proxies para outros serviços (LM Studio, câmeras, braço robótico)
const express = require('express');
const axios = require('axios');
const { createProxyMiddleware } = require('http-proxy-middleware');
const config = require('../config');

//############################### Chat com IA ################################//
function registerChat(app) {
  app.post('/api/chat', async (req, res) => {
    try {
      const response = await axios.post(
        config.CHAT_API_URL,
        {
          messages: [{ role: 'user', content: req.body.prompt }],
          temperature: 0.7,
          max_tokens: -1,
          stream: false
        },
        { timeout: 30*60000 } // Timeout de 30 minutos
      );

      res.json({ response: response.data.choices[0].message.content });

    } catch (error) {
      console.error('Erro no chat:', error);
      res.status(500).json({ error: 'Erro na comunicação com a IA' });
    }
  });

  // Proxy para WebSocket do LM Studio (se necessário)
  app.use('/chat-ws', createProxyMiddleware({
    target: config.CHAT_WS_TARGET,
    ws: true,
    changeOrigin: true
  }));
}

//################################  Video Stream ################################//
function registerVideo(app) {
  /**
   * @swagger
   * /video/{cameraPath}:
   *   get:
   *     summary: Proxy para transmissão de vídeo
   *     tags: [Video]
   *     parameters:
   *       - in: path
   *         name: cameraPath
   *         required: true
   *         description: Caminho da câmera para transmissão de vídeo
   *         schema:
   *           type: string
   *           example: video_feed_0
   *     responses:
   *       200:
   *         description: Conexão de vídeo estabelecida
   */
  app.use('/video', createProxyMiddleware({
    target: config.VIDEO_TARGET,
    changeOrigin: true,
    ws: true
  }));
}

//################################  Girafinha e Braço Robótico ################################//
function registerGirafinhaAndBraco(app) {
  app.use('/girafinha', express.static(config.PUBLIC_PATH));

  app.use('/bracorobotico', createProxyMiddleware({
    target: config.BRACO_ROBOTICO_TARGET,
    changeOrigin: true,
    ws: true,/*
    pathRewrite: {
      '^/bracorobotico': '/', // Remove o prefixo da rota
    },*/
    onProxyRes: (proxyRes) => {
      // Corrige headers de conteúdo para recursos estáticos
      if (proxyRes.headers['content-type']?.includes('text/html')) {
        const path = proxyRes.req.path;
        if (path.endsWith('.css')) {
          proxyRes.headers['content-type'] = 'text/css';
        } else if (path.endsWith('.js')) {
          proxyRes.headers['content-type'] = 'application/javascript';
        }
      }
    }
  }));
}

module.exports = { registerChat, registerVideo, registerGirafinhaAndBraco };
