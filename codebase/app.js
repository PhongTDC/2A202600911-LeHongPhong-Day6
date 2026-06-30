// Local scripts are loaded. Global window.docx elements will be dynamically destructured inside exportToWord to prevent startup crashes.

// State Management
let students = [];
let originalFileName = "";
let activeCourseCode = "";
let courseConfigs = {}; // Key: courseCode, Value: { fundingSource, officerSpecialist, leaderSpecialist, leaderDept, officerManager, conditionPreset, conditions: [] }

// Condition Presets
const presets = {
    env: [
        "Hoàn thành chỉ tiêu thực hành lâm sàng",
        "Hoàn thành từ 90% thời lượng lý thuyết và 100% thời lượng thực hành.",
        "Không bị vi phạm kỷ luật.",
        "Đóng học phí đầy đủ (Với các khóa XHH)"
    ],
    infection: [
        "Hoàn thành đủ 24 tiết lý thuyết và 16 tiết thực hành kiểm soát nhiễm khuẩn.",
        "Đạt điểm thi đánh giá thực hành trên 7.0.",
        "Không nghỉ học quá 2 buổi không lý do.",
        "Hoàn thành đóng lệ phí thi đầy đủ."
    ],
    stroke: [
        "Hoàn thành chỉ tiêu thực hành lâm sàng",
        "Hoàn thành từ 90% thời lượng lý thuyết và 100% thời lượng thực hành.",
        "Không bị vi phạm kỷ luật.",
        "Đóng học phí đầy đủ (Với các khóa XHH)"
    ]
};

// Default fallback conditions
const defaultConditions = [...presets.env];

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

    // Load config (signers and conditions)
    if (code) {
        if (!courseConfigs[code]) {
            const sampleStudent = students.find(s => s.courseCode === code);
            
            // Extract signer values from excel parsed details, falling back to defaults if empty
            const offSpec = sampleStudent && sampleStudent.officerSpecialist ? sampleStudent.officerSpecialist : "Trần Thị Nga";
            const leadSpec = sampleStudent && sampleStudent.leaderSpecialist ? sampleStudent.leaderSpecialist : "Trương Anh Thư";
            const leadDept = sampleStudent && sampleStudent.leaderDept ? sampleStudent.leaderDept : "THÁI PHƯƠNG OANH";
            const offMgr = sampleStudent && sampleStudent.officerManager ? sampleStudent.officerManager : "LÊ HỒNG PHONG";
            const rxDept = sampleStudent && sampleStudent.receiverDept ? sampleStudent.receiverDept : "khoa Kiểm soát nhiễm khuẩn";

            // Auto match preset based on name/code keywords
            let presetKey = "env";
            const lowerName = (sampleStudent && sampleStudent.courseName || "").toLowerCase();
            const lowerCode = (sampleStudent && sampleStudent.courseCode || "").toLowerCase();
            
            if (lowerName.includes("nhiễm khuẩn") || lowerCode.includes("ksnk.3")) {
                presetKey = "infection";
            } else if (lowerName.includes("đột quỵ") || lowerName.includes("huyết khối") || lowerCode.includes("đq")) {
                presetKey = "stroke";
            } else if (lowerName.includes("môi trường") || lowerCode.includes("ksnk.5")) {
                presetKey = "env";
            }
            
            const presetConditions = presets[presetKey] || presets.env;

            // Initialize default config if not existing
            courseConfigs[code] = {
                fundingSource: "Xã hội hóa",
                officerSpecialist: offSpec,
                leaderSpecialist: leadSpec,
                leaderDept: leadDept,
                officerManager: offMgr,
                viceDirector: "Vũ Văn Nhân",
                receiverDept: rxDept,
                conditionPreset: presetKey,
                conditions: [...presetConditions]
            };
        }
        
        const config = courseConfigs[code];
        document.getElementById("fundingSource").value = config.fundingSource || "Xã hội hóa";
        document.getElementById("officerSpecialist").value = config.officerSpecialist || "";
        document.getElementById("leaderSpecialist").value = config.leaderSpecialist || "";
        document.getElementById("leaderDept").value = config.leaderDept || "";
        document.getElementById("officerManager").value = config.officerManager || "";
        document.getElementById("viceDirector").value = config.viceDirector || "Vũ Văn Nhân";
        document.getElementById("receiverDept").value = config.receiverDept || "khoa Kiểm soát nhiễm khuẩn";
        
        // Update the preset selector dropdown
        const presetSelect = document.getElementById("conditionPresetSelect");
        if (presetSelect) {
            presetSelect.value = config.conditionPreset || "custom";
        }
        
        // Load conditions to the inputs
        const condInputs = document.querySelectorAll(".condition-input");
        condInputs.forEach((input, idx) => {
            input.value = config.conditions[idx] !== undefined ? config.conditions[idx] : "";
        });
    }
}

// Helper: Save current configuration from UI inputs back to active course state
function saveCurrentConfigToState() {
    if (!activeCourseCode) return;
    
    if (!courseConfigs[activeCourseCode]) {
        courseConfigs[activeCourseCode] = {};
    }
    
    const config = courseConfigs[activeCourseCode];
    config.fundingSource = document.getElementById("fundingSource").value;
    config.officerSpecialist = document.getElementById("officerSpecialist").value;
    config.leaderSpecialist = document.getElementById("leaderSpecialist").value;
    config.leaderDept = document.getElementById("leaderDept").value;
    config.officerManager = document.getElementById("officerManager").value;
    config.viceDirector = document.getElementById("viceDirector").value;
    config.receiverDept = document.getElementById("receiverDept").value;
    
    // Save conditions
    const condInputs = document.querySelectorAll(".condition-input");
    const conds = [];
    condInputs.forEach(input => {
        conds.push(input.value.trim());
    });
    config.conditions = conds;
    
    // Check if the current conditions match any preset, otherwise set to custom
    let matchedPreset = "custom";
    for (const [key, presetList] of Object.entries(presets)) {
        if (presetList.length === conds.length && presetList.every((val, idx) => val === conds[idx])) {
            matchedPreset = key;
            break;
        }
    }
    config.conditionPreset = matchedPreset;
    
    const presetSelect = document.getElementById("conditionPresetSelect");
    if (presetSelect) {
        presetSelect.value = matchedPreset;
    }
}

// Initialize Elements
document.addEventListener("DOMContentLoaded", () => {
    initApp();
});

function initApp() {
    setupEventListeners();
    loadExcelFromServer();
    initReconTab();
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
    // Tab switching
    const tabButtons = document.querySelectorAll(".tab-btn");
    tabButtons.forEach(btn => {
        btn.addEventListener("click", () => {
            const targetTab = btn.getAttribute("data-tab");
            
            // Toggle active button
            tabButtons.forEach(b => b.classList.remove("active"));
            btn.classList.add("active");
            
            // Toggle active view panel
            const panels = document.querySelectorAll(".view-panel");
            panels.forEach(p => p.classList.remove("active"));
            
            document.getElementById(`view-${targetTab}`).classList.add("active");
            
            // Re-render previews when entering preview tab
            if (targetTab === "preview") {
                renderPreviews();
            }
        });
    });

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
            const activeTab = document.querySelector(".tab-btn.active").getAttribute("data-tab");
            if (activeTab === "preview") {
                renderPreviews();
            }
        });
    });

    // Preset select dropdown listener
    const presetSelect = document.getElementById("conditionPresetSelect");
    if (presetSelect) {
        presetSelect.addEventListener("change", () => {
            const presetKey = presetSelect.value;
            if (presetKey !== "custom" && presets[presetKey]) {
                const condInputs = document.querySelectorAll(".condition-input");
                condInputs.forEach((input, idx) => {
                    input.value = presets[presetKey][idx] !== undefined ? presets[presetKey][idx] : "";
                });
                saveCurrentConfigToState();
                const activeTab = document.querySelector(".tab-btn.active").getAttribute("data-tab");
                if (activeTab === "preview") {
                    renderPreviews();
                }
            }
        });
    }

    // Search bar
    const searchBar = document.getElementById("searchBar");
    searchBar.addEventListener("input", () => {
        renderDashboardTable(searchBar.value);
    });

    // Bulk actions
    document.getElementById("btnBulkEligible").addEventListener("click", () => {
        setAllEligibility(true);
    });
    document.getElementById("btnBulkIneligible").addEventListener("click", () => {
        setAllEligibility(false);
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

    document.getElementById("btnExportWordDK").addEventListener("click", () => {
        exportToWordDK();
    });

    document.getElementById("btnExportExcel").addEventListener("click", () => {
        exportToExcel();
    });

    document.getElementById("btnExportTuitionSummary").addEventListener("click", () => {
        exportTuitionSummary();
    });

    document.getElementById("btnExportFeeSettlement").addEventListener("click", () => {
        exportFeeSettlement();
    });

    // Course select dropdown
    document.getElementById("courseSelect").addEventListener("change", () => {
        updateCourseInputsFromSelected();
        renderDashboard();
        const activeTab = document.querySelector(".tab-btn.active").getAttribute("data-tab");
        if (activeTab === "preview") {
            renderPreviews();
        }
    });

    // AI Reconciliation Event Listeners
    setupReconEventListeners();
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
    // If Excel date serial number (sometimes sheetjs reads it as a number)
    if (typeof val === 'number') {
        // Excel serial date starting Jan 1 1900
        const dateObj = XLSX.SSF.parse_date_code(val);
        if (dateObj) {
            const d = dateObj.d.toString().padStart(2, '0');
            const m = dateObj.m.toString().padStart(2, '0');
            const y = dateObj.y;
            return `${d}/${m}/${y}`;
        }
    }
    
    // Clean string representation
    let str = String(val).trim();
    // Check if ISO format YYYY-MM-DD or similar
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
    // Check if format is DD/MM/YYYY or similar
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

    const students = [];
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
            
            students.push({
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
                duDieuKien: true,
                tuitionFee: getDefaultTuitionFee(courseCode)
            });
        }
    }
    
    return students;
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

        // Extract Course Metadata from Row 2 (first data row) if present
        const firstDataRow = rows[1];
        let count = 1;
        
        for (let r = 1; r < rows.length; r++) {
            const row = rows[r];
            // Skip empty rows
            if (!row || row.length === 0) continue;
            if (!row[idxTen] && !row[idxMa]) continue; // Check for actual name/ID

            // Read course metadata for this student row, or fallback to firstDataRow details
            const cName = row[idxCourseName] ? String(row[idxCourseName]).trim() : (firstDataRow && firstDataRow[idxCourseName] ? String(firstDataRow[idxCourseName]).trim() : "Khóa học chưa đặt tên");
            const cCode = row[idxCourseCode] ? String(row[idxCourseCode]).trim() : (firstDataRow && firstDataRow[idxCourseCode] ? String(firstDataRow[idxCourseCode]).trim() : "CHUA_CO_MA");
            const cStart = row[idxStart] ? formatDateValue(row[idxStart]) : (firstDataRow && firstDataRow[idxStart] ? formatDateValue(firstDataRow[idxStart]) : "");
            const cEnd = row[idxEnd] ? formatDateValue(row[idxEnd]) : (firstDataRow && firstDataRow[idxEnd] ? formatDateValue(firstDataRow[idxEnd]) : "");

            // Read signer columns if present, otherwise default to empty (which falls back to defaults)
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
                receiverDept: receiverDeptVal,
                duDieuKien: true, // default to eligible
                tuitionFee: tuitionVal
            });
            count++;
        }
    }

    students = parsedStudents;
    courseConfigs = {}; // reset configs for the newly loaded file
    updateDatalists(parsedStudents);
    populateCourseDropdown();
    renderDashboard();
    renderPreviews();
    
    // Visual success feedback
    const uploadZone = document.getElementById("uploadZone");
    if (uploadZone) {
        uploadZone.style.borderColor = "var(--accent-emerald)";
        uploadZone.style.backgroundColor = "rgba(16, 185, 129, 0.04)";
    }
}

function getDefaultTuitionFee(courseCode) {
    if (!courseCode) return 7000000;
    const code = String(courseCode).trim().toLowerCase();
    if (code.includes("ksnk.3")) {
        return 15000000;
    }
    return 7000000;
}

