// file này dùng để khởi tạo ứng dụng express, gắn các middleware toàn cục và đăng ký route api
// tách riêng app.js khỏi server.js giúp code sạch sẽ và dễ kiểm thử hơn

const path = require("path");
const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const env = require("./config/env");
const apiRoutes = require("./routes");
const { notFoundHandler, errorHandler } = require("./middlewares/error.middleware");

const app = express();

// cấu hình cors cho phép 2 cổng frontend (độc giả :3001 và quản trị :3002) gọi api
// đồng thời cho phép các công cụ kiểm thử như postman (không có header origin) truy cập
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || env.clientOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error("Nguồn truy cập không được phép bởi CORS."));
    },
    credentials: true,
  })
);

// ghi log các request http ra terminal khi chạy phát triển
app.use(morgan("dev"));

// phân tích dữ liệu json và form gửi lên trong req.body
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));

// phục vụ các tệp ảnh bìa sách tĩnh lưu trên máy local qua đường dẫn /uploads/...
app.use("/uploads", express.static(path.resolve(__dirname, "../uploads")));

// gắn toàn bộ api của hệ thống dưới tiền tố /api
app.use("/api", apiRoutes);

// middleware bắt đường dẫn không tồn tại (404) và middleware xử lý lỗi tập trung (luôn đặt cuối cùng)
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
