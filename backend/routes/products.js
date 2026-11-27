const express = require('express');
const router = express.Router();
const { readDB, writeDB } = require('../db/database');
const { requireAdmin } = require('../middleware/auth');

function enrichProduct(p) {
  const discountPercent =
    p.originalPrice > p.price ? Math.round(((p.originalPrice - p.price) / p.originalPrice) * 100) : 0;
  return { ...p, discountPercent };
}

router.get('/', (req, res) => {
  const { search, category, brand, blackFriday, sort, minPrice, maxPrice } = req.query;
  const db = readDB();
  let items = db.products.map(enrichProduct);

  if (search) {
    const q = search.toLowerCase();
    items = items.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q)
    );
  }
  if (category && category !== 'All') {
    items = items.filter((p) => p.category.toLowerCase() === category.toLowerCase());
  }
  if (brand && brand !== 'All') {
    items = items.filter((p) => p.brand.toLowerCase() === brand.toLowerCase());
  }
  if (blackFriday === 'true') {
    items = items.filter((p) => p.isBlackFriday);
  }
  if (minPrice) items = items.filter((p) => p.price >= Number(minPrice));
  if (maxPrice) items = items.filter((p) => p.price <= Number(maxPrice));

  switch (sort) {
    case 'price_asc':
      items.sort((a, b) => a.price - b.price);
      break;
    case 'price_desc':
      items.sort((a, b) => b.price - a.price);
      break;
    case 'discount':
      items.sort((a, b) => b.discountPercent - a.discountPercent);
      break;
    case 'rating':
      items.sort((a, b) => (b.rating || 0) - (a.rating || 0));
      break;
    default:
      items.sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0));
  }

  const categories = [...new Set(db.products.map((p) => p.category))];
  const brands = [...new Set(db.products.map((p) => p.brand))];

  res.json({ products: items, categories, brands, total: items.length });
});

router.get('/:id', (req, res) => {
  const db = readDB();
  const product = db.products.find((p) => p.id === req.params.id);
  if (!product) return res.status(404).json({ error: 'Product not found' });
  res.json({ product: enrichProduct(product) });
});

router.post('/', requireAdmin, (req, res) => {
  const { name, category, brand, originalPrice, price, stock, isBlackFriday, featured, image, description, specs } = req.body;
  if (!name || !category || !brand || !price) {
    return res.status(400).json({ error: 'Name, category, brand, and price are required.' });
  }
  const db = readDB();
  const newProduct = {
    id: `prod-${Date.now()}`,
    name: name.trim(),
    category: category.trim(),
    brand: brand.trim(),
    originalPrice: Number(originalPrice) || Number(price),
    price: Number(price),
    stock: Number(stock) >= 0 ? Number(stock) : 10,
    rating: 4.8,
    reviews: 1,
    isBlackFriday: Boolean(isBlackFriday),
    featured: Boolean(featured),
    image: image || db.products[0]?.image || '',
    description: description || '',
    specs: specs || {}
  };
  db.products.unshift(newProduct);
  writeDB(db);
  res.status(201).json({ product: enrichProduct(newProduct) });
});

router.put('/:id', requireAdmin, (req, res) => {
  const db = readDB();
  const idx = db.products.findIndex((p) => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Product not found' });
  const updated = {
    ...db.products[idx],
    ...req.body,
    id: db.products[idx].id,
    price: req.body.price !== undefined ? Number(req.body.price) : db.products[idx].price,
    originalPrice: req.body.originalPrice !== undefined ? Number(req.body.originalPrice) : db.products[idx].originalPrice,
    stock: req.body.stock !== undefined ? Number(req.body.stock) : db.products[idx].stock
  };
  db.products[idx] = updated;
  writeDB(db);
  res.json({ product: enrichProduct(updated) });
});

router.delete('/:id', requireAdmin, (req, res) => {
  const db = readDB();
  const idx = db.products.findIndex((p) => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Product not found' });
  db.products.splice(idx, 1);
  writeDB(db);
  res.json({ message: 'Product deleted successfully' });
});

module.exports = router;
