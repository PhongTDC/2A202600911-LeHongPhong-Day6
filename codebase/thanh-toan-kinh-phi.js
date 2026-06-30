// State Management
let students = [];
let originalFileName = "";
let courseConfigs = {}; // Key: courseCode, Value: { receiverDept }

// Initialize Elements
document.addEventListener("DOMContentLoaded", () => {
    initApp();
});

function initApp() {
    setupEventListeners();
    loadExcelFromServer();
}

// Load Excel File automatically from local server on page load
function loadExcelFromServer(fileName = "Mẫu.xlsx") {
    const fetchUrl = `${fileName}?t=${Date.now()}`;
    fetch(fetchUrl)
        .then(response => {
            if (!response.ok) {
                throw new Error(`Không thể tải file ${fileName} từ máy chủ.`);
            }
            return response.arrayBuffer();
        })
        .then(buffer => {
            const data = new Uint8Array(buffer);
            const workbook = XLSX.read(data, { type: 'array', cellDates: true });
            processWorkbook(workbook, fileName);
        })
        .catch(err => {
            console.warn(`Không thể tải file ${fileName}. Sử dụng dữ liệu mẫu dự phòng.`, err);
            loadDemoData();
        });
}

function setupEventListeners() {
    // File Upload Zone
    const uploadZone = document.getElementById("uploadZone");
    const fileInput = document.getElementById("fileInput");

    uploadZone.addEventListener("click", () => fileInput.click());
    
    uploadZone.addEventListener("dragover", (e) => {
        e.preventDefault();
        uploadZone.classList.add("dragover");
    });
    
    uploadZone.addEventListener("dragleave", () => {
        uploadZone.classList.remove("dragover");
    });
    
    uploadZone.addEventListener("drop", (e) => {
        e.preventDefault();
        uploadZone.classList.remove("dragover");
        if (e.dataTransfer.files.length > 0) {
            handleFile(e.dataTransfer.files[0]);
        }
    });

    fileInput.addEventListener("change", (e) => {
        if (e.target.files.length > 0) {
            handleFile(e.target.files[0]);
        }
    });

    // Form inputs real-time sync with previews
    const formInputs = document.querySelectorAll("#configForm input");
    formInputs.forEach(input => {
        input.addEventListener('input', () => {
            renderPreviews();
        });
    });

    // Load Demo data button
    document.getElementById("btnLoadDemo").addEventListener("click", () => {
        const selectedFile = document.getElementById("serverFileSelect").value;
        loadExcelFromServer(selectedFile);
    });

    // Server file selection dropdown listener
    document.getElementById("serverFileSelect").addEventListener("change", (e) => {
        loadExcelFromServer(e.target.value);
    });

    // Action buttons
    document.getElementById("btnPrint").addEventListener("click", () => {
        window.print();
    });

    document.getElementById("btnExportFeeSettlement").addEventListener("click", () => {
        exportFeeSettlement();
    });
}

// Format date values gracefully
function formatDateValue(val) {
    if (!val) return '';
    if (val instanceof Date) {
        if (isNaN(val.getTime())) return '';
        const d = val.getDate().toString().padStart(2, '0');
        const m = (val.getMonth() + 1).toString().padStart(2, '0');
        const y = val.getFullYear();
        return `${d}/${m}/${y}`;
    }
    if (typeof val === 'number') {
        const dateObj = XLSX.SSF.parse_date_code(val);
        if (dateObj) {
            const d = dateObj.d.toString().padStart(2, '0');
            const m = dateObj.m.toString().padStart(2, '0');
            const y = dateObj.y;
            return `${d}/${m}/${y}`;
        }
    }
    
    let str = String(val).trim();
    if (str.includes('-')) {
        const parts = str.split(' ')[0].split('-');
        if (parts.length >= 3) {
            if (parts[0].length === 4) {
                return `${parts[2].padStart(2, '0')}/${parts[1].padStart(2, '0')}/${parts[0]}`;
            } else {
                return `${parts[0].padStart(2, '0')}/${parts[1].padStart(2, '0')}/${parts[2]}`;
            }
        }
    }
    if (str.includes('/')) {
        const parts = str.split('/');
        if (parts.length >= 3) {
            return `${parts[0].padStart(2, '0')}/${parts[1].padStart(2, '0')}/${parts[2]}`;
        }
    }
    return str;
}

// Handle File Processing
function handleFile(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            const data = new Uint8Array(e.target.result);
            const workbook = XLSX.read(data, { type: 'array', cellDates: true });
            processWorkbook(workbook, file.name);
        } catch (err) {
            console.error(err);
            alert("Lỗi khi đọc file Excel: " + err.message);
        }
    };
    reader.readAsArrayBuffer(file);
}

// Default tuition fee
function getDefaultTuitionFee(courseCode) {
    if (!courseCode) return 7000000;
    const code = String(courseCode).trim().toLowerCase();
    if (code.includes("ksnk.3")) {
        return 15000000;
    }
    return 7000000;
}

