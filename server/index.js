const express = require('express');
const cors = require('cors');
require('dotenv').config();
const sequelize = require('./config/db');
require('./models');
const authRoutes = require('./routes/auth');
const itemRoutes = require('./routes/items');

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api', authRoutes);
app.use('/api/items', itemRoutes);

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: 'Something went wrong on the server.' });
});

const PORT = process.env.PORT || 5000;

async function ensureUserConstraints() {
  // Auth is birthday-based, so the legacy password_hash column is no longer used.
  await sequelize.query('ALTER TABLE users DROP COLUMN IF EXISTS password_hash;');
  // Legacy DBs may have a strict role CHECK that blocks new roles (e.g. Teacher).
  await sequelize.query('ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;');
  await sequelize.query('ALTER TABLE users DROP CONSTRAINT IF EXISTS users_status_check;');
  // Clean up duplicate unique constraints left by earlier syncs.
  const [dupes] = await sequelize.query(`
    SELECT conname FROM pg_constraint c
    JOIN pg_class t ON c.conrelid = t.oid
    WHERE t.relname = 'users' AND c.contype = 'u'
      AND conname ~ '^(users_id_num_key[0-9]+|users_email_key[0-9]+)$'
  `);
  for (const row of dupes) {
    await sequelize.query(`ALTER TABLE users DROP CONSTRAINT IF EXISTS "${row.conname}";`);
  }
}

async function start() {
  try {
    await sequelize.authenticate();
    await ensureUserConstraints();
    await sequelize.sync({ alter: true });
    console.log('PostgreSQL connected');
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  } catch (err) {
    console.error('DB connection failed:', err.message);
  }
}

start();
