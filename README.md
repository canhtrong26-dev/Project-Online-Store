# Online Store


Nền tảng thương mại điện tử đầy đủ gồm ba phần chạy song song: trang khách hàng, trang quản trị và backend API dùng chung.


## Công nghệ sử dụng

**Backend** (thư mục `backend`, chạy ở port 5000)
- Node.js + Express 5
- Sequelize 6 (ORM) với MariaDB cho local, TiDB cho production
- Xác thực JWT (access token + refresh token trong httpOnly cookie)
- Mã hoá mật khẩu bằng bcryptjs
- Upload ảnh: multer + Cloudinary SDK
- Kiểm thử API: Mocha + Chai + Supertest

**Trang khách hàng** (thư mục `customer`, chạy ở port 3000)
- Next.js 16 (App Router)
- TypeScript
- Tailwind CSS 4
- next-intl cho đa ngôn ngữ, next-themes cho light/dark
- react-hook-form + zod cho validate form
- react-hot-toast cho thông báo

**Trang quản trị** (thư mục `admin`, chạy ở port 3001)
- React 19 + Vite
- CoreUI React Admin Template
- Redux cho state chung
- React Router v7
- Chart.js qua @coreui/react-chartjs

**Database**
- MariaDB chạy cùng XAMPP ở máy local
- Cấu trúc bảng tạo tự động bằng Sequelize khi backend khởi động


## Kiến thức đã vận dụng

- Viết REST API theo chuẩn: phương thức đúng, mã trạng thái đúng, trả lỗi theo một định dạng thống nhất.
- Xác thực hai lớp bằng JWT: access token nằm trong RAM của frontend, refresh token nằm trong httpOnly cookie, nên F5 không bị đăng xuất.
- Phân quyền theo vai trò (customer / admin) bằng middleware Express.
- Upload nhiều ảnh cho một sản phẩm: multer nhận file trong bộ nhớ, đẩy thẳng lên Cloudinary, DB chỉ lưu URL và public_id.
- Quan hệ 1-n giữa sản phẩm với ảnh và danh mục, giữa đơn hàng với chi tiết đơn hàng.
- Giỏ hàng, đặt hàng với kiểm tra tồn kho và tự tính tổng tiền ở backend.
- Chọn địa chỉ ba cấp Tỉnh → Huyện → Xã ở trang thanh toán, tải động theo cấp cha.
- Tách hai app frontend: khách dùng Next.js App Router, admin dùng React + Vite + CoreUI, cùng gọi chung một backend.
- Viết test API tự động bằng Mocha + Chai + Supertest, chạy bằng một lệnh `npm test`.


## Chạy dự án trên máy local

Yêu cầu cài sẵn: Node.js 20.19 trở lên, npm 9 trở lên, XAMPP (để có MariaDB).

Bước 1: Bật XAMPP, bấm Start ở dòng MySQL, mở phpMyAdmin tạo database tên `online_store`.

Bước 2: Mở ba cửa sổ terminal, chạy song song ba lệnh sau.

Terminal 1 — backend:
```
cd backend
npm install
cp .env.example .env
npm run dev
```
(Điền đủ các biến trong `backend/.env` trước khi chạy, đặc biệt là 3 biến Cloudinary.)

Terminal 2 — trang khách:
```
cd customer
npm install
npm run dev
```

Terminal 3 — trang admin:
```
cd admin
npm install
npm start
```

Bước 3: Mở trình duyệt.
- Trang khách: http://localhost:3000
- Trang admin: http://localhost:3001
- Backend API: http://localhost:5000

Bước 4: Tạo tài khoản admin đầu tiên. Đăng ký một tài khoản ở trang khách, rồi vào phpMyAdmin chạy:
```sql
UPDATE users SET role='admin' WHERE email='<email vừa đăng ký>';
```


## Chạy test backend

```
cd backend
npm test
```


## Liên hệ

- Võ Trọng Cảnh
- GitHub: https://github.com/canhtrong26-dev
- GitLab: https://gitlab.com/canh-dev
- Email: canhtrong26@gmail.com
