const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const morgan = require('morgan');
const fs = require('fs');
const path = require('path');
const winston = require('winston');
const bcrypt = require('bcryptjs');

// Инициализация логгера
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: 'logs/app.log' }),
    new winston.transports.Console()
  ]
});

// Создаем папки если их нет
const dataDir = path.join(__dirname, 'data');
const logsDir = path.join(__dirname, 'logs');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
if (!fs.existsSync(logsDir)) fs.mkdirSync(logsDir, { recursive: true });

// Функция для инициализации данных
const initializeData = async () => {
  const FileStorage = require('./utils/fileStorage');
  
  const usersStorage = new FileStorage('users.json');
  const productsStorage = new FileStorage('products.json');
  const ordersStorage = new FileStorage('orders.json');
  const cartsStorage = new FileStorage('carts.json');

  // Хешируем пароль для админа
  const hashedPassword = await bcrypt.hash('admin123', 10);

  // Данные для инициализации
  const initialUsers = [{
    id: 1,
    email: 'admin@store.ru',
    password: hashedPassword,
    name: 'Администратор',
    role: 'admin',
    phone: '+79999999999',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }];

  const initialProducts = [
    { 
      id: 1, 
      name: 'Кофе Catppuccin Latte', 
      price: 350, 
      description: 'Ароматный латте с фирменным сиропом', 
      stock: 20,
      createdAt: new Date().toISOString()
    },
    { 
      id: 2, 
      name: 'Кружка Catppuccin', 
      price: 1200, 
      description: 'Керамическая кружка с тематическим дизайном', 
      stock: 15,
      createdAt: new Date().toISOString()
    },
    { 
      id: 3, 
      name: 'Футболка Catppuccin', 
      price: 2500, 
      description: 'Хлопковая футболка с принтом', 
      stock: 10,
      createdAt: new Date().toISOString()
    }
  ];

  // Инициализируем пользователей
  let users = await usersStorage.read();
  if (users.length === 0) {
    await usersStorage.write(initialUsers);
    console.log('Initialized users with admin account');
  }

  // Инициализируем товары
  let products = await productsStorage.read();
  if (products.length === 0) {
    await productsStorage.write(initialProducts);
    console.log('Initialized products with sample data');
  }

  // Инициализируем заказы и корзины пустыми массивами
  let orders = await ordersStorage.read();
  if (orders.length === 0) {
    await ordersStorage.write([]);
    console.log('Initialized orders with empty array');
  }

  let carts = await cartsStorage.read();
  if (carts.length === 0) {
    await cartsStorage.write([]);
    console.log('Initialized carts with empty array');
  }

  console.log('Data initialization completed');
};

const app = express();

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan('combined', { stream: { write: message => logger.info(message.trim()) } }));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});
app.use(limiter);

// Обслуживание статических файлов из папки public
app.use(express.static(path.join(__dirname, 'public')));

// Маршрут для главной страницы
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// API Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/products', require('./routes/products'));
app.use('/api/cart', require('./routes/cart'));
app.use('/api/order', require('./routes/orders'));
app.use('/api/admin', require('./routes/admin'));

// Error handling middleware
app.use((err, req, res, next) => {
  logger.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// 404 handler for API routes
app.use('/api/*', (req, res) => {
  res.status(404).json({ error: 'API route not found' });
});

// Fallback for SPA - все остальные запросы отправляем на index.html
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const PORT = process.env.PORT || 3000;

// Запуск инициализации и сервера
initializeData().then(() => {
  app.listen(PORT, () => {
    logger.info(`Server running on port ${PORT}`);
    console.log(`✅ Server is running on http://localhost:${PORT}`);
    console.log(`👤 Admin login: admin@store.ru / admin123`);
    console.log(`📧 Email notifications: ${process.env.EMAIL_USER ? 'Enabled' : 'Disabled (check console logs)'}`);
  });
}).catch(error => {
  console.error('Failed to initialize data:', error);
  process.exit(1);
});

module.exports = app;