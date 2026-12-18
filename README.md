# Laboratório Multiusuário (Thomas HD2D)

Site do **Laboratório Multiusuário** (`https://hd2d.fem.unicamp.br`). Permite que um usuário por vez controle o sistema Thomas, enquanto outros acompanham como observadores.

## Como iniciar

Execute `start.bat` (ou o atalho **Thomas** na área de trabalho). Ele pede privilégio de administrador, necessário para usar as portas 80/443 e ler os certificados em `C:\Certbot`.

## Estrutura

```
index.js                 Ponto de entrada: inicia as câmeras e o servidor
server.js                Cria o app e sobe os servidores (HTTPS 443, HTTP 80, TCP 30000)
src/
  app.js                 Monta o Express — a ORDEM das rotas/middlewares importa
  config.js              Caminhos, portas, domínio e endereços externos
  state.js               Estado compartilhado (ocupação, observadores, dados recebidos)
  middleware.js          Compressão, cabeçalhos, CORS, estáticos, sessão, IP, 404
  https.js               Certificados Let's Encrypt, desafio ACME e renovação automática
  swagger.js             Documentação em /api-docs
  email.js               Aviso de login por e-mail
  plantSimulation.js     Servidor TCP de comunicação com o Plant Simulation
  logging.js             Registro da operação em operation_log.xlsx
  utils/date.js          Formatação de data/hora dos logs
  routes/
    auth.js              /login, /loginObserver, /, /User, /check-session, /observer-count
    pages.js             /thomas, /pipefa, /home, /camera
    proxies.js           /api/chat, /chat-ws, /video, /girafinha, /bracorobotico
    data.js              /getAllData, /StartSystem, /download-log, /download-files
public/                  Páginas públicas (home, câmera, erros)
thomas/                  Página do sistema Thomas, login e visualizador 3D
pipefa/                  Página do Pipefa
cams/                    Scripts Python das câmeras (stream na porta 5000)
firmwares/               Firmwares do Arduino e ESP32
DataSafeMV/              Dados dos usuários (baixados em /download-files)
```

## Usuários

Os usuários ficam na variável `USERS` do arquivo `.env` (senhas com bcrypt). Para criar um usuário, use `criador_de_usuarios.bat` (atalho **Criador de Usuarios**).

## Certificado HTTPS

O certificado é renovado automaticamente pelo Certbot (tarefa agendada **Certbot Renew**, 2x por dia, e também ao iniciar o servidor). Para reconfigurar, execute `configurar_certbot.ps1` como administrador.

## API

A documentação das rotas fica em `https://hd2d.fem.unicamp.br/api-docs`.
