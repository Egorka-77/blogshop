const express = require('express');
const FileStorage = require('../utils/fileStorage');
const { authenticateToken } = require('../middleware/auth');
const { orderValidation } = require('../middleware/validation');
const { sendOrderEmail } = require('../utils/emailService');
const russianPostAPI = require('../utils/russianPostApi');

const router = express.Router();
const ordersStorage = new FileStorage('orders.json');
const cartsStorage = new FileStorage('carts.json');
const productsStorage = new FileStorage('products.json');

// Оформление заказа
router.post('/', authenticateToken, orderValidation, async (req, res) => {
  try {
    const { name, email, phone, address, postalCode, postOffice } = req.body;

    // Получение корзины пользователя
    const carts = await cartsStorage.read();
    const userCart = carts.find(cart => cart.userId === req.user.id);

    if (!userCart || userCart.items.length === 0) {
      return res.status(400).json({ error: 'Cart is empty' });
    }

    // Валидация почтового индекса
    const isValidPostalCode = await russianPostAPI.validatePostalCode(postalCode);
    if (!isValidPostalCode) {
      return res.status(400).json({ error: 'Invalid postal code' });
    }

    // Проверка наличия товаров
    for (const item of userCart.items) {
      const product = await productsStorage.findById(item.productId);
      if (!product || product.stock < item.quantity) {
        return res.status(400).json({ 
          error: `Product "${item.name}" is out of stock or not available` 
        });
      }
    }

    // Создание заказа
    const order = await ordersStorage.create({
      userId: req.user.id,
      name,
      email,
      phone,
      address,
      postalCode,
      postOffice,
      items: userCart.items,
      total: userCart.total,
      status: 'pending'
    });

    // Обновление количества товаров
    for (const item of userCart.items) {
      const product = await productsStorage.findById(item.productId);
      await productsStorage.update(product.id, {
        stock: product.stock - item.quantity
      });
    }

    // Очистка корзины
    await cartsStorage.update(userCart.id, {
      items: [],
      total: 0
    });

    // Отправка email (не блокируем основной поток если email не отправляется)
    sendOrderEmail(order).then(success => {
      if (!success) {
        console.warn('Failed to send order notification email');
      }
    });

    res.status(201).json({
      message: 'Order created successfully',
      order
    });
  } catch (error) {
    console.error('Order creation error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Получение заказов пользователя
router.get('/', authenticateToken, async (req, res) => {
  try {
    const orders = await ordersStorage.read();
    const userOrders = orders.filter(order => order.userId === req.user.id);
    res.json(userOrders);
  } catch (error) {
    console.error('Orders fetch error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;