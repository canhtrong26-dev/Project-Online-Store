const { Order, OrderItem, Product, ProductVariant, User } = require("../models/index");
const sequelize = require("../config/database");
const { Op } = require("sequelize");
const { sendError } = require("../utils/errors");

// Lấy order theo trang (phân trang): mỗi lần chỉ lấy tối đa `limit` order (mặc định 10), không lấy hết 1 lần
const getAll = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    const { count, rows } = await Order.findAndCountAll({
      include: [
        { model: User, attributes: { exclude: ["password"] } }, //lấy kèm thông tin user
        { model: OrderItem, include:  [{ model: Product, paranoid: false }] }, // lấy kèm order items + product
      ],
      order: [["createdAt", "DESC"]],
      limit,
      offset,
    });

    res.json({
      data: rows,
      total: count,
      page,
      totalPages: Math.ceil(count / limit),
    }); // trả về: danh sách order của trang hiện tại, tổng số order, trang hiện tại, tổng số trang
  } catch (error) {
    console.error(error);
    return sendError(res, 500, "SERVER_ERROR");
  }
};

//Lấy đơn hàng của user đang login
const getMyOrders = async (req, res) => {
  try {
    const user_id = req.user.id; // lấy từ token
    const orders = await Order.findAll({
      where: { user_id }, //chỉ lấy đơn của user này
      include: [
                { model: OrderItem, include: [{ model: Product, paranoid: false }] }, // kèm sản phẩm, kể cả đã xoá mềm đề phòng admin xóa mà user sẽ không xem được
      ],
      order: [["createdAt", "DESC"]], // mới nhất lên trên
    });
    res.json(orders);
  } catch (error) {
    console.error(error);
    return sendError(res, 500, "SERVER_ERROR");
  }
};

