# Math Game – Luyện tập Toán lớp 5 (GitHub + Netlify)

## Cấu trúc
```
math-game/
├─ public/index.html              ← giao diện app (file bạn vẫn chỉnh sửa)
├─ netlify/functions/progress.mjs ← API lưu kết quả theo tên tài khoản (Netlify Blobs, kho "Default")
├─ netlify.toml                   ← cấu hình Netlify (publish = public)
├─ package.json                   ← khai báo thư viện @netlify/blobs
└─ .gitignore
```

## Cài đặt (làm 1 lần) – giống hệt project LearnVocab
1. Vào github.com → **New repository** (ví dụ tên `MathGame`) → Create.
2. **Add file → Upload files**, kéo TOÀN BỘ nội dung thư mục `math-game`
   (thư mục `public`, `netlify`, và các file `package.json`, `netlify.toml`, `.gitignore`) vào → **Commit changes**.
3. Vào app.netlify.com → **Add new site → Import an existing project → GitHub** → chọn repo MathGame → **Deploy**.
   Đây là một site Netlify RIÊNG, không dùng chung với LearnVocab.
4. Kiểm tra API: mở `https://<tên-site>.netlify.app/api/progress?name=test`
   → thấy `{"progress":null}` là hàm đã chạy.
5. Mở app, nhập tên tài khoản ở khung "Đồng bộ" trên cùng → **Đăng nhập** → thấy "✓ Đã đồng bộ".

## Cập nhật sau này
Vào repo GitHub → mở `public/index.html` → bút chì (Edit) hoặc **Upload files** để thay file mới → Commit.

## Lưu ý
- Log và tài khoản gắn với **địa chỉ site**. Mở file HTML trực tiếp trên máy thì không đồng bộ được (báo lỗi 404), vẫn dùng bình thường nhưng chỉ lưu trên máy.
- Mỗi lượt chơi có mã riêng nên khi đồng bộ nhiều thiết bị, các lượt được gộp lại, không bị mất. Giữ tối đa 300 lượt gần nhất.
- Log cũ (bản MathGame trước) vẫn nằm trên máy và vẫn được tải về cùng file log, nhưng không đồng bộ lên kho.
