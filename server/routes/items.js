const express = require('express');
const { Item, User } = require('../models');

const router = express.Router();

const REPORT_TYPES = ['Lost', 'Found', 'Claimed'];
const CATEGORIES = ['ID/Wallet', 'Gadgets', 'Tumbler/Personal', 'Others'];
const STATUSES = ['Unclaimed', 'Claimed', 'Inactive'];

const EDITABLE = [
  'title',
  'report_type',
  'category',
  'location',
  'description',
  'contact_info',
  'image_data',
  'status',
  'claimed_by',
  'claimed_contact',
  'claim_notes',
  'claim_photo',
  'claimed_at',
  'released_by',
  'released_by_id',
];

function validate(payload) {
  if (payload.report_type !== undefined && !REPORT_TYPES.includes(payload.report_type)) {
    return `report_type must be one of: ${REPORT_TYPES.join(', ')}.`;
  }
  if (payload.category !== undefined && !CATEGORIES.includes(payload.category)) {
    return `category must be one of: ${CATEGORIES.join(', ')}.`;
  }
  if (payload.status !== undefined && !STATUSES.includes(payload.status)) {
    return `status must be one of: ${STATUSES.join(', ')}.`;
  }
  return null;
}

router.get('/', async (req, res) => {
  const items = await Item.findAll({ order: [['created_at', 'DESC']] });
  res.json(items);
});

router.get('/:id', async (req, res) => {
  const item = await Item.findByPk(req.params.id);
  if (!item) return res.status(404).json({ message: 'Item not found.' });
  res.json(item);
});

router.post('/', async (req, res) => {
  const body = req.body || {};

  for (const field of ['title', 'location', 'contact_info']) {
    if (!body[field] || !String(body[field]).trim()) {
      return res.status(400).json({ message: `${field.replace('_', ' ')} is required.` });
    }
  }

  const invalid = validate(body);
  if (invalid) return res.status(400).json({ message: invalid });

  const user = await User.findByPk(body.user_id);
  if (!user) return res.status(400).json({ message: 'A valid user_id is required.' });

  const item = await Item.create({
    user_id: user.user_id,
    poster_name: user.full_name,
    title: String(body.title).trim(),
    report_type: body.report_type || 'Lost',
    category: body.category || CATEGORIES[0],
    location: String(body.location).trim(),
    description: body.description ?? null,
    contact_info: String(body.contact_info).trim(),
    image_data: body.image_data ?? null,
    status: body.status || 'Unclaimed',
  });

  res.status(201).json(item);
});

router.put('/:id', async (req, res) => {
  const item = await Item.findByPk(req.params.id);
  if (!item) return res.status(404).json({ message: 'Item not found.' });

  const body = req.body || {};
  const invalid = validate(body);
  if (invalid) return res.status(400).json({ message: invalid });

  const patch = {};
  for (const field of EDITABLE) {
    if (body[field] !== undefined) patch[field] = body[field];
  }
  if (patch.title !== undefined) patch.title = String(patch.title).trim();
  if (patch.location !== undefined) patch.location = String(patch.location).trim();
  if (patch.contact_info !== undefined) patch.contact_info = String(patch.contact_info).trim();
  patch.updated_at = new Date();

  await item.update(patch);
  res.json(item);
});

router.delete('/:id', async (req, res) => {
  const item = await Item.findByPk(req.params.id);
  if (!item) return res.status(404).json({ message: 'Item not found.' });
  await item.destroy();
  res.json({ message: 'Item deleted.' });
});

module.exports = router;
