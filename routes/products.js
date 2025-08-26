const express = require('express');
const FileStorage = require('../utils/fileStorage');

const router = express.Router();
const productsStorage = new FileStorage('products.json');

// Получение всех товаров
router.get('/', async (req, res) => {
  try {
    const products = await productsStorage.read();
    res.json(products);
  } catch (error) {
    console.error('Products fetch error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Получение товара по ID
router.get('/:id', async (req, res) => {
  try {
    const product = await productsStorage.findById(parseInt(req.params.id));
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }
    res.json(product);
  } catch (error) {
    console.error('Product fetch error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;