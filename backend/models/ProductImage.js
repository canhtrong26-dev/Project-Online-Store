const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

// 1 dòng = 1 ảnh của 1 sản phẩm; sort_order = 0 là ảnh chính
const ProductImage = sequelize.define('ProductImage', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  product_id: {
    type: DataTypes.INTEGER,
    allowNull: false, // ảnh bắt buộc phải thuộc 1 sản phẩm
  },
  url: {
    type: DataTypes.STRING(500), // link Cloudinary khá dài nên để 500 ký tự
    allowNull: false,
  },
  sort_order: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,       // 0 = ảnh chính (ảnh đại diện)
    validate: { min: 0 },  // thứ tự không được âm
  },
}, {
  tableName: 'product_images',
  timestamps: false,
});

module.exports = ProductImage;