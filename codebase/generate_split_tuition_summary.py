import sys
import openpyxl

# Thiết lập mã hóa đầu ra là UTF-8 để không bị lỗi ký tự tiếng Việt
sys.stdout.reconfigure(encoding='utf-8')

print("Bắt đầu xử lý và tách báo cáo Tổng hợp thu học phí...")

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
    idx_manager = headers.index("Cán bộ quản lý")
    idx_director = headers.index("Lãnh đạo ký Giấy tiếp nhận") if "Lãnh đạo ký Giấy tiếp nhận" in headers else -1
except ValueError as e:
    # Thử tìm các cột tương đương khác
    try:
        idx_ma = headers.index("Mã học viên")
        idx_name = headers.index("Họ tên")
        idx_dob = headers.index("Ngày sinh")
        idx_start = headers.index("Thời gian bắt đầu")
        idx_end = headers.index("Thời gian kết thúc")
        idx_course = headers.index("Nội dung đào tạo")
        idx_fee = headers.index("Học phí")
        idx_dept = headers.index("Chuyên khoa")
        idx_manager = headers.index("Cán bộ quản lý")
        idx_director = -1 # Không bắt buộc, dùng mặc định
    except ValueError as e2:
        print(f"Lỗi: Không tìm thấy cột cần thiết trong Mẫu KSNK.xlsx: {e2}")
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
        
    # Lấy thông tin người ký và quản lý
    manager_val = str(row[idx_manager] or 'Lê Hồng Phong').strip()
    director_val = str(row[idx_director] or 'Vũ Văn Nhân').strip() if idx_director >= 0 else 'Vũ Văn Nhân'
        
    students.append({
        'ma': str(row[idx_ma] or '').strip(),
        'name': str(row[idx_name]).strip(),
        'dob': dob_str,
        'start_date': start_str,
        'end_date': end_str,
        'course': str(row[idx_course]).strip(),
        'dept': str(row[idx_dept] or 'Kiểm soát nhiễm khuẩn').strip(),
        'fee': float(row[idx_fee] or 0),
        'manager': manager_val,
        'director': director_val
    })

print(f"Đọc thành công tổng số {len(students)} học viên.")

# 2. Nhóm học viên theo Chuyên khoa và Nội dung đào tạo
groups = {}
for s in students:
    key = (s['dept'], s['course'])
    if key not in groups:
        groups[key] = []
    groups[key].append(s)

print(f"Đã phân chia học viên thành {len(groups)} chuyên khoa/lớp học khác nhau:")
for key, group_students in groups.items():
    print(f"- Chuyên khoa: '{key[0]}' | Lớp: '{key[1]}' ({len(group_students)} học viên)")

# 3. Tạo file báo cáo riêng biệt cho từng nhóm
template_name = "Tổng hợp thu học phí khoa Kiểm soát nhiễm khuẩn tháng 6.2026.xlsx"

for (dept, course), group_students in groups.items():
    print(f"\n--- Đang xử lý cho: {dept} / {course} ---")
    
    # Định dạng tên file lưu
    clean_dept_name = dept.replace('Khoa ', '').replace('Trung tâm ', '').strip()
    output_name = f"Tổng hợp thu học phí {dept}.xlsx"
    
    try:
        wb_temp = openpyxl.load_workbook(template_name)
        ws = wb_temp.active
        print(f"Đã mở file mẫu: {template_name}")
    except Exception as e:
        print(f"Lỗi khi tải file mẫu: {e}")
        sys.exit(1)
        
    # Ghi dữ liệu học viên
    start_row = 7
    num_students = len(group_students)
    
    # Nếu số học viên thực tế khác 3 (số dòng mẫu sẵn có), ta chèn hoặc xóa dòng
    # (Trong bài này cả 2 nhóm đều có 3 học viên, nên dòng chèn/xóa không chạy, 
    # nhưng viết thế này để thuật toán tổng quát và an toàn nhất)
    current_template_rows = 3
    if num_students > current_template_rows:
        ws.insert_rows(start_row + current_template_rows, num_students - current_template_rows)
        # Sao chép định dạng dòng cũ cho dòng mới
        for r in range(start_row + current_template_rows, start_row + num_students):
            for col in range(1, 9):
                ws.cell(row=r, column=col).border = ws.cell(row=start_row, column=col).border
                ws.cell(row=r, column=col).font = ws.cell(row=start_row, column=col).font
    elif num_students < current_template_rows:
        # Xóa các dòng thừa
        ws.delete_rows(start_row + num_students, current_template_rows - num_students)
        
    # Điền thông tin học viên
    for idx, s in enumerate(group_students):
        row_num = start_row + idx
        ws[f'A{row_num}'] = idx + 1
        ws[f'B{row_num}'] = s['ma']
        ws[f'C{row_num}'] = s['name']
        ws[f'D{row_num}'] = s['dob']
        ws[f'E{row_num}'] = s['course']
        ws[f'F{row_num}'] = f"{s['start_date']}  - {s['end_date']}"
        ws[f'G{row_num}'] = clean_dept_name
        ws[f'H{row_num}'] = s['fee']
        ws[f'H{row_num}'].number_format = '#,##0'
        
    # Cập nhật ô tổng cộng
    total_row = start_row + num_students
    ws[f'H{total_row}'] = f"=SUM(H7:H{total_row - 1})"
    print(f"Cập nhật công thức tổng cộng tại H{total_row}: {ws[f'H{total_row}'].value}")
    
    # Định dạng lại vị trí ký duyệt động theo số lượng học viên
    # Xác định các dòng ký duyệt
    # Dòng Ngày tháng: total_row + 1
    # Dòng Chức danh: total_row + 2
    # Dòng Tên người ký: total_row + 11 (hoặc 20 ban đầu nếu không đổi dòng)
    # Vì cả 2 nhóm đều có 3 học viên, dòng tổng cộng là 10, ngày tháng là 11, chức danh là 12, tên người ký là 20.
    # Ta lấy thông tin quản lý & lãnh đạo từ học viên đầu tiên trong nhóm
    sample_student = group_students[0]
    manager_name = sample_student['manager']
    director_name = sample_student['director']
    
    # Ô tên cán bộ quản lý (G20 ban đầu, hoặc di chuyển tương ứng)
    # Tìm dòng chứa tên cán bộ cũ và cập nhật
    found_mgr = False
    found_dir = False
    for r in range(total_row + 1, ws.max_row + 1):
        # Cán bộ quản lý thường nằm ở cột G hoặc H
        val_g = ws.cell(row=r, column=7).value
        val_a = ws.cell(row=r, column=1).value
        
        if val_g == "Lê Hồng Phong" or r == 20:
            ws.cell(row=r, column=7).value = manager_name
            found_mgr = True
        if val_a == "Vũ Văn Nhân" or r == 20:
            ws.cell(row=r, column=1).value = director_name
            found_dir = True
            
    if not found_mgr:
        ws['G20'] = manager_name
    if not found_dir:
        ws['A20'] = director_name
        
    print(f"Cập nhật người lập biểu: {manager_name} | Người ký duyệt: {director_name}")
    
    # Lưu file Excel kết quả
    try:
        wb_temp.save(output_name)
        print(f"Lưu thành công báo cáo chuyên khoa: {output_name}")
    except Exception as e:
        print(f"Lỗi khi lưu báo cáo {output_name}: {e}")
        sys.exit(1)

print("\nĐã hoàn thành tạo tất cả báo cáo học phí tách riêng!")
