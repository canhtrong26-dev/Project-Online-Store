const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const OrderItem = sequelize.define('OrderItem', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  order_id: {
    type: DataTypes.INTEGER,
  },
  product_id: {
    type: DataTypes.INTEGER,
  },
  variant_id: {
    type: DataTypes.INTEGER,
    allowNull: true, // đơn cũ (trước khi có biến thể) không có
  },
  color: {
    type: DataTypes.STRING(50),
    allowNull: true, // chụp lại màu lúc mua, sửa / xoá biến thể sau này đơn vẫn đúng
  },
  size: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  quantity: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  price: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
  },
}, {
  tableName: 'order_items',
  timestamps: false,
});

module.exports = OrderItem;