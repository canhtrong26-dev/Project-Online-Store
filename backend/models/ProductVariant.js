const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

// 1 dòng = 1 biến thể (màu + size) của 1 sản phẩm, có tồn kho riêng
const ProductVariant = sequelize.define('ProductVariant', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  product_id: {
    type: DataTypes.INTEGER,
    allowNull: false, // biến thể bắt buộc phải thuộc 1 sản phẩm
  },
  color: {
    type: DataTypes.STRING(50),
    allowNull: false,
    defaultValue: 'Mặc định', //sản phẩm không chia màu vẫn có 1 biến thể
  },
  color_hex: {
    type: DataTypes.STRING(7), // ví dụ "#000000", dùng để vẽ chấm màu
    allowNull: true,
  },
  size: {
    type: DataTypes.STRING(20),
    allowNull: false,
    defaultValue: 'Free size',
  },
  stock: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,
    validate: { min: 0 }, // tồn kho không được âm
  },
}, {
  tableName: 'product_variants',
  timestamps: false,
  indexes: [
    // 1 sản phẩm không được có 2 dòng trùng màu + size
    { unique: true, fields: ['product_id', 'color', 'size'] },
  ],
});

module.exports = ProductVariant;