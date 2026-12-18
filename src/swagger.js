// Documentação da API em /api-docs (gerada a partir dos comentários @swagger)
const path = require('path');
const swaggerJsdoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');
const config = require('./config');

// Caminhos absolutos com "/" (o glob do swagger-jsdoc não aceita "\" do Windows)
const toGlob = (p) => p.replace(/\\/g, '/');

// Configuração do Swagger
const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'API Multi-Usuário Thomas HD2D',
      version: '1.0.0',
      description: 'Documentação completa da API do sistema multi-usuário',
    },
    servers: [
      { url: 'https://hd2d.fem.unicamp.br' },
      { url: 'https://hd2d.fem.unicamp.br/login' }
    ],
    components: {
      securitySchemes: {
        sessionCookie: {
          type: 'apiKey',
          in: 'cookie',
          name: 'labSession',
          description: 'Cookie de sessão autenticada'
        }
      }
    }
  },
  apis: [
    toGlob(path.join(config.ROOT, 'server.js')),
    toGlob(path.join(config.ROOT, 'src')) + '/**/*.js',
  ],
};

function registerSwagger(app) {
  const swaggerSpec = swaggerJsdoc(swaggerOptions);
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
  return swaggerSpec;
}

module.exports = { registerSwagger };
