const { DataTypes } = require('sequelize');     
const sequelize = require('../config/database'); 

const Category = sequelize.define('Category', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  name_en: {
    type: DataTypes.STRING,
    allowNull: true, // tên danh mục tiếng Anh
  },
}, {
  tableName: 'categories',
  timestamps: false,
});

module.exports = Category;