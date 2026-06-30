import sys
import openpyxl

# Thiết lập mã hóa đầu ra là UTF-8 để không bị lỗi ký tự tiếng Việt
sys.stdout.reconfigure(encoding='utf-8')

print("Bắt đầu xử lý file Excel...")

# 1. Đọc dữ liệu từ Mẫu KSNK.xlsx
try:
    wb_data = openpyxl.load_workbook("Mẫu KSNK.xlsx")
    ws_data = wb_data.active
    print("Đã tải thành công file Mẫu KSNK.xlsx")
except Exception as e:
    print(f"Lỗi khi tải file Mẫu KSNK.xlsx: {e}")
    sys.exit(1)

# Lấy danh sách tiêu đề từ dòng đầu tiên
headers = [cell.value for cell in ws_data[1]]
print("Các cột dữ liệu tìm thấy:", headers)

# Xác định chỉ mục các cột cần thiết
try:
    idx_name = headers.index("Họ tên")
    idx_start = headers.index("Thời gian bắt đầu")
    idx_end = headers.index("Thời gian kết thúc")
    idx_course = headers.index("Nội dung đào tạo")
    idx_fee = headers.index("Học phí")
except ValueError as e:
    print(f"Lỗi: Không tìm thấy cột cần thiết trong Mẫu KSNK.xlsx: {e}")
    sys.exit(1)

students = []
for r_idx, row in enumerate(ws_data.iter_rows(min_row=2, values_only=True), 2):
    if not row[idx_name]:
        continue
        
    start_val = row[idx_start]
    end_val = row[idx_end]
    
    # Định dạng ngày bắt đầu và kết thúc
    if hasattr(start_val, 'strftime'):
        start_str = start_val.strftime('%d/%m/%Y')
    else:
        start_str = str(start_val or '').strip()
        
    if hasattr(end_val, 'strftime'):
        end_str = end_val.strftime('%d/%m/%Y')
    else:
        end_str = str(end_val or '').strip()
        
    students.append({
        'name': str(row[idx_name]).strip(),
        'start_date': start_str,
        'end_date': end_str,
        'course': str(row[idx_course]).strip(),
        'fee': float(row[idx_fee] or 0)
    })

print(f"Đọc thành công {len(students)} học viên từ Mẫu KSNK.xlsx:")
for s in students:
    print(f"- {s['name']}: {s['course']} ({s['fee']:,} VNĐ), {s['start_date']} -> {s['end_date']}")

# 2. Xử lý file mẫu
template_name = "Thanh toán kinh phí khoa Kiểm soát nhiễm khuẩn (Mẫu).xlsx"
output_name = "Thanh toán kinh phí khoa Kiểm soát nhiễm khuẩn.xlsx"

try:
    wb_temp = openpyxl.load_workbook(template_name)
    print(f"Đã tải thành công file mẫu: {template_name}")
except Exception as e:
    print(f"Lỗi khi tải file mẫu {template_name}: {e}")
    sys.exit(1)

# Lấy sheet KSNK hoặc khoa KSNK
target_sheet_name = 'KSNK'
if target_sheet_name not in wb_temp.sheetnames:
    if 'khoa KSNK' in wb_temp.sheetnames:
        target_sheet_name = 'khoa KSNK'
    else:
        print("Lỗi: Không tìm thấy sheet KSNK hoặc khoa KSNK trong file mẫu!")
        sys.exit(1)

print(f"Sử dụng sheet mẫu: {target_sheet_name}")

# Xóa toàn bộ các sheet khác để giữ file sạch sẽ
for name in list(wb_temp.sheetnames):
    if name != target_sheet_name:
        wb_temp.remove(wb_temp[name])

ws = wb_temp[target_sheet_name]
ws.title = 'KSNK'  # Chuẩn hóa tên sheet thành KSNK

# 3. Cập nhật các ô dữ liệu
# B6: Khoảng thời gian học tập của các học viên
unique_ranges = []
seen_ranges = set()
for s in students:
    r_str = f"{s['start_date']} đến {s['end_date']}"
    if r_str not in seen_ranges:
        seen_ranges.add(r_str)
        unique_ranges.append(r_str)

if len(unique_ranges) == 1:
    date_range_str = f"từ  {unique_ranges[0]}"
elif len(unique_ranges) > 1:
    date_range_str = f"từ  {', '.join(unique_ranges[:-1])} và từ {unique_ranges[-1]}"
else:
    date_range_str = ""

ws['B6'] = f" Thời gian: {date_range_str} "

# B8: Cập nhật danh sách họ tên các học viên
student_names_str = ", ".join(s['name'] for s in students)
ws['B8'] = f"Học viên: {len(students)} học viên ({student_names_str} )"

# E9: Cập nhật tổng học phí
total_fee = sum(s['fee'] for s in students)
ws['E9'] = total_fee
print(f"Cập nhật tổng học phí trong file: {total_fee:,} VNĐ")

# B14: Cập nhật nội dung khóa đào tạo
course_names = sorted(list(set(s['course'] for s in students)))
course_names_str = ", ".join(course_names)
ws['B14'] = course_names_str
print(f"Cập nhật tên khóa đào tạo trong file: {course_names_str}")

# 4. Lưu file kết quả
try:
    wb_temp.save(output_name)
    print(f"Đã lưu thành công file kết quả: {output_name}")
except Exception as e:
    print(f"Lỗi khi lưu file kết quả: {e}")
    sys.exit(1)
