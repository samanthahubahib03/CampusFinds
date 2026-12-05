const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const User = sequelize.define(
  'User',
  {
    user_id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    full_name: { type: DataTypes.STRING(100), allowNull: false },
    id_num: { type: DataTypes.STRING(30), allowNull: false, unique: true },
    email: { type: DataTypes.STRING(100), unique: true },
    birthday: { type: DataTypes.DATEONLY, allowNull: true },
    role: { type: DataTypes.STRING(10), allowNull: false, defaultValue: 'Student' },
    status: { type: DataTypes.STRING(10), allowNull: false, defaultValue: 'Active' },
    created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
  },
  {
    tableName: 'users',
    timestamps: false,
  }
);

module.exports = User;
