const nodemailer = require('nodemailer');

// Проверяем, есть ли учетные данные для email
const hasEmailCredentials = () => {
  return process.env.EMAIL_USER && process.env.EMAIL_PASS;
};

// Создаем транспорт только если есть учетные данные
let transporter = null;

if (hasEmailCredentials()) {
  transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    }
  });
} else {
  console.warn('Email credentials not found. Email notifications will be logged to console only.');
}

// Функция для отправки email с информацией о заказе
const sendOrderEmail = async (order) => {
  try {
    const emailContent = `
Новый заказ #${order.id}
-----------------------------
Имя: ${order.name}
Email: ${order.email}
Телефон: ${order.phone}
Адрес: ${order.address}
Почтовый индекс: ${order.postalCode}
Отделение/почтомат: ${order.postOffice || 'Не указано'}

Товары:
${order.items.map(item => `- ${item.name} - ${item.quantity} шт. - ${item.price * item.quantity} руб.`).join('\n')}

Общая сумма: ${order.total} руб.
Дата заказа: ${new Date(order.createdAt).toLocaleString('ru-RU')}
-----------------------------
    `;

    // Всегда логируем заказ в консоль
    console.log('📧 NEW ORDER RECEIVED:');
    console.log(emailContent);

    // Отправляем email только если настроен транспорт
    if (transporter) {
      const mailOptions = {
        from: process.env.EMAIL_USER,
        to: 'ayay70080@gmail.com',
        subject: `Новый заказ #${order.id}`,
        text: emailContent,
        html: `
          <h2>Новый заказ #${order.id}</h2>
          <p><strong>Имя:</strong> ${order.name}</p>
          <p><strong>Email:</strong> ${order.email}</p>
          <p><strong>Телефон:</strong> ${order.phone}</p>
          <p><strong>Адрес:</strong> ${order.address}</p>
          <p><strong>Почтовый индекс:</strong> ${order.postalCode}</p>
          <p><strong>Отделение/почтомат:</strong> ${order.postOffice || 'Не указано'}</p>
          <h3>Товары:</h3>
          <ul>
            ${order.items.map(item => `
              <li>${item.name} - ${item.quantity} шт. - ${item.price * item.quantity} руб.</li>
            `).join('')}
          </ul>
          <p><strong>Общая сумма:</strong> ${order.total} руб.</p>
          <p><strong>Дата заказа:</strong> ${new Date(order.createdAt).toLocaleString('ru-RU')}</p>
        `
      };

      const result = await transporter.sendMail(mailOptions);
      console.log('✅ Email sent successfully:', result.messageId);
      return true;
    } else {
      console.log('ℹ️ Email notification skipped (no email configuration)');
      return true; // Возвращаем true, так как заказ записан в лог
    }
  } catch (error) {
    console.error('❌ Email sending error:', error.message);
    // Не проваливаем весь процесс из-за ошибки email
    return false;
  }
};

// Функция для проверки конфигурации email
const verifyEmailConfig = async () => {
  if (!transporter) {
    console.log('ℹ️ Email transport not configured');
    return false;
  }

  try {
    await transporter.verify();
    console.log('✅ Email configuration is correct');
    return true;
  } catch (error) {
    console.error('❌ Email configuration error:', error.message);
    return false;
  }
};

module.exports = { 
  sendOrderEmail, 
  verifyEmailConfig,
  hasEmailCredentials 
};