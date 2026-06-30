# SPEC SẢN PHẨM: TRỢ LÝ ĐỐI SOÁT HỌC PHÍ THÔNG MINH BẰNG AI (TRIA)

**Học viên thực hiện:** Lê Hồng Phong  
**Mã số học viên:** 2A202600911  
**Lớp:** AICB-P1  
**Đơn vị:** Khoa Kiểm soát nhiễm khuẩn, Bệnh viện Bạch Mai  

---

## 1. Bằng chứng (Evidence of Pain)

### Quan sát & Trải nghiệm trực tiếp:
Tại Khoa Kiểm soát nhiễm khuẩn - Bệnh viện Bạch Mai, hàng tháng đều tổ chức các khóa đào tạo liên tục ngắn hạn (CME) về Kiểm soát nhiễm khuẩn cơ bản, Khử khuẩn - tiệt khuẩn dụng cụ y tế, và Quản lý môi trường y tế cho hàng trăm học viên từ các bệnh viện tuyến dưới. 

Quy trình đối soát học phí hiện tại gặp nhiều khó khăn lớn:
1. **Dữ liệu sao kê ngân hàng nhiễu loạn:** Nội dung chuyển khoản thường không có dấu tiếng Việt, viết tắt tùy tiện (ví dụ: `CK HP LOP KK DU CUNG LE HONG PHONG` thay vì `Chuyển học phí lớp Khử khuẩn tiệt khuẩn dụng cụ y tế cho học viên Lê Hồng Phong`).
2. **Chuyển khoản hộ:** Vợ đi học nhưng chồng chuyển khoản (ví dụ: nội dung chuyển tiền ghi tên người gửi là `NGUYEN VAN B` nhưng học viên đăng ký là `Nguyễn Thị A`).
3. **Chuyển khoản gộp:** Một bệnh viện chuyển gộp cho 3-5 học viên đi học (ví dụ: `BENH VIEN DONG ANH CHUYEN HOC PHI KSNK 3 NGUOI` số tiền 7.500.000đ) nhưng không đính kèm danh sách tên học viên cụ thể trong nội dung giao dịch.

### Nguồn chứng cứ bên ngoài:
Qua phỏng vấn các cán bộ hành chính phụ trách đào tạo tại Bệnh viện Bạch Mai, mỗi đợt đối soát danh sách hàng trăm học viên để cấp chứng chỉ thi tốn từ 2-3 ngày làm việc. Nhân viên phải dùng mắt thường đối chiếu file Excel danh sách đăng ký với file Excel sao kê ngân hàng, liên tục gọi điện thoại xác minh các giao dịch không rõ nguồn gốc. Các phần mềm kế toán hiện tại chỉ đối soát khớp đúng 100% mã định danh, hoàn toàn thất bại trước các giao dịch khớp mờ hoặc chuyển khoản hộ.

---

## 2. Lát cắt để dựng Prototype (Minimum Viable Slice)

Để chứng minh tính khả thi của giải pháp, prototype tập trung vào lát cắt cốt lõi:
- **Người dùng:** Cán bộ quản lý lớp học (Lê Hồng Phong).
- **Công việc:** Đối soát danh sách sao kê ngân hàng thực tế dạng Excel với danh sách học viên đăng ký chưa đóng học phí.
- **Quyết định của AI:** Đọc hiểu ngữ nghĩa nội dung giao dịch để đề xuất học viên phù hợp nhất (hoặc nhóm học viên nếu là chuyển khoản gộp), đưa ra độ tin cậy và giải thích logic đối chiếu.
- **Kết quả:** Tự động điền đề xuất khớp, cho phép người dùng click "Phê duyệt" (Approve), "Từ chối" (Reject) hoặc gán thủ công lại học viên trong danh sách.

---

## 3. AI Product Canvas

