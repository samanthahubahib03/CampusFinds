const User = require('./User');
const Item = require('./Item');

User.hasMany(Item, { foreignKey: 'user_id', as: 'items' });
Item.belongsTo(User, { foreignKey: 'user_id', as: 'poster' });
Item.belongsTo(User, { foreignKey: 'released_by_id', as: 'releasedBy' });

module.exports = { User, Item };