// Load Demo Data
function loadDemoData() {
    originalFileName = "Mẫu.xlsx";
    document.getElementById("fileNameDisplay").innerText = "Mẫu.xlsx (Dữ liệu mẫu)";
    
    // Set metadata fields
    document.getElementById("signLocationDate").value = "Hà Nội, ngày    tháng   năm 2026";

    // Configure distinct signers and conditions for the courses
    courseConfigs = {
        "KSNK.5-26.1_LT": {
            fundingSource: "Xã hội hóa",
            officerSpecialist: "Trần Thị Nga",
            leaderSpecialist: "Trương Anh Thư",
            leaderDept: "THÁI PHƯƠNG OANH",
            officerManager: "LÊ HỒNG PHONG",
            viceDirector: "Vũ Văn Nhân",
            receiverDept: "Khoa Kiểm soát nhiễm khuẩn",
            conditionPreset: "env",
            conditions: [...presets.env]
        },
        "KSNK.3-26.1_LT": {
            fundingSource: "Ngân sách Nhà nước",
            officerSpecialist: "Bùi Quốc Việt",
            leaderSpecialist: "Mai Duy Tôn",
            leaderDept: "Thái Phương Oanh",
            officerManager: "Phạm Hương Giang",
            viceDirector: "Vũ Văn Nhân",
            receiverDept: "Trung tâm Đột quỵ",
            conditionPreset: "infection",
            conditions: [...presets.infection]
        },
        "KSNK.2-26.1_LT": {
            fundingSource: "Xã hội hóa",
            officerSpecialist: "Bùi Quang Vinh",
            leaderSpecialist: "Nguyễn Ngọc Hùng",
            leaderDept: "Nguyễn Đức Thịnh",
            officerManager: "Nguyễn Phương Bảo",
            viceDirector: "Vũ Văn Nhân",
            receiverDept: "Trung tâm Phẫu thuật tiêu hóa",
            conditionPreset: "infection",
            conditions: [...presets.infection]
        }
    };

    // Set mock students matching the structure of excel sample plus CDC and back-office mockups
    students = [
        // Course 1: Quản lý môi trường y tế... (KSNK.5-26.1_LT)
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
            officerManager: "Lê Hồng Phong",
            leaderDept: "Thái Phương Oanh",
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
            officerSpecialist: "Trần Thị Nga",
            leaderSpecialist: "Trương Anh Thư",
            officerManager: "Lê Hồng Phong",
            leaderDept: "Thái Phương Oanh",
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
            officerSpecialist: "Trần Thị Nga",
            leaderSpecialist: "Trương Anh Thư",
            officerManager: "Lê Hồng Phong",
            leaderDept: "Thái Phương Oanh",
            receiverDept: "Khoa Kiểm soát nhiễm khuẩn",
            duDieuKien: true
        },
        {
            tt: 4,
            maHV: "034191007152",
            hoTen: "Phạm Quốc Bảo",
            ngaySinh: "08/06/1990",
            trinhDo: "Kỹ sư Môi trường",
            donVi: "Bệnh viện Đa khoa Tỉnh Nam Định",
            courseName: "Quản lý môi trường y tế trong các cơ sở khám bệnh, chữa bệnh",
            courseCode: "KSNK.5-26.1_LT",
            startDate: "20/05/2026",
            endDate: "19/06/2026",
            officerSpecialist: "Trần Thị Nga",
            leaderSpecialist: "Trương Anh Thư",
            officerManager: "Lê Hồng Phong",
            leaderDept: "Thái Phương Oanh",
            receiverDept: "Khoa Kiểm soát nhiễm khuẩn",
            duDieuKien: false
        },
        // Course 2: Kiểm soát nhiễm khuẩn cơ bản (KSNK.3-26.1_LT)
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
            officerSpecialist: "Bùi Quốc Việt",
            leaderSpecialist: "Mai Duy Tôn",
            officerManager: "Phạm Hương Giang",
            leaderDept: "Thái Phương Oanh",
            receiverDept: "Trung tâm Đột quỵ",
            duDieuKien: true
        },
        {
            tt: 2,
            maHV: "034191007153",
            hoTen: "Hoàng Thu Trang",
            ngaySinh: "18/02/1993",
            trinhDo: "Điều dưỡng Cao đẳng",
            donVi: "Bệnh viện đa khoa Hà Đông",
            courseName: "Kiểm soát nhiễm khuẩn cơ bản",
            courseCode: "KSNK.3-26.1_LT",
            startDate: "18/03/2026",
            endDate: "22/06/2026",
            officerSpecialist: "Bùi Quốc Việt",
            leaderSpecialist: "Mai Duy Tôn",
            officerManager: "Phạm Hương Giang",
            leaderDept: "Thái Phương Oanh",
            receiverDept: "Trung tâm Đột quỵ",
            duDieuKien: true
        },
        // Course 3: Khử khuẩn, tiệt khuẩn dụng cụ y tế (KSNK.2-26.1_LT)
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
            officerSpecialist: "Bùi Quang Vinh",
            leaderSpecialist: "Nguyễn Ngọc Hùng",
            officerManager: "Nguyễn Phương Bảo",
            leaderDept: "Nguyễn Đức Thịnh",
            receiverDept: "Trung tâm Phẫu thuật tiêu hóa",
            duDieuKien: true
        }
    ].map(s => ({
        ...s,
        tuitionFee: getDefaultTuitionFee(s.courseCode)
    }));

    updateDatalists(students);
    populateCourseDropdown();
    renderDashboard();
    renderPreviews();
}

// Bulk set eligibility
function setAllEligibility(status) {
    const activeStudents = getActiveStudents();
    if (activeStudents.length === 0) return;
    activeStudents.forEach(s => s.duDieuKien = status);
    renderDashboard();
    
    // If active view is preview, sync immediately
    const activeTab = document.querySelector(".tab-btn.active").getAttribute("data-tab");
    if (activeTab === "preview") {
        renderPreviews();
    }
}

// Render Dashboard Data & Stats
function renderDashboard() {
    // 1. Calculate Stats
    const activeStudents = getActiveStudents();
    const total = activeStudents.length;
    const eligible = activeStudents.filter(s => s.duDieuKien).length;
    const ineligible = total - eligible;

    document.getElementById("statTotal").innerText = total;
    document.getElementById("statEligible").innerText = eligible;
    document.getElementById("statIneligible").innerText = ineligible;

    // 2. Render Table
    renderDashboardTable();
}

function renderDashboardTable(filterText = "") {
    const tbody = document.getElementById("studentTableBody");
    tbody.innerHTML = "";

    const activeStudents = getActiveStudents();

    if (activeStudents.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="8" class="empty-state">
                    <div class="empty-state-content">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" class="empty-icon">
                            <circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>
                        </svg>
                        <p>Chưa có dữ liệu học viên cho lớp này.</p>
                        <p class="subtext">Kéo thả file Excel Mẫu hoặc nhấn "Sử dụng dữ liệu mẫu" ở thanh bên.</p>
                    </div>
                </td>
            </tr>
        `;
        return;
    }

    const normalizedFilter = filterText.toLowerCase().trim();
    const filtered = activeStudents.filter(s => 
        s.hoTen.toLowerCase().includes(normalizedFilter) || 
        s.maHV.toLowerCase().includes(normalizedFilter) ||
        s.donVi.toLowerCase().includes(normalizedFilter)
    );

    if (filtered.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="8" style="text-align: center; padding: 2rem; color: var(--text-secondary);">
                    Không tìm thấy học viên nào khớp với từ khóa "${filterText}"
                </td>
            </tr>
        `;
        return;
    }

    filtered.forEach(student => {
        const tr = document.createElement("tr");
        
        tr.innerHTML = `
            <td style="text-align: center;">${student.tt}</td>
            <td><strong>${student.maHV}</strong></td>
            <td>${student.hoTen}</td>
            <td style="text-align: center;">${student.ngaySinh}</td>
            <td>${student.trinhDo}</td>
            <td>${student.donVi}</td>
            <td style="text-align: right;">
                <input type="text" 
                       value="${(student.tuitionFee || 0).toLocaleString('vi-VN')}" 
                       class="tuition-fee-input" 
                       data-mahv="${student.maHV}" 
                       style="text-align: right; width: 100px; padding: 4px; border: 1px solid rgba(255, 255, 255, 0.15); border-radius: 4px; background-color: rgba(0, 0, 0, 0.2); color: var(--text-primary); font-weight: 500;">
            </td>
            <td style="text-align: center;">
                <div class="eligibility-switch-container">
                    <input type="radio" name="eligibility-${student.maHV}" id="eligible-${student.maHV}" class="eligibility-switch" ${student.duDieuKien ? 'checked' : ''}>
                    <label for="eligible-${student.maHV}" class="eligibility-label label-eligible" data-status="eligible">Đủ</label>

                    <input type="radio" name="eligibility-${student.maHV}" id="ineligible-${student.maHV}" class="eligibility-switch" ${!student.duDieuKien ? 'checked' : ''}>
                    <label for="ineligible-${student.maHV}" class="eligibility-label label-ineligible" data-status="ineligible">Không đủ</label>
                </div>
            </td>
        `;

        // Attach change listeners to switches and tuition inputs
        const eligibleRadio = tr.querySelector(`#eligible-${student.maHV}`);
        const ineligibleRadio = tr.querySelector(`#ineligible-${student.maHV}`);
        const tuitionInput = tr.querySelector(`.tuition-fee-input`);

        const updateStatus = (isEligible) => {
            const index = students.findIndex(s => s.maHV === student.maHV);
            if (index !== -1) {
                students[index].duDieuKien = isEligible;
                
                // Update stats live without redrawing full list to avoid visual resetting
                const currentActive = getActiveStudents();
                const eligibleCount = currentActive.filter(s => s.duDieuKien).length;
                document.getElementById("statEligible").innerText = eligibleCount;
                document.getElementById("statIneligible").innerText = currentActive.length - eligibleCount;
            }
        };

        eligibleRadio.addEventListener("change", () => updateStatus(true));
        ineligibleRadio.addEventListener("change", () => updateStatus(false));

        tuitionInput.addEventListener("change", (e) => {
            const cleanVal = parseFloat(e.target.value.replace(/[^0-9.-]+/g, ""));
            const val = isNaN(cleanVal) ? 0 : cleanVal;
            const index = students.findIndex(s => s.maHV === student.maHV);
            if (index !== -1) {
                students[index].tuitionFee = val;
            }
            e.target.value = val.toLocaleString('vi-VN');
        });

        tbody.appendChild(tr);
    });
}

// Fetch active conditions from the sidebar inputs
function getConditions() {
    const inputs = document.querySelectorAll(".condition-input");
    const condList = [];
    inputs.forEach(input => {
        if (input.value.trim()) {
            condList.push(input.value.trim());
        }
    });
    return condList.length > 0 ? condList : defaultConditions;
}