// Parse a formatted report layout Excel file
function parseFormattedExcel(rows) {
    let courseName = "Khử khuẩn, tiệt khuẩn dụng cụ y tế";
    let courseCode = "KSNK.2-26.1_LT";
    let startDate = "20/05/2026";
    let endDate = "19/06/2026";
    
    // Default signatures
    let officerSpecialist = "Bùi Quang Vinh";
    let leaderSpecialist = "Nguyễn Ngọc Hùng";
    let officerManager = "Nguyễn Phương Bảo";
    let leaderDept = "Nguyễn Đức Thịnh";
    
    // Find metadata in rows
    for (let r = 0; r < rows.length; r++) {
        const row = rows[r];
        if (!row || row.length === 0) continue;
        const cellVal = String(row[0] || '').trim();
        
        if (cellVal.startsWith("1. Tên lớp:") || cellVal.startsWith("1. Tên khóa đào tạo:")) {
            courseName = cellVal.split(":")[1].trim();
        } else if (cellVal.startsWith("2. Thời gian đào tạo:") || cellVal.startsWith("2. Thời gian khóa đào tạo:")) {
            const dateStr = cellVal.split(":")[1].trim();
            const parts = dateStr.split("-");
            if (parts.length >= 2) {
                startDate = parts[0].trim();
                endDate = parts[1].trim();
            }
        } else if (cellVal.startsWith("4. Mã lớp:") || cellVal.startsWith("3. Mã khóa đào tạo:")) {
            courseCode = cellVal.split(":")[1].trim();
        }
    }
    
    // Find signers dynamically
    let specSigRowIdx = -1;
    let deptSigRowIdx = -1;
    for (let r = 0; r < rows.length; r++) {
        const row = rows[r];
        if (!row || row.length === 0) continue;
        const col0 = String(row[0] || '').trim();
        
        if (col0.includes("Cán bộ chuyên khoa") || col0.includes("CÁN BỘ CHUYÊN KHOA")) {
            specSigRowIdx = r;
        }
        if (col0.includes("LÃNH ĐẠO PHÒNG") || col0.includes("Lãnh đạo phòng")) {
            deptSigRowIdx = r;
        }
    }
    
    if (specSigRowIdx !== -1) {
        for (let r = specSigRowIdx + 1; r < rows.length; r++) {
            const row = rows[r];
            if (row && (row[0] || row[4])) {
                officerSpecialist = String(row[0] || '').trim();
                leaderSpecialist = String(row[4] || '').trim();
                break;
            }
        }
    }
    if (deptSigRowIdx !== -1) {
        for (let r = deptSigRowIdx + 1; r < rows.length; r++) {
            const row = rows[r];
            if (row && (row[0] || row[3] || row[4])) {
                leaderDept = String(row[0] || '').trim();
                officerManager = String(row[3] || row[4] || '').trim();
                break;
            }
        }
    }

    // Find student table starting row
    let tableHeaderRowIdx = -1;
    for (let r = 0; r < rows.length; r++) {
        const row = rows[r];
        if (row && row.length > 1 && String(row[0] || '').trim().toLowerCase() === "tt" && 
            (String(row[1] || '').trim().toLowerCase().includes("mã") || String(row[2] || '').trim().toLowerCase().includes("họ"))) {
            tableHeaderRowIdx = r;
            break;
        }
    }

    const parsed = [];
    if (tableHeaderRowIdx !== -1) {
        for (let r = tableHeaderRowIdx + 1; r < rows.length; r++) {
            const row = rows[r];
            if (!row || row.length === 0) continue;
            
            const cell0 = String(row[0] || '').trim();
            if (cell0.includes("LÃNH ĐẠO PHÒNG") || cell0.includes("Cán bộ chuyên khoa") || cell0.includes("CÁN BỘ CHUYÊN KHOA") || cell0.includes("Ghi chú") || cell0.includes("Hà Nội")) {
                break;
            }
            
            const tt = parseInt(row[0]);
            if (isNaN(tt)) continue;
            
            const maHV = String(row[1] || '').trim();
            const hoTen = String(row[2] || '').trim();
            const ngaySinh = String(row[3] || '').trim();
            const trinhDo = String(row[4] || '').trim();
            const donVi = String(row[5] || '').trim() || "Bệnh viện Bạch Mai";
            
            parsed.push({
                tt: tt,
                maHV: maHV,
                hoTen: hoTen,
                ngaySinh: ngaySinh,
                trinhDo: trinhDo,
                donVi: donVi,
                courseName: courseName,
                courseCode: courseCode,
                startDate: startDate,
                endDate: endDate,
                officerSpecialist: officerSpecialist,
                leaderSpecialist: leaderSpecialist,
                officerManager: officerManager,
                leaderDept: leaderDept,
                receiverDept: "Khoa Kiểm soát nhiễm khuẩn", // Fallback for formatted layouts
                duDieuKien: true,
                tuitionFee: getDefaultTuitionFee(courseCode)
            });
        }
    }
    
    return parsed;
}

