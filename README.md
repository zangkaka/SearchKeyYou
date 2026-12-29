# SearchKeyYou — Outlier & High-RPM Faceless YouTube Keyword Studio

Ứng dụng Web cá nhân giúp nhà sáng tạo YouTube **View Ngoại (Faceless / AI)** săn key ngách ít cạnh tranh, phát hiện video nổ view đột biến từ các kênh mới lập (**Outlier Hunter**), đào từ khóa SEO 2 bước tiết kiệm quota, bắt sóng **Google Trends Breakout** sớm và bóc tách công thức kịch bản/thumbnail bằng AI.

## Tính năng nổi bật

1. **Săn Video Nổ View Kênh Nhỏ (Outlier & Small-Channel Hunter)**:
   - Lọc theo hệ số **Outlier Multiplier (`Views / Subscribers`)**, quy mô kênh nhỏ (`< 5K - 50K sub`), **tuổi đời kênh mới** (`< 3 - 12 tháng`), tốc độ hút view (`Views/Hour` & `Views/Day`).
   - Phân tầng thời lượng tối ưu kiếm tiền: `Shorts (≤ 3p)`, `3–8 phút`, `Mid-roll Ads (8–20p - x2 RPM)` và `Documentary (> 20p)`.
   - Chế độ xem **1of10 Visual Thumbnail Grid** trực quan và **Bảng dữ liệu Excel** kèm xuất `CSV`.
2. **Đào Từ Khóa SEO 2 Bước Tiết Kiệm Quota**:
   - **Bước 1 (0 Quota)**: Quét tức thì 50–140 từ khóa từ YouTube Autocomplete kết hợp hậu tố `A–Z` và cụm từ kích thích tò mò chuẩn Faceless (*"untold story"*, *"dark truth"*, *"why"*, *"rise and fall"*...) tự đổi theo ngôn ngữ thị trường đích (`US`, `UK`, `CA`, `AU`, `DE`, `FR`, `ES`, `JP`, `KR`).
   - **Bước 2 (Có kiểm soát + Cache SQLite 24h)**: Chấm điểm **SEO Opportunity Score (0–100)** dựa trên Lượng cầu VPD và Tỷ lệ kênh nhỏ `< 25K sub` sống tốt ở Top đầu.
3. **Thư Viện Ngách Faceless RPM Cao & Google Trends Breakout**:
   - 9 preset ngách Faceless RPM cao bấm quét 1 chạm + kéo sóng từ khóa đang bùng nổ từ Google Trends RSS theo quốc gia.
4. **Deep Video Inspector & AI Faceless Studio**:
   - Trích xuất **Tags ẩn** và **Phụ đề (Transcript)** miễn phí để bóc tách **30 giây Hook mở đầu**.
   - Hỗ trợ **Google Gemini API**, **OpenAI**, và cổng **OpenAI-Compatible** (*OpenRouter, DeepSeek, Ollama local...*) để giải mã văn hóa bản địa bằng tiếng Việt, cảnh báo rủi ro vàng tiền, và sinh 5 cặp **Tiêu đề + Chữ trên Thumbnail** song ngữ.
5. **Quản Lý Sản Xuất Kanban, Watchlist Kênh Nhỏ (0–1 Quota) & Xoay Vòng Đa API Key**:
   - Lưu Key & Video Outlier theo từng kênh riêng (`Ý tưởng` → `Đang làm` → `Đã đăng`), xuất kế hoạch `.md` và copy nhanh **Master AI Script Prompt**.
   - Theo dõi kênh nhỏ qua RSS Feed (0 quota) để phát hiện video mới vừa nổ view.
   - Bể xoay vòng nhiều **YouTube Data API v3 Keys** tự động chuyển sang Key kế tiếp khi hết hạn mức 10,000 units/ngày.

## Chạy ứng dụng trên máy

Yêu cầu **Node.js 22+** (tích hợp sẵn `node:sqlite`, không cần cài thêm C++ compiler hay database rời).

```bash
npm install
npm run dev
```

Mở trình duyệt tại địa chỉ hiển thị trên terminal (mặc định `http://localhost:3000`), sau đó vào tab **Cài Đặt API & AI** để dán 1 hoặc nhiều YouTube Data API v3 Key miễn phí cùng Gemini/OpenAI Key. Toàn bộ dữ liệu được lưu cục bộ an toàn tại `./data/searchkeyyou.sqlite`.

## Triển khai trên Vercel

Ứng dụng đã được tối ưu sẵn cho **Vercel Serverless (Node.js 22.x)**:
- Tự động dùng `/tmp/searchkeyyou.sqlite` trên môi trường Serverless (không gặp lỗi read-only filesystem).
- Hỗ trợ nạp sẵn biến môi trường trên Vercel Dashboard để không mất API Key sau mỗi lần Serverless cold-start:
  - `YOUTUBE_API_KEYS`: Danh sách 1 hoặc nhiều YouTube Data API v3 Key ngăn cách bằng dấu phẩy (VD: `AIzaSyKey1,AIzaSyKey2`).
  - `GEMINI_API_KEY` (hoặc `OPENAI_API_KEY`): API Key cho phân hệ AI Faceless Studio.
  - `AI_MODEL` _(tùy chọn)_: Tên model mặc định (VD: `gemini-2.5-flash` hoặc `gpt-4o-mini`).