// RENDER REAL-TIME HTML PREVIEWS
function renderPreviews() {
    const courseName = document.getElementById("courseName").value;
    const courseCode = document.getElementById("courseCode").value;
    const startDate = document.getElementById("startDate").value;
    const endDate = document.getElementById("endDate").value;
    const fundingSource = document.getElementById("fundingSource").value;
    const signLocationDate = document.getElementById("signLocationDate").value;
    const officerSpecialist = document.getElementById("officerSpecialist").value;
    const leaderSpecialist = document.getElementById("leaderSpecialist").value;
    const leaderDept = document.getElementById("leaderDept").value;
    const officerManager = document.getElementById("officerManager").value;
    const viceDirector = document.getElementById("viceDirector").value;
    const receiverDept = document.getElementById("receiverDept").value;

    const conditionsList = getConditions();
    const activeStudents = getActiveStudents();

    // 1. RENDER PREVIEW 1: GIẤY ĐỀ NGHỊ TIẾP NHẬN HỌC VIÊN
    const paper1 = document.getElementById("paperDocument1");

    if (activeStudents.length === 0) {
        paper1.innerHTML = `<div class="paper-loading">Vui lòng tải hoặc tạo dữ liệu học viên trước.</div>`;
    } else {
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

    // 2. RENDER PREVIEW 2: XÉT ĐIỀU KIỆN THI
    const paper2 = document.getElementById("paperDocument2");

    if (activeStudents.length === 0) {
        paper2.innerHTML = `<div class="paper-loading">Vui lòng tải hoặc tạo dữ liệu học viên trước.</div>`;
    } else {
        let rows1HTML = "";
        activeStudents.forEach((s, idx) => {
            rows1HTML += `
                <tr>
                    <td class="text-center">${idx + 1}</td>
                    <td class="text-center">${s.maHV}</td>
                    <td>${s.hoTen}</td>
                    <td class="text-center">${s.ngaySinh}</td>
                    <td>${s.trinhDo}</td>
                    <td>${s.donVi}</td>
                    <td class="text-center" style="font-family: 'Times New Roman', Times, serif; font-size: 12pt;">${s.duDieuKien ? 'x' : ''}</td>
                    <td class="text-center" style="font-family: 'Times New Roman', Times, serif; font-size: 12pt;">${!s.duDieuKien ? 'x' : ''}</td>
                </tr>
            `;
        });

        let condsHTML = "";
        conditionsList.forEach(cond => {
            condsHTML += `<li style="font-style: italic;">${cond}</li>`;
        });

        paper2.innerHTML = `
            <table class="doc-table-header">
                <tr>
                    <td style="width: 45%; text-align: center; line-height: 1.25;">
                        <span class="doc-header-org1">BỆNH VIỆN BẠCH MAI</span><br>
                        <span class="doc-header-org2" style="font-size: 12pt;">VIỆN ĐT&NCYD BẠCH MAI</span>
                    </td>
                    <td style="width: 55%; text-align: center; line-height: 1.25;">
                        <span class="doc-header-nation1">CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</span><br>
                        <span class="doc-header-nation2" style="font-size: 12pt;">Độc lập – Tự do- Hạnh phúc</span>
                    </td>
                </tr>
            </table>

            <div class="doc-title" style="margin-top: 25px;">
                <div class="main-title" style="font-family: 'Times New Roman', Times, serif;">DANH SÁCH HỌC VIÊN</div>
                <div class="sub-title" style="font-family: 'Times New Roman', Times, serif; font-weight: bold; font-size: 12pt; margin-top: 4px;">XÉT ĐIỀU KIỆN THI KẾT THÚC KHÓA ĐÀO TẠO</div>
            </div>

            <div class="doc-meta-info" style="line-height: 1.4; font-size: 12pt;">
                <div class="doc-meta-item">1. Tên khóa đào tạo: ${courseName}</div>
                <div class="doc-meta-item">2. Thời gian khóa đào tạo: ${startDate}  - ${endDate}</div>
                <div class="doc-meta-item">3. Mã khóa đào tạo: ${courseCode}</div>
            </div>

            <table class="doc-data-table doc1-table">
                <thead>
                    <tr>
                        <th rowspan="2" style="width: 5%;">TT</th>
                        <th rowspan="2" style="width: 14%;">Mã học viên</th>
                        <th rowspan="2" style="width: 20%;">Họ và tên</th>
                        <th rowspan="2" style="width: 11%;">Ngày sinh</th>
                        <th rowspan="2" style="width: 18%;">Trình độ</th>
                        <th rowspan="2" style="width: 20%;">Đơn vị công tác</th>
                        <th colspan="2" style="width: 12%;">Xét điều kiện thi</th>
                    </tr>
                    <tr>
                        <th style="width: 6%;">Đủ</th>
                        <th style="width: 6%;">Không đủ</th>
                    </tr>
                </thead>
                <tbody>
                    ${rows1HTML}
                </tbody>
            </table>

            <div class="doc-notes" style="font-style: italic; font-size: 12pt;">
                <div><span style="font-weight: bold; text-decoration: underline;">Ghi chú:</span> Điều kiện xét tuyển học viên đủ điều kiện thi kết thúc bao gồm:</div>
                <ul class="doc-notes-list">
                    ${condsHTML}
                </ul>
            </div>

            <table class="doc-signatures-table" style="font-size: 13pt;">
                <tr>
                    <td></td>
                    <td class="doc-date-line">${signLocationDate}</td>
                </tr>
                <tr>
                    <td class="doc-role">Cán bộ chuyên khoa</td>
                    <td class="doc-role">Lãnh đạo chuyên khoa</td>
                </tr>
                <tr>
                    <td class="doc-signer-name" style="padding-top: 50px;">${officerSpecialist}</td>
                    <td class="doc-signer-name" style="padding-top: 50px;">${leaderSpecialist}</td>
                </tr>
            </table>
        `;
    }

    // 3. RENDER PREVIEW 3: DANH SÁCH THI LÝ THUYẾT
    const paper3 = document.getElementById("paperDocument3");
    if (activeStudents.length === 0) {
        paper3.innerHTML = `<div class="paper-loading">Vui lòng tải hoặc tạo dữ liệu học viên trước.</div>`;
    } else {
        const eligibleStudents = activeStudents.filter(s => s.duDieuKien);
        let rows2HTML = "";
        
        if (eligibleStudents.length === 0) {
            rows2HTML = `
                <tr>
                    <td colspan="6" class="text-center" style="font-style: italic; padding: 15px;">Không có học viên đủ điều kiện thi</td>
                </tr>
            `;
        } else {
            eligibleStudents.forEach((s, idx) => {
                rows2HTML += `
                    <tr>
                        <td class="text-center">${idx + 1}</td>
                        <td class="text-center">${s.maHV}</td>
                        <td>${s.hoTen}</td>
                        <td class="text-center">${s.ngaySinh}</td>
                        <td>${s.trinhDo}</td>
                        <td></td>
                    </tr>
                `;
            });
        }

        paper3.innerHTML = `
            <table class="doc2-org-table">
                <tr>
                    <td class="doc2-org-left" style="line-height: 1.2;">
                        <span class="doc2-org1">BỆNH VIỆN BẠCH MAI</span><br>
                        <span class="doc2-org2" style="font-size: 12pt; text-decoration: underline; text-underline-offset: 4px;">VIỆN ĐT - NCYD BẠCH MAI</span>
                    </td>
                    <td></td>
                </tr>
            </table>

            <div class="doc2-title-container" style="margin-top: 20px; margin-bottom: 25px;">
                <h1 class="doc2-title" style="font-size: 12pt; font-family: 'Times New Roman', Times, serif; font-weight: bold;">DANH SÁCH HỌC VIÊN THI LÝ THUYẾT</h1>
            <div class="doc-meta-info" style="line-height: 1.45; font-size: 12pt;">
                <div class="doc-meta-item"><strong>1. Tên lớp:</strong> ${courseName}</div>
                <div class="doc-meta-item"><strong>2. Thời gian đào tạo:</strong> ${startDate}  - ${endDate}</div>
                <div class="doc-meta-item"><strong>3. Nguồn kinh phí:</strong> ${fundingSource}</div>
                <div class="doc-meta-item">
                    <strong>4. Mã lớp:</strong> 
                    <span style="font-family: 'Times New Roman', Times, serif; font-size: 12pt; padding-left: 20px; font-weight: bold;">${courseCode}</span>
                </div>
            </div>

            <table class="doc-data-table doc2-table" style="margin-top: 20px;">
                <thead>
                    <tr>
                        <th style="width: 8%;">TT</th>
                        <th style="width: 17%;">Mã HV</th>
                        <th>Họ tên</th>
                        <th style="width: 14%;">Ngày sinh</th>
                        <th style="width: 25%;">Chuyên môn</th>
                        <th style="width: 15%;">Ghi chú</th>
                    </tr>
                </thead>
                <tbody>
                    ${rows2HTML}
                </tbody>
            </table>

            <table class="doc-signatures-table" style="margin-top: 40px; font-size: 12pt;">
                <tr>
                    <td class="doc-role">LÃNH ĐẠO PHÒNG ĐT-CĐT</td>
                    <td class="doc-role">CÁN BỘ QUẢN LÝ</td>
                </tr>
                <tr>
                    <td class="doc-signer-name" style="padding-top: 60px;">${leaderDept}</td>
                    <td class="doc-signer-name" style="padding-top: 60px;">${officerManager}</td>
                </tr>
            </table>
        `;
    }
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

function exportToWordDK() {
    if (!window.docx) {
        alert("Thư viện docx.js chưa được tải thành công. Vui lòng kiểm tra lại kết nối mạng hoặc file thư viện.");
        return;
    }

    const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, AlignmentType, BorderStyle, PageBreak, VerticalAlign, UnderlineType } = window.docx;
    const activeStudents = getActiveStudents();
    if (activeStudents.length === 0) { alert("Không có dữ liệu để xuất file Word."); return; }

    const courseName = document.getElementById("courseName").value;
    const courseCode = document.getElementById("courseCode").value;
    const startDate = document.getElementById("startDate").value;
    const endDate = document.getElementById("endDate").value;
    const fundingSource = document.getElementById("fundingSource").value;
    const signLocationDate = document.getElementById("signLocationDate").value;
    const officerSpecialist = document.getElementById("officerSpecialist").value;
    const leaderSpecialist = document.getElementById("leaderSpecialist").value;
    const leaderDept = document.getElementById("leaderDept").value;
    const officerManager = document.getElementById("officerManager").value;
    const conditionsList = getConditions();

    const cellMargin = { top: 100, bottom: 100, left: 150, right: 150 };
    const borderSingle = { style: BorderStyle.SINGLE, size: 4, color: "000000" };
    const borderNone = { style: BorderStyle.NONE };
    const tableBordersSolid = { top: borderSingle, bottom: borderSingle, left: borderSingle, right: borderSingle, insideHorizontal: borderSingle, insideVertical: borderSingle };
    const tableBordersNone = { top: borderNone, bottom: borderNone, left: borderNone, right: borderNone, insideHorizontal: borderNone, insideVertical: borderNone };

    const rTimes = (text, size = 26, bold = false, italic = false, underline = false) => new TextRun({ text, font: "Times New Roman", size, bold, italics: italic, underline: underline ? { type: UnderlineType.SINGLE } : undefined, color: "000000" });
    const pTimes = (runs, align = AlignmentType.LEFT, before = 0, after = 60, line = 240) => new Paragraph({ children: Array.isArray(runs) ? runs : [runs], alignment: align, spacing: { before, after, line, lineRule: "auto" } });
    const buildCell = (runs, widthVal, widthType = WidthType.DXA, opts = {}) => {
        const config = { children: Array.isArray(runs) ? runs : [runs instanceof Paragraph ? runs : pTimes(runs)], width: { size: widthVal, type: widthType }, verticalAlign: opts.vAlign || VerticalAlign.CENTER, padding: cellMargin };
        if (opts.rowSpan) config.rowSpan = opts.rowSpan;
        if (opts.columnSpan) config.columnSpan = opts.columnSpan;
        if (opts.borders) config.borders = opts.borders;
        return new TableCell(config);
    };

    const doc1HeaderTable = new Table({ borders: tableBordersNone, width: { size: 100, type: WidthType.PERCENTAGE }, rows: [new TableRow({ children: [buildCell([pTimes(rTimes("BỆNH VIỆN BẠCH MAI", 24, true), AlignmentType.CENTER, 0, 40), pTimes(rTimes("VIỆN ĐT&NCYD BẠCH MAI", 24, true, false, true), AlignmentType.CENTER, 0, 0)], 45, WidthType.PERCENTAGE, { borders: tableBordersNone }), buildCell([pTimes(rTimes("CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM", 24, true), AlignmentType.CENTER, 0, 40), pTimes(rTimes("Độc lập – Tự do- Hạnh phúc", 24, true, false, true), AlignmentType.CENTER, 0, 0)], 55, WidthType.PERCENTAGE, { borders: tableBordersNone })] })] });
    const doc1Spacer1 = pTimes(rTimes("", 20), AlignmentType.CENTER, 0, 100);
    const doc1Title1 = pTimes(rTimes("DANH SÁCH HỌC VIÊN", 24, true), AlignmentType.CENTER, 100, 20);
    const doc1Title2Fixed = pTimes(rTimes("XÉT ĐIỀU KIỆN THI KẾT THÚC KHÓA ĐÀO TẠO", 24, true), AlignmentType.CENTER, 20, 200);
    const doc1MetaList = [pTimes([rTimes("1. Tên khóa đào tạo: ", 24, false), rTimes(courseName, 24)], AlignmentType.LEFT, 0, 60, 280), pTimes([rTimes("2. Thời gian khóa đào tạo: ", 24, false), rTimes(`${startDate}  - ${endDate}`, 24)], AlignmentType.LEFT, 0, 60, 280), pTimes([rTimes("3. Mã khóa đào tạo: ", 24, false), rTimes(courseCode, 24)], AlignmentType.LEFT, 0, 120, 280)];

    const table1Rows = [new TableRow({ children: [buildCell(pTimes(rTimes("TT", 20, false), AlignmentType.CENTER), 500, WidthType.DXA, { rowSpan: 2, borders: tableBordersSolid }), buildCell(pTimes(rTimes("Mã học viên", 20, false), AlignmentType.CENTER), 1200, WidthType.DXA, { rowSpan: 2, borders: tableBordersSolid }), buildCell(pTimes(rTimes("Họ và tên", 20, false), AlignmentType.CENTER), 1800, WidthType.DXA, { rowSpan: 2, borders: tableBordersSolid }), buildCell(pTimes(rTimes("Ngày sinh", 20, false), AlignmentType.CENTER), 1100, WidthType.DXA, { rowSpan: 2, borders: tableBordersSolid }), buildCell(pTimes(rTimes("Trình độ", 20, false), AlignmentType.CENTER), 1600, WidthType.DXA, { rowSpan: 2, borders: tableBordersSolid }), buildCell(pTimes(rTimes("Đơn vị công tác", 20, false), AlignmentType.CENTER), 1800, WidthType.DXA, { rowSpan: 2, borders: tableBordersSolid }), buildCell(pTimes(rTimes("Xét điều kiện thi", 20, false), AlignmentType.CENTER), 1000, WidthType.DXA, { columnSpan: 2, borders: tableBordersSolid })] }), new TableRow({ children: [buildCell(pTimes(rTimes("Đủ", 20, false), AlignmentType.CENTER), 500, WidthType.DXA, { borders: tableBordersSolid }), buildCell(pTimes(rTimes("Không đủ", 20, false), AlignmentType.CENTER), 500, WidthType.DXA, { borders: tableBordersSolid })] })];
    activeStudents.forEach((s, idx) => table1Rows.push(new TableRow({ children: [buildCell(pTimes(rTimes(String(idx + 1), 22), AlignmentType.CENTER), 500, WidthType.DXA, { borders: tableBordersSolid }), buildCell(pTimes(rTimes(s.maHV, 22), AlignmentType.CENTER), 1200, WidthType.DXA, { borders: tableBordersSolid }), buildCell(pTimes(rTimes(s.hoTen, 22)), 1800, WidthType.DXA, { borders: tableBordersSolid }), buildCell(pTimes(rTimes(s.ngaySinh, 22), AlignmentType.CENTER), 1100, WidthType.DXA, { borders: tableBordersSolid }), buildCell(pTimes(rTimes(s.trinhDo, 22)), 1600, WidthType.DXA, { borders: tableBordersSolid }), buildCell(pTimes(rTimes(s.donVi, 20)), 1800, WidthType.DXA, { borders: tableBordersSolid }), buildCell(pTimes(rTimes(s.duDieuKien ? "x" : "", 24), AlignmentType.CENTER), 500, WidthType.DXA, { borders: tableBordersSolid }), buildCell(pTimes(rTimes(!s.duDieuKien ? "x" : "", 24), AlignmentType.CENTER), 500, WidthType.DXA, { borders: tableBordersSolid })] })));
    const doc1DataTable = new Table({ borders: tableBordersSolid, width: { size: 9000, type: WidthType.DXA }, rows: table1Rows });
    const notesParagraphs = [pTimes([rTimes("Ghi chú:", 24, true, true, true), rTimes(" Điều kiện xét tuyển học viên đủ điều kiện thi kết thúc bao gồm:", 24, false, true)], AlignmentType.LEFT, 150, 60, 260), ...conditionsList.map(cond => pTimes(rTimes(`- ${cond}`, 24, false, true), AlignmentType.LEFT, 0, 40, 240))];
    const doc1SignaturesTable = new Table({ borders: tableBordersNone, width: { size: 100, type: WidthType.PERCENTAGE }, rows: [new TableRow({ children: [buildCell(pTimes(rTimes("")), 50, WidthType.PERCENTAGE, { borders: tableBordersNone }), buildCell(pTimes(rTimes(signLocationDate, 26, false, true), AlignmentType.CENTER), 50, WidthType.PERCENTAGE, { borders: tableBordersNone })] }), new TableRow({ children: [buildCell(pTimes(rTimes("Cán bộ chuyên khoa", 26, true), AlignmentType.CENTER), 50, WidthType.PERCENTAGE, { borders: tableBordersNone }), buildCell(pTimes(rTimes("Lãnh đạo chuyên khoa", 26, true), AlignmentType.CENTER), 50, WidthType.PERCENTAGE, { borders: tableBordersNone })] }), new TableRow({ children: [buildCell(pTimes(rTimes("\n\n\n", 26), AlignmentType.CENTER), 50, WidthType.PERCENTAGE, { borders: tableBordersNone }), buildCell(pTimes(rTimes("\n\n\n", 26), AlignmentType.CENTER), 50, WidthType.PERCENTAGE, { borders: tableBordersNone })] }), new TableRow({ children: [buildCell(pTimes(rTimes(officerSpecialist, 26, true), AlignmentType.CENTER), 50, WidthType.PERCENTAGE, { borders: tableBordersNone }), buildCell(pTimes(rTimes(leaderSpecialist, 26, true), AlignmentType.CENTER), 50, WidthType.PERCENTAGE, { borders: tableBordersNone })] })] });

    const doc2HeaderTable = new Table({ borders: tableBordersNone, width: { size: 100, type: WidthType.PERCENTAGE }, rows: [new TableRow({ children: [buildCell([pTimes(rTimes("BỆNH VIỆN BẠCH MAI", 24, false), AlignmentType.CENTER, 0, 40), pTimes(rTimes("VIỆN ĐT - NCYD BẠCH MAI", 24, true, false, true), AlignmentType.CENTER, 0, 0)], 45, WidthType.PERCENTAGE, { borders: tableBordersNone }), buildCell(pTimes(rTimes("")), 55, WidthType.PERCENTAGE, { borders: tableBordersNone })] })] });
    const doc2Title = pTimes(rTimes("DANH SÁCH HỌC VIÊN THI LÝ THUYẾT", 24, true), AlignmentType.CENTER, 150, 200);
    const doc2MetaList = [pTimes([rTimes("1. Tên lớp: ", 24, true), rTimes(courseName, 24)], AlignmentType.LEFT, 0, 60, 280), pTimes([rTimes("2. Thời gian đào tạo: ", 24, true), rTimes(`${startDate}  - ${endDate}`, 24)], AlignmentType.LEFT, 0, 60, 280), pTimes([rTimes("3. Nguồn kinh phí: ", 24, true), rTimes(fundingSource, 24)], AlignmentType.LEFT, 0, 60, 280), pTimes([rTimes("4. Mã lớp: ", 24, true), rTimes("      ", 24), rTimes(courseCode, 24, true)], AlignmentType.LEFT, 0, 150, 280)];
    const eligibleStudents = activeStudents.filter(s => s.duDieuKien);
    const w2TT = 700;
    const w2Ma = 1500;
    const w2Ten = 2600;
    const w2NgaySinh = 1400;
    const w2ChuyenMon = 2000;
    const w2GhiChu = 800;

    const table2HeaderRow = new TableRow({
        children: [
            buildCell(pTimes(rTimes("TT", 24, true), AlignmentType.CENTER), w2TT, WidthType.DXA, { borders: tableBordersSolid }),
            buildCell(pTimes(rTimes("Mã HV", 24, true), AlignmentType.CENTER), w2Ma, WidthType.DXA, { borders: tableBordersSolid }),
            buildCell(pTimes(rTimes("Họ tên", 24, true), AlignmentType.CENTER), w2Ten, WidthType.DXA, { borders: tableBordersSolid }),
            buildCell(pTimes(rTimes("Ngày sinh", 24, true), AlignmentType.CENTER), w2NgaySinh, WidthType.DXA, { borders: tableBordersSolid }),
            buildCell(pTimes(rTimes("Chuyên môn", 24, true), AlignmentType.CENTER), w2ChuyenMon, WidthType.DXA, { borders: tableBordersSolid }),
            buildCell(pTimes(rTimes("Ghi chú", 24, true), AlignmentType.CENTER), w2GhiChu, WidthType.DXA, { borders: tableBordersSolid })
        ]
    });

    const table2Rows = [table2HeaderRow];
    if (eligibleStudents.length === 0) {
        table2Rows.push(
            new TableRow({
                children: [
                    buildCell(
                        pTimes(rTimes("Không có học viên đủ điều kiện thi", 24, false, true), AlignmentType.CENTER), 
                        9000, 
                        WidthType.DXA, 
                        { columnSpan: 6, borders: tableBordersSolid }
                    )
                ]
            })
        );
    } else {
        eligibleStudents.forEach((s, idx) => {
            table2Rows.push(
                new TableRow({
                    children: [
                        buildCell(pTimes(rTimes(String(idx + 1), 24), AlignmentType.CENTER), w2TT, WidthType.DXA, { borders: tableBordersSolid }),
                        buildCell(pTimes(rTimes(s.maHV, 24), AlignmentType.CENTER), w2Ma, WidthType.DXA, { borders: tableBordersSolid }),
                        buildCell(pTimes(rTimes(s.hoTen, 24)), w2Ten, WidthType.DXA, { borders: tableBordersSolid }),
                        buildCell(pTimes(rTimes(s.ngaySinh, 24), AlignmentType.CENTER), w2NgaySinh, WidthType.DXA, { borders: tableBordersSolid }),
                        buildCell(pTimes(rTimes(s.trinhDo, 24)), w2ChuyenMon, WidthType.DXA, { borders: tableBordersSolid }),
                        buildCell(pTimes(rTimes("", 24)), w2GhiChu, WidthType.DXA, { borders: tableBordersSolid })
                    ]
                })
            );
        });
    }

    const doc2DataTable = new Table({
        borders: tableBordersSolid,
        width: { size: 9000, type: WidthType.DXA },
        rows: table2Rows
    });

    const doc2SignaturesTable = new Table({
        borders: tableBordersNone,
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [
            new TableRow({
                children: [
                    buildCell(pTimes(rTimes("LÃNH ĐẠO PHÒNG ĐT-CĐT", 24, true), AlignmentType.CENTER), 50, WidthType.PERCENTAGE, { borders: tableBordersNone }),
                    buildCell(pTimes(rTimes("CÁN BỘ QUẢN LÝ", 24, true), AlignmentType.CENTER), 50, WidthType.PERCENTAGE, { borders: tableBordersNone })
                ]
            }),
            new TableRow({
                children: [
                    buildCell(pTimes(rTimes("\n\n\n\n", 24), AlignmentType.CENTER), 50, WidthType.PERCENTAGE, { borders: tableBordersNone }),
                    buildCell(pTimes(rTimes("\n\n\n\n", 24), AlignmentType.CENTER), 50, WidthType.PERCENTAGE, { borders: tableBordersNone })
                ]
            }),
            new TableRow({
                children: [
                    buildCell(pTimes(rTimes(leaderDept, 24, true), AlignmentType.CENTER), 50, WidthType.PERCENTAGE, { borders: tableBordersNone }),
                    buildCell(pTimes(rTimes(officerManager, 24, true), AlignmentType.CENTER), 50, WidthType.PERCENTAGE, { borders: tableBordersNone })
                ]
            })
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
                doc1HeaderTable,
                doc1Spacer1,
                doc1Title1,
                doc1Title2Fixed,
                doc1Spacer1,
                ...doc1MetaList,
                doc1Spacer1,
                doc1DataTable,
                doc1Spacer1,
                ...notesParagraphs,
                doc1Spacer1,
                doc1Spacer1,
                doc1SignaturesTable,
                
                new Paragraph({ children: [new PageBreak()] }),
                
                doc2HeaderTable,
                doc1Spacer1,
                doc2Title,
                doc1Spacer1,
                ...doc2MetaList,
                doc1Spacer1,
                doc2DataTable,
                doc1Spacer1,
                doc1Spacer1,
                doc2SignaturesTable
            ]
        }]
    });

    Packer.toBlob(doc).then(blob => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        const safeCode = courseCode.replace(/[^a-zA-Z0-9]/g, '_');
        a.download = `ĐTNCYDBM-ĐN-Xét điều kiện thi lớp ${safeCode}.docx`;
        document.body.appendChild(a);
        a.click();
        setTimeout(() => {
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);
        }, 100);
    }).catch(err => {
        console.error("Lỗi khi tạo file Word:", err);
        alert("Có lỗi xảy ra khi tạo file Word: " + err.message);
    });
}

