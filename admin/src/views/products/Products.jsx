import { useEffect, useState } from 'react'
import {
  getProducts,
  getCategories,
  createProduct,
  updateProduct,
  deleteProduct,
  uploadImage,
} from '../../lib/api'

//danh sách lựa chọn cho bảng biến thể (muốn thêm màu / size thì thêm vào đây)
const DS_MAU = [
  'Mặc định',
  'Đen',
  'Trắng',
  'Xám',
  'Be',
  'Nâu',
  'Đỏ',
  'Hồng',
  'Cam',
  'Vàng',
  'Xanh lá',
  'Xanh dương',
]
const DS_SIZE = ['Free size', 'S', 'M', 'L', 'XL', 'XXL']

//khuôn form trống: dùng khi mở form "Thêm" và sau khi lưu xong
const FORM_TRONG = {
  name: '',
  name_en: '',
  description: '',
  description_en: '',
  price: '',
  sale_price: '',
  category_id: '',
  images: [], // mảng link ảnh, phần tử 0 là ảnh chính
  variants: [{ color: 'Mặc định', color_hex: '', size: 'Free size', stock: 0 }], // sẵn 1 dòng
}

const Products = () => {
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [editProduct, setEditProduct] = useState(null)

  const [form, setForm] = useState(FORM_TRONG)

  const [search, setSearch] = useState('')
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState('')
  const [saveError, setSaveError] = useState('') //lỗi khi bấm Lưu (backend trả về)
  const [deleteError, setDeleteError] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  //gọi lại API khi đổi trang hoặc gõ ô tìm kiếm, chờ 400ms cho người dùng gõ xong
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchProducts()
    }, 400)
    return () => clearTimeout(timer)
  }, [page, search])

  //danh mục chỉ lấy 1 lần
  useEffect(() => {
    fetchCategories()
  }, [])

  //lấy danh sách sản phẩm theo trang, lọc theo tên
  const fetchProducts = async () => {
    const res = await getProducts({ page, limit: 10, search })
    if (res && Array.isArray(res.data)) {
      setProducts(res.data)
      setTotalPages(res.totalPages)
    }
  }

  //lấy danh sách danh mục
  const fetchCategories = async () => {
    const data = await getCategories()
    if (Array.isArray(data)) setCategories(data)
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Xóa sản phẩm này?')) return

    const res = await deleteProduct(id)
    if (!res.ok) {
      setDeleteError(res.message || 'Xoá thất bại')
      return
    }
    setDeleteError('')
    fetchProducts()
  }

  //chỉnh sửa sản phẩm
  const handleEdit = (product) => {
    setEditProduct(product)

    setForm({
      name: product.name,
      name_en: product.name_en || '',
      description: product.description || '',
      description_en: product.description_en || '',
      price: product.price,
      sale_price: product.sale_price ?? '',
      category_id: product.category_id,

      // chỉ lấy link ảnh cho form
      images: (product.ProductImages || []).map((anh) => anh.url),

      // chỉ lấy 4 ô form cần; sản phẩm chưa có biến thể thì dùng dòng mặc định
      variants: product.ProductVariants?.length
        ? product.ProductVariants.map((v) => ({
            color: v.color,
            color_hex: v.color_hex || '',
            size: v.size,
            stock: v.stock,
          }))
        : FORM_TRONG.variants,
    })

    setSaveError('')
    setShowForm(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  //chọn ảnh rồi tải lên Cloudinary, link ảnh được thêm vào cuối danh sách images
  const handleImageChange = async (e) => {
    const file = e.target.files[0]
    if (!file) return

    setUploading(true)
    setUploadError('')
    try {
      const data = await uploadImage(file)
      if (data.url) {
        setForm((prev) => ({ ...prev, images: [...prev.images, data.url] }))
      } else {
        setUploadError(data.message || 'Tải ảnh thất bại')
      }
    } catch {
      setUploadError('Tải ảnh thất bại')
    } finally {
      setUploading(false)
    }
  }

  //logic khi bấm dấu x sẽ xóa ảnh đó và ảnh ở sau sẽ nhảy lên đầu danh sách
  const xoaAnh = (viTri) => {
    setForm((prev) => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== viTri),
    }))
  }

  //gõ vào ô màu / size / tồn kho thì cập nhật giá trị cho đúng dòng biến thể đó
  const suaBienThe = (viTri, truong, giaTri) => {
    setForm((prev) => ({
      ...prev,
      variants: prev.variants.map((v, i) => (i === viTri ? { ...v, [truong]: giaTri } : v)),
    }))
  }

  //thêm 1 dòng biến thể mới vào cuối bảng
  const themDong = () => {
    setForm((prev) => ({
      ...prev,
      variants: [
        ...prev.variants,
        { color: 'Mặc định', color_hex: '', size: 'Free size', stock: 0 },
      ],
    }))
  }

  //xoá dòng biến thể ở vị trí viTri
  const xoaDong = (viTri) => {
    setForm((prev) => ({
      ...prev,
      variants: prev.variants.filter((_, i) => i !== viTri),
    }))
  }

  //thêm hoặc cập nhật sản phẩm
  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaveError('')

    //đổi dữ liệu form (ô nhập luôn là chữ) sang đúng kiểu backend (Zod) yêu cầu
    const duLieu = {
      ...form,
      price: Number(form.price),
      sale_price: form.sale_price === '' ? null : Number(form.sale_price),
      category_id: Number(form.category_id),
      variants: form.variants.map((v) => ({
        color: v.color,
        color_hex: v.color_hex || null,
        size: v.size,
        stock: Number(v.stock),
      })),
    }

    const ketQua = editProduct
      ? await updateProduct(editProduct.id, duLieu)
      : await createProduct(duLieu)

    //backend trả về có code nghĩa là lỗi → hiện lỗi, giữ nguyên form để sửa
    if (ketQua.code) {
      const chiTiet = ketQua.errors ? Object.values(ketQua.errors).flat().join(', ') : ''
      setSaveError(chiTiet || ketQua.message)
      return
    }

    setShowForm(false)
    setEditProduct(null)
    setForm(FORM_TRONG)
    fetchProducts()
  }
  //tính trước để ô xem trước giá hiển thị: có giảm giá hợp lệ không, giảm bao nhiêu %
  const giaGoc = Number(form.price)
  const giaGiam = Number(form.sale_price)
  const coGiamGia = form.sale_price !== '' && giaGiam > 0 && giaGiam < giaGoc
  const phanTramGiam = coGiamGia ? Math.round((1 - giaGiam / giaGoc) * 100) : 0

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <h2 className="mb-0">Quản lý Sản phẩm</h2>
        <button
          aria-label="Thêm sản phẩm mới"
          className="btn btn-primary"
          onClick={() => {
            setSaveError('')
            setShowForm(true)
            setEditProduct(null)
            setUploadError('')
            setForm(FORM_TRONG)
          }}
        >
          + Thêm sản phẩm
        </button>
      </div>

      <input
        aria-label="Tìm kiếm sản phẩm"
        className="form-control mb-3"
        placeholder="Tìm kiếm sản phẩm..."
        value={search}
        onChange={(e) => {
          setSearch(e.target.value)
          setPage(1)
        }}
      />

      {showForm && (
        <form onSubmit={handleSubmit} className="border p-3 mb-4 rounded">
          <h5>{editProduct ? 'Sửa sản phẩm' : 'Thêm sản phẩm'}</h5>
          <div className="row g-2 mb-2">
            <div className="col-md-6">
              <label className="form-label">Tên sản phẩm (tiếng Việt) *</label>
              <input
                aria-label="Tên sản phẩm tiếng Việt"
                className="form-control"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>
            <div className="col-md-6">
              <label className="form-label">Tên sản phẩm (tiếng Anh)</label>
              <input
                aria-label="Tên sản phẩm tiếng Anh"
                className="form-control"
                value={form.name_en}
                onChange={(e) => setForm({ ...form, name_en: e.target.value })}
              />
            </div>
          </div>
          <div className="row g-2 mb-2">
            <div className="col-md-6">
              <label className="form-label">Giá gốc (đ) *</label>
              <input
                aria-label="Giá gốc"
                type="number"
                min="1"
                className="form-control"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                required
              />
            </div>
            <div className="col-md-6">
              <label className="form-label">Giá giảm (đ)</label>
              <input
                aria-label="Giá giảm"
                type="number"
                min="1"
                className="form-control"
                value={form.sale_price}
                onChange={(e) => setForm({ ...form, sale_price: e.target.value })}
              />
              <div className="form-text">Để trống nếu không giảm giá. Phải nhỏ hơn giá gốc.</div>
            </div>
          </div>

          {/* ô xem trước: khách sẽ thấy giá thế nào */}
          {coGiamGia && (
            <div className="alert alert-info py-2 mb-2">
              Khách sẽ thấy: <strong>{giaGiam.toLocaleString('vi-VN')}đ</strong>{' '}
              <s className="text-muted">{giaGoc.toLocaleString('vi-VN')}đ</s>{' '}
              <span className="badge bg-danger">-{phanTramGiam}%</span>
            </div>
          )}
          {form.sale_price !== '' && giaGiam >= giaGoc && (
            <div className="text-danger small mb-2">Giá giảm phải nhỏ hơn giá gốc</div>
          )}

          <div className="mb-2">
            <label className="form-label">Ảnh sản phẩm ({form.images.length}/10)</label>

            <input
              aria-label="Chọn ảnh sản phẩm"
              type="file"
              accept="image/*"
              className="form-control"
              onChange={handleImageChange}
              disabled={uploading || form.images.length >= 10} //tối đa 10 ảnh
            />
            {uploading && <div className="text-muted small mt-1">Đang tải ảnh lên...</div>}
            {uploadError && <div className="text-danger small mt-1">{uploadError}</div>}

            {/* hàng ảnh: ảnh đầu tiên (vị trí 0) là ảnh chính */}
            <div className="d-flex flex-wrap gap-2 mt-2">
              {form.images.map((url, viTri) => (
                <div key={url} className="position-relative">
                  <img
                    src={url}
                    alt={`Ảnh sản phẩm ${viTri + 1}`}
                    className="rounded border"
                    style={{ width: 120, height: 120, objectFit: 'cover' }}
                  />
                  {viTri === 0 && (
                    <span className="badge bg-primary position-absolute top-0 start-0 m-1">
                      Ảnh chính
                    </span>
                  )}
                  <button
                    type="button"
                    aria-label={`Xoá ảnh ${viTri + 1}`}
                    className="btn btn-sm btn-danger position-absolute top-0 end-0 m-1 py-0 px-2"
                    onClick={() => xoaAnh(viTri)}
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* mô tả 2 ngôn ngữ: trái tiếng Việt, phải tiếng Anh */}
          <div className="row g-2 mb-2">
            <div className="col-md-6">
              <textarea
                aria-label="Mô tả tiếng Việt"
                className="form-control"
                rows={3}
                placeholder="Mô tả (tiếng Việt)"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
            <div className="col-md-6">
              <textarea
                aria-label="Mô tả tiếng Anh"
                className="form-control"
                rows={3}
                placeholder="Description (English)"
                value={form.description_en}
                onChange={(e) => setForm({ ...form, description_en: e.target.value })}
              />
            </div>
          </div>

          <div className="mb-2">
            <select
              aria-label="Chọn danh mục sản phẩm"
              className="form-control"
              value={form.category_id}
              onChange={(e) => setForm({ ...form, category_id: e.target.value })}
              required
            >
              <option value="">Chọn danh mục</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* bảng biến thể: mỗi dòng = 1 màu + 1 size + số tồn kho */}
          <div className="mb-2">
            <label className="form-label">Biến thể (màu – size – tồn kho)</label>
            <table className="table table-sm align-middle mb-1">
              <thead>
                <tr>
                  <th>Màu</th>
                  <th>Size</th>
                  <th style={{ width: 120 }}>Tồn kho</th>
                  <th style={{ width: 50 }}></th>
                </tr>
              </thead>
              <tbody>
                {form.variants.map((v, viTri) => (
                  <tr key={viTri}>
                    <td>
                      <select
                        aria-label={`Màu dòng ${viTri + 1}`}
                        className="form-select form-select-sm"
                        value={v.color}
                        onChange={(e) => suaBienThe(viTri, 'color', e.target.value)}
                      >
                        {DS_MAU.map((mau) => (
                          <option key={mau} value={mau}>
                            {mau}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <select
                        aria-label={`Size dòng ${viTri + 1}`}
                        className="form-select form-select-sm"
                        value={v.size}
                        onChange={(e) => suaBienThe(viTri, 'size', e.target.value)}
                      >
                        {DS_SIZE.map((size) => (
                          <option key={size} value={size}>
                            {size}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <input
                        aria-label={`Tồn kho dòng ${viTri + 1}`}
                        type="number"
                        min="0"
                        className="form-control form-control-sm"
                        value={v.stock}
                        onChange={(e) => suaBienThe(viTri, 'stock', e.target.value)}
                        required
                      />
                    </td>
                    <td>
                      <button
                        type="button"
                        aria-label={`Xoá dòng ${viTri + 1}`}
                        className="btn btn-sm btn-outline-danger"
                        onClick={() => xoaDong(viTri)}
                        disabled={form.variants.length === 1}
                      >
                        ✕
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <button type="button" className="btn btn-sm btn-outline-primary" onClick={themDong}>
              + Thêm dòng
            </button>
          </div>

          {saveError && <div className="alert alert-danger py-2">{saveError}</div>}
          <button
            aria-label={editProduct ? 'Cập nhật sản phẩm' : 'Thêm sản phẩm'}
            type="submit"
            className="btn btn-success me-2"
            disabled={uploading}
          >
            {uploading ? 'Đang tải ảnh...' : editProduct ? 'Cập nhật' : 'Thêm'}
          </button>
          <button
            aria-label="Hủy thêm/sửa sản phẩm"
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              setShowForm(false)
              setSaveError('')
            }}
          >
            Hủy
          </button>
        </form>
      )}

      {deleteError && (
        <div className="alert alert-danger" role="alert">
          {deleteError}
        </div>
      )}

      <div className="table-responsive">
        <table className="table table-bordered">
          <thead>
            <tr>
              <th>ID</th>
              <th>Ảnh</th>
              <th>Tên</th>
              <th>Giá</th>
              <th>Tồn kho</th>
              <th>Danh mục</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id}>
                <td>{p.id}</td>
                <td>
                  {p.image_url && (
                    <img
                      src={p.image_url}
                      alt={p.name}
                      style={{ width: 60, height: 50, objectFit: 'cover' }}
                    />
                  )}
                </td>
                <td>{p.name}</td>
                <td>{Number(p.price).toLocaleString()}đ</td>
                <td>{p.stock}</td>
                <td>{p.Category?.name}</td>
                <td>
                  <button
                    aria-label={`Sửa sản phẩm ${p.name}`}
                    className="btn btn-warning btn-sm me-2"
                    onClick={() => handleEdit(p)}
                  >
                    Sửa
                  </button>
                  <button
                    aria-label={`Xóa sản phẩm ${p.name}`}
                    className="btn btn-danger btn-sm"
                    onClick={() => handleDelete(p.id)}
                  >
                    Xóa
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <nav className="d-flex justify-content-center mt-3">
          <ul className="pagination mb-0">
            <li className={`page-item ${page === 1 ? 'disabled' : ''}`}>
              <button className="page-link" onClick={() => setPage(page - 1)}>
                &laquo;
              </button>
            </li>

            {Array.from({ length: totalPages }, (_, i) => i + 1).map((soTrang) => (
              <li key={soTrang} className={`page-item ${page === soTrang ? 'active' : ''}`}>
                <button className="page-link" onClick={() => setPage(soTrang)}>
                  {soTrang}
                </button>
              </li>
            ))}

            <li className={`page-item ${page === totalPages ? 'disabled' : ''}`}>
              <button className="page-link" onClick={() => setPage(page + 1)}>
                &raquo;
              </button>
            </li>
          </ul>
        </nav>
      )}
    </div>
  )
}

export default Products