| Ô | Nội dung chi tiết |
|---|---|
| **Value (Giá trị)** | - **Cho ai:** Cán bộ hành chính Khoa Kiểm soát nhiễm khuẩn, Bệnh viện Bạch Mai.<br>- **Nỗi đau:** Tốn hàng giờ tra cứu thủ công các giao dịch chuyển khoản bị sai tên, viết tắt hoặc chuyển khoản hộ.<br>- **AI giải quyết:** Tự động giải nghĩa ngữ cảnh tiếng Việt viết tắt không dấu, tính toán số tiền chuyển gộp để đề xuất ghép đôi chính xác đến 95%. |
| **Trust (Niềm tin)** | - **Cách nhận biết lỗi:** AI hiển thị rõ mức độ tin cậy bằng màu sắc (Khớp cao - Xanh lá, Khớp trung bình - Vàng, Khớp thấp - Hồng) và hiển thị trực quan đoạn văn lập luận logic (ví dụ: *"Nhận diện LE HONG PHONG khớp với Lê Hồng Phong vì họ tên tương đồng không dấu và trùng khớp số tiền học phí 2.500.000đ"*).<br>- **Cách sửa lỗi:** Người dùng có thể click **Từ chối** hoặc chọn ghi đè học viên khác thông qua danh sách dropdown xổ xuống chứa toàn bộ học viên chưa đóng phí. Cung cấp nút **Hoàn tác (Undo)** ngay lập tức. |
| **Feasibility (Khả thi)** | - **Chi phí:** Sử dụng mô hình Gemini 1.5 Flash siêu nhẹ, chi phí mỗi lượt đối soát 5-10 giao dịch chỉ khoảng $0.0001.<br>- **Độ trễ:** Thời gian xử lý từ 1-2 giây, mang lại trải nghiệm phản hồi thời gian thực mượt mà.<br>- **Ngưỡng dừng:** Nếu giao dịch quá mơ hồ (ví dụ nội dung chỉ ghi `Chuyen khoan`), AI trả về độ tin cậy thấp (<20%) và không đề xuất bất kỳ học viên nào để tránh sai sót tài chính. |
| **Tín hiệu học (Learning Loop)** | - Khi người dùng sửa kết quả khớp bằng cách chọn lại học viên thủ công, hệ thống sẽ lưu lại mối quan hệ ghép đôi này vào bộ nhớ tạm. Tín hiệu này có thể gửi ngược về hệ thống để tinh chỉnh prompt (few-shot learning) hoặc cập nhật cơ sở dữ liệu từ điển viết tắt/biệt danh của học viên. |

---

## 4. Tăng năng lực (Augmentation) hay Tự động hóa (Automation)

**Lựa chọn thiết kế:** **TĂNG NĂNG LỰC (AUGMENTATION)**

### Lý do lựa chọn:
1. **Tính chất tài chính:** Học phí liên quan trực tiếp đến doanh thu đào tạo của bệnh viện và quyền lợi pháp lý (cấp chứng chỉ hành nghề) của học viên. Sai sót trong đối soát dẫn đến hậu quả nghiêm trọng.
2. **Vai trò của con người:** AI chỉ hoạt động như một trợ lý mẫn cán thực hiện tìm kiếm, phân tích và giải nghĩa. Quyết định cuối cùng (click nút **Phê duyệt**) hoàn toàn thuộc về con người (Cán bộ duyệt mới cập nhật trạng thái "Đủ điều kiện" cho học viên). Khi phê duyệt thành công, học viên mới được cập nhật trạng thái đóng phí và đủ điều kiện thi trên hệ thống.

---

## 5. Bốn đường đi của trải nghiệm (UX Pathways)

1. **Đường thuận (AI đúng và tự tin):**
   - *Tình huống:* Sao kê có dòng `CK HP LOP KK DU CUNG LE HONG PHONG`.
   - *Trải nghiệm:* AI nhận diện khớp 98% với học viên Lê Hồng Phong. Hệ thống hiển thị tích xanh và lý giải: *"Khớp hoàn toàn họ tên không dấu và từ viết tắt KK đại diện cho lớp Khử khuẩn"*. Cán bộ chỉ cần bấm 1 click **Phê duyệt khớp**.