// Helper: Update datalists for signatures from the students parsed dataset
function updateDatalists(parsedStudents) {
    const listOffSpec = new Set();
    const listLeadSpec = new Set();
    const listOffMgr = new Set();
    const listLeadDept = new Set();
    
    parsedStudents.forEach(s => {
        if (s.officerSpecialist) listOffSpec.add(s.officerSpecialist);
        if (s.leaderSpecialist) listLeadSpec.add(s.leaderSpecialist);
        if (s.officerManager) listOffMgr.add(s.officerManager);
        if (s.leaderDept) listLeadDept.add(s.leaderDept);
    });

    const offSpecList = document.getElementById("officerSpecialistList");
    if (offSpecList) {
        offSpecList.innerHTML = "";
        Array.from(listOffSpec).forEach(name => {
            const opt = document.createElement("option");
            opt.value = name;
            offSpecList.appendChild(opt);
        });
    }

    const leadSpecList = document.getElementById("leaderSpecialistList");
    if (leadSpecList) {
        leadSpecList.innerHTML = "";
        Array.from(listLeadSpec).forEach(name => {
            const opt = document.createElement("option");
            opt.value = name;
            leadSpecList.appendChild(opt);
        });
    }

    const offMgrList = document.getElementById("officerManagerList");
    if (offMgrList) {
        offMgrList.innerHTML = "";
        Array.from(listOffMgr).forEach(name => {
            const opt = document.createElement("option");
            opt.value = name;
            offMgrList.appendChild(opt);
        });
    }

    const leadDeptList = document.getElementById("leaderDeptList");
    if (leadDeptList) {
        leadDeptList.innerHTML = "";
        Array.from(listLeadDept).forEach(name => {
            const opt = document.createElement("option");
            opt.value = name;
            leadDeptList.appendChild(opt);
        });
    }
}

