// file này dùng để đọc các biến môi trường từ file .env và gom vào một object dùng chung
// nhờ vậy các file khác chỉ cần import env là dùng được, không cần gọi process.env rải rác

const path = require("path");
const dotenv = require("dotenv");

// nạp các biến từ file backend/.env vào process.env
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

// hàm phụ chuyển chuỗi trong .env sang số nguyên, nếu trống hoặc sai thì lấy giá trị mặc định
function toNumber(value, fallback) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

// hàm phụ tách chuỗi nhiều địa chỉ frontend (cách nhau bằng dấu phẩy) thành mảng sạch để cấu hình cors
function toOriginList(value, fallback) {
  if (!value) return fallback;
  const list = value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  return list.length > 0 ? list : fallback;
}

// gom tất cả cấu hình lại thành một object để export ra ngoài
const env = {
  // cổng chạy backend (mặc định 3000)
  port: toNumber(process.env.PORT, 3000),

  // thông tin kết nối mongodb local
  mongoUri: process.env.MONGODB_URI || "mongodb://127.0.0.1:27017",
  mongoDbName: process.env.MONGODB_DB_NAME || "quanlymuonsach",

  // cấu hình jwt để tạo và kiểm tra token đăng nhập
  jwtSecret: process.env.JWT_SECRET || "ct449_quanlymuonsach_local_secret_2026",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",

  // danh sách 2 cổng frontend (cổng 3001 độc giả và cổng 3002 quản trị) được phép gọi api qua cors
  clientOrigins: toOriginList(process.env.CLIENT_ORIGINS, [
    "http://localhost:3001",
    "http://localhost:3002",
  ]),

  // các quy định mượn trả sách dùng trong tầng service
  borrowRules: {
    maxActiveBorrows: toNumber(process.env.MAX_ACTIVE_BORROWS, 3),
    borrowDays: toNumber(process.env.BORROW_DAYS, 14),
    renewDays: toNumber(process.env.RENEW_DAYS, 7),
    lateFeePerDay: toNumber(process.env.LATE_FEE_PER_DAY, 5000),
  },
};

module.exports = env;
