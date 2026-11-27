const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const SEED_PATH = path.join(__dirname, 'seed.json');
const DATA_PATH = path.join(__dirname, 'data.json');

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  const [salt, originalHash] = stored.split(':');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(originalHash, 'hex'));
}

function initDatabase() {
  if (!fs.existsSync(DATA_PATH)) {
    const seed = JSON.parse(fs.readFileSync(SEED_PATH, 'utf8'));
    seed.users = [
      {
        id: 'user-admin',
        name: 'Store Admin',
        email: 'admin@nexagaming.iq',
        phone: '07701648642',
        role: 'admin',
        passwordHash: hashPassword('admin123'),
        createdAt: new Date().toISOString()
      },
      {
        id: 'user-demo',
        name: 'Kurdistan Gamer',
        email: 'customer@nexagaming.iq',
        phone: '07501112233',
        role: 'customer',
        passwordHash: hashPassword('user123'),
        createdAt: new Date().toISOString()
      }
    ];
    fs.writeFileSync(DATA_PATH, JSON.stringify(seed, null, 2), 'utf8');
  }
}

function readDB() {
  initDatabase();
  return JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));
}

function writeDB(data) {
  fs.writeFileSync(DATA_PATH, JSON.stringify(data, null, 2), 'utf8');
}

module.exports = {
  readDB,
  writeDB,
  hashPassword,
  verifyPassword,
  initDatabase
};