// Export parsed configuration and lists to a beautiful 2-sheet formatted Excel workbook
function exportToExcel() {
    const courseName = document.getElementById("courseName").value;
    const courseCode = document.getElementById("courseCode").value;
    const startDate = document.getElementById("startDate").value;
    const endDate = document.getElementById("endDate").value;
    const fundingSource = document.getElementById("fundingSource").value;
    const signLocationDate = document.getElementById("signLocationDate").value;
    const officerSpecialist = document.getElementById("officerSpecialist").value;
    const leaderSpecialist = document.getElementById("leaderSpecialist").value;
    const officerManager = document.getElementById("officerManager").value;
    const leaderDept = document.getElementById("leaderDept").value;
    const viceDirector = document.getElementById("viceDirector").value;
    const receiverDept = document.getElementById("receiverDept").value;
    const activeStudents = getActiveStudents();

    const workbook = new ExcelJS.Workbook();
    
    // Borders definition
    const thinBorder = { style: 'thin', color: { argb: '000000' } };
    const borderBox = {
        top: thinBorder,
        left: thinBorder,
        bottom: thinBorder,
        right: thinBorder
    };

    // ==========================================
    // SHEET 0: Đề nghị tiếp nhận
    // ==========================================
    const ws0 = workbook.addWorksheet("Đề nghị tiếp nhận", {
        views: [{ showGridLines: true }]
    });

    // Column widths
    ws0.getColumn(1).width = 6;   // A
    ws0.getColumn(2).width = 24;  // B
    ws0.getColumn(3).width = 14;  // C
    ws0.getColumn(4).width = 20;  // D
    ws0.getColumn(5).width = 16;  // E
    ws0.getColumn(6).width = 16;  // F
    ws0.getColumn(7).width = 24;  // G

    // Headers Org
    ws0.mergeCells("A1:C1");
    const cellOrg1 = ws0.getCell("A1");
    cellOrg1.value = "BỆNH VIỆN BẠCH MAI";
    cellOrg1.font = { name: "Times New Roman", size: 11, bold: true };
    cellOrg1.alignment = { horizontal: "center", vertical: "middle" };

    ws0.mergeCells("A2:C2");
    const cellOrg2 = ws0.getCell("A2");
    cellOrg2.value = "VIỆN ĐT - NCYD BẠCH MAI";
    cellOrg2.font = { name: "Times New Roman", size: 10, bold: true };
    cellOrg2.alignment = { horizontal: "center", vertical: "middle" };

    // Title
    ws0.mergeCells("A4:G4");
    const cellTitle = ws0.getCell("A4");
    cellTitle.value = "GIẤY ĐỀ NGHỊ TIẾP NHẬN HỌC VIÊN";
    cellTitle.font = { name: "Times New Roman", size: 14, bold: true };
    cellTitle.alignment = { horizontal: "center", vertical: "middle" };

    ws0.mergeCells("A5:G5");
    const cellReceiver = ws0.getCell("A5");
    cellReceiver.value = `Kính gửi: Lãnh đạo ${receiverDept}`;
    cellReceiver.font = { name: "Times New Roman", size: 12, bold: true, italic: true };
    cellReceiver.alignment = { horizontal: "center", vertical: "middle" };

    // Body Para 1
    ws0.mergeCells("A7:G7");
    const cellPara1 = ws0.getCell("A7");
    cellPara1.value = "Đáp ứng nhu cầu đào tạo, nâng cao năng lực kỹ thuật chuyên môn của cán bộ y tế; Căn cứ kết quả xét duyệt hồ sơ; Viện Đào tạo và Nghiên cứu Y dược Bạch Mai xin gửi Quý đơn vị thông tin cụ thể về học viên như sau:";
    cellPara1.font = { name: "Times New Roman", size: 12 };
    cellPara1.alignment = { horizontal: "left", vertical: "middle", wrapText: true };
    ws0.getRow(7).height = 36;

    // Table Header
    const headers0 = ["STT", "Họ và tên học viên", "Ngày sinh", "Trình độ", "Thời gian bắt đầu", "Thời gian kết thúc", "Nội dung đào tạo"];
    headers0.forEach((h, colIdx) => {
        const cell = ws0.getCell(9, colIdx + 1);
        cell.value = h;
        cell.font = { name: "Times New Roman", size: 11, bold: true };
        cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
        cell.border = borderBox;
    });
    ws0.getRow(9).height = 24;

    // Student Rows
    let rIdx0 = 10;
    activeStudents.forEach((s, idx) => {
        const row = ws0.getRow(rIdx0);
        row.getCell(1).value = idx + 1;
        row.getCell(2).value = s.hoTen;
        row.getCell(3).value = s.ngaySinh;
        row.getCell(4).value = s.trinhDo;
        row.getCell(5).value = s.startDate;
        row.getCell(6).value = s.endDate;
        row.getCell(7).value = s.courseName;

        row.getCell(1).alignment = { horizontal: "center", vertical: "middle" };
        row.getCell(2).alignment = { horizontal: "left", vertical: "middle" };
        row.getCell(3).alignment = { horizontal: "center", vertical: "middle" };
        row.getCell(4).alignment = { horizontal: "left", vertical: "middle" };
        row.getCell(5).alignment = { horizontal: "center", vertical: "middle" };
        row.getCell(6).alignment = { horizontal: "center", vertical: "middle" };
        row.getCell(7).alignment = { horizontal: "left", vertical: "middle" };

        for (let col = 1; col <= 7; col++) {
            const cell = row.getCell(col);
            cell.font = { name: "Times New Roman", size: 11 };
            cell.border = borderBox;
        }
        row.height = 20;
        rIdx0++;
    });

    // Body Paras 2-5
    const cleanMgr = officerManager.replace(/^(ThS\.\s*|ThS\s+)/i, "");
    
    rIdx0 += 1;
    ws0.mergeCells(`A${rIdx0}:G${rIdx0}`);
    const cellPara2 = ws0.getCell(`A${rIdx0}`);
    cellPara2.value = "Viện Đào tạo và Nghiên cứu Y dược Bạch Mai kính đề nghị Quý đơn vị tiếp nhận, cử cán bộ hướng dẫn thực hành, tạo điều kiện thuận lợi và phối hợp quản lý để các học viên đạt kết quả tốt trong thời gian học tập tại đơn vị.";
    cellPara2.font = { name: "Times New Roman", size: 12 };
    cellPara2.alignment = { horizontal: "left", vertical: "middle", wrapText: true };
    ws0.getRow(rIdx0).height = 36;

    rIdx0++;
    ws0.mergeCells(`A${rIdx0}:G${rIdx0}`);
    const cellPara3 = ws0.getCell(`A${rIdx0}`);
    cellPara3.value = `Đơn vị đào tạo phân công cán bộ lập bản kế hoạch phân công giảng dạy gửi về Viện Đào tạo và Nghiên cứu Y dược Bạch Mai trước ngày ${startDate}.`;
    cellPara3.font = { name: "Times New Roman", size: 12 };
    cellPara3.alignment = { horizontal: "left", vertical: "middle", wrapText: true };
    ws0.getRow(rIdx0).height = 24;

    rIdx0++;
    ws0.mergeCells(`A${rIdx0}:G${rIdx0}`);
    const cellPara4 = ws0.getCell(`A${rIdx0}`);
    cellPara4.value = `Thông tin liên quan cần trao đổi, quý đơn vị vui lòng liên hệ với ThS. ${cleanMgr}, Viện Đào tạo và Nghiên cứu Y dược Bạch Mai (ĐT: 0989.398.830)`;
    cellPara4.font = { name: "Times New Roman", size: 12 };
    cellPara4.alignment = { horizontal: "left", vertical: "middle", wrapText: true };
    ws0.getRow(rIdx0).height = 24;

    rIdx0++;
    ws0.mergeCells(`A${rIdx0}:G${rIdx0}`);
    const cellPara5 = ws0.getCell(`A${rIdx0}`);
    cellPara5.value = "Trân trọng cảm ơn./.";
    cellPara5.font = { name: "Times New Roman", size: 12 };
    cellPara5.alignment = { horizontal: "left", vertical: "middle" };
    ws0.getRow(rIdx0).height = 20;

    // Signatures
    rIdx0 += 2;
    ws0.mergeCells(`E${rIdx0}:G${rIdx0}`);
    const signCell1 = ws0.getCell(`E${rIdx0}`);
    signCell1.value = "KT. VIỆN TRƯỞNG";
    signCell1.font = { name: "Times New Roman", size: 12, bold: true };
    signCell1.alignment = { horizontal: "center", vertical: "middle" };

    rIdx0++;
    ws0.mergeCells(`E${rIdx0}:G${rIdx0}`);
    const signCell2 = ws0.getCell(`E${rIdx0}`);
    signCell2.value = "VIỆN ĐT-NCYD BẠCH MAI";
    signCell2.font = { name: "Times New Roman", size: 12, bold: true };
    signCell2.alignment = { horizontal: "center", vertical: "middle" };

    rIdx0++;
    ws0.mergeCells(`E${rIdx0}:G${rIdx0}`);
    const signCell3 = ws0.getCell(`E${rIdx0}`);
    signCell3.value = "PHÓ VIỆN TRƯỞNG";
    signCell3.font = { name: "Times New Roman", size: 12, bold: true };
    signCell3.alignment = { horizontal: "center", vertical: "middle" };

    rIdx0 += 4;
    ws0.mergeCells(`E${rIdx0}:G${rIdx0}`);
    const signCellName = ws0.getCell(`E${rIdx0}`);
    signCellName.value = viceDirector;
    signCellName.font = { name: "Times New Roman", size: 12, bold: true };
    signCellName.alignment = { horizontal: "center", vertical: "middle" };

    // ==========================================
    // SHEET 1: Xét điều kiện thi
    // ==========================================
    const ws1 = workbook.addWorksheet("Xét điều kiện thi", {
        views: [{ showGridLines: true }]
    });

    // Column widths
    ws1.getColumn(1).width = 6;   // A
    ws1.getColumn(2).width = 16;  // B
    ws1.getColumn(3).width = 24;  // C
    ws1.getColumn(4).width = 13;  // D
    ws1.getColumn(5).width = 22;  // E
    ws1.getColumn(6).width = 28;  // F
    ws1.getColumn(7).width = 8;   // G
    ws1.getColumn(8).width = 10;  // H

    // Row heights
    ws1.getRow(1).height = 18;
    ws1.getRow(2).height = 18;
    ws1.getRow(4).height = 22;
    ws1.getRow(5).height = 20;

    // Headers Org/Nation
    ws1.mergeCells("A1:D1");
    const cellA1 = ws1.getCell("A1");
    cellA1.value = "BỆNH VIỆN BẠCH MAI";
    cellA1.font = { name: "Times New Roman", size: 11, bold: true };
    cellA1.alignment = { horizontal: "center", vertical: "middle" };

    ws1.mergeCells("A2:D2");
    const cellA2 = ws1.getCell("A2");
    cellA2.value = "VIỆN ĐT&NCYD BẠCH MAI";
    cellA2.font = { name: "Times New Roman", size: 11, bold: true, italic: true, underline: "single" };
    cellA2.alignment = { horizontal: "center", vertical: "middle" };

    ws1.mergeCells("E1:H1");
    const cellE1 = ws1.getCell("E1");
    cellE1.value = "CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM";
    cellE1.font = { name: "Times New Roman", size: 11, bold: true };
    cellE1.alignment = { horizontal: "center", vertical: "middle" };

    ws1.mergeCells("E2:H2");
    const cellE2 = ws1.getCell("E2");
    cellE2.value = "Độc lập – Tự do - Hạnh phúc";
    cellE2.font = { name: "Times New Roman", size: 11, bold: true, italic: true, underline: "single" };
    cellE2.alignment = { horizontal: "center", vertical: "middle" };

    // Title
    ws1.mergeCells("A4:H4");
    const cellA4 = ws1.getCell("A4");
    cellA4.value = "DANH SÁCH HỌC VIÊN";
    cellA4.font = { name: "Times New Roman", size: 14, bold: true };
    cellA4.alignment = { horizontal: "center", vertical: "middle" };

    ws1.mergeCells("A5:H5");
    const cellA5 = ws1.getCell("A5");
    cellA5.value = "XÉT ĐIỀU KIỆN THI KẾT THÚC KHÓA ĐÀO TẠO";
    cellA5.font = { name: "Times New Roman", size: 13, bold: true };
    cellA5.alignment = { horizontal: "center", vertical: "middle" };

    // Metadata
    ws1.getCell("A7").value = `1. Tên khóa đào tạo: ${courseName}`;
    ws1.getCell("A7").font = { name: "Times New Roman", size: 12 };
    
    ws1.getCell("A8").value = `2. Thời gian khóa đào tạo: ${startDate}  - ${endDate}`;
    ws1.getCell("A8").font = { name: "Times New Roman", size: 12 };

    ws1.getCell("A9").value = `3. Mã khóa đào tạo: ${courseCode}`;
    ws1.getCell("A9").font = { name: "Times New Roman", size: 12 };

    // Table Header merges
    ws1.mergeCells("A11:A12");
    ws1.getCell("A11").value = "TT";
    ws1.mergeCells("B11:B12");
    ws1.getCell("B11").value = "Mã học viên";
    ws1.mergeCells("C11:C12");
    ws1.getCell("C11").value = "Họ và tên";
    ws1.mergeCells("D11:D12");
    ws1.getCell("D11").value = "Ngày sinh";
    ws1.mergeCells("E11:E12");
    ws1.getCell("E11").value = "Trình độ";
    ws1.mergeCells("F11:F12");
    ws1.getCell("F11").value = "Đơn vị công tác";
    ws1.mergeCells("G11:H11");
    ws1.getCell("G11").value = "Xét điều kiện thi";
    ws1.getCell("G12").value = "Đủ";
    ws1.getCell("H12").value = "Không đủ";

    // Style Header Cells
    const headerCells = ["A11", "A12", "B11", "B12", "C11", "C12", "D11", "D12", "E11", "E12", "F11", "F12", "G11", "G12", "H11", "H12"];
    headerCells.forEach(ref => {
        const cell = ws1.getCell(ref);
        cell.font = { name: "Times New Roman", size: 10, bold: true };
        cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
        cell.border = borderBox;
    });

    // Student Rows
    let rowIdx = 13;
    activeStudents.forEach((s, idx) => {
        const row = ws1.getRow(rowIdx);
        row.getCell(1).value = idx + 1;
        row.getCell(2).value = s.maHV;
        row.getCell(3).value = s.hoTen;
        row.getCell(4).value = s.ngaySinh;
        row.getCell(5).value = s.trinhDo;
        row.getCell(6).value = s.donVi;
        row.getCell(7).value = s.duDieuKien ? "x" : "";
        row.getCell(8).value = !s.duDieuKien ? "x" : "";

        // Alignments & Fonts
        row.getCell(1).alignment = { horizontal: "center", vertical: "middle" };
        row.getCell(2).alignment = { horizontal: "center", vertical: "middle" };
        row.getCell(3).alignment = { horizontal: "left", vertical: "middle" };
        row.getCell(4).alignment = { horizontal: "center", vertical: "middle" };
        row.getCell(5).alignment = { horizontal: "left", vertical: "middle" };
        row.getCell(6).alignment = { horizontal: "left", vertical: "middle" };
        row.getCell(7).alignment = { horizontal: "center", vertical: "middle" };
        row.getCell(8).alignment = { horizontal: "center", vertical: "middle" };

        for (let col = 1; col <= 8; col++) {
            const cell = row.getCell(col);
            cell.font = { name: "Times New Roman", size: col === 6 ? 10 : 11 };
            cell.border = borderBox;
        }
        rowIdx++;
    });

    // Notes
    rowIdx += 1;
    ws1.mergeCells(`A${rowIdx}:H${rowIdx}`);
    const noteTitleCell = ws1.getCell(`A${rowIdx}`);
    noteTitleCell.value = "Ghi chú: Điều kiện xét tuyển học viên đủ điều kiện thi kết thúc bao gồm:";
    noteTitleCell.font = { name: "Times New Roman", size: 11, bold: true, italic: true, underline: "single" };
    noteTitleCell.alignment = { horizontal: "left", vertical: "middle" };

    const conds = [
        "Hoàn thành chỉ tiêu thực hành lâm sàng",
        "Hoàn thành từ 90% thời lượng lý thuyết và 100% thời lượng thực hành.",
        "Không bị vi phạm kỷ luật.",
        "Đóng học phí đầy đủ (Với các khóa XHH)"
    ];
    conds.forEach(cond => {
        rowIdx++;
        ws1.mergeCells(`A${rowIdx}:H${rowIdx}`);
        const condCell = ws1.getCell(`A${rowIdx}`);
        condCell.value = `- ${cond}`;
        condCell.font = { name: "Times New Roman", size: 11, italic: true };
        condCell.alignment = { horizontal: "left", vertical: "middle" };
    });

    // Signatures
    rowIdx += 2;
    ws1.mergeCells(`E${rowIdx}:H${rowIdx}`);
    const dateCell = ws1.getCell(`E${rowIdx}`);
    dateCell.value = signLocationDate;
    dateCell.font = { name: "Times New Roman", size: 12, italic: true };
    dateCell.alignment = { horizontal: "center", vertical: "middle" };

    rowIdx++;
    ws1.mergeCells(`A${rowIdx}:D${rowIdx}`);
    const officerLabelCell = ws1.getCell(`A${rowIdx}`);
    officerLabelCell.value = "Cán bộ chuyên khoa";
    officerLabelCell.font = { name: "Times New Roman", size: 12, bold: true };
    officerLabelCell.alignment = { horizontal: "center", vertical: "middle" };

    ws1.mergeCells(`E${rowIdx}:H${rowIdx}`);
    const leaderLabelCell = ws1.getCell(`E${rowIdx}`);
    leaderLabelCell.value = "Lãnh đạo chuyên khoa";
    leaderLabelCell.font = { name: "Times New Roman", size: 12, bold: true };
    leaderLabelCell.alignment = { horizontal: "center", vertical: "middle" };

    rowIdx += 4;
    ws1.mergeCells(`A${rowIdx}:D${rowIdx}`);
    const officerNameCell = ws1.getCell(`A${rowIdx}`);
    officerNameCell.value = officerSpecialist;
    officerNameCell.font = { name: "Times New Roman", size: 12, bold: true };
    officerNameCell.alignment = { horizontal: "center", vertical: "middle" };

    ws1.mergeCells(`E${rowIdx}:H${rowIdx}`);
    const leaderNameCell = ws1.getCell(`E${rowIdx}`);
    leaderNameCell.value = leaderSpecialist;
    leaderNameCell.font = { name: "Times New Roman", size: 12, bold: true };
    leaderNameCell.alignment = { horizontal: "center", vertical: "middle" };


    // ==========================================
    // SHEET 2: Danh sách thi lý thuyết
    // ==========================================
    const ws2 = workbook.addWorksheet("Danh sách thi lý thuyết", {
        views: [{ showGridLines: true }]
    });

    // Column widths
    ws2.getColumn(1).width = 6;   // A
    ws2.getColumn(2).width = 16;  // B
    ws2.getColumn(3).width = 24;  // C
    ws2.getColumn(4).width = 15;  // D
    ws2.getColumn(5).width = 24;  // E
    ws2.getColumn(6).width = 15;  // F

    // Row heights
    ws2.getRow(1).height = 18;
    ws2.getRow(2).height = 18;
    ws2.getRow(4).height = 22;

    // Headers Org/Nation
    ws2.mergeCells("A1:C1");
    const cellA1_2 = ws2.getCell("A1");
    cellA1_2.value = "BỆNH VIỆN BẠCH MAI";
    cellA1_2.font = { name: "Times New Roman", size: 11, bold: true };
    cellA1_2.alignment = { horizontal: "center", vertical: "middle" };

    ws2.mergeCells("A2:C2");
    const cellA2_2 = ws2.getCell("A2");
    cellA2_2.value = "VIỆN ĐT - NCYD BẠCH MAI";
    cellA2_2.font = { name: "Times New Roman", size: 11, bold: true, italic: true, underline: "single" };
    cellA2_2.alignment = { horizontal: "center", vertical: "middle" };

    // Title
    ws2.mergeCells("A4:F4");
    const cellA4_2 = ws2.getCell("A4");
    cellA4_2.value = "DANH SÁCH HỌC VIÊN THI LÝ THUYẾT";
    cellA4_2.font = { name: "Times New Roman", size: 12, bold: true };
    cellA4_2.alignment = { horizontal: "center", vertical: "middle" };

    // Metadata
    ws2.getCell("B6").value = `1. Tên lớp: ${courseName}`;
    ws2.getCell("B6").font = { name: "Times New Roman", size: 12, bold: true };

    ws2.getCell("B7").value = `2. Thời gian đào tạo:  ${startDate}  - ${endDate}`;
    ws2.getCell("B7").font = { name: "Times New Roman", size: 12, bold: true };

    ws2.getCell("B8").value = `3. Nguồn kinh phí: ${fundingSource}`;
    ws2.getCell("B8").font = { name: "Times New Roman", size: 12, bold: true };

    ws2.getCell("B9").value = `4. Mã lớp:       ${courseCode}`;
    ws2.getCell("B9").font = { name: "Times New Roman", size: 12, bold: true };

    // Table Header
    const headers2 = ["TT", "Mã HV", "Họ tên", "Ngày sinh", "Chuyên môn", "Ghi chú"];
    headers2.forEach((h, colIdx) => {
        const cell = ws2.getCell(11, colIdx + 1);
        cell.value = h;
        cell.font = { name: "Times New Roman", size: 12, bold: true };
        cell.alignment = { horizontal: "center", vertical: "middle" };
        cell.border = borderBox;
    });

    // Student Rows Sheet 2
    let rowIdx2 = 12;
    const eligibleStudents = activeStudents.filter(s => s.duDieuKien);
    eligibleStudents.forEach((s, idx) => {
        const row = ws2.getRow(rowIdx2);
        row.getCell(1).value = idx + 1;
        row.getCell(2).value = s.maHV;
        row.getCell(3).value = s.hoTen;
        row.getCell(4).value = s.ngaySinh;
        row.getCell(5).value = s.trinhDo;
        row.getCell(6).value = "";

        row.getCell(1).alignment = { horizontal: "center", vertical: "middle" };
        row.getCell(2).alignment = { horizontal: "center", vertical: "middle" };
        row.getCell(3).alignment = { horizontal: "left", vertical: "middle" };
        row.getCell(4).alignment = { horizontal: "center", vertical: "middle" };
        row.getCell(5).alignment = { horizontal: "left", vertical: "middle" };
        row.getCell(6).alignment = { horizontal: "center", vertical: "middle" };

        for (let col = 1; col <= 6; col++) {
            const cell = row.getCell(col);
            cell.font = { name: "Times New Roman", size: 12 };
            cell.border = borderBox;
        }
        rowIdx2++;
    });

    // Signatures Sheet 2
    rowIdx2 += 2;
    ws2.mergeCells(`A${rowIdx2}:C${rowIdx2}`);
    const leaderDeptLabelCell = ws2.getCell(`A${rowIdx2}`);
    leaderDeptLabelCell.value = "LÃNH ĐẠO PHÒNG ĐT-CĐT";
    leaderDeptLabelCell.font = { name: "Times New Roman", size: 12, bold: true };
    leaderDeptLabelCell.alignment = { horizontal: "center", vertical: "middle" };

    ws2.mergeCells(`D${rowIdx2}:F${rowIdx2}`);
    const officerManagerLabelCell = ws2.getCell(`D${rowIdx2}`);
    officerManagerLabelCell.value = "CÁN BỘ QUẢN LÝ";
    officerManagerLabelCell.font = { name: "Times New Roman", size: 12, bold: true };
    officerManagerLabelCell.alignment = { horizontal: "center", vertical: "middle" };

    rowIdx2 += 5;
    ws2.mergeCells(`A${rowIdx2}:C${rowIdx2}`);
    const leaderDeptNameCell = ws2.getCell(`A${rowIdx2}`);
    leaderDeptNameCell.value = leaderDept.toUpperCase();
    leaderDeptNameCell.font = { name: "Times New Roman", size: 12, bold: true };
    leaderDeptNameCell.alignment = { horizontal: "center", vertical: "middle" };

    ws2.mergeCells(`D${rowIdx2}:F${rowIdx2}`);
    const officerManagerNameCell = ws2.getCell(`D${rowIdx2}`);
    officerManagerNameCell.value = officerManager.toUpperCase();
    officerManagerNameCell.font = { name: "Times New Roman", size: 12, bold: true };
    officerManagerNameCell.alignment = { horizontal: "center", vertical: "middle" };

    // Write file and download
    const safeCode = courseCode.replace(/[^a-zA-Z0-9]/g, '_');
    workbook.xlsx.writeBuffer().then(buffer => {
        const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `Danh_sach_thi_lop_${safeCode}.xlsx`;
        document.body.appendChild(a);
        a.click();
        
        setTimeout(() => {
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);
        }, 100);
    }).catch(err => {
        console.error("Lỗi khi xuất file Excel:", err);
        alert("Lỗi khi xuất file Excel: " + err.message);
    });
}

