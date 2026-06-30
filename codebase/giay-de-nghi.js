// State Management
let students = [];
let originalFileName = "";
let activeCourseCode = "";
let courseConfigs = {}; // Key: courseCode, Value: { officerManager, viceDirector, receiverDept }

// Helper: Get filtered students for the active course
function getActiveStudents() {
    if (!activeCourseCode) return [];
    return students.filter(s => s.courseCode === activeCourseCode);
}

// Helper: Populate Course Dropdown Select list
function populateCourseDropdown() {
    const select = document.getElementById("courseSelect");
    select.innerHTML = "";
    
    const uniqueCourses = [];
    const seen = new Set();
    
    students.forEach(s => {
        if (s.courseCode && !seen.has(s.courseCode)) {
            seen.add(s.courseCode);
            uniqueCourses.push({
                code: s.courseCode,
                name: s.courseName,
                start: s.startDate,
                end: s.endDate
            });
        }
    });
    
    if (uniqueCourses.length === 0) {
        select.innerHTML = '<option value="">-- Chưa có khóa học --</option>';
        return;
    }
    
    uniqueCourses.forEach(c => {
        const option = document.createElement("option");
        option.value = c.code;
        option.text = `[${c.code}] ${c.name}`;
        select.appendChild(option);
    });
    
    // Default select the first course if not already set or invalid
    if (!activeCourseCode || !seen.has(activeCourseCode)) {
        activeCourseCode = uniqueCourses[0].code;
    }
    select.value = activeCourseCode;
    
    // Update course details inputs
    updateCourseInputsFromSelected();
}

// Helper: Update course inputs from the selected select dropdown value
function updateCourseInputsFromSelected() {
    const select = document.getElementById("courseSelect");
    const code = select.value;
    activeCourseCode = code;
    
    const sampleStudent = students.find(s => s.courseCode === code);
    if (sampleStudent) {
        document.getElementById("courseName").value = sampleStudent.courseName || "";
        document.getElementById("courseCode").value = sampleStudent.courseCode || "";
        document.getElementById("startDate").value = sampleStudent.startDate || "";
        document.getElementById("endDate").value = sampleStudent.endDate || "";
    }

    // Load config (receiverDept, viceDirector, officerManager)
    if (code) {
        if (!courseConfigs[code]) {
            const sampleStudent = students.find(s => s.courseCode === code);
            
            // Extract signer values from excel parsed details, falling back to defaults if empty
            const offMgr = sampleStudent && sampleStudent.officerManager ? sampleStudent.officerManager : "LÊ HỒNG PHONG";
            const rxDept = sampleStudent && sampleStudent.receiverDept ? sampleStudent.receiverDept : "khoa Kiểm soát nhiễm khuẩn";

            // Initialize default config if not existing
            courseConfigs[code] = {
                officerManager: offMgr,
                viceDirector: "Vũ Văn Nhân",
                receiverDept: rxDept
            };
        }
        
        const config = courseConfigs[code];
        document.getElementById("officerManager").value = config.officerManager || "";
        document.getElementById("viceDirector").value = config.viceDirector || "Vũ Văn Nhân";
        document.getElementById("receiverDept").value = config.receiverDept || "khoa Kiểm soát nhiễm khuẩn";
    }
}

