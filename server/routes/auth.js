const crypto = require('crypto');
const express = require('express');
const { User } = require('../models');
const { publicUser } = require('../utils/publicUser');

function normalizeBirthday(value) {
  const raw = String(value || '').trim();
  const m = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return '';
  const [ , y, mo, d] = m;
  const dt = new Date(Date.UTC(Number(y), Number(mo) - 1, Number(d)));
  if (dt.getUTCFullYear() !== Number(y) || dt.getUTCMonth() !== Number(mo) - 1 || dt.getUTCDate() !== Number(d)) return '';
  return `${y}-${mo}-${d}`;
}

const router = express.Router();
const sessions = new Map();

async function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  const session = sessions.get(token);
  if (!session) return res.status(401).json({ message: 'Sign-in required.' });

  const user = await User.findByPk(session.user_id);
  if (!user || user.status !== 'Active') {
    return res.status(401).json({ message: 'Sign-in required.' });
  }
  req.account = user;
  next();
}

async function requireAdmin(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  const session = sessions.get(token);
  if (!session) return res.status(401).json({ message: 'Admin sign-in required.' });

  const user = await User.findByPk(session.user_id);
  if (!user || user.role !== 'Admin' || user.status !== 'Active') {
    return res.status(401).json({ message: 'Admin sign-in required.' });
  }
  req.admin = { user_id: user.user_id, role: user.role, status: user.status };
  next();
}

router.post('/login', async (req, res) => {
  const idNum = String(req.body?.id_num || '').trim();
  const birthday = normalizeBirthday(req.body?.birthday);

  if (!idNum || !birthday) {
    return res.status(400).json({ message: 'ID Number and birthday are required.' });
  }

  const user = await User.findOne({ where: { id_num: idNum } });
  if (!user) {
    return res.status(401).json({ message: 'Invalid ID Number or birthday.' });
  }
  if (user.status !== 'Active') {
    return res.status(403).json({ message: 'This account is inactive. Contact the administrator.' });
  }
  if (String(user.birthday || '') !== birthday) {
    return res.status(401).json({ message: 'Invalid ID Number or birthday.' });
  }

  for (const [token, session] of sessions) {
    if (session.user_id === user.user_id) sessions.delete(token);
  }
  const token = crypto.randomBytes(24).toString('hex');
  sessions.set(token, { user_id: user.user_id, role: user.role, status: user.status });

  return res.json({ ...publicUser(user), token });
});

router.put('/profile', requireAuth, async (req, res) => {
  const body = req.body || {};
  const fullName = body.full_name === undefined ? req.account.full_name : String(body.full_name).trim();
  const email = body.email === undefined ? req.account.email : String(body.email).trim();

  if (!fullName || !email) {
    return res.status(400).json({ message: 'Full name and email are required.' });
  }
  if (fullName.length > 100 || email.length > 100) {
    return res.status(400).json({ message: 'Full name and email must be 100 characters or fewer.' });
  }

  const existing = await User.findOne({ where: { email } });
  if (existing && existing.user_id !== req.account.user_id) {
    return res.status(409).json({ message: 'That email is already in use.' });
  }

  await req.account.update({ full_name: fullName, email });

  res.json(publicUser(req.account));
});

router.get('/users', requireAdmin, async (req, res) => {
  const users = await User.findAll({
    attributes: ['user_id', 'full_name', 'id_num', 'email', 'role', 'status', 'birthday', 'created_at'],
    order: [['created_at', 'DESC']],
  });
  res.json(users);
});

router.post('/users', requireAdmin, async (req, res) => {
  const body = req.body || {};
  const fullName = String(body.full_name || '').trim();
  const idNum = String(body.id_num || '').trim();
  const email = String(body.email || '').trim();
  const role = body.role;
  const status = body.status || 'Active';
  const birthday = normalizeBirthday(body.birthday);

  if (!fullName || !idNum || !email || !birthday) {
    return res.status(400).json({ message: 'Full name, ID Number, email, and birthday are required.' });
  }
  if (!idNum.startsWith('CTU-') || idNum.length <= 4 || idNum.length > 30) {
    return res.status(400).json({ message: 'ID Number must start with CTU- and be 30 characters or fewer.' });
  }
  if (fullName.length > 100 || email.length > 100) {
    return res.status(400).json({ message: 'Full name and email must be 100 characters or fewer.' });
  }
  if (!['Student', 'Teacher', 'Admin'].includes(role)) {
    return res.status(400).json({ message: 'Role must be Student, Teacher, or Admin.' });
  }
  if (!['Active', 'Inactive'].includes(status)) {
    return res.status(400).json({ message: 'Status must be Active or Inactive.' });
  }

  if (await User.findOne({ where: { id_num: idNum } })) {
    return res.status(409).json({ message: 'That ID Number is already in use.' });
  }
  if (await User.findOne({ where: { email } })) {
    return res.status(409).json({ message: 'That email is already in use.' });
  }

  const user = await User.create({
    full_name: fullName,
    id_num: idNum,
    email,
    role,
    status,
    birthday,
  });

  res.status(201).json(publicUser(user));
});

router.put('/users/:id/status', requireAdmin, async (req, res) => {
  const status = req.body?.status;
  if (!['Active', 'Inactive'].includes(status)) {
    return res.status(400).json({ message: 'Status must be Active or Inactive.' });
  }

  const user = await User.findByPk(req.params.id);
  if (!user) return res.status(404).json({ message: 'User not found.' });
  if (user.user_id === req.admin.user_id && status === 'Inactive') {
    return res.status(400).json({ message: 'You cannot deactivate your own account.' });
  }

  await user.update({ status });
  res.json(publicUser(user));
});

module.exports = router;
