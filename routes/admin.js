const express = require('express');
const FileStorage = require('../utils/fileStorage');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();
const ordersStorage = new FileStorage('orders.json');
const usersStorage = new FileStorage('users.json');
const productsStorage = new FileStorage('products.json');

// Получение всех заказов
router.get('/orders', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const orders = await ordersStorage.read();
    res.json(orders);
  } catch (error) {
    console.error('Admin orders fetch error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Получение всех пользователей
router.get('/users', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const users = await usersStorage.read();
    // Не возвращаем пароли
    const usersWithoutPasswords = users.map(({ password, ...user }) => user);
    res.json(usersWithoutPasswords);
  } catch (error) {
    console.error('Admin users fetch error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Статистика магазина
router.get('/stats', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const orders = await ordersStorage.read();
    const users = await usersStorage.read();
    const products = await productsStorage.read();

    const totalRevenue = orders.reduce((sum, order) => sum + order.total, 0);
    const totalOrders = orders.length;
    const totalUsers = users.length;
    const totalProducts = products.length;

    const recentOrders = orders
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 10);

    res.json({
      totalRevenue,
      totalOrders,
      totalUsers,
      totalProducts,
      recentOrders
    });
  } catch (error) {
    console.error('Admin stats fetch error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;