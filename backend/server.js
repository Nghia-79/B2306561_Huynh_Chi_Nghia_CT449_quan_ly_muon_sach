// file khởi chạy chính của backend
// kết nối thành công tới mongodb trước rồi mới mở cổng lắng nghe request từ client

const env = require("./src/config/env");
const { connectDB, closeDB } = require("./src/config/db");
const app = require("./src/app");

let server = null;

// hàm khởi động hệ thống theo đúng thứ tự: kết nối database -> mở cổng http
async function startServer() {
  try {
    await connectDB();

    server = app.listen(env.port, () => {
      console.log(`Server backend đang chạy tại: http://localhost:${env.port}`);
      console.log(`Kiểm tra nhanh tại: http://localhost:${env.port}/api/health`);
    });
  } catch (err) {
    console.error("Không thể khởi động server backend:", err.message);
    process.exit(1);
  }
}

// hàm đóng server và ngắt kết nối mongodb an toàn khi bấm Ctrl+C trên terminal
async function shutdown(signal) {
  console.log(`\nĐã nhận tín hiệu ${signal}, đang dừng server...`);
  if (server) {
    server.close(async () => {
      await closeDB();
      console.log("Đã đóng kết nối MongoDB an toàn.");
      process.exit(0);
    });
  } else {
    await closeDB();
    process.exit(0);
  }
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

startServer();
