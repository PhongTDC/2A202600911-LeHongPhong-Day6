# 2A202600911-LeHongPhong-Day6 (Lớp AICB-P1 · Nhóm 1)

## Thông Tin Thành Viên & Phân Công Nhiệm Vụ
- **Học viên:** Lê Hồng Phong
- **Mã học viên:** 2A202600911
- **Lớp:** AICB-P1
- **Đơn vị:** Khoa Kiểm soát nhiễm khuẩn, Bệnh viện Bạch Mai
- **Vai trò & Phân công:** Đảm nhận toàn bộ các khâu từ lên ý tưởng, viết SPEC sản phẩm, thiết kế giao diện (HTML/CSS), lập trình logic đối soát học phí, kết nối Google Gemini API (JavaScript) và thực hiện kiểm thử.

## Tóm Tắt Sản Phẩm: Trợ Lý Đối Soát Học Phí Thông Minh (TRIA)
Ứng dụng hỗ trợ cán bộ hành chính tại Khoa Kiểm soát nhiễm khuẩn - Bệnh viện Bạch Mai tự động đối soát sao kê tài khoản ngân hàng với danh sách học viên chưa đóng phí. 
- **Công nghệ chính:** Tích hợp mô hình ngôn ngữ lớn (Gemini 1.5 Flash) để thực hiện so khớp mờ ngữ cảnh (fuzzy matching), giải nghĩa các nội dung viết tắt không dấu, xử lý các giao dịch chuyển gộp hoặc chuyển khoản hộ.
- **Tính năng nổi bật:** Hiển thị trực quan độ tin cậy và lập luận đối soát của AI; cho phép cán bộ hành chính phê duyệt hoặc từ chối nhanh kết quả khớp; hỗ trợ gán đè thủ công học viên khi cần thiết.

---

## Cách nộp bài

**Đại diện nhóm tạo MỘT repo nhóm**, đặt tên:

```
Day06-Lop-NhomXX
```

Ví dụ: `Day06-C401-Nhom03`

- **README của repo nhóm phải liệt kê đủ thành viên** — mỗi người gồm **mã học viên + họ và tên**.
- Đại diện nhóm nộp **link repo** lên LMS. **Hạn nộp: 23:59 ngày 04/06/2026.**
- README cũng cần **ghi rõ phân công công việc** — ai trong nhóm phụ trách phần nào (SPEC, prototype, giao diện, kịch bản demo…).

### Cấu trúc repo nhóm

```
Day06-Lop-NhomXX/
├── README.md        ← Thành viên (mã HV + họ tên) + phân công công việc + mô tả ngắn sản phẩm
├── spec/            ← SPEC sản phẩm (xem hướng dẫn trong spec/)
└── codebase/        ← Toàn bộ code prototype (xem hướng dẫn trong codebase/)
```

---

## Lịch ngày 06 — 04/06/2026

| Giờ | Mốc | Cần đạt |
|-----|-----|---------|
| Sáng | Build | Bắt đầu từ SPEC nhẹ đã làm ở Day 5 |
| **11:00** | Checkpoint 1 | **Show được ít nhất mockup/prototype chạy được** |
| **13:00** | Checkpoint 2 | **Lắp được AI vào ít nhất 1 flow** |
| **15:30** | Checkpoint 3 | **Chuẩn bị xong tài liệu demo + slide** |
| **16:00** | Demo round | Trình bày trong zone, 10 phút/nhóm |

---

## Tracks

Mỗi nhóm chọn một lĩnh vực, lấy một app thật trong đó để soi và cải tiến:

| Track | App thật gợi ý |
|-------|----------------|
| **Learning OS** (Vin AI Thực Chiến) | LMS khóa học, Discord lớp |
| **Travel & Hospitality** | Vinpearl, Sun World / SunGroup |
| **Food & Local Delivery** | ShopeeFood, GrabFood, BeFood, Xanh SM Ngon |
| **Personal Finance** | MoMo, ZaloPay, app ngân hàng |
| **Healthcare** | Vinmec, Long Châu, Pharmacity |

> Các nhóm **cùng track** ngồi **cùng một zone** khi demo.

---

## Kỳ vọng mỗi demo

1. **Product Canvas** — giới thiệu ý tưởng và nỗi đau (painpoint) của người dùng.
2. **Demo full luồng end-to-end** — show cả happy case lẫn error case.
3. **AI chạy thật trong ít nhất 1 flow** — không chỉ mockup tĩnh.

---

## Demo round (16:00)

- Mỗi nhóm **10 phút** (≈ 5 phút trình bày + 5 phút Q&A).
- Các nhóm khác **phản biện, đặt câu hỏi**.
- **Đánh giá chéo qua form**: thành viên các nhóm khác chấm điểm.
- **Tổng kết**: nhóm điểm cao nhất mỗi zone được **bonus**; còn thời gian thì các nhóm điểm cao **present trước cả lớp**; giảng viên đánh giá.

Chi tiết luật chơi + cách chấm: [`hackathon-rules.md`](hackathon-rules.md)

---

## Chấm điểm (Day 5 + Day 6 = 100 điểm)

| Hạng mục | Điểm |
|----------|------|
| SPEC | 25 |
| Prototype | 15 |
| Demo Day | 25 |
| Bài tập UX (Day 5) | 10 |
| Phản ánh cá nhân (reflection) | 25 |

**Điều kiện chặn:** prototype không có lời gọi AI thật → giới hạn 4/10 · không giải thích được phần mình khi bị hỏi → 0 điểm demo cá nhân.

---

## Tài liệu trong repo này

| Folder / file | Nội dung |
|---------------|----------|
| [`hackathon-rules.md`](hackathon-rules.md) | Luật chơi, lịch, demo round, cách chấm |
| [`spec/`](spec/) | Hướng dẫn viết SPEC sản phẩm (nối tiếp SPEC nhẹ Day 5) |
| [`codebase/`](codebase/) | Yêu cầu nộp code prototype |

---

*Batch 02 · Ngày 06 — VinUni A20 · AI Thực Chiến · 2026*
