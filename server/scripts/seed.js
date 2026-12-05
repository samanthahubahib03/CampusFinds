require('dotenv').config();
const sequelize = require('../config/db');
const { User, Item } = require('../models');

const USERS = [
  { full_name: 'Juan Dela Cruz', id_num: 'CTU-002', email: 'juan@campus.edu', role: 'Student', birthday: '2004-01-15' },
  { full_name: 'Campus Security Office', id_num: 'CTU-ADMIN', email: 'security@campus.edu', role: 'Admin', birthday: '1990-06-01' },
  { full_name: 'Maria Santos', id_num: 'CTU-003', email: 'maria@campus.edu', role: 'Student', birthday: '2003-09-20' },
  { full_name: 'Paolo Reyes', id_num: 'CTU-004', email: 'paolo@campus.edu', role: 'Student', birthday: '2004-03-10' },
  { full_name: 'Lorna Garcia', id_num: 'CTU-T001', email: 'lorna.garcia@campus.edu', role: 'Teacher', birthday: '1985-04-12' },
];

const hoursAgo = (h) => new Date(Date.now() - h * 36e5);

async function seed() {
  await sequelize.authenticate();

  const byIdNumber = {};
  for (const u of USERS) {
    const [user] = await User.findOrCreate({
      where: { id_num: u.id_num },
      defaults: {
        full_name: u.full_name,
        email: u.email,
        role: u.role,
        status: 'Active',
        birthday: u.birthday,
      },
    });

    if (!user.birthday && u.birthday) await user.update({ birthday: u.birthday });
    byIdNumber[u.id_num] = user;
  }

  const items = [
    {
      user_id: byIdNumber['CTU-003'].user_id,
      title: 'Black AquaFlask 32oz',
      report_type: 'Lost',
      category: 'Tumbler/Personal',
      location: 'IT Bldg Room 302',
      description: 'Matte black with a small star sticker near the base.',
      contact_info: '0917 555 0142',
      status: 'Unclaimed',
      created_at: hoursAgo(3),
    },
    {
      user_id: byIdNumber['CTU-004'].user_id,
      title: 'Student ID (Engineering)',
      report_type: 'Found',
      category: 'ID/Wallet',
      location: 'Library, 2nd floor',
      description: 'Found near the study carrels. Name starts with "A".',
      contact_info: 'Library front desk',
      status: 'Unclaimed',
      created_at: hoursAgo(24),
    },
    {
      user_id: byIdNumber['CTU-002'].user_id,
      title: 'Casio fx-991EX calculator',
      report_type: 'Lost',
      category: 'Gadgets',
      location: 'Science Bldg Room 114',
      description: 'Gray case with initials "JDC" on the back.',
      contact_info: 'juan@campus.edu',
      status: 'Unclaimed',
      created_at: hoursAgo(48),
    },
    {
      user_id: byIdNumber['CTU-003'].user_id,
      title: 'Blue umbrella',
      report_type: 'Found',
      category: 'Others',
      location: 'Main Gate guardhouse',
      description: 'Left at the guardhouse, wooden handle.',
      contact_info: 'Security office',
      status: 'Unclaimed',
      created_at: hoursAgo(72),
    },
  ];

  for (const item of items) {
    await Item.findOrCreate({
      where: { title: item.title, user_id: item.user_id },
      defaults: {
        ...item,
        poster_name: (await User.findByPk(item.user_id)).full_name,
      },
    });
  }

  console.log('Seed complete.');
  console.log('Demo accounts (ID / birthday):');
  for (const u of USERS) {
    console.log(`  ${u.id_num} / ${u.birthday} (${u.role})`);
  }
}

seed()
  .then(() => sequelize.close())
  .catch(async (err) => {
    console.error('Seed failed:', err.message);
    await sequelize.close();
    process.exit(1);
  });
