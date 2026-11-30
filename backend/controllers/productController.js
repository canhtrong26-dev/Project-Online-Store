const { Op } = require("sequelize");
const { Product, Category, ProductVariant, ProductImage } = require("../models/index");
const { sendError } = require("../utils/errors");
const sequelize = require("../config/database");

// Lấy danh sách sản phẩm: phân trang, lọc theo danh mục, tìm theo tên
const getAll = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 8;
    const offset = (page - 1) * limit;

    const where = {};
    if (req.query.category_id) {
      where.category_id = req.query.category_id;
    }
    if (req.query.search) {
      where.name = { [Op.like]: `%${req.query.search}%` }; // tìm tên chứa từ khoá (LIKE); an toàn vì Sequelize tự escape giá trị, chống SQL injection
    }

    const { count, rows } = await Product.findAndCountAll({
      where: where,     // where = điều kiện lọc lấy từ URL (?category_id, ?search), không có điều kiện thì lấy tất cả
        include: [
        Category,
        { model: ProductImage, separate: true, order: [["sort_order", "ASC"]] }, // ảnh, ảnh chính (0) đứng đầu
        { model: ProductVariant, separate: true },                               // các biến thể màu + size
      ],
      order: [["updatedAt", "DESC"]],
      limit,
      offset,
    });

    res.json({
      data: rows,
      total: count,
      page,
      totalPages: Math.ceil(count / limit),
    });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, "SERVER_ERROR");
  }
};


//tạo một sản phẩm mới kèm toàn bộ ảnh và biến thể (màu, size, tồn kho)
const create = async (req, res) => {
  try {
    const { images, variants, ...thongTin } = req.body;

    // zod không đọc được DB, nên kiểm tra danh mục có tồn tại ở đây
    const category = await Category.findByPk(thongTin.category_id);
    if (!category) {
      return sendError(res, 400, "CATEGORY_NOT_FOUND");
    }

    // 3 lần ghi trong 1 transaction: lỗi ở đâu thì huỷ hết, không để sản phẩm "nửa vời"
    const product = await sequelize.transaction(async (t) => {
      const sanPham = await Product.create(
        {
          ...thongTin,
          // tạm đồng bộ 2 cột cũ để trang web hiện tại vẫn chạy (bỏ ở cuối giai đoạn 2)
          stock: variants.reduce((tong, v) => tong + v.stock, 0),
          image_url: images[0],
        },
        { transaction: t },
      );

      // mỗi link ảnh thành 1 dòng; vị trí trong mảng = thứ tự hiển thị (0 là ảnh chính)
      await ProductImage.bulkCreate(
        images.map((url, index) => ({ product_id: sanPham.id, url, sort_order: index })),
        { transaction: t },
      );

      // mỗi biến thể thành 1 dòng, gắn product_id của sản phẩm vừa tạo
      await ProductVariant.bulkCreate(
        variants.map((v) => ({ ...v, product_id: sanPham.id })),
        { transaction: t },
      );

      return sanPham;
    });

    res.status(201).json(product);
  } catch (error) {
    console.error(error);
    return sendError(res, 500, "SERVER_ERROR");
  }
};


const update = async (req, res) => {
  try {
    const { id } = req.params;
    const { images, variants, ...thongTin } = req.body;

    // sản phẩm phải tồn tại
    const product = await Product.findByPk(id);
    if (!product) {
      return sendError(res, 404, "PRODUCT_NOT_FOUND");
    }

    // danh mục phải tồn tại
    const category = await Category.findByPk(thongTin.category_id);
    if (!category) {
      return sendError(res, 400, "CATEGORY_NOT_FOUND");
    }

    await sequelize.transaction(async (t) => {
      // 1. sửa thông tin chung (+ tạm đồng bộ 2 cột cũ như lúc tạo)
      await product.update(
        {
          ...thongTin,
          stock: variants.reduce((tong, v) => tong + v.stock, 0),
          image_url: images[0],
        },
        { transaction: t },
      );

      // 2. ảnh: xoá hết ảnh cũ, lưu lại danh sách mới theo đúng thứ tự
      await ProductImage.destroy({ where: { product_id: id }, transaction: t });
      await ProductImage.bulkCreate(
        images.map((url, index) => ({ product_id: id, url, sort_order: index })),
        { transaction: t },
      );

      // 3. biến thể: so theo màu + size để GIỮ id cũ (đơn hàng sau này trỏ vào id biến thể)
      const bienTheCu = await ProductVariant.findAll({ where: { product_id: id }, transaction: t });
      const khoa = (v) => `${v.color}|${v.size}`.toLowerCase(); // "Đen|M" → "đen|m"

      for (const v of variants) {
        const daCo = bienTheCu.find((cu) => khoa(cu) === khoa(v));
        if (daCo) {
          await daCo.update(v, { transaction: t });                                  // có rồi → sửa
        } else {
          await ProductVariant.create({ ...v, product_id: id }, { transaction: t }); // chưa có → thêm
        }
      }

      const khoaMoi = variants.map(khoa);
      for (const cu of bienTheCu) {
        if (!khoaMoi.includes(khoa(cu))) {
          await cu.destroy({ transaction: t });                                      // không còn → xoá
        }
      }
    });

    res.json({ message: "Cập nhật thành công!" });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, "SERVER_ERROR");
  }
};

// Xoá sản phẩm, chặn nếu sản phẩm đã nằm trong đơn hàng
const remove = async (req, res) => {
  try {
    const { id } = req.params;

    const product = await Product.findByPk(id);
    if (!product) {
      return sendError(res, 404, "PRODUCT_NOT_FOUND");
    }

    

    await Product.destroy({ where: { id } }); // xoá mềm (paranoid): chỉ ghi deletedAt, đơn hàng cũ vẫn tra được sản phẩm
    res.json({ message: "Xoá thành công!" });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, "SERVER_ERROR");
  }
};

// Lấy sản phẩm theo id
const getOne = async (req, res) => {
  try {
    const product = await Product.findByPk(req.params.id, {
      include: [
        { model: Category },
        { model: ProductImage, separate: true, order: [["sort_order", "ASC"]] },
        { model: ProductVariant, separate: true },
      ],
    });
    if (!product) return sendError(res, 404, "PRODUCT_NOT_FOUND");
    res.json(product);
  } catch (error) {

    //phải thêm catch vì nếu DB lỗi thì Express trả về một trang lỗi HTML xấu thay vì JSON
    console.error(error);
    return sendError(res, 500, "SERVER_ERROR");
  }
};

module.exports = { getAll, getOne, create, update, remove };
