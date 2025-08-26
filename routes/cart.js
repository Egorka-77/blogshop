const express = require('express');
const FileStorage = require('../utils/fileStorage');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();
const cartsStorage = new FileStorage('carts.json');
const productsStorage = new FileStorage('products.json');

// Получение корзины пользователя
router.get('/', authenticateToken, async (req, res) => {
  try {
    const carts = await cartsStorage.read();
    let userCart = carts.find(cart => cart.userId === req.user.id);

    if (!userCart) {
      userCart = await cartsStorage.create({
        userId: req.user.id,
        items: [],
        total: 0
      });
    }

    res.json(userCart);
  } catch (error) {
    console.error('Cart fetch error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Добавление товара в корзину
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { productId, quantity = 1 } = req.body;

    // Проверка товара
    const product = await productsStorage.findById(productId);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    if (product.stock < quantity) {
      return res.status(400).json({ error: 'Not enough stock' });
    }

    const carts = await cartsStorage.read();
    let userCart = carts.find(cart => cart.userId === req.user.id);

    if (!userCart) {
      userCart = await cartsStorage.create({
        userId: req.user.id,
        items: [],
        total: 0
      });
    }

    // Проверка существующего товара в корзине
    const existingItemIndex = userCart.items.findIndex(item => item.productId === productId);

    if (existingItemIndex > -1) {
      userCart.items[existingItemIndex].quantity += quantity;
    } else {
      userCart.items.push({
        productId,
        name: product.name,
        price: product.price,
        quantity
      });
    }

    // Обновление общей суммы
    userCart.total = userCart.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);

    await cartsStorage.update(userCart.id, userCart);

    res.json(userCart);
  } catch (error) {
    console.error('Add to cart error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Обновление количества товара
router.put('/:productId', authenticateToken, async (req, res) => {
  try {
    const { quantity } = req.body;
    const productId = parseInt(req.params.productId);

    if (quantity < 1) {
      return res.status(400).json({ error: 'Quantity must be at least 1' });
    }

    const carts = await cartsStorage.read();
    const userCart = carts.find(cart => cart.userId === req.user.id);

    if (!userCart) {
      return res.status(404).json({ error: 'Cart not found' });
    }

    const itemIndex = userCart.items.findIndex(item => item.productId === productId);
    if (itemIndex === -1) {
      return res.status(404).json({ error: 'Item not found in cart' });
    }

    // Проверка наличия товара
    const product = await productsStorage.findById(productId);
    if (product.stock < quantity) {
      return res.status(400).json({ error: 'Not enough stock' });
    }

    userCart.items[itemIndex].quantity = quantity;
    userCart.total = userCart.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);

    await cartsStorage.update(userCart.id, userCart);

    res.json(userCart);
  } catch (error) {
    console.error('Update cart error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Удаление товара из корзины
router.delete('/:productId', authenticateToken, async (req, res) => {
  try {
    const productId = parseInt(req.params.productId);

    const carts = await cartsStorage.read();
    const userCart = carts.find(cart => cart.userId === req.user.id);

    if (!userCart) {
      return res.status(404).json({ error: 'Cart not found' });
    }

    userCart.items = userCart.items.filter(item => item.productId !== productId);
    userCart.total = userCart.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);

    await cartsStorage.update(userCart.id, userCart);

    res.json(userCart);
  } catch (error) {
    console.error('Remove from cart error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;