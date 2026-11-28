# UNO Arena

<p align="center">
  <strong>Game bài UNO trực tuyến đa nền tảng (Điện thoại & PC) — Hỗ trợ 2–12 người chơi, Tạo phòng Online bằng mã, Đấu với AI thông minh và Deploy 1-click lên Vercel.</strong>
</p>

---

## Tính năng nổi bật

- **Hỗ trợ 2–12 người chơi**
  - Bố cục bàn bầu dục sắp xếp người chơi **theo vòng tròn** trên PC và tối ưu vuốt chạm trên điện thoại.
  - Từ **6 người trở lên** tự động dùng **2 bộ bài (216 lá)** đảm bảo luôn đủ bài để rút và cộng dồn.
- **3 Chế độ chơi linh hoạt**
  - **Phòng Online (WebRTC P2P qua PeerJS)**: Tạo phòng nhận **mã 6 ký tự** hoặc **link mời (`?room=XXXXXX`)** để bạn bè kết nối trực tiếp từ điện thoại và PC không cần cài app hay cấu hình backend riêng. Chủ phòng có thể thêm Bot AI lấp ghế trống (tối đa 12 người).
  - **Đấu với Máy (Solo vs AI)**: Chơi ngay với 1–11 Bot AI cùng 3 mức độ (`Dễ`, `Vừa`, `Khó`).
  - **Chơi Chung Máy (Pass & Play)**: 2–12 người chuyền tay nhau trên cùng 1 thiết bị với màn hình che bài riêng tư giữa mỗi lượt.
- **2 Cách kết thúc ván**
  - **Tìm người về bét** *(Mặc định)*: Khi có người hết bài (Về Nhất), các người chơi còn lại tiếp tục đánh để phân định thứ hạng tới người cuối cùng (Về Bét). Người đã về có thể theo dõi hoặc bấm **Tua nhanh** (ở chế độ đấu máy).
  - **1 người về nhất**: Kết thúc ngay khi người đầu tiên hết bài.
- **Đầy đủ luật UNO & Luật mở rộng (House Rules)**
  - **Cộng dồn `+2 / +4`**: Chồng `+2` lên `+2`, hoặc `+4` lên `+2 / +4` để dồn hình phạt sang người kế tiếp.
  - **Cướp lượt (Jump-In)**: Khi có lá **trùng y hệt màu và số/ký hiệu** với lá vừa đánh trên bàn, có thể chạm lá viền tím để cướp lượt ngay lập tức.
  - **Đánh đôi cùng màu cùng số**: Khi có 2 lá giống hệt nhau (cùng màu & số/ký hiệu), có thể bấm `×2` hoặc nút **Đánh đôi** để đánh cả cặp trong 1 lượt.
  - **Rút đến khi có bài đánh**: Rút liên tục tới khi rút được lá hợp lệ.
  - **Luật `7-0` Đổi bài**: Đánh lá `7` chọn đổi toàn bộ bài với 1 người; đánh lá `0` xoay bài toàn bàn theo chiều đánh.
  - **Hô UNO! & Bắt bài!**: Cảnh báo nổi bật khi sắp hết bài (2 lá) hoặc còn 1 lá; bắt lỗi đối thủ quên hô UNO để phạt `+2` lá.
- **Trải nghiệm mượt mà trên Điện thoại & PC**
  - Vòng mũi tên hướng đánh xoay quanh bàn đổi hướng trực quan khi có lá `Reverse ⇄`.
  - Tùy chỉnh tốc độ hiệu ứng & lượt (`Chậm / Vừa / Nhanh`), thông báo hành động rõ ràng, lịch sử lượt đánh, biểu cảm nhanh (`👍 😂 😱 🔥 😈`), song ngữ **Việt / Anh**, âm thanh Web Audio API tích hợp sẵn.
  - Thanh bài trên tay tự co giãn độ xếp chồng theo số lá và hỗ trợ cuộn/mũi tên `< >` không bị khuất bài khi cầm nhiều lá.

---

## Phím tắt trên PC