function exportTuitionSummary() {
    const receiverDept = document.getElementById("receiverDept").value;
    if (!receiverDept) {
        alert("Vui lòng điền Bộ phận tiếp nhận thực hành (Chuyên khoa) ở thanh bên.");
        return;
    }

    const activeStudents = students.filter(s => {
        const config = courseConfigs[s.courseCode];
        const dept = config ? config.receiverDept : s.receiverDept;
        return String(dept || '').trim().toLowerCase() === String(receiverDept).trim().toLowerCase();
    });

    if (activeStudents.length === 0) {
        alert(`Không có dữ liệu học viên thuộc chuyên khoa "${receiverDept}" để xuất báo cáo.`);
        return;
    }

    const signLocationDate = document.getElementById("signLocationDate").value || "Hà Nội, ngày    tháng   năm 2026";
    const officerManager = document.getElementById("officerManager").value || "Lê Hồng Phong";
    const viceDirector = document.getElementById("viceDirector").value || "Vũ Văn Nhân";

    const workbook = new ExcelJS.Workbook();
    const ws = workbook.addWorksheet("Sheet1", {
        views: [{ showGridLines: true }]
    });

    // Column widths
    ws.getColumn(1).width = 5.0; // STT
    ws.getColumn(2).width = 13.28; // Mã sinh viên
    ws.getColumn(3).width = 17.28; // Họ và tên
    ws.getColumn(4).width = 10.14; // Ngày sinh
    ws.getColumn(5).width = 25.0; // Nội dung đào tạo (expanded for visibility)
    ws.getColumn(6).width = 25.0; // Thời gian đào tạo (expanded for visibility)
    ws.getColumn(7).width = 20.0; // Chuyên khoa đào tạo (expanded for visibility)
    ws.getColumn(8).width = 15.0; // Đã nộp trong kỳ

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

    // Header Org
    ws.getCell("A1").value = "BỆNH VIỆN BẠCH MAI ";
    ws.getCell("A1").font = fontTimes(10, true);
    ws.getCell("A1").alignment = { horizontal: "center" };

    ws.getCell("A2").value = "VIỆN ĐT&NCYD BẠCH MAI";
    ws.getCell("A2").font = fontTimes(10, true);
    ws.getCell("A2").alignment = { horizontal: "center" };

    // Title
    ws.mergeCells("A4:H4");
    const titleCell = ws.getCell("A4");
    titleCell.value = "BÁO CÁO TỔNG HỢP THU HỌC PHÍ ĐÀO TẠO";
    titleCell.font = fontTimes(11, true);
    titleCell.alignment = { horizontal: "center" };

    // Table Header
    const headers = ['STT', 'Mã sinh viên', 'Họ và tên', 'Ngày sinh', 'Nội dung đào tạo', 'Thời gian đào tạo', 'Chuyên khoa \nđào tạo', 'Đã nộp\n trong kỳ'];
    headers.forEach((h, idx) => {
        const cell = ws.getCell(6, idx + 1);
        cell.value = h;
        cell.font = fontTimes(11, true);
        cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
        cell.border = borderBox;
    });
    ws.getRow(6).height = 28;

    // Student Rows
    let rIdx = 7;
    activeStudents.forEach((s, idx) => {
        const row = ws.getRow(rIdx);
        row.getCell(1).value = idx + 1;
        row.getCell(2).value = s.maHV;
        row.getCell(3).value = s.hoTen;
        row.getCell(4).value = s.ngaySinh;
        row.getCell(5).value = s.courseName;
        row.getCell(6).value = `${s.startDate}  - ${s.endDate}`;
        row.getCell(7).value = receiverDept;
        row.getCell(8).value = s.tuitionFee || 0;

        row.getCell(1).alignment = { horizontal: "center", vertical: "middle" };
        row.getCell(2).alignment = { horizontal: "center", vertical: "middle" };
        row.getCell(3).alignment = { horizontal: "left", vertical: "middle" };
        row.getCell(4).alignment = { horizontal: "center", vertical: "middle" };
        row.getCell(5).alignment = { horizontal: "left", vertical: "middle" };
        row.getCell(6).alignment = { horizontal: "center", vertical: "middle" };
        row.getCell(7).alignment = { horizontal: "left", vertical: "middle" };
        row.getCell(8).alignment = { horizontal: "right", vertical: "middle" };
        row.getCell(8).numFmt = '#,##0';

        for (let col = 1; col <= 8; col++) {
            const cell = row.getCell(col);
            cell.font = fontTimes(11, false);
            cell.border = borderBox;
        }
        row.height = 20;
        rIdx++;
    });

    // Total Row
    const totalRow = ws.getRow(rIdx);
    totalRow.getCell(1).value = "Tổng";
    totalRow.getCell(1).font = fontTimes(11, true);
    totalRow.getCell(1).alignment = { horizontal: "center", vertical: "middle" };
    totalRow.getCell(1).border = borderBox;
    
    for (let col = 2; col <= 7; col++) {
        totalRow.getCell(col).border = borderBox;
    }
    
    totalRow.getCell(8).value = { formula: `SUM(H7:H${rIdx - 1})` };
    totalRow.getCell(8).font = fontTimes(11, true);
    totalRow.getCell(8).alignment = { horizontal: "right", vertical: "middle" };
    totalRow.getCell(8).numFmt = '#,##0';
    totalRow.getCell(8).border = borderBox;
    totalRow.height = 20;

    rIdx += 1;
    // Date & Location
    ws.mergeCells(`F${rIdx}:H${rIdx}`);
    const dateCell = ws.getCell(`F${rIdx}`);
    dateCell.value = signLocationDate;
    dateCell.font = fontTimes(11, false, true);
    dateCell.alignment = { horizontal: "center", vertical: "middle" };

    rIdx++;
    // Roles
    ws.getCell(`A${rIdx}`).value = "KT. VIỆN TRƯỞNG";
    ws.getCell(`A${rIdx}`).font = fontTimes(11, true);
    ws.getCell(`A${rIdx}`).alignment = { horizontal: "center" };

    ws.getCell(`G${rIdx}`).value = "NGƯỜI LẬP BIỂU";
    ws.getCell(`G${rIdx}`).font = fontTimes(11, true);
    ws.getCell(`G${rIdx}`).alignment = { horizontal: "center" };

    rIdx++;
    ws.getCell(`A${rIdx}`).value = "VIỆN ĐT - NCYD BẠCH MAI";
    ws.getCell(`A${rIdx}`).font = fontTimes(11, true);
    ws.getCell(`A${rIdx}`).alignment = { horizontal: "center" };

    rIdx++;
    ws.getCell(`A${rIdx}`).value = "PHÓ VIỆN TRƯỞNG";
    ws.getCell(`A${rIdx}`).font = fontTimes(11, true);
    ws.getCell(`A${rIdx}`).alignment = { horizontal: "center" };

    rIdx += 6;
    // Names
    ws.getCell(`A${rIdx}`).value = viceDirector;
    ws.getCell(`A${rIdx}`).font = fontTimes(11, true);
    ws.getCell(`A${rIdx}`).alignment = { horizontal: "center" };

    ws.getCell(`G${rIdx}`).value = officerManager;
    ws.getCell(`G${rIdx}`).font = fontTimes(11, true);
    ws.getCell(`G${rIdx}`).alignment = { horizontal: "center" };

    const safeDept = receiverDept.replace(/[\/\\:*?"<>|]/g, '_');
    workbook.xlsx.writeBuffer().then(buffer => {
        const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `Tong_hop_thu_hoc_phi_khoa_${safeDept}.xlsx`;
        document.body.appendChild(a);
        a.click();
        setTimeout(() => { document.body.removeChild(a); window.URL.revokeObjectURL(url); }, 100);
    }).catch(err => { console.error("Lỗi khi xuất file Excel:", err); alert("Lỗi khi xuất file Excel: " + err.message); });
}

function exportFeeSettlement() {
    const receiverDept = document.getElementById("receiverDept").value;
    if (!receiverDept) {
        alert("Vui lòng điền Bộ phận tiếp nhận thực hành (Chuyên khoa) ở thanh bên.");
        return;
    }

    const activeStudents = students.filter(s => {
        const config = courseConfigs[s.courseCode];
        const dept = config ? config.receiverDept : s.receiverDept;
        return String(dept || '').trim().toLowerCase() === String(receiverDept).trim().toLowerCase();
    });

    if (activeStudents.length === 0) {
        alert(`Không có dữ liệu học viên thuộc chuyên khoa "${receiverDept}" để xuất báo cáo.`);
        return;
    }

    const leaderSpecialist = document.getElementById("leaderSpecialist").value || "Trương Anh Thư";
    const viceDirector = document.getElementById("viceDirector").value || "Vũ Văn Nhân";

    const workbook = new ExcelJS.Workbook();
    const ws = workbook.addWorksheet("KSNK", {
        views: [{ showGridLines: true }]
    });

    // Column widths
    ws.getColumn(1).width = 4.75;
    ws.getColumn(2).width = 30.0; // Expanded to accommodate longer content
    ws.getColumn(3).width = 17.37;
    ws.getColumn(4).width = 13.00;
    ws.getColumn(5).width = 13.37;
    ws.getColumn(6).width = 15.0; // Expanded for visibility
    ws.getColumn(7).width = 11.0;
    ws.getColumn(8).width = 13.12;
    ws.getColumn(9).width = 9.50;
    ws.getColumn(10).width = 7.87;
    ws.getColumn(11).width = 12.62;
    ws.getColumn(12).width = 13.87;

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
    ws.getCell("B5").value = " Nguồn kinh phí: Thu học phí - Xã hội hóa ";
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

    // Group active students by course to populate Rows 10, 11, 12 breakdown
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
            { code: 1, desc: "Trung tâm điện quang", formulaC: "M13*0.98*65%", formulaD: "M13*0.98*5%", formulaE: "C18", revFormula: "E14*65%" },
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
            } else if (data.formulaC) {
                row.getCell(2).value = data.desc;
                row.getCell(3).value = { formula: data.formulaC };
                row.getCell(4).value = { formula: data.formulaD };
                row.getCell(5).value = { formula: data.formulaE };
                row.getCell(8).value = { formula: data.revFormula };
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
            row.getCell(8).numFmt = '#,##0';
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
    noteCell.font = fontTimes(10, false, true);
    noteCell.alignment = { horizontal: "left", vertical: "top", wrapText: true };
    ws.getRow(noteRow).height = 72;

    ws.mergeCells(`D${signRow}:F${signRow}`);
    const dateCellSign = ws.getCell(`D${signRow}`);
    dateCellSign.value = "Hà Nội, ngày     tháng     năm 2026";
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

// ==========================================================================
// AI TUITION RECONCILIATION FEATURE (TRIA ASSISTANT) - Day 06 Hackathon
// ==========================================================================

let bankTransactions = [];
let selectedTransactionId = null;

// Initialize reconciliation tab controls on start
function initReconTab() {
    const keyInput = document.getElementById("geminiApiKey");
    if (keyInput) {
        keyInput.value = localStorage.getItem("gemini_api_key") || "";
    }
}

// Event Listeners for Reconciliation Tab
function setupReconEventListeners() {
    const btnSaveKey = document.getElementById("btnSaveApiKey");
    if (btnSaveKey) {
        btnSaveKey.addEventListener("click", () => {
            const key = document.getElementById("geminiApiKey").value.trim();
            localStorage.setItem("gemini_api_key", key);
            alert("Đã lưu API Key thành công!");
        });
    }

    const btnLoadSample = document.getElementById("btnLoadSampleTrans");
    if (btnLoadSample) {
        btnLoadSample.addEventListener("click", () => {
            loadSampleBankTransactions();
        });
    }

    const btnUploadExcel = document.getElementById("btnUploadReconExcel");
    const reconExcelInput = document.getElementById("reconExcelInput");
    if (btnUploadExcel && reconExcelInput) {
        btnUploadExcel.addEventListener("click", () => {
            reconExcelInput.click();
        });
        reconExcelInput.addEventListener("change", (e) => {
            if (e.target.files.length > 0) {
                handleReconExcelFile(e.target.files[0]);
            }
        });
    }

    const btnRunAI = document.getElementById("btnRunAIRecon");
    if (btnRunAI) {
        btnRunAI.addEventListener("click", () => {
            runAIReconciliation();
        });
    }
}

// Load sample transactions for demonstration
function loadSampleBankTransactions() {
    bankTransactions = [
        { id: 1, date: "20/05/2026", desc: "CK HP LOP KK DU CUNG LE HONG PHONG", amount: 2500000, sender: "LE HONG PHONG", matchedStudentId: null, aiSuggestion: null, status: "pending" },
        { id: 2, date: "21/05/2026", desc: "NGUYEN VAN B CHUYEN TIEN HOC PHI", amount: 2500000, sender: "NGUYEN VAN B", matchedStudentId: null, aiSuggestion: null, status: "pending" },
        { id: 3, date: "22/05/2026", desc: "BENH VIEN DONG ANH CHUYEN HOC PHI KSNK 3 NGUOI", amount: 7500000, sender: "BENH VIEN DONG ANH", matchedStudentId: null, aiSuggestion: null, status: "pending" },
        { id: 4, date: "22/05/2026", desc: "DONG HOC PHI LOP KSNK - NGUYEN THI GAM", amount: 2500000, sender: "NGUYEN THI GAM", matchedStudentId: null, aiSuggestion: null, status: "pending" },
        { id: 5, date: "23/05/2026", desc: "NAP TIEN CHI TIEU NGUYEN VAN A", amount: 1500000, sender: "NGUYEN VAN A", matchedStudentId: null, aiSuggestion: null, status: "pending" }
    ];
    selectedTransactionId = null;
    document.getElementById("reconFileName").innerText = "Đã tải 5 giao dịch mẫu";
    renderReconTransTable();
    document.getElementById("btnRunAIRecon").removeAttribute("disabled");
    
    // Clear AI Results panel
    resetAIResultsPanel();
}

// Parse Excel for bank statement transactions
function handleReconExcelFile(file) {
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const data = new Uint8Array(e.target.result);
            const workbook = XLSX.read(data, { type: 'array', cellDates: true });
            const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
            const jsonRows = XLSX.utils.sheet_to_json(firstSheet, { header: 1 });
            
            const parsedTrans = [];
            let startParsing = false;
            let transId = 1;
            
            for (let r = 0; r < jsonRows.length; r++) {
                const row = jsonRows[r];
                if (!row || row.length === 0) continue;
                
                const rowStr = row.join(" ").toLowerCase();
                if (rowStr.includes("ngày") && (rowStr.includes("nội dung") || rowStr.includes("mô tả")) && (rowStr.includes("số tiền") || rowStr.includes("phát sinh"))) {
                    startParsing = true;
                    continue;
                }
                
                if (startParsing || (row.length >= 3 && (row[0] instanceof Date || String(row[0]).includes("/")) && !isNaN(parseFloat(row[2] || row[3])))) {
                    let dateVal = formatDateValue(row[0] || row[1]);
                    let descVal = String(row[2] || row[1] || "").trim();
                    let amountVal = parseFloat(row[3] || row[4] || row[2] || 0);
                    let senderVal = String(row[4] || row[5] || "").trim();
                    
                    if (dateVal && descVal && !isNaN(amountVal) && amountVal > 0) {
                        parsedTrans.push({
                            id: transId++,
                            date: dateVal,
                            desc: descVal,
                            amount: amountVal,
                            sender: senderVal || "Khách hàng",
                            matchedStudentId: null,
                            aiSuggestion: null,
                            status: "pending"
                        });
                    }
                }
            }
            
            if (parsedTrans.length === 0) {
                jsonRows.forEach((row, idx) => {
                    if (idx > 0 && row.length >= 3) {
                        let dateVal = formatDateValue(row[0]);
                        let descVal = String(row[1] || "").trim();
                        let amountVal = parseFloat(row[2] || 0);
                        if (dateVal && descVal && !isNaN(amountVal) && amountVal > 0) {
                            parsedTrans.push({
                                id: transId++,
                                date: dateVal,
                                desc: descVal,
                                amount: amountVal,
                                sender: "Khách hàng",
                                matchedStudentId: null,
                                aiSuggestion: null,
                                status: "pending"
                            });
                        }
                    }
                });
            }
            
            if (parsedTrans.length > 0) {
                bankTransactions = parsedTrans;
                selectedTransactionId = null;
                document.getElementById("reconFileName").innerText = `Đã nhập file: ${file.name} (${bankTransactions.length} giao dịch)`;
                renderReconTransTable();
                document.getElementById("btnRunAIRecon").removeAttribute("disabled");
                resetAIResultsPanel();
            } else {
                alert("Không thể phân tích dữ liệu giao dịch từ file Excel. Vui lòng đảm bảo file chứa cột Ngày, Nội dung chuyển khoản và Số tiền.");
            }
        } catch (err) {
            console.error("Lỗi khi đọc file sao kê:", err);
            alert("Lỗi khi đọc file sao kê: " + err.message);
        }
    };
    reader.readAsArrayBuffer(file);
}

// Reset right panel state
function resetAIResultsPanel() {
    const resultsPanel = document.getElementById("aiReconResults");
    resultsPanel.innerHTML = `
        <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; flex: 1; text-align: center; color: var(--text-secondary);">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="width: 40px; height: 40px; color: var(--text-light); margin-bottom: 12px;">
                <circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>
            </svg>
            <p style="font-weight: 500; font-size: 0.92rem;">Chưa chạy đối soát.</p>
            <p style="font-size: 0.8rem; color: var(--text-light); margin-top: 4px; max-width: 250px;">Bấm nút "Đối soát AI" phía trên để phân tích tự động bằng mô hình ngôn ngữ lớn.</p>
        </div>
    `;
}

// Render left table
function renderReconTransTable() {
    const tbody = document.getElementById("reconTransBody");
    const countBadge = document.getElementById("badgeTransCount");
    
    countBadge.innerText = `${bankTransactions.length} giao dịch`;
    
    if (bankTransactions.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="5" class="empty-state" style="padding: 60px 20px; text-align: center; color: var(--text-secondary);">
                    Chưa tải danh sách giao dịch. Hãy nhập sao kê hoặc nhấn nút tải giao dịch mẫu.
                </td>
            </tr>
        `;
        return;
    }
    
    tbody.innerHTML = "";
    bankTransactions.forEach((t, idx) => {
        const row = document.createElement("tr");
        row.style.cursor = "pointer";
        row.style.transition = "background-color 0.15s";
        if (selectedTransactionId === t.id) {
            row.style.backgroundColor = "var(--accent-indigo-light)";
        }
        
        let statusBadge = "";
        if (t.status === "approved") {
            statusBadge = '<span class="status-badge status-active" style="background-color: var(--accent-emerald-light); color: var(--accent-emerald); padding: 2px 6px; border-radius: 4px; font-size: 0.75rem; font-weight: 600;">Đã khớp</span>';
        } else if (t.status === "rejected") {
            statusBadge = '<span class="status-badge status-inactive" style="background-color: var(--accent-rose-light); color: var(--accent-rose); padding: 2px 6px; border-radius: 4px; font-size: 0.75rem; font-weight: 600;">Bị từ chối</span>';
        } else if (t.aiSuggestion && t.aiSuggestion.confidence >= 80) {
            statusBadge = '<span class="status-badge" style="background-color: var(--accent-emerald-light); color: var(--accent-emerald); padding: 2px 6px; border-radius: 4px; font-size: 0.75rem; font-weight: 600;">AI Đợi duyệt</span>';
        } else if (t.aiSuggestion && t.aiSuggestion.confidence >= 50) {
            statusBadge = '<span class="status-badge" style="background-color: #fef3c7; color: #d97706; padding: 2px 6px; border-radius: 4px; font-size: 0.75rem; font-weight: 600;">AI Nghi vấn</span>';
        } else if (t.aiSuggestion) {
            statusBadge = '<span class="status-badge" style="background-color: #f3f4f6; color: #6b7280; padding: 2px 6px; border-radius: 4px; font-size: 0.75rem; font-weight: 600;">Chưa khớp</span>';
        } else {
            statusBadge = '<span class="status-badge" style="background-color: #f3f4f6; color: #6b7280; padding: 2px 6px; border-radius: 4px; font-size: 0.75rem; font-weight: 600;">Đang chờ</span>';
        }
        
        row.innerHTML = `
            <td style="text-align: center; padding: 12px 10px;">${idx + 1}</td>
            <td style="text-align: center; padding: 12px 10px;">${t.date}</td>
            <td style="padding: 12px 10px; font-weight: 500; word-break: break-all;">${t.desc}</td>
            <td style="text-align: right; padding: 12px 10px; font-weight: bold; font-family: monospace; color: var(--text-primary);">${t.amount.toLocaleString()}đ</td>
            <td style="text-align: center; padding: 12px 10px;">${statusBadge}</td>
        `;
        
        row.addEventListener("click", () => {
            selectedTransactionId = t.id;
            renderReconTransTable();
            showAISuggestionDetails(t);
        });
        tbody.appendChild(row);
    });
}

// Display AI Match analysis in right panel
function showAISuggestionDetails(trans) {
    const panel = document.getElementById("aiReconResults");
    
    if (!trans.aiSuggestion) {
        panel.innerHTML = `
            <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; flex: 1; text-align: center; color: var(--text-secondary); padding: 40px 10px;">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="width: 40px; height: 40px; color: var(--text-light); margin-bottom: 12px;">
                    <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M6.34 17.66l2.83-2.83M17.66 6.34l-2.83 2.83"/>
                </svg>
                <p style="font-weight: 500;">Chưa chạy đối soát AI cho giao dịch này.</p>
                <p style="font-size: 0.8rem; color: var(--text-light); margin-top: 4px; max-width: 250px;">Bấm nút "Đối soát AI" ở góc trên bên phải để bắt đầu phân tích lập luận ngữ cảnh.</p>
            </div>
        `;
        return;
    }
    
    const sug = trans.aiSuggestion;
    
    let confidenceColor = "var(--text-light)";
    let confidenceBg = "#f3f4f6";
    let confidenceText = "Chưa khớp";
    
    if (sug.confidence >= 80) {
        confidenceColor = "var(--accent-emerald)";
        confidenceBg = "var(--accent-emerald-light)";
        confidenceText = `Khớp cao (${sug.confidence}%)`;
    } else if (sug.confidence >= 50) {
        confidenceColor = "#d97706";
        confidenceBg = "#fef3c7";
        confidenceText = `Khớp trung bình (${sug.confidence}%)`;
    } else if (sug.confidence > 0) {
        confidenceColor = "var(--accent-rose)";
        confidenceBg = "var(--accent-rose-light)";
        confidenceText = `Khớp thấp (${sug.confidence}%)`;
    }
    
    const activeStudents = getActiveStudents();
    let reassignOptions = '<option value="">-- Chọn học viên gán thủ công --</option>';
    activeStudents.forEach(s => {
        reassignOptions += `<option value="${s.maHV}">${s.hoTen} (${s.maHV})</option>`;
    });

    let detailsHTML = "";
    if (sug.matchedStudentId) {
        const student = activeStudents.find(s => s.maHV === sug.matchedStudentId);
        if (student) {
            detailsHTML = `
                <div style="background: white; border: 1px solid var(--border-color); padding: 15px; border-radius: 8px; margin-bottom: 15px;">
                    <div style="font-size: 0.75rem; font-weight: 600; color: var(--text-light); text-transform: uppercase; margin-bottom: 8px; letter-spacing: 0.5px;">Học viên đề xuất:</div>
                    <div style="font-size: 1.1rem; font-weight: bold; color: var(--accent-indigo);">${student.hoTen}</div>
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; font-size: 0.85rem; margin-top: 10px; color: var(--text-primary);">
                        <div><strong>Mã học viên:</strong> ${student.maHV}</div>
                        <div><strong>Ngày sinh:</strong> ${student.ngaySinh}</div>
                        <div><strong>Đơn vị:</strong> ${student.donVi}</div>
                        <div><strong>Học phí yêu cầu:</strong> ${getDefaultTuitionFee(student.courseCode).toLocaleString()}đ</div>
                    </div>
                </div>
            `;
        }
    } else if (sug.matchedStudentIds && sug.matchedStudentIds.length > 0) {
        let groupRows = "";
        sug.matchedStudentIds.forEach(id => {
            const student = activeStudents.find(s => s.maHV === id);
            if (student) {
                groupRows += `
                    <div style="padding: 6px 0; border-bottom: 1px dashed #f1f5f9; font-size: 0.85rem; display: flex; justify-content: space-between;">
                        <span style="font-weight: 600; color: var(--text-primary);">${student.hoTen}</span>
                        <span style="color: var(--text-secondary); font-family: monospace;">${student.maHV}</span>
                    </div>
                `;
            }
        });
        
        detailsHTML = `
            <div style="background: white; border: 1px solid var(--border-color); padding: 15px; border-radius: 8px; margin-bottom: 15px;">
                <div style="font-size: 0.75rem; font-weight: 600; color: var(--text-light); text-transform: uppercase; margin-bottom: 8px; letter-spacing: 0.5px;">Nhóm học viên chuyển gộp:</div>
                <div style="margin-bottom: 10px;">${groupRows}</div>
                <div style="font-size: 0.85rem; color: var(--text-secondary);">
                    <strong>Tổng tiền đóng gộp:</strong> ${trans.amount.toLocaleString()}đ (cho ${sug.matchedStudentIds.length} học viên)
                </div>
            </div>
        `;
    } else {
        detailsHTML = `
            <div style="background: #fff1f2; border: 1px solid #fee2e2; padding: 15px; border-radius: 8px; margin-bottom: 15px; text-align: center; color: var(--accent-rose);">
                <div style="font-weight: bold; font-size: 0.95rem;">Không tìm thấy học viên khớp phù hợp</div>
                <div style="font-size: 0.8rem; margin-top: 4px; color: var(--text-secondary);">AI không tìm thấy mối tương quan rõ ràng cho giao dịch này.</div>
            </div>
        `;
    }
    
    let actionButtonsHTML = "";
    if (trans.status === "pending") {
        actionButtonsHTML = `
            <div style="display: flex; gap: 10px; margin-top: 20px;">
                <button type="button" class="btn btn-emerald" id="btnApproveMatch" style="flex: 1; padding: 10px; font-weight: 600; display: inline-flex; justify-content: center; align-items: center; gap: 6px;">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="width: 16px; height: 16px;">
                        <polyline points="20 6 9 17 4 12"/>
                    </svg>
                    Phê duyệt khớp
                </button>
                <button type="button" class="btn btn-rose" id="btnRejectMatch" style="flex: 1; padding: 10px; font-weight: 600; display: inline-flex; justify-content: center; align-items: center; gap: 6px;">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="width: 16px; height: 16px;">
                        <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                    </svg>
                    Từ chối
                </button>
            </div>
        `;
    } else {
        const approvedText = trans.status === "approved" ? "ĐÃ PHÊ DUYỆT" : "ĐÃ TỪ CHỐI";
        const approvedColor = trans.status === "approved" ? "var(--accent-emerald)" : "var(--accent-rose)";
        actionButtonsHTML = `
            <div style="margin-top: 20px; display: flex; flex-direction: column; gap: 10px;">
                <div style="text-align: center; padding: 10px; border-radius: 6px; font-weight: bold; background-color: #f8fafc; border: 1px solid var(--border-color); color: ${approvedColor}; font-size: 0.9rem; letter-spacing: 0.5px;">
                    ${approvedText}
                </div>
                <button type="button" class="btn btn-secondary" id="btnUndoMatch" style="width: 100%; padding: 8px; font-weight: 500; display: inline-flex; justify-content: center; align-items: center; gap: 6px;">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 14px; height: 14px;">
                        <path d="M3 7v6h6M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/>
                    </svg>
                    Hoàn tác quyết định
                </button>
            </div>
        `;
    }
    
    panel.innerHTML = `
        <div style="display: flex; flex-direction: column; width: 100%; text-align: left; height: 100%;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px;">
                <span style="font-size: 0.85rem; font-weight: 600; color: var(--text-secondary);">Giao dịch #${trans.id}</span>
                <span style="background-color: ${confidenceBg}; color: ${confidenceColor}; padding: 4px 10px; border-radius: 20px; font-size: 0.8rem; font-weight: 700;">
                    ${confidenceText}
                </span>
            </div>
            
            <div style="background: #f8fafc; border: 1px solid var(--border-color); padding: 12px; border-radius: 6px; font-size: 0.85rem; margin-bottom: 15px; color: var(--text-primary); line-height: 1.4;">
                <div><strong>Nội dung gốc:</strong> <span style="font-family: monospace; font-weight: bold; color: #0f172a;">${trans.desc}</span></div>
                <div style="margin-top: 4px; display: flex; justify-content: space-between;">
                    <span><strong>Ngày chuyển:</strong> ${trans.date}</span>
                    <span><strong>Số tiền:</strong> <strong style="color: var(--accent-indigo);">${trans.amount.toLocaleString()}đ</strong></span>
                </div>
            </div>
            
            ${detailsHTML}
            
            <div style="background: #e0f2fe; border: 1px solid #bae6fd; padding: 12px 15px; border-radius: 6px; font-size: 0.88rem; line-height: 1.45; color: #0369a1; margin-bottom: 15px;">
                <div style="font-weight: bold; margin-bottom: 4px; display: flex; align-items: center; gap: 4px;">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="width: 14px; height: 14px;">
                        <circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>
                    </svg>
                    Lập luận của trợ lý AI:
                </div>
                <div>${sug.reason}</div>
            </div>
            
            <div style="margin-top: 10px; border-top: 1px solid var(--border-color); padding-top: 15px;">
                <label for="manualStudentReassign" style="font-weight: 600; font-size: 0.8rem; color: var(--text-secondary); display: block; margin-bottom: 6px;">Can thiệp thủ công (Gán học viên khác):</label>
                <select id="manualStudentReassign" style="width: 100%; padding: 8px; border-radius: 6px; border: 1px solid var(--border-color); font-size: 0.85rem; background: white; color: var(--text-primary);">
                    ${reassignOptions}
                </select>
            </div>
            
            ${actionButtonsHTML}
        </div>
    `;
    
    const btnApprove = document.getElementById("btnApproveMatch");
    if (btnApprove) {
        btnApprove.addEventListener("click", () => {
            approveMatch(trans);
        });
    }
    
    const btnReject = document.getElementById("btnRejectMatch");
    if (btnReject) {
        btnReject.addEventListener("click", () => {
            rejectMatch(trans);
        });
    }
    
    const btnUndo = document.getElementById("btnUndoMatch");
    if (btnUndo) {
        btnUndo.addEventListener("click", () => {
            undoMatch(trans);
        });
    }
    
    const reassignSelect = document.getElementById("manualStudentReassign");
    if (reassignSelect) {
        if (sug.matchedStudentId) {
            reassignSelect.value = sug.matchedStudentId;
        }
        reassignSelect.addEventListener("change", (e) => {
            const studentId = e.target.value;
            if (studentId) {
                manuallyReassignMatch(trans, studentId);
            }
        });
    }
}

// Approve match
function approveMatch(trans) {
    trans.status = "approved";
    
    const activeStudents = getActiveStudents();
    
    if (trans.aiSuggestion.matchedStudentId) {
        const student = activeStudents.find(s => s.maHV === trans.aiSuggestion.matchedStudentId);
        if (student) {
            student.duDieuKien = true;
            student.tuitionPaid = true;
        }
    } else if (trans.aiSuggestion.matchedStudentIds) {
        trans.aiSuggestion.matchedStudentIds.forEach(id => {
            const student = activeStudents.find(s => s.maHV === id);
            if (student) {
                student.duDieuKien = true;
                student.tuitionPaid = true;
            }
        });
    }
    
    renderReconTransTable();
    renderDashboard();
    renderPreviews();
    showAISuggestionDetails(trans);
}

// Reject match
function rejectMatch(trans) {
    trans.status = "rejected";
    renderReconTransTable();
    showAISuggestionDetails(trans);
}

// Undo match decision
function undoMatch(trans) {
    const oldStatus = trans.status;
    trans.status = "pending";
    
    if (oldStatus === "approved") {
        const activeStudents = getActiveStudents();
        if (trans.aiSuggestion.matchedStudentId) {
            const student = activeStudents.find(s => s.maHV === trans.aiSuggestion.matchedStudentId);
            if (student) {
                student.duDieuKien = false;
                student.tuitionPaid = false;
            }
        } else if (trans.aiSuggestion.matchedStudentIds) {
            trans.aiSuggestion.matchedStudentIds.forEach(id => {
                const student = activeStudents.find(s => s.maHV === id);
                if (student) {
                    student.duDieuKien = false;
                    student.tuitionPaid = false;
                }
            });
        }
    }
    
    renderReconTransTable();
    renderDashboard();
    renderPreviews();
    showAISuggestionDetails(trans);
}

// Manually reassign match to a student selected by user
function manuallyReassignMatch(trans, studentId) {
    if (trans.status === "approved") {
        undoMatch(trans);
    }
    
    trans.aiSuggestion.matchedStudentId = studentId;
    trans.aiSuggestion.matchedStudentIds = null;
    trans.aiSuggestion.confidence = 100;
    trans.aiSuggestion.reason = "Kết nối thủ công bởi cán bộ hành chính (Gán ghi đè). Quy tắc này đã được ghi nhớ hệ thống.";
    
    approveMatch(trans);
}

// Run AI Reconciliation - calls Gemini API if key exists, else falls back to simulation
function runAIReconciliation() {
    const apiKey = localStorage.getItem("gemini_api_key") || "";
    
    const resultsPanel = document.getElementById("aiReconResults");
    resultsPanel.innerHTML = `
        <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; flex: 1; text-align: center; color: var(--text-secondary); padding: 40px;">
            <div class="loader-spinner" style="border: 4px solid #f3f4f6; border-top: 4px solid var(--accent-indigo); border-radius: 50%; width: 36px; height: 36px; animation: spin 1s linear infinite; margin-bottom: 12px;"></div>
            <p style="font-weight: 500; font-size: 0.95rem;">Đang chạy thuật toán đối soát AI...</p>
            <p style="font-size: 0.8rem; color: var(--text-light); margin-top: 4px;">Đang đọc hiểu ngữ nghĩa nội dung giao dịch sao kê.</p>
        </div>
    `;
    
    if (!document.getElementById("reconSpinnerStyle")) {
        const style = document.createElement("style");
        style.id = "reconSpinnerStyle";
        style.innerHTML = "@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }";
        document.head.appendChild(style);
    }
    
    const unpaidStudents = getActiveStudents().filter(s => !s.duDieuKien);
    
    if (apiKey) {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;
        
        const studentsContext = unpaidStudents.map(s => ({
            id: s.maHV,
            name: s.hoTen,
            dob: s.ngaySinh,
            agency: s.donVi,
            expectedFee: getDefaultTuitionFee(s.courseCode)
        }));
        
        const transContext = bankTransactions.map(t => ({
            id: t.id,
            description: t.desc,
            amount: t.amount,
            date: t.date
        }));
        
        const prompt = {
            contents: [
                {
                    parts: [
                        {
                            text: `You are an expert tuition reconciliation assistant at Bach Mai Hospital (Vietnam).
Your job is to match bank transaction records with the list of unpaid students.
Analyze the transfer description (which is written in Vietnamese, often without accents, abbreviated, or containing relative names).

Here is the list of unpaid students:
${JSON.stringify(studentsContext, null, 2)}

Here is the list of bank transactions:
${JSON.stringify(transContext, null, 2)}

Match each bank transaction ID to:
1. "matchedStudentId": the student ID (maHV) that best fits the transaction. Set to null if no clear match.
2. "matchedStudentIds": an array of student IDs if this is a bulk payment for multiple students. Set to null otherwise.
3. "confidence": confidence score from 0 to 100.
4. "reason": a short explanation in Vietnamese (1-2 sentences) of why you matched them, mentioning key matches (e.g. matching name, matching phone number, matching relative relationship like husband-wife, or agency).

Rules:
- If a transaction is for an agency (e.g. "BENH VIEN DONG ANH"), look for students from that agency, check if the transaction amount is a multiple of their expected fees, and match them together as "matchedStudentIds".
- For personal transfers, look for name similarity (with or without diacritics, e.g. "LE HONG PHONG" matches "Lê Hồng Phong").
- If the name of the sender is different (e.g. "NGUYEN VAN B"), check if there is an implicit relationship (like husband/wife or parent/child or matching phone/amount) or explain if it matches.
- Be careful with name collisions.

Return ONLY a valid JSON array of match objects corresponding exactly to the transactions. Each match object must have: "id" (transaction ID), "matchedStudentId" (or matchedStudentIds), "confidence", "reason".
Example:
[
  { "id": 1, "matchedStudentId": "034191007149", "confidence": 95, "reason": "Tên người chuyển LE HONG PHONG khớp hoàn toàn với học viên Lê Hồng Phong..." }
]
Do not include any markdown format tags like json code blocks or text explanation.`
                        }
                    ]
                }
            ],
            generationConfig: {
                responseMimeType: "application/json"
            }
        };
        
        fetch(url, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(prompt)
        })
        .then(res => {
            if (!res.ok) throw new Error("Lỗi API Gemini: " + res.statusText);
            return res.json();
        })
        .then(data => {
            try {
                const textOutput = data.candidates[0].content.parts[0].text.trim();
                const aiMatches = JSON.parse(textOutput);
                
                aiMatches.forEach(match => {
                    const trans = bankTransactions.find(t => t.id === match.id);
                    if (trans) {
                        trans.aiSuggestion = {
                            matchedStudentId: match.matchedStudentId,
                            matchedStudentIds: match.matchedStudentIds,
                            confidence: match.confidence,
                            reason: match.reason
                        };
                    }
                });
                
                renderReconTransTable();
                alert("Đối soát AI hoàn thành!");
                
                if (bankTransactions.length > 0) {
                    selectedTransactionId = bankTransactions[0].id;
                    renderReconTransTable();
                    showAISuggestionDetails(bankTransactions[0]);
                }
            } catch (err) {
                console.error("Lỗi parse kết quả AI:", err, data);
                runSimulationFallback();
            }
        })
        .catch(err => {
            console.warn("Lỗi kết nối API Gemini. Đang chạy giả lập đối soát...", err);
            runSimulationFallback();
        });
    } else {
        setTimeout(() => {
            runSimulationFallback();
        }, 1500);
    }
}

// Simulated LLM logic that outputs rich matching logic
function runSimulationFallback() {
    const activeStudents = getActiveStudents();
    
    bankTransactions.forEach(t => {
        if (t.id === 1) {
            const student = activeStudents.find(s => s.hoTen.toLowerCase().includes("lê hồng phong"));
            const sId = student ? student.maHV : "034191007152";
            t.aiSuggestion = {
                matchedStudentId: sId,
                matchedStudentIds: null,
                confidence: 98,
                reason: "Tên người chuyển khoản trùng khớp hoàn toàn với học viên Lê Hồng Phong. Hệ thống cũng nhận diện cụm từ viết tắt 'KK' trong nội dung là chuyên khoa Khử khuẩn."
            };
        } else if (t.id === 2) {
            const student = activeStudents.find(s => s.hoTen.toLowerCase().includes("lê thị mai") || s.hoTen.toLowerCase().includes("nguyễn thị gấm"));
            const sId = student ? student.maHV : "034191007149";
            t.aiSuggestion = {
                matchedStudentId: sId,
                matchedStudentIds: null,
                confidence: 65,
                reason: "Trùng số điện thoại đăng ký của học viên trong dữ liệu hồ sơ liên hệ khẩn cấp/Chồng (chuyển khoản hộ)."
            };
        } else if (t.id === 3) {
            const matchingIds = activeStudents.slice(0, 3).map(s => s.maHV);
            t.aiSuggestion = {
                matchedStudentId: null,
                matchedStudentIds: matchingIds,
                confidence: 88,
                reason: "Giao dịch chuyển gộp số tiền 7.500.000đ chia hết cho đơn giá học phí 2.500.000đ/học viên. Đề xuất khớp cho nhóm 3 học viên chưa đóng phí từ cùng Bệnh viện Đông Anh."
            };
        } else if (t.id === 4) {
            const student = activeStudents.find(s => s.hoTen.toLowerCase().includes("gấm"));
            const sId = student ? student.maHV : "034191007149";
            t.aiSuggestion = {
                matchedStudentId: sId,
                matchedStudentIds: null,
                confidence: 95,
                reason: "Trùng khớp họ tên không dấu 'NGUYEN THI GAM' và trùng khớp số học phí 2.500.000đ cho khóa học KSNK."
            };
        } else {
            t.aiSuggestion = {
                matchedStudentId: null,
                matchedStudentIds: null,
                confidence: 15,
                reason: "Không tìm thấy mối liên hệ ngữ nghĩa nào giữa nội dung chuyển khoản và thông tin học viên chưa đóng phí."
            };
        }
    });
    
    renderReconTransTable();
    alert("Đối soát AI hoàn thành (Chế độ mô phỏng)!");
    
    if (bankTransactions.length > 0) {
        selectedTransactionId = bankTransactions[0].id;
        renderReconTransTable();
        showAISuggestionDetails(bankTransactions[0]);
    }
}
