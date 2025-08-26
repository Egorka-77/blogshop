const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const FileStorage = require('../utils/fileStorage');
const { registerValidation, loginValidation } = require('../middleware/validation');

const router = express.Router();
const usersStorage = new FileStorage('users.json');
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

// Регистрация
router.post('/register', registerValidation, async (req, res) => {
  try {
    const { email, password, name, phone } = req.body;

    // Проверка существующего пользователя
    const existingUser = await usersStorage.findByField('email', email);
    if (existingUser) {
      return res.status(400).json({ error: 'User already exists' });
    }

    // Хеширование пароля
    const hashedPassword = await bcrypt.hash(password, 10);

    // Создание пользователя
    const user = await usersStorage.create({
      email,
      password: hashedPassword,
      name,
      phone,
      role: 'user'
    });

    // Генерация токена
    const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '24h' });

    res.status(201).json({
      message: 'User created successfully',
      token,
      user: { id: user.id, email: user.email, name: user.name, role: user.role }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Авторизация
router.post('/login', loginValidation, async (req, res) => {
  try {
    const { email, password } = req.body;

    // Поиск пользователя
    const user = await usersStorage.findByField('email', email);
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Проверка пароля
    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Генерация токена
    const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '24h' });

    res.json({
      message: 'Login successful',
      token,
      user: { id: user.id, email: user.email, name: user.name, role: user.role }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;