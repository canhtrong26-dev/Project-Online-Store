const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Product = sequelize.define('Product', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  price: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
  },
  image_url: {
    type: DataTypes.STRING,
  },
  description: {
    type: DataTypes.TEXT,
  },
    category_id: {
    type: DataTypes.INTEGER,
  },
  stock: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,
  },
  name_en: {
    type: DataTypes.STRING,
    allowNull: true, // tên tiếng Anh, trống thì hiển thị tên tiếng Việt
  },
  description_en: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  sale_price: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true, // trống = không giảm giá
  },
}, {
  tableName: 'products',
  timestamps: true,
});

module.exports = Product;