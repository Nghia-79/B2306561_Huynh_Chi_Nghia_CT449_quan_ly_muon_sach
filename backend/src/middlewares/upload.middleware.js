// file này cấu hình thư viện multer để upload ảnh bìa sách và lưu trực tiếp trên máy local
// ảnh sau khi upload sẽ nằm trong thư mục backend/uploads/books/

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const multer = require("multer");
const ApiError = require("../utils/ApiError");

// đường dẫn tuyệt đối tới thư mục lưu ảnh bìa sách
const BOOKS_UPLOAD_DIR = path.resolve(__dirname, "../../uploads/books");

// đảm bảo thư mục tồn tại trước khi multer ghi file
fs.mkdirSync(BOOKS_UPLOAD_DIR, { recursive: true });

// danh sách các định dạng ảnh hợp lệ được phép tải lên
const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/svg+xml",
]);

// cấu hình nơi lưu trữ và cách đặt tên file không bị trùng lặp
const storage = multer.diskStorage({
  destination(req, file, cb) {
    cb(null, BOOKS_UPLOAD_DIR);
  },
  filename(req, file, cb) {
    const ext = path.extname(file.originalname || "").toLowerCase() || ".jpg";
    const randomSuffix = crypto.randomBytes(6).toString("hex");
    cb(null, `book-${Date.now()}-${randomSuffix}${ext}`);
  },
});

// bộ lọc chỉ chấp nhận file ảnh, từ chối các loại file khác để đảm bảo an toàn
function fileFilter(req, file, cb) {
  if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
    return cb(
      new ApiError(400, "Chỉ hỗ trợ ảnh bìa định dạng JPG, PNG, WEBP hoặc SVG.")
    );
  }
  return cb(null, true);
}

// khởi tạo middleware nhận tối đa 1 file ảnh từ trường form tên là "HinhAnh" (giới hạn 3MB)
const uploadBookCover = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 3 * 1024 * 1024,
  },
}).single("HinhAnh");

module.exports = {
  BOOKS_UPLOAD_DIR,
  uploadBookCover,
};
