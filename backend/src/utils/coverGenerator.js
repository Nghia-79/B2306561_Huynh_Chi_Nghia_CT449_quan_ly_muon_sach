// file này dùng để tự động tạo ảnh bìa sách dạng svg chạy 100% local cho dữ liệu mẫu
// giúp giao diện luôn hiển thị ảnh bìa sắc nét, đồng bộ phong cách thư viện mà không phụ thuộc link ảnh mạng

const fs = require("fs");
const path = require("path");
const { BOOKS_UPLOAD_DIR } = require("../middlewares/upload.middleware");

// bảng màu editorial tinh tế theo từng thể loại sách
const CATEGORY_PALETTES = {
  "Văn học Việt Nam": { bg: "#1B4332", accent: "#D8A45D", paper: "#F6F1E7" },
  "Văn học nước ngoài": { bg: "#2B3A67", accent: "#E09F3E", paper: "#F7F4ED" },
  "Công nghệ thông tin": { bg: "#0F4C5C", accent: "#64B6AC", paper: "#F2F7F7" },
  "Kỹ năng sống": { bg: "#6B2D38", accent: "#E2B170", paper: "#FBF5EE" },
  "Kinh tế & Quản trị": { bg: "#3A405A", accent: "#D4A373", paper: "#F8F6F1" },
  "Khoa học & Lịch sử": { bg: "#4A3F35", accent: "#C87D32", paper: "#FAF5EE" },
};

const DEFAULT_PALETTE = { bg: "#1B4332", accent: "#C87D32", paper: "#FAF8F5" };

// hàm thoát ký tự đặc biệt xml để chèn chữ tiếng việt an toàn vào svg
function escapeXml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

// hàm tự xuống dòng tên sách dài thành tối đa 4 dòng gọn gàng trong khung bìa
function wrapLines(text, maxCharsPerLine = 18, maxLines = 4) {
  const words = String(text || "").trim().split(/\s+/);
  const lines = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxCharsPerLine) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

// sinh file ảnh bìa svg cho một đầu sách và trả về đường dẫn tương đối /uploads/books/...
function generateBookCoverSvg({ MaSach, TenSach, NguonGocTacGia, TheLoai }) {
  fs.mkdirSync(BOOKS_UPLOAD_DIR, { recursive: true });

  const palette = CATEGORY_PALETTES[TheLoai] || DEFAULT_PALETTE;
  const titleLines = wrapLines(TenSach, 17, 4);
  const authorText = escapeXml(NguonGocTacGia || "Thư viện CT449");
  const categoryText = escapeXml(TheLoai || "Tổng hợp").toUpperCase();
  const codeText = escapeXml(MaSach);

  // dựng từng dòng tiêu đề căn giữa theo chiều dọc
  const titleStartY = 175 - (titleLines.length - 1) * 14;
  const titleTspans = titleLines
    .map(
      (line, idx) =>
        `<tspan x="192" y="${titleStartY + idx * 36}">${escapeXml(line)}</tspan>`
    )
    .join("");

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="360" height="500" viewBox="0 0 360 500">
  <defs>
    <linearGradient id="bgGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${palette.bg}" />
      <stop offset="100%" stop-color="#11181C" />
    </linearGradient>
  </defs>

  <!-- nền bìa sách chính -->
  <rect width="360" height="500" rx="14" fill="url(#bgGrad)" />

  <!-- phần gáy sách bên trái tạo chiều sâu -->
  <rect x="0" y="0" width="24" height="500" rx="6" fill="#000000" fill-opacity="0.28" />
  <line x1="26" y1="0" x2="26" y2="500" stroke="#FFFFFF" stroke-opacity="0.14" stroke-width="1" />

  <!-- khung viền trang trí kiểu ấn phẩm thư viện -->
  <rect x="44" y="28" width="292" height="444" rx="8" fill="none" stroke="${palette.accent}" stroke-opacity="0.55" stroke-width="1.5" />
  <rect x="52" y="36" width="276" height="428" rx="4" fill="none" stroke="${palette.paper}" stroke-opacity="0.15" stroke-width="1" />

  <!-- nhãn thể loại ở phía trên -->
  <rect x="86" y="64" width="212" height="28" rx="14" fill="${palette.accent}" fill-opacity="0.18" stroke="${palette.accent}" stroke-opacity="0.7" />
  <text x="192" y="83" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="11" font-weight="700" letter-spacing="1.2" fill="${palette.paper}">${categoryText}</text>

  <!-- tên sách nổi bật ở trung tâm -->
  <text text-anchor="middle" font-family="Georgia, Times New Roman, serif" font-size="27" font-weight="700" fill="${palette.paper}">
    ${titleTspans}
  </text>

  <!-- đường kẻ điểm nhấn giữa tiêu đề và tác giả -->
  <line x1="142" y1="316" x2="242" y2="316" stroke="${palette.accent}" stroke-width="2.5" stroke-linecap="round" />

  <!-- tên tác giả -->
  <text x="192" y="352" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="15" font-weight="500" fill="${palette.paper}" fill-opacity="0.92">${authorText}</text>

  <!-- họa tiết vòng tròn trang trí nhẹ ở đáy bìa -->
  <circle cx="192" cy="404" r="14" fill="none" stroke="${palette.accent}" stroke-opacity="0.65" stroke-width="1.5" />
  <circle cx="192" cy="404" r="5" fill="${palette.accent}" fill-opacity="0.85" />

  <!-- mã sách ở chân bìa -->
  <text x="192" y="452" text-anchor="middle" font-family="Consolas, monospace" font-size="12" letter-spacing="2" fill="${palette.paper}" fill-opacity="0.65">${codeText} · THƯ VIỆN CT449</text>
</svg>`;

  const fileName = `${MaSach.toLowerCase()}.svg`;
  const filePath = path.join(BOOKS_UPLOAD_DIR, fileName);
  fs.writeFileSync(filePath, svg, "utf8");

  return `/uploads/books/${fileName}`;
}

module.exports = {
  generateBookCoverSvg,
};
