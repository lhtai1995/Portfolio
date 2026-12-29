# Tai Lam Portfolio

Web tĩnh, nội dung sửa được trong trình duyệt. Không có server, không có dịch vụ trả phí.

## Sửa nội dung

1. Mở `https://www.lamhuutai.com/admin`, bấm **Sign In Using Access Token**.
2. Cửa sổ hiện ra có link sang GitHub để tạo token. Đăng nhập bằng `lhtai1995`, chọn đúng repo `Portfolio`, quyền **Contents: Read and write**. Chỉ dán token vào trang `/admin`, không gửi cho ai.
3. Sửa rồi bấm **Save**. CMS commit thẳng vào repo bằng tài khoản `lhtai1995`, Vercel tự build và lên web sau vài phút.

**Thêm dự án:** Dự án → New. Điền thông tin, chọn cover, thêm khối hình hoặc video vào Gallery, chọn độ rộng (cả hàng, 1/2, 1/3). Trang Work, trang dự án, nút Next Project và sitemap tự cập nhật. Bật **Ẩn khỏi web** nếu chưa muốn công khai.

**Home** hiện 3 dự án đầu tiên có bật **Recent work**, mỗi dự án cần 4 hình vuông.

**Hình và video:** cứ tải file gốc lên (video dưới 40 MB). Lúc build, hình tự đổi sang AVIF nhiều kích cỡ, video nặng tự nén và bỏ tiếng.

Nếu build lỗi, Vercel giữ nguyên bản đang chạy và ghi rõ file nào sai trong log.

## Chạy trên máy

Cần Node 20 trở lên.

```bash
npm install
npm run dev
```

Mở `http://localhost:3000`. Lần đầu mất vài phút vì phải nén hình, các lần sau chỉ vài giây.

## Cấu trúc

| Thư mục | Để làm gì |
| --- | --- |
| `content/` | Nội dung, CMS sửa ở đây |
| `public/uploads/` | Hình, video, CV gốc |
| `public/assets/` | Font, icon, hình cố định của giao diện |
| `framer/` | Các component gốc từ Framer, giữ nguyên giao diện và chuyển động |
| `src/` | Phần viết mới: gallery, video, nối nội dung vào component |
| `scripts/` | `build.mjs` dựng trang, `media.mjs` nén hình và video, `cms-config.mjs` khai báo CMS |
| `tests/` | Kiểm tra sau mỗi lần build |

Dưới 1365 px web chỉ hiện lời nhắn và không tải code của trang.
Muốn thêm một ô vào CMS: thêm vào `content/*.json`, khai báo trong `scripts/cms-config.mjs`, rồi dùng nó trong component.
