import sys
import openpyxl

# Thiết lập mã hóa đầu ra là UTF-8 để không bị lỗi ký tự tiếng Việt
sys.stdout.reconfigure(encoding='utf-8')

print("Bắt đầu tạo báo cáo Tổng hợp thu học phí...")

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
    idx_ma = headers.index("Mã học viên")
    idx_name = headers.index("Họ tên")
    idx_dob = headers.index("Ngày sinh")
    idx_start = headers.index("Thời gian bắt đầu")
    idx_end = headers.index("Thời gian kết thúc")
    idx_course = headers.index("Nội dung đào tạo")
    idx_fee = headers.index("Học phí")
    idx_dept = headers.index("Chuyên khoa")
except ValueError as e:
    print(f"Lỗi: Không tìm thấy cột cần thiết trong Mẫu KSNK.xlsx: {e}")
    sys.exit(1)

students = []
for row in ws_data.iter_rows(min_row=2, values_only=True):
    if not row[idx_name]:
        continue
        
    dob_val = row[idx_dob]
    start_val = row[idx_start]
    end_val = row[idx_end]
    
    # Định dạng ngày sinh
    if hasattr(dob_val, 'strftime'):
        dob_str = dob_val.strftime('%d/%m/%Y')
    else:
        dob_str = str(dob_val or '').strip()
        if ' ' in dob_str:
            dob_str = dob_str.split(' ')[0]
            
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
        'ma': str(row[idx_ma] or '').strip(),
        'name': str(row[idx_name]).strip(),
        'dob': dob_str,
        'start_date': start_str,
        'end_date': end_str,
        'course': str(row[idx_course]).strip(),
        'dept': str(row[idx_dept] or 'Kiểm soát nhiễm khuẩn').replace('Khoa ', '').strip(),
        'fee': float(row[idx_fee] or 0)
    })

print(f"Đọc thành công {len(students)} học viên từ Mẫu KSNK.xlsx:")
for s in students:
    print(f"- {s['name']} ({s['ma']}): {s['course']} ({s['fee']:,} VNĐ)")

# 2. Xử lý file mẫu
template_name = "Tổng hợp thu học phí khoa Kiểm soát nhiễm khuẩn tháng 6.2026.xlsx"
output_name = "Tổng hợp thu học phí khoa Kiểm soát nhiễm khuẩn.xlsx"

try:
    wb_temp = openpyxl.load_workbook(template_name)
    ws = wb_temp.active
    print(f"Đã tải thành công file mẫu: {template_name}")
except Exception as e:
    print(f"Lỗi khi tải file mẫu {template_name}: {e}")
    sys.exit(1)

# 3. Ghi dữ liệu học viên vào các dòng 7, 8, 9
start_row = 7
for idx, s in enumerate(students):
    row_num = start_row + idx
    
    # Ghi từng cột A-H
    ws[f'A{row_num}'] = idx + 1
    ws[f'B{row_num}'] = s['ma']
    ws[f'C{row_num}'] = s['name']
    ws[f'D{row_num}'] = s['dob']
    ws[f'E{row_num}'] = s['course']
    ws[f'F{row_num}'] = f"{s['start_date']}  - {s['end_date']}"
    ws[f'G{row_num}'] = s['dept']
    ws[f'H{row_num}'] = s['fee']
    
    # Định dạng tiền tệ cho ô học phí
    ws[f'H{row_num}'].number_format = '#,##0'

# Cập nhật công thức Tổng cộng ở dòng 10
ws['H10'] = f"=SUM(H7:H{start_row + len(students) - 1})"
print(f"Cập nhật công thức tổng cộng tại H10: {ws['H10'].value}")

# 4. Lưu file kết quả
try:
    wb_temp.save(output_name)
    print(f"Đã lưu thành công file kết quả: {output_name}")
except Exception as e:
    print(f"Lỗi khi lưu file kết quả: {e}")
    sys.exit(1)
