const Category = require('./Category');
const Product = require('./Product');
const User = require('./User');
const Order = require('./Order');
const OrderItem = require('./OrderItem');
const Session = require('./Session');
const ProductVariant = require('./ProductVariant');
const ProductImage = require('./ProductImage');

//khai báo quan hệ khóa chính
Category.hasMany(Product, { foreignKey: 'category_id' }); //1 category có nhiều product
Product.belongsTo(Category, { foreignKey: 'category_id' }); //1 product thuộc 1 category

User.hasMany(Order, { foreignKey: 'user_id' }); 
Order.belongsTo(User, { foreignKey: 'user_id' }); 

Order.hasMany(OrderItem, { foreignKey: 'order_id' }); 
OrderItem.belongsTo(Order, { foreignKey: 'order_id' });

Product.hasMany(OrderItem, { foreignKey: 'product_id' }); 
OrderItem.belongsTo(Product, { foreignKey: 'product_id' }); 

User.hasMany(Session, { foreignKey: 'user_id' });
Session.belongsTo(User, { foreignKey: 'user_id' });

Product.hasMany(ProductVariant, { foreignKey: 'product_id', onDelete: 'CASCADE' }); //onDelete: 'CASCADE' :xoá sản phẩm thì xoá luôn các biến thể của nó
ProductVariant.belongsTo(Product, { foreignKey: 'product_id' }); //1 biến thể thuộc 1 product

Product.hasMany(ProductImage, { foreignKey: 'product_id', onDelete: 'CASCADE' }); //1 product có nhiều ảnh
ProductImage.belongsTo(Product, { foreignKey: 'product_id' }); //1 ảnh thuộc 1 product

module.exports = { Category, Product, User, Order, OrderItem, Session, ProductVariant, ProductImage };