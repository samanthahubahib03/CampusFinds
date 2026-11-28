const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Item = sequelize.define(
  'Item',
  {
    item_id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    user_id: { type: DataTypes.INTEGER, allowNull: false },
    poster_name: { type: DataTypes.STRING(100), allowNull: false },
    title: { type: DataTypes.STRING(100), allowNull: false },
    report_type: { type: DataTypes.STRING(10), allowNull: false },
    category: { type: DataTypes.STRING(50), allowNull: false },
    location: { type: DataTypes.STRING(100), allowNull: false },
    description: { type: DataTypes.TEXT },
    contact_info: { type: DataTypes.STRING(100), allowNull: false },
    image_data: { type: DataTypes.TEXT },
    status: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'Unclaimed' },
    claimed_by: { type: DataTypes.STRING(100) },
    claimed_contact: { type: DataTypes.STRING(100) },
    claim_notes: { type: DataTypes.TEXT },
    claim_photo: { type: DataTypes.TEXT },
    claimed_at: { type: DataTypes.DATE },
    released_by: { type: DataTypes.STRING(100) },
    released_by_id: { type: DataTypes.INTEGER },
    created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    updated_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
  },
  {
    tableName: 'items',
    timestamps: false,
  }
);

module.exports = Item;
