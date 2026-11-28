const crypto = require('crypto');
const express = require('express');
const { User } = require('../models');
const { hashPassword, verifyPassword, publicUser } = require('../utils/password');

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
  const { id_num, password } = req.body || {};

  if (!id_num || !password) {
    return res.status(400).json({ message: 'ID Number and password are required.' });
  }

  const user = await User.findOne({ where: { id_num: String(id_num).trim() } });
  if (!user) {
    return res.status(401).json({ message: 'Invalid ID Number or password.' });
  }
  if (user.status !== 'Active') {
    return res.status(403).json({ message: 'This account is inactive. Contact the administrator.' });
  }
  if (!verifyPassword(password, user.password_hash)) {
    return res.status(401).json({ message: 'Invalid ID Number or password.' });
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
  const currentPassword = String(body.current_password || '');
  const newPassword = String(body.new_password || '');
  const confirmPassword = String(body.confirm_password || '');

  if (!fullName || !email) {
    return res.status(400).json({ message: 'Full name and email are required.' });
  }
  if (fullName.length > 100 || email.length > 100) {
    return res.status(400).json({ message: 'Full name and email must be 100 characters or fewer.' });
  }

  if (currentPassword || newPassword || confirmPassword) {
    if (!currentPassword || !newPassword || !confirmPassword) {
      return res.status(400).json({ message: 'Current, new, and confirmation passwords are required.' });
    }
    if (newPassword !== confirmPassword) {
      return res.status(400).json({ message: 'New passwords do not match.' });
    }
    if (newPassword.length < 6 || newPassword.length > 100) {
      return res.status(400).json({ message: 'New password must be between 6 and 100 characters.' });
    }
    if (!verifyPassword(currentPassword, req.account.password_hash)) {
      return res.status(401).json({ message: 'Current password is incorrect.' });
    }
    if (verifyPassword(newPassword, req.account.password_hash)) {
      return res.status(400).json({ message: 'New password must be different from your current password.' });
    }
  }

  const existing = await User.findOne({ where: { email } });
  if (existing && existing.user_id !== req.account.user_id) {
    return res.status(409).json({ message: 'That email is already in use.' });
  }

  const changes = { full_name: fullName, email };
  if (newPassword) changes.password_hash = hashPassword(newPassword);
  await req.account.update(changes);

  if (newPassword) {
    const header = req.headers.authorization || '';
    const activeToken = header.startsWith('Bearer ') ? header.slice(7) : '';
    for (const [token, session] of sessions) {
      if (session.user_id === req.account.user_id && token !== activeToken) sessions.delete(token);
    }
  }

  res.json(publicUser(req.account));
});

router.get('/users', requireAdmin, async (req, res) => {
  const users = await User.findAll({
    attributes: ['user_id', 'full_name', 'id_num', 'email', 'role', 'status', 'created_at'],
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

  if (!fullName || !idNum || !email) {
    return res.status(400).json({ message: 'Full name, ID Number, and email are required.' });
  }
  if (!idNum.startsWith('CTU-') || idNum.length <= 4 || idNum.length > 30) {
    return res.status(400).json({ message: 'ID Number must start with CTU- and be 30 characters or fewer.' });
  }
  if (fullName.length > 100 || email.length > 100) {
    return res.status(400).json({ message: 'Full name and email must be 100 characters or fewer.' });
  }
  if (!['Student', 'Admin'].includes(role)) {
    return res.status(400).json({ message: 'Role must be Student or Admin.' });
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
    password_hash: hashPassword('pass123'),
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
