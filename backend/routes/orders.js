const express = require('express');
const router = express.Router();
const { readDB, writeDB } = require('../db/database');
const { requireAdmin } = require('../middleware/auth');

const SHIPPING_BY_CITY = {
  Erbil: 3000,
  Soran: 5000,
  Sulaymaniyah: 5000,
  Duhok: 5000,
  Zakho: 6000,
  Halabja: 6000,
  Kirkuk: 6000,
  Baghdad: 8000,
  Basra: 10000,
  Mosul: 7000
};

router.post('/validate-coupon', (req, res) => {
  const code = (req.body.code || '').trim().toUpperCase();
  const db = readDB();
  const coupon = db.coupons.find((c) => c.code === code && c.active);
  if (!coupon) return res.status(404).json({ error: 'Invalid or expired promo code.' });
  res.json({ coupon });
});

router.post('/', (req, res) => {
  const { customerName, phone, city, address, paymentMethod, items, couponCode, notes } = req.body;
  if (!customerName || !phone || !city || !address || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Please fill all delivery details and include at least one item.' });
  }

  const db = readDB();
  let subtotal = 0;
  const orderItems = [];

  for (const item of items) {
    const product = db.products.find((p) => p.id === item.productId);
    if (!product) return res.status(400).json({ error: `Product not found: ${item.productId}` });
    const qty = Math.max(1, Number(item.qty) || 1);
    if (product.stock < qty) {
      return res.status(400).json({ error: `Insufficient stock for ${product.name}` });
    }
    product.stock -= qty;
    subtotal += product.price * qty;
    orderItems.push({
      productId: product.id,
      name: product.name,
      price: product.price,
      qty
    });
  }

  let discount = 0;
  if (couponCode) {
    const coupon = db.coupons.find((c) => c.code === couponCode.trim().toUpperCase() && c.active);
    if (coupon) {
      discount = Math.round((subtotal * coupon.percent) / 100);
    }
  }

  const shipping = subtotal >= 250000 ? 0 : SHIPPING_BY_CITY[city] ?? 6000;
  const total = Math.max(0, subtotal - discount + shipping);

  const order = {
    id: `ORD-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
    customerName: customerName.trim(),
    phone: phone.trim(),
    city,
    address: address.trim(),
    paymentMethod: paymentMethod || 'Cash on Delivery',
    notes: (notes || '').trim(),
    items: orderItems,
    subtotal,
    discount,
    shipping,
    total,
    status: 'Pending',
    createdAt: new Date().toISOString()
  };

  db.orders.unshift(order);
  writeDB(db);
  res.status(201).json({ order });
});

router.get('/track/:id', (req, res) => {
  const db = readDB();
  const order = db.orders.find((o) => o.id.toLowerCase() === req.params.id.trim().toLowerCase());
  if (!order) return res.status(404).json({ error: 'Order ID not found. Please check and try again.' });
  res.json({ order });
});

router.get('/admin/all', requireAdmin, (req, res) => {
  const db = readDB();
  const totalRevenue = db.orders
    .filter((o) => o.status !== 'Cancelled')
    .reduce((sum, o) => sum + o.total, 0);
  const lowStock = db.products.filter((p) => p.stock <= 5);
  res.json({
    orders: db.orders,
    stats: {
      totalRevenue,
      totalOrders: db.orders.length,
      pendingOrders: db.orders.filter((o) => o.status === 'Pending').length,
      totalProducts: db.products.length,
      lowStockCount: lowStock.length
    }
  });
});

router.patch('/:id/status', requireAdmin, (req, res) => {
  const { status } = req.body;
  const allowed = ['Pending', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'];
  if (!allowed.includes(status)) {
    return res.status(400).json({ error: 'Invalid status value.' });
  }
  const db = readDB();
  const order = db.orders.find((o) => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found.' });
  order.status = status;
  writeDB(db);
  res.json({ order });
});

module.exports = router;