// Thêm order mới
const create = async (req, res) => {
  try {
    const { items, name, phone, address } = req.body;
    const user_id = req.user.id;

    // Kiểm tra cart không rỗng
    if (!items || items.length === 0) {
      return sendError(res, 400, "CART_EMPTY");
    }

    // Kiểm tra thông tin giao hàng
    if (!name || !phone || !address) {
      return sendError(res, 400, "MISSING_SHIPPING_INFO");
    }

    // Kiểm tra quantity hợp lệ
    for (const item of items) {
      //ép về số nguyên để không còn là giá trị chữ hay đoạn sql nào nữa tránh lỗi nguy hiểm SQL Injection
      item.quantity = parseInt(item.quantity, 10);

      //phải là số nguyên dương để không còn là giá trị chữ hay đoạn sql nào nữa tránh lỗi nguy hiểm SQL Injection
      if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
        return sendError(res, 400, "INVALID_QUANTITY");
      }
    }

    // BE tự tính tiền (không tin giá FE gửi) + kiểm tra từng biến thể còn đủ hàng
    let total = 0;
    for (const item of items) {
      //tìm biến thể khách chọn, lấy kèm sản phẩm của nó (để có tên, giá)
      const bienThe = await ProductVariant.findByPk(item.variant_id, { include: Product });
      //không có biến thể, hoặc sản phẩm đã bị xoá mềm → không cho mua
      if (!bienThe || !bienThe.Product) {
        return sendError(res, 400, "PRODUCT_NOT_FOUND");
      }
      // kiểm tra tồn kho của ĐÚNG màu + size này
      if (bienThe.stock < item.quantity) {
        return sendError(res, 400, "OUT_OF_STOCK", {
          message: `"${bienThe.Product.name}" (${bienThe.color} / ${bienThe.size}) chỉ còn ${bienThe.stock} trong kho!`,
          productName: bienThe.Product.name,
          stock: bienThe.stock,
        });
      }
      // giá bán: có giảm giá hợp lệ thì lấy giá giảm, không thì giá gốc
      const giaGoc = Number(bienThe.Product.price);
      const giaGiam = Number(bienThe.Product.sale_price);
      item.giaBan = giaGiam > 0 && giaGiam < giaGoc ? giaGiam : giaGoc;
      item.bienThe = bienThe; // cất lại cho bước tạo đơn bên dưới dùng, khỏi tìm lại trong DB
      total = total + item.giaBan * item.quantity;
    }

    const t = await sequelize.transaction(); //Mở transaction: tạo đơn, chi tiết đơn và trừ kho phải cùng thành công hoặc cùng huỷ
    try {
      // Tạo order chính (lưu luôn thông tin giao hàng lúc đặt - snapshot)
      const order = await Order.create(
        {
          user_id, // đơn luôn thuộc về người đang đăng nhập (lấy từ token)
          total,
          shipping_name: name,
          shipping_phone: phone,
          shipping_address: address,
        },
        { transaction: t },
      );

      // Tạo order chi tiết + trừ kho cho từng biến thể
      for (const item of items) {
        const bienThe = item.bienThe; // đã tìm ở vòng kiểm tra phía trên
        await OrderItem.create(
          {
            order_id: order.id,
            product_id: bienThe.product_id, // lấy từ DB, không tin product_id FE gửi
            variant_id: bienThe.id,
            color: bienThe.color, // chụp lại màu + size lúc mua
            size: bienThe.size,
            quantity: item.quantity,
            price: item.giaBan, // giá bán lúc mua (đã giảm nếu có), BE tự tính
          },
          { transaction: t },
        );

        //trừ kho của ĐÚNG biến thể: 1 lệnh vừa kiểm tra vừa trừ → chống 2 người cùng mua món cuối cùng
        const [affected] = await ProductVariant.update(
          { stock: sequelize.literal(`stock - ${item.quantity}`) }, //SET stock = stock - số lượng, DB tự tính trên giá trị mới nhất
          {
            where: {
              id: bienThe.id, //đúng biến thể này
              stock: { [Op.gte]: item.quantity }, //chỉ trừ khi stock >= số lượng mua
            },
            transaction: t,
          },
        );
        if (affected === 0) {
          await t.rollback();
          return sendError(res, 400, "OUT_OF_STOCK", {
            message: `"${bienThe.Product.name}" (${bienThe.color} / ${bienThe.size}) vừa hết hàng!`,
            productName: bienThe.Product.name,
          });
        }

        //tạm thời: products.stock = tổng tồn kho các biến thể, trừ theo để danh sách admin hiện đúng (bỏ ở cuối giai đoạn 2)
        await Product.update(
          { stock: sequelize.literal(`stock - ${item.quantity}`) },
          { where: { id: bienThe.product_id }, transaction: t },
        );
      }
      await t.commit(); // mọi thứ ok thì chốt transaction, dữ liệu mới thật sự được ghi
      res.status(201).json(order);
    } catch (loiTransaction) {
      // Có lỗi giữa chừng thì huỷ sạch: đơn, chi tiết, và trừ kho đều không được ghi
      await t.rollback();
      console.error(loiTransaction);
      return sendError(res, 500, "ORDER_FAILED");
    }
  } catch (error) {
    console.error(error);
    return sendError(res, 500, "SERVER_ERROR");
  }
};
// Sửa order
const update = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    // chỉ nhận đúng 2 trạng thái giao diện admin đang dùng, chặn ghi giá trị tuỳ ý vào DB
    if (!["pending", "completed"].includes(status)) {
      return sendError(res, 400, "INVALID_STATUS");
    }
    await Order.update({ status }, { where: { id } });
    res.json({ message: "Cập nhật thành công!" });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, "SERVER_ERROR");
  }
};

// Xoá order
const remove = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { id } = req.params;

    // lấy chi tiết đơn để biết trả lại bao nhiêu hàng vào kho
    const chiTiet = await OrderItem.findAll({
      where: { order_id: id },
      transaction: t,
    });

    // cộng lại kho cho từng sản phẩm (hoàn hàng khi huỷ đơn)
    for (const item of chiTiet) {
      // đơn mới có variant_id: trả lại đúng biến thể (đơn cũ không có thì bỏ qua)
      if (item.variant_id) {
        await ProductVariant.increment("stock", {
          by: item.quantity,
          where: { id: item.variant_id },
          transaction: t,
        });
      }
      const product = await Product.findByPk(item.product_id, {
        transaction: t,
      });
      if (product) {
        await Product.update(
          { stock: product.stock + item.quantity }, //cộng trả lại cho kho
          { where: { id: item.product_id }, transaction: t },
        );
      }
    }

    // xoá chi tiết đơn rồi xoá đơn
    await OrderItem.destroy({ where: { order_id: id }, transaction: t });
    await Order.destroy({ where: { id }, transaction: t });

    await t.commit();
    res.json({ message: "Xoá thành công!" });
  } catch (error) {
    await t.rollback();
    console.error(error);
    return sendError(res, 500, "SERVER_ERROR");
  }
};

module.exports = { getAll, create, update, remove, getMyOrders };