// Process workbook data and update state
function processWorkbook(workbook, fileName) {
    originalFileName = fileName;
    document.getElementById("fileNameDisplay").innerText = fileName;
    
    if (workbook.SheetNames.length === 0) {
        throw new Error("File Excel không chứa Sheet nào.");
    }
    
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, raw: false });
    
    if (rows.length < 2) {
        throw new Error("File Excel không đủ dữ liệu học viên (cần ít nhất 2 dòng: tiêu đề và dữ liệu).");
    }

    // Detect layout
    let isFormattedLayout = false;
    for (let r = 0; r < Math.min(5, rows.length); r++) {
        const row = rows[r];
        if (row && row.length > 0 && (String(row[0]).includes("BỆNH VIỆN") || String(row[0]).includes("DANH SÁCH"))) {
            isFormattedLayout = true;
            break;
        }
    }

    let parsedStudents = [];
    if (isFormattedLayout) {
        parsedStudents = parseFormattedExcel(rows);
    } else {
        // Detect headers and extract data
        const header = rows[0];
        let idxTT = 0, idxMa = 1, idxTen = 2, idxNgaySinh = 3, idxTrinhDo = 4, idxDonVi = 5;
        let idxCourseName = 6, idxCourseCode = 7, idxStart = 8, idxEnd = 9;
        let idxOfficerSpecialist = -1, idxLeaderSpecialist = -1, idxOfficerManager = -1, idxLeaderDept = -1;
        let idxReceiverDept = -1;
        let idxTuitionFee = -1;

        // Search for column index dynamically
        for (let col = 0; col < header.length; col++) {
            const val = String(header[col] || '').trim().toLowerCase();
            if (val === 'tt' || val === 'stt') idxTT = col;
            else if (val.includes('mã học viên') || val === 'mahv' || val.includes('mã hv')) idxMa = col;
            else if (val.includes('họ tên') || val.includes('họ và tên') || val === 'hoten') idxTen = col;
            else if (val.includes('ngày sinh') || val === 'ngaysinh') idxNgaySinh = col;
            else if (val.includes('trình độ') || val.includes('chuyên môn')) idxTrinhDo = col;
            else if (val.includes('nơi công tác') || val.includes('đơn vị') || val.includes('địa chỉ')) idxDonVi = col;
            else if (val.includes('tên khóa đào tạo') || val.includes('tên lớp')) idxCourseName = col;
            else if (val.includes('mã khóa đào tạo') || val.includes('mã lớp')) idxCourseCode = col;
            else if (val.includes('bắt đầu') || val.includes('thời gian bắt đầu')) idxStart = col;
            else if (val.includes('kết thúc') || val.includes('thời gian kết thúc')) idxEnd = col;
            else if (val.includes('cán bộ chuyên khoa')) idxOfficerSpecialist = col;
            else if (val.includes('lãnh đạo chuyên khoa')) idxLeaderSpecialist = col;
            else if (val.includes('cán bộ quản lý')) idxOfficerManager = col;
            else if (val.includes('lãnh đạo phòng') || val.includes('lãnh đao phòng')) idxLeaderDept = col;
            else if (val === 'chuyên khoa' || (val.includes('chuyên khoa') && !val.includes('cán bộ') && !val.includes('lãnh đạo'))) idxReceiverDept = col;
            else if (val.includes('học phí') || val.includes('lệ phí') || val.includes('đã nộp') || val.includes('hoc phi') || val.includes('da nop')) idxTuitionFee = col;
        }

        const firstDataRow = rows[1];
        let count = 1;
        
        for (let r = 1; r < rows.length; r++) {
            const row = rows[r];
            if (!row || row.length === 0) continue;
            if (!row[idxTen] && !row[idxMa]) continue;

            const cName = row[idxCourseName] ? String(row[idxCourseName]).trim() : (firstDataRow && firstDataRow[idxCourseName] ? String(firstDataRow[idxCourseName]).trim() : "Khóa học chưa đặt tên");
            const cCode = row[idxCourseCode] ? String(row[idxCourseCode]).trim() : (firstDataRow && firstDataRow[idxCourseCode] ? String(firstDataRow[idxCourseCode]).trim() : "CHUA_CO_MA");
            const cStart = row[idxStart] ? formatDateValue(row[idxStart]) : (firstDataRow && firstDataRow[idxStart] ? formatDateValue(firstDataRow[idxStart]) : "");
            const cEnd = row[idxEnd] ? formatDateValue(row[idxEnd]) : (firstDataRow && firstDataRow[idxEnd] ? formatDateValue(firstDataRow[idxEnd]) : "");

            const offSpecVal = idxOfficerSpecialist >= 0 && row[idxOfficerSpecialist] ? String(row[idxOfficerSpecialist]).trim() : "";
            const leadSpecVal = idxLeaderSpecialist >= 0 && row[idxLeaderSpecialist] ? String(row[idxLeaderSpecialist]).trim() : "";
            const offMgrVal = idxOfficerManager >= 0 && row[idxOfficerManager] ? String(row[idxOfficerManager]).trim() : "";
            const leadDeptVal = idxLeaderDept >= 0 && row[idxLeaderDept] ? String(row[idxLeaderDept]).trim() : "";
            const receiverDeptVal = idxReceiverDept >= 0 && row[idxReceiverDept] ? String(row[idxReceiverDept]).trim() : "";

            let tuitionVal = getDefaultTuitionFee(cCode);
            if (idxTuitionFee >= 0 && row[idxTuitionFee]) {
                const parsedFee = parseFloat(String(row[idxTuitionFee]).replace(/[^0-9.-]+/g, ""));
                if (!isNaN(parsedFee) && parsedFee > 0) {
                    tuitionVal = parsedFee;
                }
            }

            parsedStudents.push({
                tt: parseInt(row[idxTT]) || count,
                maHV: String(row[idxMa] || '').trim(),
                hoTen: String(row[idxTen] || '').trim(),
                ngaySinh: formatDateValue(row[idxNgaySinh]),
                trinhDo: String(row[idxTrinhDo] || '').trim(),
                donVi: String(row[idxDonVi] || '').trim(),
                courseName: cName,
                courseCode: cCode,
                startDate: cStart,
                endDate: cEnd,
                officerSpecialist: offSpecVal,
                leaderSpecialist: leadSpecVal,
                officerManager: offMgrVal,
                leaderDept: leadDeptVal,
                receiverDept: receiverDeptVal || "Khoa Kiểm soát nhiễm khuẩn",
                duDieuKien: true,
                tuitionFee: tuitionVal
            });
            count++;
        }
    }

    students = parsedStudents;
    
    // Auto-detect a department from the loaded students list to put in the input field
    const uniqueDepts = Array.from(new Set(students.map(s => s.receiverDept).filter(Boolean)));
    if (uniqueDepts.length > 0) {
        document.getElementById("receiverDept").value = uniqueDepts[0];
    }
    
    // Auto-detect other fields
    const sample = students[0];
    if (sample) {
        if (sample.leaderSpecialist) document.getElementById("leaderSpecialist").value = sample.leaderSpecialist;
        if (sample.officerManager) document.getElementById("officerManager").value = sample.officerManager;
    }

    renderPreviews();
    
    // Visual success feedback
    const uploadZone = document.getElementById("uploadZone");
    if (uploadZone) {
        uploadZone.style.borderColor = "var(--accent-emerald)";
        uploadZone.style.backgroundColor = "rgba(16, 185, 129, 0.04)";
    }
}