2. **Khi AI không chắc chắn (Lưỡng lự):**
   - *Tình huống:* Sao kê có dòng `NGUYEN VAN B CHUYEN TIEN HOC PHI` 2.500.000đ.
   - *Trải nghiệm:* AI tìm thấy mối liên hệ gián tiếp hoặc số điện thoại trùng khớp trong hồ sơ người thân. Độ tin cậy hiển thị màu vàng (65%) kèm cảnh báo: *"Trùng khớp số điện thoại đăng ký liên hệ khẩn cấp của học viên Trần Thị A"*. Cán bộ xem xét và xác nhận thông tin trước khi duyệt.
3. **Khi AI sai (Phục hồi lỗi):**
   - *Tình huống:* AI đề xuất nhầm học viên do trùng tên nhưng khác lớp học.
   - *Trải nghiệm:* Cán bộ bấm nút **Từ chối** hoặc trực tiếp chọn học viên đúng từ dropdown xổ xuống. Giao dịch lập tức được gán lại cho học viên mới.
4. **Khi người dùng sửa (Phản hồi ngược):**
   - *Tình huống:* Người dùng gán đè thủ công học viên.
   - *Trải nghiệm:* Hệ thống hiển thị nhãn trạng thái gán ghi đè thủ công, tự động cập nhật điều kiện của học viên mới được chọn và hoàn trả học viên cũ về danh sách chưa đóng phí.

---

## 6. Những kiểu lỗi đáng lo nhất và Cách xử lý

1. **Lỗi trùng họ tên hoàn toàn giữa các học viên:**
   - *Tình huống:* Có 2 học viên cùng tên `Nguyễn Văn A` ở 2 khóa học khác nhau. Giao dịch chỉ ghi `NGUYEN VAN A CHUYEN HOC PHI`.
   - *Cách xử lý:* AI sẽ hạ độ tin cậy xuống thấp, phân tích ngày giao dịch so với ngày khai giảng của từng lớp, đồng thời hiển thị cảnh báo trùng tên yêu cầu con người đối chiếu số tiền hoặc đơn vị công tác của học viên trước khi bấm duyệt.
2. **Dữ liệu giao dịch hoàn toàn mơ hồ:**
   - *Tình huống:* Nội dung chuyển khoản chỉ ghi `NOP TIEN` hoặc `.`.
   - *Cách xử lý:* AI báo cáo không thể xác định đối tượng (độ tin cậy < 15%) và chuyển giao dịch vào danh mục "Chờ xử lý thủ công" để cán bộ trực tiếp liên hệ ngân hàng hoặc học viên lấy biên lai.

---

## 7. Kế hoạch kiểm thử & Bằng chứng Demo (Verification Plan)

### Các trường hợp test chuẩn bị sẵn:
- **Test Case 1 (Đường thuận):** Sao kê có dòng `CK HP LOP KK DU CUNG LE HONG PHONG`. AI phải khớp chính xác với học viên Lê Hồng Phong.
- **Test Case 2 (Chuyển gộp phức tạp):** Sao kê có dòng `BENH VIEN DONG ANH CHUYEN HOC PHI KSNK 3 NGUOI` số tiền 7.500.000đ. AI phải nhận diện được đây là giao dịch gộp và đề xuất khớp đồng thời cho cả 3 học viên đến từ đơn vị Bệnh viện Đông Anh.
- **Test Case 3 (Không khớp):** Sao kê có dòng `NAP TIEN CHI TIEU NGUYEN VAN A` số tiền 1.500.000đ. AI phải cảnh báo không khớp do số tiền không đúng với đơn giá học phí tiêu chuẩn (2.500.000đ) và nội dung không chứa thông tin lớp học.

---

## 8. Phân công nhóm (Lớp AICB-P1 - Nhóm 1)

Do Lê Hồng Phong thực hiện tất cả các vai trò cho bài tập cá nhân/nhóm này:
- **Thiết kế Prompt & Tích hợp Gemini API:** Lê Hồng Phong
- **Dựng Giao diện & Trải nghiệm người dùng (HTML/CSS):** Lê Hồng Phong
- **Phát triển Logic Đối soát & Excel Handler (JS):** Lê Hồng Phong
- **Kịch bản Demo & Kiểm thử sản phẩm:** Lê Hồng Phong
