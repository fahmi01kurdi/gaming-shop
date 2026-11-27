const express = require('express');
const router = express.Router();
const { readDB, writeDB, hashPassword, verifyPassword } = require('../db/database');
const { signToken, requireAuth } = require('../middleware/auth');

router.post('/register', (req, res) => {
  const { name, email, phone, password } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required.' });
  }
  const db = readDB();
  const normalizedEmail = email.trim().toLowerCase();
  if (db.users.find((u) => u.email === normalizedEmail)) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }
  const newUser = {
    id: `user-${Date.now()}`,
    name: name.trim(),
    email: normalizedEmail,
    phone: (phone || '').trim(),
    role: 'customer',
    passwordHash: hashPassword(password),
    createdAt: new Date().toISOString()
  };
  db.users.push(newUser);
  writeDB(db);
  const token = signToken({ id: newUser.id, email: newUser.email, name: newUser.name, role: newUser.role });
  res.status(201).json({
    token,
    user: { id: newUser.id, name: newUser.name, email: newUser.email, phone: newUser.phone, role: newUser.role }
  });
});

router.post('/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }
  const db = readDB();
  const user = db.users.find((u) => u.email === email.trim().toLowerCase());
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }
  const token = signToken({ id: user.id, email: user.email, name: user.name, role: user.role });
  res.json({
    token,
    user: { id: user.id, name: user.name, email: user.email, phone: user.phone, role: user.role }
  });
});

router.get('/me', requireAuth, (req, res) => {
  const db = readDB();
  const user = db.users.find((u) => u.id === req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({
    user: { id: user.id, name: user.name, email: user.email, phone: user.phone, role: user.role }
  });
});

module.exports = router;