// Load Demo Data
function loadDemoData() {
    originalFileName = "Mẫu.xlsx";
    document.getElementById("fileNameDisplay").innerText = "Mẫu.xlsx (Dữ liệu mẫu)";
    
    students = [
        {
            tt: 1,
            maHV: "034191007149",
            hoTen: "Nguyễn Thị Gấm",
            ngaySinh: "07/09/1991",
            trinhDo: "Điều dưỡng Cao đẳng",
            donVi: "Bệnh viện Đa khoa Phụ Dực",
            courseName: "Quản lý môi trường y tế trong các cơ sở khám bệnh, chữa bệnh",
            courseCode: "KSNK.5-26.1_LT",
            startDate: "20/05/2026",
            endDate: "19/06/2026",
            officerSpecialist: "Trần Thị Nga",
            leaderSpecialist: "Trương Anh Thư",
            officerManager: "LÊ HỒNG PHONG",
            leaderDept: "THÁI PHƯƠNG OANH",
            receiverDept: "Khoa Kiểm soát nhiễm khuẩn",
            duDieuKien: true,
            tuitionFee: 7000000
        },
        {
            tt: 2,
            maHV: "034191007150",
            hoTen: "Trần Văn Hùng",
            ngaySinh: "12/03/1988",
            trinhDo: "Bác sĩ Y học dự phòng",
            donVi: "Trung tâm Kiểm soát bệnh tật (CDC) Thái Bình",
            courseName: "Quản lý môi trường y tế trong các cơ sở khám bệnh, chữa bệnh",
            courseCode: "KSNK.5-26.1_LT",
            startDate: "20/05/2026",
            endDate: "19/06/2026",
            officerSpecialist: "Trần Thị Nga",
            leaderSpecialist: "Trương Anh Thư",
            officerManager: "LÊ HỒNG PHONG",
            leaderDept: "THÁI PHƯƠNG OANH",
            receiverDept: "Khoa Kiểm soát nhiễm khuẩn",
            duDieuKien: true,
            tuitionFee: 7000000
        },
        {
            tt: 3,
            maHV: "034191007151",
            hoTen: "Lê Thị Mai",
            ngaySinh: "25/11/1995",
            trinhDo: "Cử nhân Y tế công cộng",
            donVi: "Bệnh viện Bạch Mai",
            courseName: "Quản lý môi trường y tế trong các cơ sở khám bệnh, chữa bệnh",
            courseCode: "KSNK.5-26.1_LT",
            startDate: "20/05/2026",
            endDate: "19/06/2026",
            officerSpecialist: "Trần Thị Nga",
            leaderSpecialist: "Trương Anh Thư",
            officerManager: "LÊ HỒNG PHONG",
            leaderDept: "THÁI PHƯƠNG OANH",
            receiverDept: "Khoa Kiểm soát nhiễm khuẩn",
            duDieuKien: true,
            tuitionFee: 7000000
        },
        {
            tt: 1,
            maHV: "026083003098",
            hoTen: "Nguyễn Hải Chiều",
            ngaySinh: "01/09/1983",
            trinhDo: "Điều dưỡng chuyên khoa 1",
            donVi: "Trung tâm Y tế Khu vực Thanh Ba",
            courseName: "Kiểm soát nhiễm khuẩn cơ bản",
            courseCode: "KSNK.3-26.1_LT",
            startDate: "18/03/2026",
            endDate: "22/06/2026",
            officerSpecialist: "Trần Thị Nga",
            leaderSpecialist: "Trương Anh Thư",
            officerManager: "Phạm Hương Giang",
            leaderDept: "THÁI PHƯƠNG OANH",
            receiverDept: "Trung tâm Đột quỵ",
            duDieuKien: true,
            tuitionFee: 15000000
        },
        {
            tt: 1,
            maHV: "034193007849",
            hoTen: "Phạm Thị Ngân",
            ngaySinh: "18/03/1993",
            trinhDo: "Cử nhân Điều dưỡng",
            donVi: "Bệnh viện Đa khoa Quốc Oai",
            courseName: "Khử khuẩn, tiệt khuẩn dụng cụ y tế",
            courseCode: "KSNK.2-26.1_LT",
            startDate: "20/05/2026",
            endDate: "19/06/2026",
            officerSpecialist: "Trần Thị Nga",
            leaderSpecialist: "Trương Anh Thư",
            officerManager: "Nguyễn Phương Bảo",
            leaderDept: "THÁI PHƯƠNG OANH",
            receiverDept: "Trung tâm Phẫu thuật tiêu hóa",
            duDieuKien: true,
            tuitionFee: 7000000
        }
    ];

    renderPreviews();
}