| Phím | Chức năng |
| :--- | :--- |
| `Space` | Rút bài / Nhận phạt cộng dồn |
| `U` | Hô **UNO!** |
| `C` | **Bắt bài!** đối thủ quên hô UNO |
| `1` – `4` | Chọn màu nhanh khi đánh lá `Wild` / `Wild +4` |
| `Esc` | Đóng bảng Luật chơi |

---

## Công nghệ sử dụng

- **Frontend**: React 19, TypeScript, Vite 8
- **Styling**: Tailwind CSS v4 + CSS Keyframe Animations (`Baloo 2` & `Be Vietnam Pro` hỗ trợ đầy đủ tiếng Việt)
- **Icons**: Lucide React
- **Online P2P**: PeerJS (WebRTC DataChannel + Google STUN)
- **Testing**: Vitest (`src/engine/unoEngine.test.ts`)
- **Hosting**: Vercel (`vercel.json` đã cấu hình sẵn SPA rewrite)

---

## Cài đặt & Chạy trên máy (Local Development)

Yêu cầu: **Node.js >= 20**

```bash
# 1. Clone repository
git clone https://github.com/thredeisacoder/UNOOO.git
cd UNOOO

# 2. Cài đặt dependencies
npm install

# 3. Chạy môi trường dev (mở http://localhost:5173)
npm run dev

# Hoặc mở cho điện thoại cùng mạng Wi-Fi truy cập:
npm run dev -- --host
```

### Kiểm thử & Build Production

```bash
# Chạy toàn bộ unit & simulation tests
npm test

# Kiểm tra TypeScript và build thư mục dist/
npm run build
```

---

## Deploy lên Vercel

### Cách 1: Kết nối GitHub (Khuyên dùng)
1. Truy cập [vercel.com](https://vercel.com) → chọn **Add New Project**.
2. Import repository `thredeisacoder/UNOOO`.
3. Vercel tự động nhận diện framework **Vite** thông qua `vercel.json` (`buildCommand: npm run build`, `outputDirectory: dist`).
4. Nhấn **Deploy** và chia sẻ link cho bạn bè cùng chơi trên điện thoại và PC.

### Cách 2: Deploy bằng Vercel CLI
```bash
npx vercel --prod
```

---

## Cấu trúc thư mục

```text
├── public/
│   └── favicon.svg                 # Biểu tượng ứng dụng UNO Arena
├── src/
│   ├── components/
│   │   ├── GameBoard.tsx           # Bàn chơi vòng tròn, hướng đánh, thông báo & thanh bài
│   │   ├── LobbyScreen.tsx         # Màn hình sảnh chính & cấu hình luật chơi
│   │   ├── Modals.tsx              # Chọn màu Wild, Đổi bài, Che bài Pass&Play, BXH & Luật
│   │   ├── OnlineWaitingRoom.tsx   # Phòng chờ Online (Mã phòng, Link mời, Thêm Bot)
│   │   └── UnoCardView.tsx         # Component lá bài UNO vector sắc nét
│   ├── engine/
│   │   ├── types.ts                # Kiểu dữ liệu cốt lõi của game
│   │   ├── unoEngine.ts            # Luật chơi 2–12 người, AI, cộng dồn, về bét & đồng bộ P2P
│   │   └── unoEngine.test.ts       # Unit & simulation tests (Vitest)
│   ├── i18n/
│   │   └── translations.ts         # Song ngữ Tiếng Việt / English
│   ├── network/
│   │   └── onlineRoom.ts           # Quản lý kết nối phòng Online PeerJS WebRTC
│   ├── utils/
│   │   └── sound.ts                # Tổng hợp âm thanh Web Audio API
│   ├── App.tsx                     # Điều phối trạng thái game, AI loop & Online Host/Guest
│   ├── index.css                   # Tailwind CSS & animations
│   └── main.tsx                    # Entry point
├── index.html                      # Cấu hình viewport mobile & Google Fonts
├── package.json
└── vercel.json                     # Cấu hình deploy Vercel
```