// Helper: Save current configuration from UI inputs back to active course state
function saveCurrentConfigToState() {
    if (!activeCourseCode) return;
    
    if (!courseConfigs[activeCourseCode]) {
        courseConfigs[activeCourseCode] = {};
    }
    
    const config = courseConfigs[activeCourseCode];
    config.officerManager = document.getElementById("officerManager").value;
    config.viceDirector = document.getElementById("viceDirector").value;
    config.receiverDept = document.getElementById("receiverDept").value;
}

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

    // Form inputs real-time sync with previews & state config save
    const formInputs = document.querySelectorAll("#configForm input, #configForm textarea, #configForm select");
    formInputs.forEach(input => {
        const eventType = input.tagName === 'SELECT' ? 'change' : 'input';
        input.addEventListener(eventType, () => {
            saveCurrentConfigToState();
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

    document.getElementById("btnExportWordDN").addEventListener("click", () => {
        exportToWordDN();
    });

    // Course select dropdown
    document.getElementById("courseSelect").addEventListener("change", () => {
        updateCourseInputsFromSelected();
        renderPreviews();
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

// Parse a formatted report layout Excel file (like Danh sach thi...)
function parseFormattedExcel(rows) {
    let courseName = "Khử khuẩn, tiệt khuẩn dụng cụ y tế";
    let courseCode = "KSNK.2-26.1_LT";
    let startDate = "20/05/2026";
    let endDate = "19/06/2026";
    let officerManager = "Nguyễn Phương Bảo";
    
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
    let deptSigRowIdx = -1;
    for (let r = 0; r < rows.length; r++) {
        const row = rows[r];
        if (!row || row.length === 0) continue;
        const col0 = String(row[0] || '').trim();
        if (col0.includes("LÃNH ĐẠO PHÒNG") || col0.includes("Lãnh đạo phòng")) {
            deptSigRowIdx = r;
        }
    }
    
    if (deptSigRowIdx !== -1) {
        for (let r = deptSigRowIdx + 1; r < rows.length; r++) {
            const row = rows[r];
            if (row && (row[0] || row[3] || row[4])) {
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
                officerManager: officerManager,
                duDieuKien: true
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
        let idxOfficerManager = -1;
        let idxReceiverDept = -1;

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
            else if (val.includes('cán bộ quản lý')) idxOfficerManager = col;
            else if (val === 'chuyên khoa' || (val.includes('chuyên khoa') && !val.includes('cán bộ') && !val.includes('lãnh đạo'))) idxReceiverDept = col;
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
            const offMgrVal = idxOfficerManager >= 0 && row[idxOfficerManager] ? String(row[idxOfficerManager]).trim() : "";
            const receiverDeptVal = idxReceiverDept >= 0 && row[idxReceiverDept] ? String(row[idxReceiverDept]).trim() : "";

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
                officerManager: offMgrVal,
                receiverDept: receiverDeptVal,
                duDieuKien: true
            });
            count++;
        }
    }

    students = parsedStudents;
    courseConfigs = {}; 
    updateDatalists(parsedStudents);
    populateCourseDropdown();
    renderPreviews();
    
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
    
    courseConfigs = {
        "KSNK.5-26.1_LT": {
            officerManager: "LÊ HỒNG PHONG",
            viceDirector: "Vũ Văn Nhân",
            receiverDept: "Khoa Kiểm soát nhiễm khuẩn"
        },
        "KSNK.3-26.1_LT": {
            officerManager: "Phạm Hương Giang",
            viceDirector: "Vũ Văn Nhân",
            receiverDept: "Trung tâm Đột quỵ"
        },
        "KSNK.2-26.1_LT": {
            officerManager: "Nguyễn Phương Bảo",
            viceDirector: "Vũ Văn Nhân",
            receiverDept: "Trung tâm Phẫu thuật tiêu hóa"
        }
    };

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
            officerManager: "Lê Hồng Phong",
            receiverDept: "Khoa Kiểm soát nhiễm khuẩn",
            duDieuKien: true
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
            officerManager: "Lê Hồng Phong",
            receiverDept: "Khoa Kiểm soát nhiễm khuẩn",
            duDieuKien: true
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
            officerManager: "Lê Hồng Phong",
            receiverDept: "Khoa Kiểm soát nhiễm khuẩn",
            duDieuKien: true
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
            officerManager: "Phạm Hương Giang",
            receiverDept: "Trung tâm Đột quỵ",
            duDieuKien: true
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
            officerManager: "Nguyễn Phương Bảo",
            receiverDept: "Trung tâm Phẫu thuật tiêu hóa",
            duDieuKien: true
        }
    ];

    updateDatalists(students);
    populateCourseDropdown();
    renderPreviews();
}

// RENDER REAL-TIME HTML PREVIEWS
function renderPreviews() {
    const startDate = document.getElementById("startDate").value;
    const officerManager = document.getElementById("officerManager").value;
    const viceDirector = document.getElementById("viceDirector").value;
    const receiverDept = document.getElementById("receiverDept").value;
    const activeStudents = getActiveStudents();

    const paper1 = document.getElementById("paperDocument1");

    if (activeStudents.length === 0) {
        paper1.innerHTML = `<div class="paper-loading">Vui lòng tải hoặc tạo dữ liệu học viên trước.</div>`;
        return;
    }

    let rows0HTML = "";
    activeStudents.forEach((s, idx) => {
        rows0HTML += `
            <tr>
                <td class="text-center">${idx + 1}</td>
                <td>${s.hoTen}</td>
                <td class="text-center">${s.ngaySinh}</td>
                <td>${s.trinhDo}</td>
                <td class="text-center">${s.startDate}</td>
                <td class="text-center">${s.endDate}</td>
                <td>${s.courseName}</td>
            </tr>
        `;
    });

    const cleanMgr = officerManager.replace(/^(ThS\.\s*|ThS\s+)/i, "");

    paper1.innerHTML = `
        <table class="doc2-org-table">
            <tr>
                <td class="doc2-org-left" style="line-height: 1.25;">
                    <span class="doc2-org1">BỆNH VIỆN BẠCH MAI</span><br>
                    <span class="doc2-org2" style="font-size: 11pt;">VIỆN ĐT - NCYD BẠCH MAI</span>
                </td>
                <td></td>
            </tr>
        </table>

        <div class="doc-title" style="margin-top: 25px; margin-bottom: 25px;">
            <div class="main-title" style="font-family: 'Times New Roman', Times, serif; font-size: 14pt;">GIẤY ĐỀ NGHỊ TIẾP NHẬN HỌC VIÊN</div>
            <div style="font-family: 'Times New Roman', Times, serif; font-size: 12pt; text-align: center; margin-top: 10px; font-weight: bold; font-style: italic;">
                Kính gửi: Lãnh đạo ${receiverDept}
            </div>
        </div>

        <div class="doc-letter-body" style="font-size: 13pt; line-height: 1.45; font-family: 'Times New Roman', Times, serif;">
            <p class="doc-letter-p">Đáp ứng nhu cầu đào tạo, nâng cao năng lực kỹ thuật chuyên môn của cán bộ y tế; Căn cứ kết quả xét duyệt hồ sơ; Viện Đào tạo và Nghiên cứu Y dược Bạch Mai xin gửi Quý đơn vị thông tin cụ thể về học viên như sau:</p>
        </div>

        <table class="doc-data-table doc2-table" style="margin-top: 15px; margin-bottom: 15px;">
            <thead>
                <tr style="font-size: 11pt; font-weight: bold;">
                    <th style="width: 5%; text-align: center;">STT</th>
                    <th style="width: 20%;">Họ và tên học viên</th>
                    <th style="width: 13%; text-align: center;">Ngày sinh</th>
                    <th style="width: 17%;">Trình độ</th>
                    <th style="width: 13%; text-align: center;">Thời gian bắt đầu</th>
                    <th style="width: 13%; text-align: center;">Thời gian kết thúc</th>
                    <th style="width: 19%;">Nội dung đào tạo</th>
                </tr>
            </thead>
            <tbody style="font-size: 11pt;">
                ${rows0HTML}
            </tbody>
        </table>

        <div class="doc-letter-body" style="font-size: 13pt; line-height: 1.45; font-family: 'Times New Roman', Times, serif; margin-top: 15px;">
            <p class="doc-letter-p">Viện Đào tạo và Nghiên cứu Y dược Bạch Mai kính đề nghị Quý đơn vị tiếp nhận, cử cán bộ hướng dẫn thực hành, tạo điều kiện thuận lợi và phối hợp quản lý để các học viên đạt kết quả tốt trong thời gian học tập tại đơn vị.</p>
            <p class="doc-letter-p">Đơn vị đào tạo phân công cán bộ lập bản kế hoạch phân công giảng dạy gửi về Viện Đào tạo và Nghiên cứu Y dược Bạch Mai trước ngày ${startDate}.</p>
            <p class="doc-letter-p">Thông tin liên quan cần trao đổi, quý đơn vị vui lòng liên hệ với ThS. ${cleanMgr}, Viện Đào tạo và Nghiên cứu Y dược Bạch Mai (ĐT: 0989.398.830)</p>
            <p class="doc-letter-p">Trân trọng cảm ơn./.</p>
        </div>

        <table class="doc-signatures-table" style="margin-top: 30px; font-size: 12pt;">
            <tr>
                <td style="width: 50%;"></td>
                <td style="width: 50%; font-weight: bold; text-align: center; line-height: 1.25;">
                    KT. VIỆN TRƯỞNG<br>
                    VIỆN ĐT-NCYD BẠCH MAI<br>
                    PHÓ VIỆN TRƯỞNG
                </td>
            </tr>
            <tr>
                <td></td>
                <td class="doc-signer-name" style="padding-top: 70px; text-align: center; font-weight: bold;">${viceDirector}</td>
            </tr>
        </table>
    `;
}

function exportToWordDN() {
    if (!window.docx) {
        alert("Thư viện docx.js chưa được tải thành công. Vui lòng kiểm tra lại kết nối mạng hoặc file thư viện.");
        return;
    }

    const {
        Document,
        Packer,
        Paragraph,
        TextRun,
        Table,
        TableRow,
        TableCell,
        WidthType,
        AlignmentType,
        BorderStyle,
        VerticalAlign,
        UnderlineType
    } = window.docx;

    const activeStudents = getActiveStudents();
    if (activeStudents.length === 0) {
        alert("Không có dữ liệu để xuất file Word.");
        return;
    }

    const courseCode = document.getElementById("courseCode").value;
    const startDate = document.getElementById("startDate").value;
    const officerManager = document.getElementById("officerManager").value;
    const viceDirector = document.getElementById("viceDirector").value;
    const receiverDept = document.getElementById("receiverDept").value;

    const cellMargin = { top: 100, bottom: 100, left: 150, right: 150 };
    const borderSingle = { style: BorderStyle.SINGLE, size: 4, color: "000000" };
    const borderNone = { style: BorderStyle.NONE };
    
    const tableBordersSolid = {
        top: borderSingle,
        bottom: borderSingle,
        left: borderSingle,
        right: borderSingle,
        insideHorizontal: borderSingle,
        insideVertical: borderSingle
    };

    const tableBordersNone = {
        top: borderNone,
        bottom: borderNone,
        left: borderNone,
        right: borderNone,
        insideHorizontal: borderNone,
        insideVertical: borderNone
    };

    const rTimes = (text, size = 26, bold = false, italic = false, underline = false) => {
        return new TextRun({
            text: text,
            font: "Times New Roman",
            size: size,
            bold: bold,
            italics: italic,
            underline: underline ? { type: UnderlineType.SINGLE } : undefined,
            color: "000000"
        });
    };

    const pTimes = (runs, align = AlignmentType.LEFT, before = 0, after = 60, line = 240) => {
        return new Paragraph({
            children: Array.isArray(runs) ? runs : [runs],
            alignment: align,
            spacing: { before: before, after: after, line: line, lineRule: "auto" }
        });
    };

    const pTimesIndent = (runs, align = AlignmentType.LEFT, before = 0, after = 60, line = 240) => {
        return new Paragraph({
            children: Array.isArray(runs) ? runs : [runs],
            alignment: align,
            spacing: { before: before, after: after, line: line, lineRule: "auto" },
            indent: { firstLine: 720 }
        });
    };

    const buildCell = (runs, widthVal, widthType = WidthType.DXA, opts = {}) => {
        let paragraphs = Array.isArray(runs) ? runs : [runs instanceof Paragraph ? runs : pTimes(runs)];
        const config = {
            children: paragraphs,
            width: { size: widthVal, type: widthType },
            verticalAlign: opts.vAlign || VerticalAlign.CENTER,
            padding: cellMargin
        };
        if (opts.rowSpan) config.rowSpan = opts.rowSpan;
        if (opts.columnSpan) config.columnSpan = opts.columnSpan;
        if (opts.borders) config.borders = opts.borders;
        return new TableCell(config);
    };

    const doc0HeaderTable = new Table({
        borders: tableBordersNone,
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [
            new TableRow({
                children: [
                    buildCell([pTimes(rTimes("BỆNH VIỆN BẠCH MAI", 24, false), AlignmentType.CENTER, 0, 40), pTimes(rTimes("VIỆN ĐT - NCYD BẠCH MAI", 24, true, false, true), AlignmentType.CENTER, 0, 0)], 45, WidthType.PERCENTAGE, { borders: tableBordersNone }),
                    buildCell(pTimes(rTimes("", 20)), 55, WidthType.PERCENTAGE, { borders: tableBordersNone })
                ]
            })
        ]
    });

    const doc0Title = pTimes(rTimes("GIẤY ĐỀ NGHỊ TIẾP NHẬN HỌC VIÊN", 28, true), AlignmentType.CENTER, 200, 100);
    const doc0Receiver = pTimes([rTimes("Kính gửi: ", 26, false), rTimes(`Lãnh đạo ${receiverDept}`, 26, true, true)], AlignmentType.CENTER, 100, 200);
    const doc0Para1 = pTimesIndent(rTimes("Đáp ứng nhu cầu đào tạo, nâng cao năng lực kỹ thuật chuyên môn của cán bộ y tế; Căn cứ kết quả xét duyệt hồ sơ; Viện Đào tạo và Nghiên cứu Y dược Bạch Mai xin gửi Quý đơn vị thông tin cụ thể về học viên như sau:", 26), AlignmentType.LEFT, 100, 100, 310);

    const table0Rows = [
        new TableRow({
            children: [
                buildCell(pTimes(rTimes("STT", 22, true), AlignmentType.CENTER), 500, WidthType.DXA, { borders: tableBordersSolid }),
                buildCell(pTimes(rTimes("Họ và tên học viên", 22, true), AlignmentType.CENTER), 2000, WidthType.DXA, { borders: tableBordersSolid }),
                buildCell(pTimes(rTimes("Ngày sinh", 22, true), AlignmentType.CENTER), 1200, WidthType.DXA, { borders: tableBordersSolid }),
                buildCell(pTimes(rTimes("Trình độ", 22, true), AlignmentType.CENTER), 1600, WidthType.DXA, { borders: tableBordersSolid }),
                buildCell(pTimes(rTimes("Thời gian bắt đầu", 22, true), AlignmentType.CENTER), 1200, WidthType.DXA, { borders: tableBordersSolid }),
                buildCell(pTimes(rTimes("Thời gian kết thúc", 22, true), AlignmentType.CENTER), 1200, WidthType.DXA, { borders: tableBordersSolid }),
                buildCell(pTimes(rTimes("Nội dung đào tạo", 22, true), AlignmentType.CENTER), 1300, WidthType.DXA, { borders: tableBordersSolid })
            ]
        })
    ];
    activeStudents.forEach((s, idx) => {
        table0Rows.push(new TableRow({
            children: [
                buildCell(pTimes(rTimes(String(idx + 1), 22), AlignmentType.CENTER), 500, WidthType.DXA, { borders: tableBordersSolid }),
                buildCell(pTimes(rTimes(s.hoTen, 22)), 2000, WidthType.DXA, { borders: tableBordersSolid }),
                buildCell(pTimes(rTimes(s.ngaySinh, 22), AlignmentType.CENTER), 1200, WidthType.DXA, { borders: tableBordersSolid }),
                buildCell(pTimes(rTimes(s.trinhDo, 22)), 1600, WidthType.DXA, { borders: tableBordersSolid }),
                buildCell(pTimes(rTimes(s.startDate, 22), AlignmentType.CENTER), 1200, WidthType.DXA, { borders: tableBordersSolid }),
                buildCell(pTimes(rTimes(s.endDate, 22), AlignmentType.CENTER), 1200, WidthType.DXA, { borders: tableBordersSolid }),
                buildCell(pTimes(rTimes(s.courseName, 22)), 1300, WidthType.DXA, { borders: tableBordersSolid })
            ]
        }));
    });

    const doc0DataTable = new Table({ borders: tableBordersSolid, width: { size: 9000, type: WidthType.DXA }, rows: table0Rows });
    const cleanMgr = officerManager.replace(/^(ThS\.\s*|ThS\s+)/i, "");
    const doc0Para2 = pTimesIndent(rTimes("Viện Đào tạo và Nghiên cứu Y dược Bạch Mai kính đề nghị Quý đơn vị tiếp nhận, cử cán bộ hướng dẫn thực hành, tạo điều kiện thuận lợi và phối hợp quản lý để các học viên đạt kết quả tốt trong thời gian học tập tại đơn vị.", 26), AlignmentType.LEFT, 100, 60, 310);
    const doc0Para3 = pTimesIndent(rTimes(`Đơn vị đào tạo phân công cán bộ lập bản kế hoạch phân công giảng dạy gửi về Viện Đào tạo và Nghiên cứu Y dược Bạch Mai trước ngày ${startDate}.`, 26), AlignmentType.LEFT, 60, 60, 310);
    const doc0Para4 = pTimesIndent(rTimes(`Thông tin liên quan cần trao đổi, quý đơn vị vui lòng liên hệ với ThS. ${cleanMgr}, Viện Đào tạo và Nghiên cứu Y dược Bạch Mai (ĐT: 0989.398.830)`, 26), AlignmentType.LEFT, 60, 60, 310);
    const doc0Para5 = pTimesIndent(rTimes("Trân trọng cảm ơn./.", 26), AlignmentType.LEFT, 60, 150, 310);

    const doc0SignaturesTable = new Table({
        borders: tableBordersNone,
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [
            new TableRow({ children: [buildCell(pTimes(rTimes("")), 50, WidthType.PERCENTAGE, { borders: tableBordersNone }), buildCell([pTimes(rTimes("KT. VIỆN TRƯỞNG", 26, true), AlignmentType.CENTER, 0, 40), pTimes(rTimes("VIỆN ĐT-NCYD BẠCH MAI", 26, true), AlignmentType.CENTER, 0, 40), pTimes(rTimes("PHÓ VIỆN TRƯỞNG", 26, true), AlignmentType.CENTER, 0, 0)], 50, WidthType.PERCENTAGE, { borders: tableBordersNone })] }),
            new TableRow({ children: [buildCell(pTimes(rTimes("\n\n\n\n", 26), AlignmentType.CENTER), 50, WidthType.PERCENTAGE, { borders: tableBordersNone }), buildCell(pTimes(rTimes("\n\n\n\n", 26), AlignmentType.CENTER), 50, WidthType.PERCENTAGE, { borders: tableBordersNone })] }),
            new TableRow({ children: [buildCell(pTimes(rTimes("")), 50, WidthType.PERCENTAGE, { borders: tableBordersNone }), buildCell(pTimes(rTimes(viceDirector, 26, true), AlignmentType.CENTER), 50, WidthType.PERCENTAGE, { borders: tableBordersNone })] })
        ]
    });

    const doc = new Document({
        sections: [{
            properties: {
                page: {
                    margin: {
                        top: 1134,
                        bottom: 1134,
                        left: 1701,
                        right: 850
                    }
                }
            },
            children: [
                doc0HeaderTable,
                pTimes(rTimes("", 20), AlignmentType.CENTER, 0, 100),
                doc0Title,
                doc0Receiver,
                pTimes(rTimes("", 20), AlignmentType.CENTER, 0, 100),
                doc0Para1,
                pTimes(rTimes("", 20), AlignmentType.CENTER, 0, 100),
                doc0DataTable,
                pTimes(rTimes("", 20), AlignmentType.CENTER, 0, 100),
                doc0Para2,
                doc0Para3,
                doc0Para4,
                doc0Para5,
                pTimes(rTimes("", 20), AlignmentType.CENTER, 0, 100),
                doc0SignaturesTable
            ]
        }]
    });

    Packer.toBlob(doc).then(blob => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        const safeDept = receiverDept.trim().replace(/[\/\\:*?"<>|]/g, '_');
        const safeCode = courseCode.replace(/[^a-zA-Z0-9]/g, '_');
        a.download = `ĐTNCYDBM-ĐN-Tiếp nhận học viên học tại khoa ${safeDept} - ${safeCode}.docx`;
        document.body.appendChild(a);
        a.click();
        setTimeout(() => { document.body.removeChild(a); window.URL.revokeObjectURL(url); }, 100);
    }).catch(err => { console.error("Lỗi khi tạo file Word:", err); alert("Có lỗi xảy ra khi tạo file Word: " + err.message); });
}

// Helper: Update datalists for signatures from the students parsed dataset
function updateDatalists(parsedStudents) {
    const listOffMgr = new Set();
    
    parsedStudents.forEach(s => {
        if (s.officerManager) listOffMgr.add(s.officerManager);
    });

    const offMgrList = document.getElementById("officerManagerList");
    if (offMgrList) {
        offMgrList.innerHTML = "";
        Array.from(listOffMgr).forEach(name => {
            const opt = document.createElement("option");
            opt.value = name;
            offMgrList.appendChild(opt);
        });
    }
}