// RENDER REAL-TIME HTML PREVIEWS
function renderPreviews() {
    const receiverDept = document.getElementById("receiverDept").value.trim();
    const fundingSource = document.getElementById("fundingSource").value.trim();
    const signLocationDate = document.getElementById("signLocationDate").value.trim();
    const leaderSpecialist = document.getElementById("leaderSpecialist").value.trim();
    const viceDirector = document.getElementById("viceDirector").value.trim();

    const paper1 = document.getElementById("paperDocument1");

    if (!receiverDept) {
        paper1.innerHTML = `<div class="paper-loading">Vui lòng điền Bộ phận / Chuyên khoa ở thanh bên.</div>`;
        return;
    }

    const activeStudents = students.filter(s => {
        return String(s.receiverDept || '').trim().toLowerCase() === String(receiverDept).toLowerCase();
    });

    if (activeStudents.length === 0) {
        paper1.innerHTML = `<div class="paper-loading">Không tìm thấy học viên nào thuộc chuyên khoa "${receiverDept}".</div>`;
        return;
    }

    // Dynamic date ranges
    const dateRanges = Array.from(new Set(activeStudents.filter(s => s.startDate && s.endDate).map(s => `${s.startDate} đến ${s.endDate}`)));
    let dateRangeStr = "";
    if (dateRanges.length === 1) {
        dateRangeStr = `từ  ${dateRanges[0]}`;
    } else if (dateRanges.length > 1) {
        dateRangeStr = `từ  ${dateRanges.slice(0, -1).join(', ')} và từ ${dateRanges[dateRanges.length - 1]}`;
    }

    // List of student names
    const studentNames = activeStudents.map(s => s.hoTen).join(', ');

    // Total tuition fee
    const totalFee = activeStudents.reduce((sum, s) => sum + (s.tuitionFee || 0), 0);
    const taxVal = totalFee * 0.02;
    const netFee = totalFee - taxVal;

    // Group courses
    const courseGroups = {};
    activeStudents.forEach(s => {
        if (!courseGroups[s.courseCode]) {
            courseGroups[s.courseCode] = {
                name: s.courseName,
                students: []
            };
        }
        courseGroups[s.courseCode].students.push(s);
    });
    const activeCoursesList = Object.values(courseGroups);
    const activeDeptCoursesStr = activeCoursesList.map(c => c.name).join(', ');

    const isKSNK = receiverDept.toLowerCase().includes("kiểm soát nhiễm khuẩn");

    let tableRowsHTML = "";
    
    if (isKSNK) {
        const share62 = netFee * 0.62;
        const share5 = netFee * 0.05;
        
        tableRowsHTML = `
            <tr>
                <td class="text-center">1</td>
                <td class="text-left">${activeDeptCoursesStr}</td>
                <td class="text-right">${Math.round(share62).toLocaleString('vi-VN')}</td>
                <td class="text-right">${Math.round(share5).toLocaleString('vi-VN')}</td>
                <td class="text-right font-bold">${Math.round(share62).toLocaleString('vi-VN')}</td>
                <td class="text-center"></td>
            </tr>
            <tr class="font-bold">
                <td class="text-center" colspan="2">Cộng</td>
                <td class="text-right">${Math.round(share62).toLocaleString('vi-VN')}</td>
                <td class="text-right">${Math.round(share5).toLocaleString('vi-VN')}</td>
                <td class="text-right">${Math.round(share62).toLocaleString('vi-VN')}</td>
                <td class="text-center"></td>
            </tr>
        `;
    } else {
        // Render detailed multi-row format for non-KSNK departments
        const rowDatas = [
            { code: "I", desc: "Doanh thu đến ngày 31/01/2024 ", isHeader: true },
            { code: 1, desc: "Trung tâm điện quang", col3: 0, col4: 0, col5: 0, isData: true },
            { code: "II", desc: "Doanh thu từ 01/02/2024 ", isHeader: true },
            { code: 1, desc: activeDeptCoursesStr, col3: netFee * 0.62, col4: netFee * 0.05, col5: netFee * 0.62, isDeptRow: true },
            { code: 2, desc: "chữa bệnh đối với chức ", col3: 0, col4: 0, col5: 0, isData: true },
            { code: 3, desc: "danh kỹ thuật y có phạm ", col3: 0, col4: 0, col5: 0, isData: true },
            { code: 4, desc: "vi hành nghề xét nghiệm y học", col3: 0, col4: 0, col5: 0, isData: true },
            { code: 5, desc: "Trợ giúp kỹ thuật sinh thiết chọc hút dưới hướng dẫn siêu âm", col3: 0, col4: 0, col5: 0, isData: true },
            { code: 6, desc: "Kỹ thuật sinh thiết chọc hút khối u dưới hướng dẫn siêu âm", col3: 0, col4: 0, col5: 0, isData: true },
            { code: 7, desc: "Kỹ thuật siêu âm can thiệp dành cho kỹ thuật viên, điều dưỡng", col3: 0, col4: 0, col5: 0, isData: true }
        ];

        let sum3 = 0, sum4 = 0, sum5 = 0;

        rowDatas.forEach(data => {
            if (data.isHeader) {
                tableRowsHTML += `
                    <tr class="font-bold">
                        <td class="text-center">${data.code}</td>
                        <td class="text-left" colspan="5">${data.desc}</td>
                    </tr>
                `;
            } else {
                const c3 = data.col3;
                const c4 = data.col4;
                const c5 = data.col5;
                
                sum3 += c3;
                sum4 += c4;
                sum5 += c5;

                tableRowsHTML += `
                    <tr>
                        <td class="text-center">${data.code}</td>
                        <td class="text-left">${data.desc}</td>
                        <td class="text-right">${c3 > 0 ? Math.round(c3).toLocaleString('vi-VN') : '-'}</td>
                        <td class="text-right">${c4 > 0 ? Math.round(c4).toLocaleString('vi-VN') : '-'}</td>
                        <td class="text-right ${data.isDeptRow ? 'font-bold' : ''}">${c5 > 0 ? Math.round(c5).toLocaleString('vi-VN') : '-'}</td>
                        <td class="text-center"></td>
                    </tr>
                `;
            }
        });

        tableRowsHTML += `
            <tr class="font-bold">
                <td class="text-center" colspan="2">Cộng</td>
                <td class="text-right">${Math.round(sum3).toLocaleString('vi-VN')}</td>
                <td class="text-right">${Math.round(sum4).toLocaleString('vi-VN')}</td>
                <td class="text-right">${Math.round(sum5).toLocaleString('vi-VN')}</td>
                <td class="text-center"></td>
            </tr>
        `;
    }

    paper1.innerHTML = `
        <div class="settlement-preview">
            <table class="doc2-org-table">
                <tr>
                    <td class="doc2-org-left" style="line-height: 1.35; width: 45%;">
                        <span class="doc2-org1" style="font-size: 11pt;">BỘ Y TẾ</span><br>
                        <span class="doc2-org2" style="font-size: 11pt; font-weight: bold; text-decoration: underline;">BỆNH VIỆN BẠCH MAI</span>
                    </td>
                    <td></td>
                </tr>
            </table>

            <div class="doc-title" style="margin-top: 25px; margin-bottom: 20px; text-align: center;">
                <div class="main-title" style="font-size: 13pt; font-weight: bold; line-height: 1.4;">
                    THANH TOÁN KINH PHÍ ĐÀO TẠO KÈM CẶP<br>
                    <span style="text-transform: uppercase;">${receiverDept.toUpperCase()}</span>
                </div>
            </div>

            <div class="meta-list">
                <div class="meta-item">
                    <span class="meta-num">1.</span>
                    <span class="meta-text">Nguồn kinh phí: ${fundingSource}</span>
                </div>
                <div class="meta-item">
                    <span class="meta-num">2.</span>
                    <span class="meta-text">Thời gian: ${dateRangeStr}</span>
                </div>
                <div class="meta-item">
                    <span class="meta-num">3.</span>
                    <span class="meta-text">Bệnh viện Bạch Mai</span>
                </div>
                <div class="meta-item">
                    <span class="meta-num">4.</span>
                    <span class="meta-text">Học viên: ${activeStudents.length} học viên (${studentNames})</span>
                </div>
                <div class="meta-item">
                    <span class="meta-num">5.</span>
                    <span class="meta-text">Tổng thu: <span class="font-bold">${totalFee.toLocaleString('vi-VN')}</span> đồng</span>
                </div>
                <div class="meta-item" style="padding-left: 25px; margin-top: 2px;">
                    <span class="meta-text">- Thuế TNDN 2%: ${taxVal.toLocaleString('vi-VN')} đồng</span>
                </div>
                <div class="meta-item" style="padding-left: 25px; margin-top: 2px;">
                    <span class="meta-text font-bold">- Tổng thu sau thuế: ${netFee.toLocaleString('vi-VN')} đồng</span>
                </div>
            </div>

            <table class="settlement-table">
                <thead>
                    <tr>
                        <th rowspan="2" style="width: 5%;">STT</th>
                        <th rowspan="2" style="width: 45%;">Nội dung đào tạo</th>
                        <th colspan="2" style="width: 35%;">Chi chuyên khoa</th>
                        <th rowspan="2" style="width: 15%;">THỰC LĨNH</th>
                        <th rowspan="2" style="width: 5%;">GHI CHÚ</th>
                    </tr>
                    <tr>
                        <th style="font-size: 8.5pt; font-weight: bold; line-height: 1.2;">Chi Giảng viên & Quản lý đào tạo (62%)</th>
                        <th style="font-size: 8.5pt; font-weight: bold; line-height: 1.2;">Chi phí vật tư tiêu hao (5%)</th>
                    </tr>
                </thead>
                <tbody>
                    ${tableRowsHTML}
                </tbody>
            </table>

            <div class="settlement-note">
                <span class="font-bold">GHI CHÚ:</span>
                <p>- Đề nghị trưởng đơn vị cử cán bộ lập bảng phân phối kinh phí và gửi lại cho Viện Đào tạo trước ngày 30/06/2026 gồm: 1.Bảng phân phối kinh phí; 2. Bảng kê chi tiền (theo mẫu); 3. Bảng kê thuế TNCN (02 bản); 4.Gửi file mềm bảng kê chi tiền cho cán bộ phụ trách của Viện ĐT - NCYD để tổng hợp gửi Phòng TCKT Bệnh viện làm thủ tục chuyển khoản cho từng cá nhân.</p>
                <p>- Khoản thu nhập trên là thu nhập trước thuế, sẽ được phòng TCKT tổng hợp tính thuế thu nhập cá nhân vào cuối năm theo từng cá nhân đã nhận tiền.</p>
                <p>- Khoản chi vật tư tiêu hao đã sử dụng cho học viên sẽ được phòng TCKT giảm trừ vào chi phí của đơn vị theo quy định của Bệnh viện.</p>
            </div>

            <table class="doc-signatures-table" style="margin-top: 30px; font-size: 11pt;">
                <tr>
                    <td style="width: 50%; text-align: center; font-weight: bold; vertical-align: top;">
                        LÃNH ĐẠO CHUYÊN KHOA
                    </td>
                    <td style="width: 50%; text-align: center; vertical-align: top;">
                        <div class="font-italic" style="margin-bottom: 5px;">${signLocationDate}</div>
                        <div class="font-bold">LÃNH ĐẠO VIỆN ĐT-NCYD</div>
                    </td>
                </tr>
                <tr>
                    <td style="padding-top: 65px; text-align: center; font-weight: bold; vertical-align: bottom;">
                        ${leaderSpecialist}
                    </td>
                    <td style="padding-top: 65px; text-align: center; font-weight: bold; vertical-align: bottom;">
                        ${viceDirector}
                    </td>
                </tr>
            </table>
        </div>
    `;
}

