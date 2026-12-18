// Envio de e-mails (aviso de login)
const nodemailer = require('nodemailer');

// Configurando o transporte de email
let transporter = nodemailer.createTransport({
  service: 'gmail', // Ou outro serviço de email (ex: Outlook, Yahoo)
  auth: {
    user: 'jvpo.emailsender@gmail.com',
    pass: 'wskm huhk oumw qxnd' // Senha de App para maior segurança
  }
});

const LOGIN_EMAIL_LIST = ['jvpomigliooliveira@gmail.com', 'labpsp@fem.unicamp.br'];

// Avisa por e-mail que um usuário entrou no sistema (não envia para 'admin')
function sendLoginNotification(user, datetime, ip) {
  for (const email of LOGIN_EMAIL_LIST) {
    // Configurando os detalhes do email
    let mailOptions = {
      from: 'jvpo.emailsender@gmail.com',
      to: email,
      subject: 'Acesso ao Multi Usuario',
      text: 'TimeStamp: '+datetime+'\nUsuario logado: '+user+'\nEndereço IP: '+ip
    };
    // Enviar o email
    if (user != 'admin') {
      transporter.sendMail(mailOptions, function(error, info) {
        if (error) {
          console.log(error);
        } else {
          console.log('Email enviado: ' + info.response);
        }
      });
    }
  }
}

module.exports = { transporter, sendLoginNotification };
