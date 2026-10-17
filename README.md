# ĐẠI VIỆT DUY TÂN - TRANG HỌC LIỆU SỐ LỊCH SỬ 11

Trang web học liệu số tương tác, quản lý tiến trình học tập chuyên đề Lịch sử 11 với hệ sinh thái học tập đa phương tiện, tích hợp CMS Google Sites cho Giáo viên và đồng bộ đám mây Supabase Cloud.

---

## 🚀 Công Nghệ Sử Dụng

- **Frontend**: React 18, Vite 5, Tailwind CSS
- **Quản lý trạng thái**: Zustand (kết hợp LocalStorage & Debounced Auto-sync)
- **Đồ họa & Trực quan hóa**: Recharts, Lucide React Icons
- **Cơ sở dữ liệu & Xác thực**: Supabase Cloud (PostgreSQL, Row Level Security)
- **Triển khai**: Tối ưu hóa sẵn sàng cho Vercel (kèm cấu hình SPA routing `vercel.json`)

---

## 📦 Hướng Dẫn Cài Đặt & Chạy Môi Trường Cục Bộ (Local)

1. **Cài đặt thư viện phụ thuộc**:
   ```bash
   npm install
   ```

2. **Cấu hình biến môi trường**:
   - Tạo file `.env.local` ở thư mục gốc (dựa trên mẫu `.env.example`):
   ```env
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=your-supabase-anon-key-here
   ```

3. **Khởi tạo cơ sở dữ liệu Supabase**:
   - Truy cập vào **Supabase Dashboard** -> chọn Project của bạn -> vào **SQL Editor**.
   - Mở file `supabase_setup.sql` trong dự án, copy toàn bộ nội dung và bấm **Run**.

4. **Chạy máy chủ phát triển**:
   ```bash
   npm run dev
   ```

5. **Build kiểm tra phiên bản sản phẩm**:
   ```bash
   npm run build
   ```

---

## 🌐 Hướng Dẫn Triển Khai Lên Vercel

1. **Import Repository vào Vercel**:
   - Đăng nhập vào [Vercel](https://vercel.com).
   - Chọn **Add New...** -> **Project** -> Chọn repository `tranghoclieuso11`.

2. **Cấu hình Environment Variables trên Vercel**:
   - Tại mục **Environment Variables**, thêm 2 biến sau:
     - `VITE_SUPABASE_URL`: Đường dẫn URL dự án Supabase của bạn (ví dụ: `https://xxxx.supabase.co`).
     - `VITE_SUPABASE_ANON_KEY`: Khóa Anon Key từ Supabase (**Project Settings -> API**).

3. **Deploy**:
   - Bấm **Deploy**. Vercel sẽ tự động build và cung cấp domain trực tuyến tốc độ cao.
   - File `vercel.json` đã được cấu hình sẵn tính năng SPA routing để tránh lỗi 404 khi người dùng refresh các trang con.

---

## 🔒 Chính Sách Bảo Mật

- Các file biến môi trường (`.env`, `.env.local`) đã được đưa vào `.gitignore` để tránh rò rỉ khóa bảo mật khi đưa lên GitHub công khai.
- Chỉ commit `.env.example` với các giá trị mẫu để người triển khai dễ dàng cấu hình.