// EXPORT TO EXCEL
function exportFeeSettlement() {
    const receiverDept = document.getElementById("receiverDept").value.trim();
    if (!receiverDept) {
        alert("Vui lòng điền Bộ phận / Chuyên khoa ở thanh bên.");
        return;
    }

    const activeStudents = students.filter(s => {
        return String(s.receiverDept || '').trim().toLowerCase() === String(receiverDept).toLowerCase();
    });

    if (activeStudents.length === 0) {
        alert(`Không có dữ liệu học viên thuộc chuyên khoa "${receiverDept}" để xuất báo cáo.`);
        return;
    }

    const leaderSpecialist = document.getElementById("leaderSpecialist").value || "Trương Anh Thư";
    const viceDirector = document.getElementById("viceDirector").value || "Vũ Văn Nhân";
    const signLocationDate = document.getElementById("signLocationDate").value || "Hà Nội, ngày     tháng     năm 2026";
    const fundingSource = document.getElementById("fundingSource").value || "Thu học phí - Xã hội hóa";

    const workbook = new ExcelJS.Workbook();
    const ws = workbook.addWorksheet("KSNK", {
        views: [{ showGridLines: true }]
    });

    // Column widths
    ws.getColumn(1).width = 4.75;
    ws.getColumn(2).width = 30.0;
    ws.getColumn(3).width = 17.37;
    ws.getColumn(4).width = 13.00;
    ws.getColumn(5).width = 13.37;
    ws.getColumn(6).width = 15.0;

    const fontTimes = (size = 11, bold = false, italic = false) => ({
        name: "Times New Roman",
        size: size,
        bold: bold,
        italic: italic
    });

    const borderBox = {
        top: { style: 'thin', color: { argb: '000000' } },
        left: { style: 'thin', color: { argb: '000000' } },
        bottom: { style: 'thin', color: { argb: '000000' } },
        right: { style: 'thin', color: { argb: '000000' } }
    };

    // Header
    ws.getCell("A1").value = "BỘ Y TẾ";
    ws.getCell("A1").font = fontTimes(11, true);
    ws.getCell("A1").alignment = { horizontal: "center" };

    ws.getCell("A2").value = "BỆNH VIỆN BẠCH MAI";
    ws.getCell("A2").font = fontTimes(11, true);
    ws.getCell("A2").alignment = { horizontal: "center" };

    // Title
    ws.mergeCells("A4:F4");
    const titleCell = ws.getCell("A4");
    titleCell.value = `THANH TOÁN KINH PHÍ ĐÀO TẠO KÈM CẶP:\n${receiverDept.toUpperCase()}`;
    titleCell.font = fontTimes(11, true);
    titleCell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
    ws.getRow(4).height = 36;

    // Meta details
    ws.getCell("A5").value = 1;
    ws.getCell("B5").value = ` Nguồn kinh phí: ${fundingSource} `;
    ws.getCell("B5").font = fontTimes(11, false);

    // Dynamic date ranges
    const dateRanges = Array.from(new Set(activeStudents.filter(s => s.startDate && s.endDate).map(s => `${s.startDate} đến ${s.endDate}`)));
    let dateRangeStr = "";
    if (dateRanges.length === 1) {
        dateRangeStr = `từ  ${dateRanges[0]}`;
    } else if (dateRanges.length > 1) {
        dateRangeStr = `từ  ${dateRanges.slice(0, -1).join(', ')} và từ ${dateRanges[dateRanges.length - 1]}`;
    }
    ws.getCell("A6").value = 2;
    ws.getCell("B6").value = ` Thời gian: ${dateRangeStr}`;
    ws.getCell("B6").font = fontTimes(11, false);

    ws.getCell("A7").value = 3;
    ws.getCell("B7").value = "Bệnh viện Bạch Mai";
    ws.getCell("B7").font = fontTimes(11, false);

    // List of student names
    const studentNames = activeStudents.map(s => s.hoTen).join(', ');
    ws.getCell("A8").value = 4;
    ws.getCell("B8").value = `Học viên: ${activeStudents.length} học viên (${studentNames} )`;
    ws.getCell("B8").font = fontTimes(11, false);

    // E9 total fee
    const totalFee = activeStudents.reduce((sum, s) => sum + (s.tuitionFee || 0), 0);
    ws.getCell("A9").value = 5;
    ws.getCell("B9").value = "Tổng thu";
    ws.getCell("B9").font = fontTimes(11, true);
    ws.getCell("E9").value = totalFee;
    ws.getCell("E9").font = fontTimes(11, true);
    ws.getCell("E9").numFmt = '#,##0';

    // Group active students by course to populate breakdown
    const courseGroups = {};
    activeStudents.forEach(s => {
        if (!courseGroups[s.courseCode]) {
            courseGroups[s.courseCode] = {
                name: s.courseName,
                students: []
            };
        }
        courseGroups[s.courseCode].students.push(s);
    });

    const activeCoursesList = Object.values(courseGroups);
    const activeDeptCoursesStr = activeCoursesList.map(c => c.name).join(', ');
    const isKSNK = String(receiverDept).toLowerCase().includes("kiểm soát nhiễm khuẩn");

    if (!isKSNK) {
        for (let i = 0; i < 3; i++) {
            const rowNum = 10 + i;
            const row = ws.getRow(rowNum);
            row.getCell(1).value = "-";
            row.getCell(1).font = fontTimes(11, false);
            row.getCell(1).alignment = { horizontal: "center" };

            if (i < activeCoursesList.length) {
                const cGroup = activeCoursesList[i];
                const studentCount = cGroup.students.length;
                const tuitionFee = cGroup.students[0].tuitionFee || 0;
                const feeStr = tuitionFee.toLocaleString('vi-VN');
                row.getCell(2).value = `KPĐT: ${cGroup.name}\n(${studentCount} hv x ${feeStr}đ)`;
            } else {
                row.getCell(2).value = "";
            }
            row.getCell(2).font = fontTimes(10, false, true);
            row.getCell(2).alignment = { horizontal: "left", vertical: "middle", wrapText: true };
            row.height = 36;
        }
    }

    // Tax 2%
    const taxRowIdx = isKSNK ? 10 : 13;
    const netRowIdx = isKSNK ? 11 : 14;

    ws.getCell(`B${taxRowIdx}`).value = "Thuế TNDN 2%";
    ws.getCell(`B${taxRowIdx}`).font = fontTimes(11, false);
    ws.getCell(`E${taxRowIdx}`).value = { formula: "E9*2%" };
    ws.getCell(`E${taxRowIdx}`).font = fontTimes(11, false);
    ws.getCell(`E${taxRowIdx}`).numFmt = '#,##0';

    // Net fee
    ws.getCell(`B${netRowIdx}`).value = "Tổng thu sau thuế";
    ws.getCell(`B${netRowIdx}`).font = fontTimes(11, true);
    ws.getCell(`E${netRowIdx}`).value = { formula: `E9-E${taxRowIdx}` };
    ws.getCell(`E${netRowIdx}`).font = fontTimes(11, true);
    ws.getCell(`E${netRowIdx}`).numFmt = '#,##0';

    // Table headers merges
    const h1 = isKSNK ? 12 : 15;
    const h2 = isKSNK ? 13 : 16;

    ws.mergeCells(`A${h1}:A${h2}`);
    ws.getCell(`A${h1}`).value = "STT";
    ws.mergeCells(`B${h1}:B${h2}`);
    ws.getCell(`B${h1}`).value = "Nội dung đào tạo";
    
    ws.mergeCells(`C${h1}:D${h1}`);
    ws.getCell(`C${h1}`).value = "Chi chuyên khoa ";

    ws.getCell(`C${h2}`).value = "Chi Giảng viên & Quản lý đào tạo (62%)";
    ws.getCell(`D${h2}`).value = "Chi phí vật tư tiêu hao (5%)";

    ws.mergeCells(`E${h1}:E${h2}`);
    ws.getCell(`E${h1}`).value = "THỰC LĨNH";

    ws.mergeCells(`F${h1}:F${h2}`);
    ws.getCell(`F${h1}`).value = "GHI CHÚ";

    const headerCells = [`A${h1}`, `A${h2}`, `B${h1}`, `B${h2}`, `C${h1}`, `C${h2}`, `D${h2}`, `E${h1}`, `E${h2}`, `F${h1}`, `F${h2}`];
    headerCells.forEach(ref => {
        const cell = ws.getCell(ref);
        cell.font = fontTimes(9, true);
        cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
        cell.border = borderBox;
    });
    ws.getRow(h1).height = 20;
    ws.getRow(h2).height = 20;

    let cộngRowNum;
    let noteRow;
    let signRow;

    if (isKSNK) {
        const dataRow = ws.getRow(14);
        dataRow.getCell(1).value = 1;
        dataRow.getCell(1).alignment = { horizontal: "center" };
        dataRow.getCell(2).value = activeDeptCoursesStr;
        dataRow.getCell(2).alignment = { horizontal: "left", vertical: "middle", wrapText: true };
        dataRow.getCell(3).value = { formula: "E9*0.98*62%" };
        dataRow.getCell(4).value = { formula: "E9*0.98*5%" };
        dataRow.getCell(5).value = { formula: "C14" };
        dataRow.getCell(6).value = ""; // Note
        
        for (let col = 1; col <= 6; col++) {
            const cell = dataRow.getCell(col);
            cell.font = fontTimes(10, false);
            cell.border = borderBox;
        }
        dataRow.getCell(3).numFmt = '#,##0';
        dataRow.getCell(4).numFmt = '#,##0';
        dataRow.getCell(5).numFmt = '#,##0';
        
        cộngRowNum = 15;
        const cộngRow = ws.getRow(cộngRowNum);
        cộngRow.getCell(2).value = "Cộng";
        cộngRow.getCell(2).font = fontTimes(11, true);
        cộngRow.getCell(2).alignment = { horizontal: "center", vertical: "middle" };
        cộngRow.getCell(3).value = { formula: "SUM(C14:C14)" };
        cộngRow.getCell(3).font = fontTimes(11, true);
        cộngRow.getCell(3).numFmt = '#,##0';
        cộngRow.getCell(4).value = { formula: "SUM(D14:D14)" };
        cộngRow.getCell(4).font = fontTimes(11, true);
        cộngRow.getCell(4).numFmt = '#,##0';
        cộngRow.getCell(5).value = { formula: "SUM(E14:E14)" };
        cộngRow.getCell(5).font = fontTimes(11, true);
        cộngRow.getCell(5).numFmt = '#,##0';

        for (let col = 1; col <= 6; col++) {
            cộngRow.getCell(col).border = borderBox;
        }
        
        noteRow = 16;
        signRow = 20;
    } else {
        const rowDatas = [
            { code: "I", desc: "Doanh thu đến ngày 31/01/2024 ", isHeader: true },
            { code: 1, desc: "Trung tâm điện quang", formulaC: "0", formulaD: "0", formulaE: "C18", revFormula: "0" },
            { code: "II", desc: "Doanh thu từ 01/02/2024 ", isHeader: true },
            { code: 1, desc: "ACTIVE_DEPT_COURSES", isDeptRow: true },
            { code: 2, desc: "chữa bệnh đối với chức " },
            { code: 3, desc: "danh kỹ thuật y có phạm " },
            { code: 4, desc: "vi hành nghề xét nghiệm y học" },
            { code: 5, desc: "Trợ giúp kỹ thuật sinh thiết chọc hút dưới hướng dẫn siêu âm" },
            { code: 6, desc: "Kỹ thuật sinh thiết chọc hút khối u dưới hướng dẫn siêu âm" },
            { code: 7, desc: "Kỹ thuật siêu âm can thiệp dành cho kỹ thuật viên, điều dưỡng" }
        ];

        let startRow = 17;
        rowDatas.forEach((data, idx) => {
            const rowNum = startRow + idx;
            const row = ws.getRow(rowNum);
            
            row.getCell(1).value = data.code;
            row.getCell(1).alignment = { horizontal: "center" };
            
            if (data.isDeptRow) {
                row.getCell(2).value = activeDeptCoursesStr;
                row.getCell(3).value = { formula: `H${rowNum}*0.98*62%` };
                row.getCell(4).value = { formula: `H${rowNum}*0.98*5%` };
                row.getCell(5).value = { formula: `C${rowNum}` };
                row.getCell(8).value = { formula: "E9" };
            } else if (data.formulaC === "0") {
                row.getCell(2).value = data.desc;
                row.getCell(3).value = 0;
                row.getCell(4).value = 0;
                row.getCell(5).value = 0;
                row.getCell(8).value = 0;
            } else if (data.isHeader) {
                row.getCell(2).value = data.desc;
                row.getCell(2).font = fontTimes(10, true);
            } else {
                row.getCell(2).value = data.desc;
                row.getCell(3).value = { formula: `H${rowNum}*0.98*62%` };
                row.getCell(4).value = { formula: `H${rowNum}*0.98*5%` };
                row.getCell(5).value = { formula: `C${rowNum}` };
                row.getCell(8).value = 0;
            }

            row.getCell(2).alignment = { horizontal: "left", vertical: "middle", wrapText: true };
            
            for (let col = 1; col <= 6; col++) {
                const cell = row.getCell(col);
                cell.font = fontTimes(10, data.isHeader);
                cell.border = borderBox;
            }

            row.getCell(3).numFmt = '#,##0';
            row.getCell(4).numFmt = '#,##0';
            row.getCell(5).numFmt = '#,##0';
        });

        cộngRowNum = startRow + rowDatas.length;
        const cộngRow = ws.getRow(cộngRowNum);
        cộngRow.getCell(2).value = "Cộng";
        cộngRow.getCell(2).font = fontTimes(11, true);
        cộngRow.getCell(3).value = { formula: `SUM(C18:C${cộngRowNum - 1})` };
        cộngRow.getCell(3).font = fontTimes(11, true);
        cộngRow.getCell(3).numFmt = '#,##0';
        cộngRow.getCell(4).value = { formula: `SUM(D18:D${cộngRowNum - 1})` };
        cộngRow.getCell(4).font = fontTimes(11, true);
        cộngRow.getCell(4).numFmt = '#,##0';
        cộngRow.getCell(5).value = { formula: `SUM(E18:E${cộngRowNum - 1})` };
        cộngRow.getCell(5).font = fontTimes(11, true);
        cộngRow.getCell(5).numFmt = '#,##0';

        for (let col = 1; col <= 6; col++) {
            cộngRow.getCell(col).border = borderBox;
        }

        noteRow = cộngRowNum + 1;
        signRow = noteRow + 4;
    }

    ws.getCell(`A${noteRow}`).value = "GHI CHÚ:";
    ws.getCell(`A${noteRow}`).font = fontTimes(11, true, false);
    
    noteRow++;
    ws.mergeCells(`A${noteRow}:F${noteRow + 2}`);
    const noteCell = ws.getCell(`A${noteRow}`);
    noteCell.value = "- Đề nghị trưởng đơn vị cử cán bộ lập bảng phân phối kinh phí và gửi lại cho Viện Đào tạo trước ngày 30/06/2026  gồm: 1.Bảng phân phối kinh phí; 2. Bảng kê chi tiền (theo mẫu);3. Bảng kê thuế TNCN (02 bản); 4.Gửi file mềm bảng kê chi tiền cho cán bộ phụ trách của Viện ĐT - NCYD để tổng hợp gửi Phòng TCKT Bệnh viện làm thủ tục chuyển khoản cho từng cá nhân.\n- Khoản thu nhập trên là thu nhập trước thuế, sẽ được phòng TCKT tổng hợp tính thuế thu nhập cá nhân vào cuối năm theo từng cá nhân đã nhận tiền.\n- Khoản chi vật tư tiêu hao đã sử dụng cho học viên sẽ được phòng TCKT giảm trừ vào chi phí của đơn vị theo quy định của Bệnh viện";
    noteCell.font = fontTimes(10, false, italic=true);
    noteCell.alignment = { horizontal: "left", vertical: "top", wrapText: true };
    ws.getRow(noteRow).height = 72;

    ws.mergeCells(`D${signRow}:F${signRow}`);
    const dateCellSign = ws.getCell(`D${signRow}`);
    dateCellSign.value = signLocationDate;
    dateCellSign.font = fontTimes(11, false, true);
    dateCellSign.alignment = { horizontal: "center" };

    signRow++;
    ws.mergeCells(`A${signRow}:C${signRow}`);
    ws.getCell(`A${signRow}`).value = "LÃNH ĐẠO CHUYÊN KHOA";
    ws.getCell(`A${signRow}`).font = fontTimes(11, true);
    ws.getCell(`A${signRow}`).alignment = { horizontal: "center" };

    ws.mergeCells(`D${signRow}:F${signRow}`);
    ws.getCell(`D${signRow}`).value = "LÃNH ĐẠO VIỆN ĐT-NCYD";
    ws.getCell(`D${signRow}`).font = fontTimes(11, true);
    ws.getCell(`D${signRow}`).alignment = { horizontal: "center" };

    signRow += 6;
    ws.mergeCells(`A${signRow}:C${signRow}`);
    ws.getCell(`A${signRow}`).value = leaderSpecialist;
    ws.getCell(`A${signRow}`).font = fontTimes(11, true);
    ws.getCell(`A${signRow}`).alignment = { horizontal: "center" };

    ws.mergeCells(`D${signRow}:F${signRow}`);
    ws.getCell(`D${signRow}`).value = viceDirector;
    ws.getCell(`D${signRow}`).font = fontTimes(11, true);
    ws.getCell(`D${signRow}`).alignment = { horizontal: "center" };

    const safeDept = receiverDept.replace(/[\/\\:*?"<>|]/g, '_');
    workbook.xlsx.writeBuffer().then(buffer => {
        const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `Thanh_toan_kinh_phi_khoa_${safeDept}.xlsx`;
        document.body.appendChild(a);
        a.click();
        setTimeout(() => { document.body.removeChild(a); window.URL.revokeObjectURL(url); }, 100);
    }).catch(err => { console.error("Lỗi khi xuất file Excel:", err); alert("Lỗi khi xuất file Excel: " + err.message); });
}
